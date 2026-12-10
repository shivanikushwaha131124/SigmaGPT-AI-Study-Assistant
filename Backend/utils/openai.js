import "dotenv/config";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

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

export const getOpenAIAPIResponse = async (conversationMessages, mode = "beginner", pdfContext = "", pdfName = "") => {
    const systemPrompt = buildSystemPrompt(mode, pdfContext, pdfName);

    const apiMessages = [
        { role: "system", content: systemPrompt },
        ...conversationMessages.map((msg) => ({
            role: msg.role,
            content: msg.content
        }))
    ];

    const response = await fetch(OPENAI_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: apiMessages
        })
    });

    const data = await response.json();

    if (!response.ok || !data?.choices?.[0]?.message?.content) {
        const errMsg = data?.error?.message || "Failed to get response from OpenAI API";
        throw new Error(errMsg);
    }

    return data.choices[0].message.content;
};

export const getOpenAIQuizResponse = async (contextText, numQuestions = 5) => {
    const prompt = `Based on the following study/conversation material, generate ${numQuestions} multiple-choice quiz questions.
Return ONLY a valid JSON object with a "questions" array. Each item must have:
- "question": string
- "options": array of 4 strings
- "correctAnswer": string (must exactly match one of the 4 options)
- "explanation": short string explaining why the answer is correct

Material:
${contextText}`;

    const response = await fetch(OPENAI_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            model: "gpt-4o-mini",
            response_format: { type: "json_object" },
            messages: [
                { role: "system", content: "You are a helpful quiz generator that outputs strictly valid JSON." },
                { role: "user", content: prompt }
            ]
        })
    });

    const data = await response.json();

    if (!response.ok || !data?.choices?.[0]?.message?.content) {
        const errMsg = data?.error?.message || "Failed to generate quiz from OpenAI API";
        throw new Error(errMsg);
    }

    const parsed = JSON.parse(data.choices[0].message.content);
    return parsed.questions || [];
};

export default getOpenAIAPIResponse;
