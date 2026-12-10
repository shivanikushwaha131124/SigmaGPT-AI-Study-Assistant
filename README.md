# SigmaGPT — AI Chat & Study Assistant (MERN + Google Gemini)

SigmaGPT is a full-stack AI chat and study assistant built with the **MERN stack (MongoDB, Express, React, Node.js)** and **Google Gemini API (`gemini-2.5-flash`)**. It supports JWT authentication, multi-turn conversation memory, PDF upload & Q&A, Beginner/Technical answer modes, automatic MCQ quiz generation, voice input/output, dark/light themes, and chat search/rename/export—and is deployment-ready for **GitHub + Vercel + MongoDB Atlas**.

---

## 1. Features
1. **JWT Authentication (Login / Signup)**: Secure user registration and login using `bcryptjs` password hashing and `jsonwebtoken` (7-day tokens). All threads are scoped per user.
2. **Dark / Light Mode**: CSS-variable-driven theme switcher persisted in `localStorage`.
3. **Voice Input & Output**: Free browser-native **Web Speech API** (`SpeechRecognition` for voice-to-text input and `speechSynthesis` for reading AI replies aloud).
4. **PDF Upload with AI Q&A**: Upload PDFs (up to 10 MB) via `multer` + `pdf-parse`. Extracted text is stored on the thread and injected into Gemini's system instructions.
5. **Beginner & Technical Answer Modes**: Toggle between simplified, analogy-driven explanations (**Beginner**) and deep, production-grade explanations (**Technical**).
6. **Automatic Quiz Generation**: Generates 5 interactive multiple-choice questions (with answers & explanations) from the current chat, uploaded PDF, or a custom topic using Gemini JSON mode.
7. **Multi-Turn Conversation Memory**: Sends the last 12 messages of the active thread to Gemini so follow-up questions maintain context.
8. **Chat Search, Rename & Export**: Real-time sidebar search, inline thread renaming (`PATCH`), thread deletion (`DELETE`), and one-click Markdown (`.md`) export.

---

## 2. Technologies Used
- **Frontend**: React 19, Vite 7, React Context API, `react-markdown`, `rehype-highlight`, `react-spinners`, `uuid`, Web Speech API, CSS Variables.
- **Backend**: Node.js, Express 5, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `multer`, `pdf-parse`, `cors`, `dotenv`.
- **AI & Database**: Google Gemini API (`gemini-2.5-flash` via REST), MongoDB / MongoDB Atlas.
- **Deployment**: GitHub, Vercel (Serverless Backend + Static Frontend).

---

## 3. Architecture
```
[React + Vite Frontend (Vercel)]
        │  HTTPS + Authorization: Bearer <JWT>
        ▼
[Express 5 REST API (Vercel Serverless / Local Node)]
        ├── /api/auth/*   ──► MongoDB Atlas (User Collection)
        ├── /api/thread/* ──► MongoDB Atlas (Thread Collection + PDF Context)
        ├── /api/chat     ──► Google Gemini API (Multi-turn + Mode + PDF)
        └── /api/quiz     ──► Google Gemini API (JSON Quiz Generator)
```

---

## 4. Folder Structure
```
SigmaGPT-main/
├── Backend/
│   ├── middleware/
│   │   └── auth.js          # JWT verification middleware (protect)
│   ├── models/
│   │   ├── Thread.js        # Thread & Message schemas (with userId, pdfName, pdfContext)
│   │   └── User.js          # User schema (name, email, hashed password)
│   ├── routes/
│   │   ├── auth.js          # /api/auth/signup, /login, /me
│   │   └── chat.js          # /api/thread, /upload-pdf, /chat, /quiz
│   ├── utils/
│   │   └── gemini.js        # Google Gemini API integration (chat + quiz)
│   ├── .env.example         # Backend environment variable template
│   ├── package.json
│   ├── server.js            # Express app (local listen + Vercel export)
│   └── vercel.json          # Vercel serverless routing
├── Frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── api.js           # Centralized API_BASE_URL & auth headers
│   │   ├── App.jsx / .css   # Root state, theme, auth gate, Context provider
│   │   ├── AuthPage.jsx/.css# Login & Signup UI
│   │   ├── Chat.jsx / .css  # Message list, Markdown, typing effect, TTS
│   │   ├── ChatWindow.jsx/.css # Navbar, mode toggle, PDF upload, voice input
│   │   ├── MyContext.jsx    # React Context
│   │   ├── QuizModal.jsx/.css # Interactive MCQ Quiz modal
│   │   └── Sidebar.jsx/.css # Search, rename, delete, export chat
│   ├── .env.example         # Frontend environment variable template
│   ├── package.json
│   └── vercel.json          # SPA rewrite rules for Vercel
└── README.md
```

---

## 5. Database Schemas

### `User` (`Backend/models/User.js`)
- `name`: String (required, trimmed)
- `email`: String (required, unique, lowercase)
- `password`: String (required, minlength 6, bcrypt-hashed)
- `createdAt`: Date (default `Date.now`)

### `Thread` (`Backend/models/Thread.js`)
- `userId`: ObjectId (ref `User`, required, indexed)
- `threadId`: String (required, unique)
- `title`: String (default `"New Chat"`)
- `pdfName`: String (default `""`)
- `pdfContext`: String (default `""`, stores up to 12,000 extracted characters)
- `messages`: Array of `{ role: "user" | "assistant", content: String, timestamp: Date }`
- `createdAt`, `updatedAt`: Date

---

