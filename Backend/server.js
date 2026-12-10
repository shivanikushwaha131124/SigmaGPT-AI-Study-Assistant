import express from "express";
import "dotenv/config";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chat.js";

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(cors({
    origin: process.env.FRONTEND_URL || "*",
    credentials: true
}));

let isConnected = false;

const connectDB = async () => {
    if (isConnected || mongoose.connection.readyState === 1) {
        isConnected = true;
        return;
    }
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        isConnected = true;
        console.log("Connected with Database!");
    } catch (err) {
        console.error("Failed to connect with Db", err);
    }
};

// Ensure DB connection on every request (for Vercel serverless)
app.use(async (req, res, next) => {
    await connectDB();
    next();
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "SigmaGPT Backend (Gemini)" });
});

app.use("/api/auth", authRoutes);
app.use("/api", chatRoutes);

// Only start local server when not running on Vercel
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        connectDB();
    });
}

export default app;
