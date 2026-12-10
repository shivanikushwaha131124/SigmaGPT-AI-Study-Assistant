import "./Chat.css";
import { useContext, useState, useEffect, useRef } from "react";
import { MyContext } from "./MyContext";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

function Chat() {
    const { newChat, prevChats, reply } = useContext(MyContext);
    const [latestReply, setLatestReply] = useState(null);
    const [speakingIdx, setSpeakingIdx] = useState(null);
    const bottomRef = useRef(null);

    useEffect(() => {
        if (reply === null) {
            setLatestReply(null);
            return;
        }

        if (!prevChats?.length) return;

        const content = reply.split(" ");
        let idx = 0;
        const interval = setInterval(() => {
            setLatestReply(content.slice(0, idx + 1).join(" "));
            idx++;
            if (idx >= content.length) clearInterval(interval);
        }, 30);

        return () => clearInterval(interval);
    }, [prevChats, reply]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [prevChats, latestReply]);

    const handleSpeak = (text, idx) => {
        if (!("speechSynthesis" in window)) return;

        if (speakingIdx === idx) {
            window.speechSynthesis.cancel();
            setSpeakingIdx(null);
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => setSpeakingIdx(null);
        utterance.onerror = () => setSpeakingIdx(null);
        setSpeakingIdx(idx);
        window.speechSynthesis.speak(utterance);
    };

    const renderAssistantMessage = (content, idx) => (
        <div className="gptDiv" key={idx}>
            <div className="gptContent">
                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{content}</ReactMarkdown>
            </div>
            <button
                className="speakBtn"
                onClick={() => handleSpeak(content, idx)}
                title={speakingIdx === idx ? "Stop speaking" : "Read aloud"}
            >
                <i className={speakingIdx === idx ? "fa-solid fa-stop" : "fa-solid fa-volume-high"}></i>
            </button>
        </div>
    );

    return (
        <>
            {newChat && <h1 className="newChatHeading">Start a New Chat!</h1>}
            <div className="chats">
                {prevChats?.slice(0, -1).map((chat, idx) =>
                    chat.role === "user" ? (
                        <div className="userDiv" key={idx}>
                            <p className="userMessage">{chat.content}</p>
                        </div>
                    ) : (
                        renderAssistantMessage(chat.content, idx)
                    )
                )}

                {prevChats.length > 0 && (
                    prevChats[prevChats.length - 1].role === "user" ? (
                        <div className="userDiv" key="last-user">
                            <p className="userMessage">{prevChats[prevChats.length - 1].content}</p>
                        </div>
                    ) : (
                        renderAssistantMessage(
                            latestReply === null ? prevChats[prevChats.length - 1].content : latestReply,
                            prevChats.length - 1
                        )
                    )
                )}
                <div ref={bottomRef} />
            </div>
        </>
    );
}

export default Chat;