## 6. API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | No | Health check |
| `POST` | `/api/auth/signup` | No | Register a new user & return JWT |
| `POST` | `/api/auth/login` | No | Authenticate user & return JWT |
| `GET` | `/api/auth/me` | Yes | Get logged-in user profile |
| `GET` | `/api/thread` | Yes | List all threads for current user |
| `GET` | `/api/thread/:threadId` | Yes | Get messages & PDF metadata for a thread |
| `PATCH` | `/api/thread/:threadId` | Yes | Rename a thread |
| `DELETE` | `/api/thread/:threadId` | Yes | Delete a thread |
| `POST` | `/api/thread/:threadId/upload-pdf` | Yes | Upload & parse PDF for Q&A |
| `POST` | `/api/chat` | Yes | Send message (multi-turn + mode + PDF) |
| `POST` | `/api/quiz` | Yes | Generate 5-question MCQ quiz |

---

## 7. Application Workflow
1. User signs up or logs in on `AuthPage`; backend returns a JWT stored in `localStorage`.
2. `App.jsx` loads `Sidebar` and `ChatWindow`. `Sidebar` fetches user threads via `GET /api/thread`.
3. User can optionally upload a PDF (`POST /api/thread/:threadId/upload-pdf`), switch between **Beginner/Technical** modes, or use **Voice Input**.
4. Submitting a prompt calls `POST /api/chat`. Backend loads the last 12 messages + `pdfContext` + mode system prompt, calls Google Gemini, saves both messages to MongoDB, and returns the reply.
5. User can listen to replies via **Read Aloud**, generate a **Quiz** (`POST /api/quiz`), **Search/Rename/Export** chats, or toggle **Dark/Light** mode.

---

## 8. Local Setup & VS Code Terminal Commands

### Prerequisites
- Node.js (v18+)
- MongoDB (local or MongoDB Atlas)
- Google Gemini API Key (from Google AI Studio)

### Backend Setup
```bash
cd Backend
npm install
# Create .env from .env.example and fill in MONGODB_URI, GEMINI_API_KEY, JWT_SECRET
node server.js
```

### Frontend Setup (in a second terminal)
```bash
cd Frontend
npm install
# Optional: create .env with VITE_API_URL=http://localhost:8080
npm run dev
```

---

## 9. Environment Variables

### Backend (`Backend/.env`)
```env
PORT=8080
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/sigmagpt?retryWrites=true&w=majority
GEMINI_API_KEY=your_google_ai_studio_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
JWT_SECRET=your_super_secret_jwt_key_here
FRONTEND_URL=http://localhost:5173
```

### Frontend (`Frontend/.env`)
```env
VITE_API_URL=http://localhost:8080
```
*(Never place `GEMINI_API_KEY` or `JWT_SECRET` in Frontend `.env`.)*

---

## 10. Cloud Setup & Deployment (Google AI Studio, MongoDB Atlas, GitHub, Vercel)

1. **Google AI Studio API Key**:
   - Go to [Google AI Studio](https://aistudio.google.com/), sign in, click **Get API key** -> **Create API key**, and copy it as `GEMINI_API_KEY`.
2. **MongoDB Atlas**:
   - Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Under **Database Access**, create a user & password.
   - Under **Network Access**, allow `0.0.0.0/0` (required for Vercel serverless).
   - Copy the connection string into `MONGODB_URI`.
3. **GitHub Upload**:
   ```bash
   git init
   git add .
   git commit -m "Upgrade SigmaGPT with Gemini, Auth, PDF Q&A, Quiz, Voice"
   git branch -M main
   git remote add origin https://github.com/<your-username>/SigmaGPT.git
   git push -u origin main
   ```
4. **Vercel Deployment**:
   - **Backend**: Import the repo in Vercel, set **Root Directory** to `Backend`, add `MONGODB_URI`, `GEMINI_API_KEY`, `JWT_SECRET`, and `FRONTEND_URL` (update after frontend deploys). Deploy and copy the backend URL.
   - **Frontend**: Import the same repo in Vercel as a second project, set **Root Directory** to `Frontend`, add `VITE_API_URL=<your-backend-vercel-url>`, and deploy.
   - **Live Testing**: Open the Frontend Vercel URL, sign up, send a chat, upload a PDF, and generate a quiz.

---

## 11. Challenges, Limitations & Future Scope
- **Challenges**: Handling `pdf-parse` in ESM (`createRequire`), maintaining serverless MongoDB connection pooling on Vercel, and enforcing strict JSON output for quizzes.
- **Limitations**: Browser Web Speech API requires Chrome/Edge for best support; PDF context is capped at 12,000 characters to fit prompt limits.
- **Future Scope**: Vector embeddings (RAG) for large PDFs, real-time SSE streaming, and user-selectable Gemini models.

---

## 12. Interview Questions & Answers
1. **Why use JWT instead of server sessions?**
   - JWTs are stateless, scale effortlessly across serverless functions (like Vercel), and don't require server-side session storage.
2. **How does multi-turn conversation memory work?**
   - The backend retrieves the last 12 messages from MongoDB for the active `threadId` and sends them in the `contents` array to Gemini.
3. **How do you keep API keys secure?**
   - `GEMINI_API_KEY` and `JWT_SECRET` live only in Backend environment variables; the Frontend only communicates with our Express API.
4. **Why `multer.memoryStorage()` instead of disk storage?**
   - Vercel serverless functions have a read-only/ephemeral filesystem, so buffering the PDF in memory and parsing it directly with `pdf-parse` works reliably.
