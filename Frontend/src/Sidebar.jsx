import "./Sidebar.css";
import { useContext, useEffect, useState } from "react";
import { MyContext } from "./MyContext.jsx";
import { API_BASE_URL, getAuthHeaders } from "./api.js";
import { v1 as uuidv1 } from "uuid";

function Sidebar() {
    const {
        allThreads, setAllThreads,
        currThreadId, setNewChat,
        setPrompt, setReply,
        setCurrThreadId, setPrevChats,
        prevChats, setActivePdfName
    } = useContext(MyContext);

    const [searchQuery, setSearchQuery] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editTitle, setEditTitle] = useState("");

    const getAllThreads = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/thread`, {
                headers: getAuthHeaders()
            });
            if (!response.ok) return;
            const res = await response.json();
            const filteredData = res.map((thread) => ({
                threadId: thread.threadId,
                title: thread.title,
                pdfName: thread.pdfName || ""
            }));
            setAllThreads(filteredData);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        getAllThreads();
    }, [currThreadId]);

    const createNewChat = () => {
        setNewChat(true);
        setPrompt("");
        setReply(null);
        setCurrThreadId(uuidv1());
        setPrevChats([]);
        setActivePdfName("");
    };

    const changeThread = async (newThreadId) => {
        setCurrThreadId(newThreadId);

        try {
            const response = await fetch(`${API_BASE_URL}/api/thread/${newThreadId}`, {
                headers: getAuthHeaders()
            });
            if (!response.ok) return;
            const res = await response.json();
            setPrevChats(res.messages || []);
            setActivePdfName(res.pdfName || "");
            setNewChat(false);
            setReply(null);
        } catch (err) {
            console.error(err);
        }
    };

    const deleteThread = async (threadId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/thread/${threadId}`, {
                method: "DELETE",
                headers: getAuthHeaders()
            });
            if (!response.ok) return;

            setAllThreads((prev) => prev.filter((thread) => thread.threadId !== threadId));
            if (threadId === currThreadId) {
                createNewChat();
            }
        } catch (err) {
            console.error(err);
        }
    };

    const startRename = (e, thread) => {
        e.stopPropagation();
        setEditingId(thread.threadId);
        setEditTitle(thread.title);
    };

    const saveRename = async (e, threadId) => {
        e.stopPropagation();
        if (!editTitle.trim()) {
            setEditingId(null);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/thread/${threadId}`, {
                method: "PATCH",
                headers: getAuthHeaders(),
                body: JSON.stringify({ title: editTitle.trim() })
            });
            if (response.ok) {
                setAllThreads((prev) =>
                    prev.map((t) => (t.threadId === threadId ? { ...t, title: editTitle.trim() } : t))
                );
            }
        } catch (err) {
            console.error(err);
        } finally {
            setEditingId(null);
        }
    };

    const exportCurrentChat = () => {
        if (!prevChats || prevChats.length === 0) return;

        const currentThread = allThreads.find((t) => t.threadId === currThreadId);
        const title = currentThread?.title || "SigmaGPT-Chat";
        const markdown = [
            `# ${title}`,
            `Exported on: ${new Date().toLocaleString()}`,
            "",
            ...prevChats.map((m) => `### ${m.role === "user" ? "You" : "SigmaGPT"}\n${m.content}\n`)
        ].join("\n");

        const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const filteredThreads = allThreads.filter((thread) =>
        thread.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <section className="sidebar">
            <button className="newChatBtn" onClick={createNewChat}>
                <img src="src/assets/blacklogo.png" alt="gpt logo" className="logo" />
                <span>New Chat <i className="fa-solid fa-pen-to-square"></i></span>
            </button>

            <div className="sidebarSearch">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input
                    type="text"
                    placeholder="Search chats..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <ul className="history">
                {filteredThreads.map((thread) => (
                    <li
                        key={thread.threadId}
                        onClick={() => changeThread(thread.threadId)}
                        className={thread.threadId === currThreadId ? "highlighted" : ""}
                    >
                        {editingId === thread.threadId ? (
                            <input
                                className="renameInput"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") saveRename(e, thread.threadId);
                                    if (e.key === "Escape") setEditingId(null);
                                }}
                                onBlur={(e) => saveRename(e, thread.threadId)}
                                autoFocus
                            />
                        ) : (
                            <span className="threadTitle">{thread.title}</span>
                        )}

                        <div className="threadActions">
                            <i
                                className="fa-solid fa-pen"
                                title="Rename"
                                onClick={(e) => startRename(e, thread)}
                            ></i>
                            <i
                                className="fa-solid fa-trash"
                                title="Delete"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    deleteThread(thread.threadId);
                                }}
                            ></i>
                        </div>
                    </li>
                ))}
            </ul>

            <div className="sidebarFooter">
                <button
                    className="exportBtn"
                    onClick={exportCurrentChat}
                    disabled={!prevChats || prevChats.length === 0}
                    title="Export current chat as Markdown"
                >
                    <i className="fa-solid fa-download"></i> Export Chat (.md)
                </button>
                <div className="sign">
                    <p>SigmaGPT &bull; Powered by Gemini</p>
                </div>
            </div>
        </section>
    );
}

export default Sidebar;
