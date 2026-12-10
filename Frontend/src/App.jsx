import './App.css';
import Sidebar from "./Sidebar.jsx";
import ChatWindow from "./ChatWindow.jsx";
import AuthPage from "./AuthPage.jsx";
import QuizModal from "./QuizModal.jsx";
import { MyContext } from "./MyContext.jsx";
import { useState, useEffect } from 'react';
import { v1 as uuidv1 } from "uuid";

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("sigmagpt_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("sigmagpt_token") || null);
  const [theme, setTheme] = useState(() => localStorage.getItem("sigmagpt_theme") || "dark");
  const [answerMode, setAnswerMode] = useState("beginner");
  const [activePdfName, setActivePdfName] = useState("");
  const [isQuizOpen, setIsQuizOpen] = useState(false);

  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState(null);
  const [currThreadId, setCurrThreadId] = useState(uuidv1());
  const [prevChats, setPrevChats] = useState([]);
  const [newChat, setNewChat] = useState(true);
  const [allThreads, setAllThreads] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("sigmagpt_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleAuthSuccess = (loggedInUser, authToken) => {
    setUser(loggedInUser);
    setToken(authToken);
    setCurrThreadId(uuidv1());
    setPrevChats([]);
    setNewChat(true);
    setActivePdfName("");
  };

  const handleLogout = () => {
    localStorage.removeItem("sigmagpt_token");
    localStorage.removeItem("sigmagpt_user");
    setUser(null);
    setToken(null);
    setAllThreads([]);
    setPrevChats([]);
    setNewChat(true);
    setActivePdfName("");
  };

  const providerValues = {
    user,
    token,
    theme,
    toggleTheme,
    answerMode, setAnswerMode,
    activePdfName, setActivePdfName,
    isQuizOpen, setIsQuizOpen,
    handleLogout,
    prompt, setPrompt,
    reply, setReply,
    currThreadId, setCurrThreadId,
    newChat, setNewChat,
    prevChats, setPrevChats,
    allThreads, setAllThreads
  };

  if (!token || !user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className='app'>
      <MyContext.Provider value={providerValues}>
        <Sidebar />
        <ChatWindow />
        {isQuizOpen && <QuizModal onClose={() => setIsQuizOpen(false)} />}
      </MyContext.Provider>
    </div>
  );
}

export default App;
