import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import { MyContext } from "./MyContext.jsx";
import { API_BASE_URL, getAuthHeaders } from "./api.js";
import { useContext, useState, useEffect, useRef } from "react";
import { ScaleLoader } from "react-spinners";

function ChatWindow() {
    const {
        prompt, setPrompt,
        reply, setReply,
        currThreadId, setPrevChats,
        setNewChat,
        user, theme, toggleTheme,
        answerMode, setAnswerMode,
        activePdfName, setActivePdfName,
        setIsQuizOpen, handleLogout
    } = useContext(MyContext);

    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [uploadingPdf, setUploadingPdf] = useState(false);

    const fileInputRef = useRef(null);
    const recognitionRef = useRef(null);

    const getReply = async () => {
        if (!prompt.trim() || loading) return;

        setLoading(true);
        setErrorMsg("");
        setNewChat(false);

        const currentPrompt = prompt.trim();

        try {
            const response = await fetch(`${API_BASE_URL}/api/chat`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    message: currentPrompt,
                    threadId: currThreadId,
                    mode: answerMode
                })
            });
            const res = await response.json();

            if (!response.ok) {
                setErrorMsg(res.error || "Failed to get AI response");
            } else {
                setReply(res.reply);
            }
        } catch {
            setErrorMsg("Network error: unable to reach backend.");
        } finally {
            setLoading(false);
        }
    };

    // Append new chat to prevChats
    useEffect(() => {
        if (prompt && reply) {
            setPrevChats((prevChats) => [
                ...prevChats,
                { role: "user", content: prompt },
                { role: "assistant", content: reply }
            ]);
        }
        setPrompt("");
    }, [reply]);

    const handlePdfUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingPdf(true);
        setErrorMsg("");

        const formData = new FormData();
        formData.append("pdf", file);

        try {
            const response = await fetch(`${API_BASE_URL}/api/thread/${currThreadId}/upload-pdf`, {
                method: "POST",
                headers: getAuthHeaders(true),
                body: formData
            });
            const data = await response.json();

            if (!response.ok) {
                setErrorMsg(data.error || "Failed to upload PDF");
            } else {
                setActivePdfName(data.pdfName);
                setNewChat(false);
            }
        } catch {
            setErrorMsg("Failed to upload PDF. Check backend connection.");
        } finally {
            setUploadingPdf(false);
            e.target.value = "";
        }
    };

    const toggleVoiceInput = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setErrorMsg("Voice input is not supported in this browser. Try Chrome or Edge.");
            return;
        }

        if (isListening && recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = false;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => {
            setIsListening(false);
            setErrorMsg("Voice recognition error. Please check microphone permissions.");
        };
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        };

        recognitionRef.current = recognition;
        recognition.start();
    };

    return (
        <div className="chatWindow">
            <div className="navbar">
                <div className="navLeft">
                    <span className="brandTitle">SigmaGPT</span>
                    <div className="modeToggle">
                        <button
                            className={answerMode === "beginner" ? "activeMode" : ""}
                            onClick={() => setAnswerMode("beginner")}
                        >
                            Beginner
                        </button>
                        <button
                            className={answerMode === "technical" ? "activeMode" : ""}
                            onClick={() => setAnswerMode("technical")}
                        >
                            Technical
                        </button>
                    </div>
                </div>

                <div className="navRight">
                    <button className="navActionBtn" onClick={() => setIsQuizOpen(true)} title="Generate Quiz">
                        <i className="fa-solid fa-brain"></i> Quiz
                    </button>

                    <button className="navIconBtn" onClick={toggleTheme} title="Toggle Dark/Light Mode">
                        <i className={theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon"}></i>
                    </button>

                    <div className="userIconDiv" onClick={() => setIsOpen(!isOpen)}>
                        <span className="userIcon"><i className="fa-solid fa-user"></i></span>
                    </div>
                </div>
            </div>

            {isOpen && (
                <div className="dropDown">
                    <div className="dropDownUser">
                        <strong>{user?.name}</strong>
                        <span>{user?.email}</span>
                    </div>
                    <div className="dropDownItem" onClick={() => { toggleTheme(); setIsOpen(false); }}>
                        <i className={theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon"}></i>
                        {theme === "dark" ? "Light Mode" : "Dark Mode"}
                    </div>
                    <div className="dropDownItem" onClick={handleLogout}>
                        <i className="fa-solid fa-arrow-right-from-bracket"></i> Log out
                    </div>
                </div>
            )}

            {activePdfName && (
                <div className="pdfBanner">
                    <i className="fa-solid fa-file-pdf"></i>
                    <span>Active PDF: <strong>{activePdfName}</strong></span>
                </div>
            )}

            {errorMsg && (
                <div className="errorBanner">
                    <span>{errorMsg}</span>
                    <i className="fa-solid fa-xmark" onClick={() => setErrorMsg("")}></i>
                </div>
            )}

            <Chat />

            <ScaleLoader color={theme === "dark" ? "#fff" : "#339cff"} loading={loading} />

            <div className="chatInput">
                <div className="inputBox">
                    <input
                        type="file"
                        accept="application/pdf"
                        ref={fileInputRef}
                        style={{ display: "none" }}
                        onChange={handlePdfUpload}
                    />
                    <button
                        className="inputActionBtn"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingPdf}
                        title="Upload PDF for Q&A"
                    >
                        <i className={uploadingPdf ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-paperclip"}></i>
                    </button>

                    <input
                        placeholder="Ask anything (or upload a PDF)..."
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => (e.key === "Enter" ? getReply() : null)}
                    />

                    <button
                        className={`inputActionBtn ${isListening ? "listening" : ""}`}
                        onClick={toggleVoiceInput}
                        title="Voice Input"
                    >
                        <i className="fa-solid fa-microphone"></i>
                    </button>

                    <div id="submit" onClick={getReply} title="Send">
                        <i className="fa-solid fa-paper-plane"></i>
                    </div>
                </div>
                <p className="info">
                    SigmaGPT (Gemini) can make mistakes. Check important info.
                </p>
            </div>
        </div>
    );
}

export default ChatWindow;
