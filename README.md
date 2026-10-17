# InterviewIQ 🎯

> **Master Job Interviews with Intelligent AI Practice**

InterviewIQ is an end-to-end AI-powered interview preparation platform. It simulates real technical and behavioral interviews, analyzes your spoken and written answers using Google Gemini AI, and provides real-time scores, detailed feedback, and performance analytics.

---

## ✨ Features

- 🤖 **AI-Driven Question Generation**: Dynamic role-based technical and behavioral questions tailored to your experience level.
- 🎙️ **Speech & Text Practice**: Built-in speech recognition for natural voice responses or typed answers.
- 📊 **Instant Multi-Factor Evaluation**: AI evaluation across technical accuracy, communication clarity, problem-solving depth, and confidence.
- 📈 **Analytics & Performance Tracking**: Track trends across interview attempts, identify strengths, and get actionable recommendations.
- 🎨 **Modern Sleek Interface**: Polished, responsive UI with dark mode support.

---

## 🛠️ Tech Stack

### Client
- **Framework**: React 18 + Vite + TypeScript
- **Styling**: Vanilla CSS / Custom Design System
- **State & Routing**: React Router v6, Context API

### Server
- **Runtime**: Node.js & Express.js
- **Database**: PostgreSQL (Sequelize ORM)
- **AI Integration**: Google Gemini API (`@google/genai`)
- **Authentication**: JWT & bcrypt

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL installed and running
- Google Gemini API Key

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/vikas0s/InterviewIQ.git
cd InterviewIQ

# Install root dependencies
npm install

# Install server & client dependencies
cd server && npm install
cd ../client && npm install
cd ..
```

### 3. Environment Configuration
Create a `.env` file in the `server` directory (refer to `server/.env.example`):
```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ai_interview_db
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Running Locally
Run both client and server concurrently from the root directory:
```bash
npm run dev
```
- Client runs at: `http://localhost:5173`
- Server API runs at: `http://localhost:5000`

---

## 📄 License
MIT
