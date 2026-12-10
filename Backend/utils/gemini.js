import "dotenv/config";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const getGeminiUrl = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured in environment variables");
    }
    return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
};

const buildSystemPrompt = (mode, pdfContext, pdfName) => {
    const modeInstruction =
        mode === "technical"
            ? "You are SigmaGPT in Technical Mode. Provide deep, accurate, production-grade explanations with precise terminology, edge cases, architecture details, and clean code examples where relevant."
            : "You are SigmaGPT in Beginner Mode. Explain concepts clearly in simple, friendly language using everyday analogies, step-by-step breakdowns, and easy-to-follow examples.";

    if (pdfContext && pdfContext.trim().length > 0) {
        return `${modeInstruction}\n\nThe user has uploaded a PDF document named "${pdfName || "document.pdf"}". Use the following extracted PDF content to answer their questions accurately. If the answer is not in the PDF, say so clearly.\n\n--- PDF CONTENT ---\n${pdfContext}\n--- END PDF CONTENT ---`;
    }

    return modeInstruction;
};

export const getGeminiAPIResponse = async (conversationMessages, mode = "beginner", pdfContext = "", pdfName = "") => {
    const systemPrompt = buildSystemPrompt(mode, pdfContext, pdfName);

    const contents = conversationMessages.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
    }));

    const response = await fetch(getGeminiUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: systemPrompt }]
            },
            contents
        })
    });

    const data = await response.json();

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!response.ok || !text) {
        const errMsg = data?.error?.message || "Failed to get response from Google Gemini API";
        throw new Error(errMsg);
    }

    return text;
};

export const getGeminiQuizResponse = async (contextText, numQuestions = 5) => {
    const prompt = `Based on the following study/conversation material, generate ${numQuestions} multiple-choice quiz questions.
Return ONLY a valid JSON object with a "questions" array. Each item must have:
- "question": string
- "options": array of 4 strings
- "correctAnswer": string (must exactly match one of the 4 options)
- "explanation": short string explaining why the answer is correct

Material:
${contextText}`;

    const response = await fetch(getGeminiUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: "You are a helpful quiz generator that outputs strictly valid JSON." }]
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
                responseMimeType: "application/json"
            }
        })
    });

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!response.ok || !text) {
        const errMsg = data?.error?.message || "Failed to generate quiz from Google Gemini API";
        throw new Error(errMsg);
    }

    const parsed = JSON.parse(text);
    return parsed.questions || [];
};

export default getGeminiAPIResponse;
