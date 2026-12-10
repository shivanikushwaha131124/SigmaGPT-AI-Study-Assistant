import express from "express";
import multer from "multer";
import { createRequire } from "module";
import Thread from "../models/Thread.js";
import { protect } from "../middleware/auth.js";
import { getGeminiAPIResponse, getGeminiQuizResponse } from "../utils/gemini.js";

const require = createRequire(import.meta.url);
const pdfModule = require("pdf-parse");

const parsePdf = async (buffer) => {
    if (typeof pdfModule === "function") return pdfModule(buffer);
    if (typeof pdfModule.default === "function") return pdfModule.default(buffer);
    const parser = new pdfModule.PDFParse({ data: buffer });
    return await parser.getText();
};

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed"));
        }
    }
});

// Protect all chat & thread routes
router.use(protect);

// Get all threads for logged-in user
router.get("/thread", async (req, res) => {
    try {
        const threads = await Thread.find({ userId: req.userId })
            .select("threadId title pdfName createdAt updatedAt")
            .sort({ updatedAt: -1 });
        return res.json(threads);
    } catch (err) {
        console.error("Fetch threads error:", err);
        return res.status(500).json({ error: "Failed to fetch threads" });
    }
});

// Get single thread messages & metadata
router.get("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;

    try {
        const thread = await Thread.findOne({ threadId, userId: req.userId });
        if (!thread) {
            return res.status(404).json({ error: "Thread not found" });
        }

        return res.json({
            threadId: thread.threadId,
            title: thread.title,
            pdfName: thread.pdfName || "",
            messages: thread.messages
        });
    } catch (err) {
        console.error("Fetch thread error:", err);
        return res.status(500).json({ error: "Failed to fetch chat" });
    }
});

// Rename a thread
router.patch("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;
    const { title } = req.body;

    if (!title || !title.trim()) {
        return res.status(400).json({ error: "Title is required" });
    }

    try {
        const thread = await Thread.findOneAndUpdate(
            { threadId, userId: req.userId },
            { title: title.trim(), updatedAt: new Date() },
            { new: true }
        );

        if (!thread) {
            return res.status(404).json({ error: "Thread not found" });
        }

        return res.json({ threadId: thread.threadId, title: thread.title });
    } catch (err) {
        console.error("Rename thread error:", err);
        return res.status(500).json({ error: "Failed to rename thread" });
    }
});

// Delete a thread
router.delete("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;

    try {
        const deletedThread = await Thread.findOneAndDelete({ threadId, userId: req.userId });
        if (!deletedThread) {
            return res.status(404).json({ error: "Thread not found" });
        }

        return res.status(200).json({ success: "Thread deleted successfully" });
    } catch (err) {
        console.error("Delete thread error:", err);
        return res.status(500).json({ error: "Failed to delete thread" });
    }
});

// Upload PDF to a thread
router.post("/thread/:threadId/upload-pdf", upload.single("pdf"), async (req, res) => {
    const { threadId } = req.params;

    if (!req.file) {
        return res.status(400).json({ error: "No PDF file uploaded" });
    }

    try {
        const pdfData = await parsePdf(req.file.buffer);
        const extractedText = (pdfData.text || "").trim().slice(0, 12000);

        if (!extractedText) {
            return res.status(400).json({ error: "Could not extract readable text from this PDF" });
        }

        let thread = await Thread.findOne({ threadId, userId: req.userId });
        if (!thread) {
            thread = new Thread({
                userId: req.userId,
                threadId,
                title: `PDF: ${req.file.originalname}`,
                pdfName: req.file.originalname,
                pdfContext: extractedText,
                messages: []
            });
        } else {
            thread.pdfName = req.file.originalname;
            thread.pdfContext = extractedText;
            thread.updatedAt = new Date();
        }

        await thread.save();
        return res.json({
            message: "PDF uploaded and processed successfully",
            pdfName: thread.pdfName,
            charactersExtracted: extractedText.length
        });
    } catch (err) {
        console.error("PDF upload error:", err);
        return res.status(500).json({ error: err.message || "Failed to process PDF" });
    }
});

// Send chat message (multi-turn memory + beginner/technical mode + PDF context)
router.post("/chat", async (req, res) => {
    const { threadId, message, mode = "beginner" } = req.body;

    if (!threadId || !message || !message.trim()) {
        return res.status(400).json({ error: "Missing required fields: threadId and message" });
    }

    try {
        let thread = await Thread.findOne({ threadId, userId: req.userId });

        if (!thread) {
            thread = new Thread({
                userId: req.userId,
                threadId,
                title: message.trim().slice(0, 60),
                messages: [{ role: "user", content: message.trim() }]
            });
        } else {
            thread.messages.push({ role: "user", content: message.trim() });
        }

        // Multi-turn memory: send last 12 messages for context
        const recentMessages = thread.messages.slice(-12);

        const assistantReply = await getGeminiAPIResponse(
            recentMessages,
            mode,
            thread.pdfContext,
            thread.pdfName
        );

        thread.messages.push({ role: "assistant", content: assistantReply });
        thread.updatedAt = new Date();

        await thread.save();
        return res.json({ reply: assistantReply, title: thread.title });
    } catch (err) {
        console.error("Chat error:", err);
        return res.status(500).json({ error: err.message || "Something went wrong" });
    }
});

// Generate automatic quiz from current thread or custom topic
router.post("/quiz", async (req, res) => {
    const { threadId, topic, numQuestions = 5 } = req.body;

    try {
        let contextText = "";

        if (threadId) {
            const thread = await Thread.findOne({ threadId, userId: req.userId });
            if (thread) {
                const chatText = thread.messages
                    .slice(-10)
                    .map((m) => `${m.role}: ${m.content}`)
                    .join("\n");
                contextText = [thread.pdfContext ? `PDF (${thread.pdfName}):\n${thread.pdfContext.slice(0, 5000)}` : "", chatText]
                    .filter(Boolean)
                    .join("\n\n");
            }
        }

        if (!contextText && topic && topic.trim()) {
            contextText = `Topic: ${topic.trim()}`;
        }

        if (!contextText) {
            return res.status(400).json({ error: "Please have a conversation, upload a PDF, or provide a topic to generate a quiz." });
        }

        const questions = await getGeminiQuizResponse(contextText, Math.min(Number(numQuestions) || 5, 10));
        return res.json({ questions });
    } catch (err) {
        console.error("Quiz generation error:", err);
        return res.status(500).json({ error: err.message || "Failed to generate quiz" });
    }
});

export default router;