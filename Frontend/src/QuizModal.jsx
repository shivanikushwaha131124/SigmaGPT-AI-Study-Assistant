import { useState, useContext } from "react";
import { MyContext } from "./MyContext.jsx";
import { API_BASE_URL, getAuthHeaders } from "./api.js";
import "./QuizModal.css";

function QuizModal({ onClose }) {
    const { currThreadId } = useContext(MyContext);
    const [topic, setTopic] = useState("");
    const [questions, setQuestions] = useState([]);
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const generateQuiz = async () => {
        setLoading(true);
        setError("");
        setSubmitted(false);
        setSelectedAnswers({});

        try {
            const response = await fetch(`${API_BASE_URL}/api/quiz`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    threadId: currThreadId,
                    topic: topic.trim(),
                    numQuestions: 5
                })
            });
            const data = await response.json();

            if (!response.ok) {
                setError(data.error || "Failed to generate quiz");
            } else {
                setQuestions(data.questions || []);
            }
        } catch {
            setError("Unable to generate quiz. Check your connection.");
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (qIdx, option) => {
        if (submitted) return;
        setSelectedAnswers((prev) => ({ ...prev, [qIdx]: option }));
    };

    const score = questions.reduce((acc, q, idx) => {
        return acc + (selectedAnswers[idx] === q.correctAnswer ? 1 : 0);
    }, 0);

    return (
        <div className="quizOverlay" onClick={onClose}>
            <div className="quizModal" onClick={(e) => e.stopPropagation()}>
                <div className="quizHeader">
                    <h2>Automatic Quiz Generator</h2>
                    <button className="quizCloseBtn" onClick={onClose}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div className="quizControls">
                    <input
                        type="text"
                        placeholder="Optional topic (leave empty to use current chat / PDF)"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                    />
                    <button onClick={generateQuiz} disabled={loading}>
                        {loading ? "Generating..." : "Generate 5-Q Quiz"}
                    </button>
                </div>

                {error && <div className="quizError">{error}</div>}

                <div className="quizBody">
                    {questions.length === 0 && !loading && !error && (
                        <p className="quizHint">
                            Click &quot;Generate 5-Q Quiz&quot; to test your knowledge from this conversation, uploaded PDF, or a custom topic.
                        </p>
                    )}

                    {questions.map((q, qIdx) => (
                        <div key={qIdx} className="quizQuestionCard">
                            <p className="quizQuestionText">
                                {qIdx + 1}. {q.question}
                            </p>
                            <div className="quizOptions">
                                {q.options.map((opt, oIdx) => {
                                    const isSelected = selectedAnswers[qIdx] === opt;
                                    const isCorrect = opt === q.correctAnswer;
                                    let optClass = "quizOption";
                                    if (submitted) {
                                        if (isCorrect) optClass += " correct";
                                        else if (isSelected && !isCorrect) optClass += " wrong";
                                    } else if (isSelected) {
                                        optClass += " selected";
                                    }

                                    return (
                                        <button
                                            key={oIdx}
                                            className={optClass}
                                            onClick={() => handleSelect(qIdx, opt)}
                                        >
                                            {opt}
                                        </button>
                                    );
                                })}
                            </div>
                            {submitted && q.explanation && (
                                <p className="quizExplanation">
                                    <strong>Explanation:</strong> {q.explanation}
                                </p>
                            )}
                        </div>
                    ))}
                </div>

                {questions.length > 0 && (
                    <div className="quizFooter">
                        {!submitted ? (
                            <button className="quizSubmitBtn" onClick={() => setSubmitted(true)}>
                                Submit Answers
                            </button>
                        ) : (
                            <div className="quizScore">
                                Score: {score} / {questions.length}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default QuizModal;
