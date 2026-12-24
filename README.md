# Astra IDE

**Astra IDE** is a full-stack, AI-powered cloud code editor currently in early development. The goal is to build a browser-based workspace with a microservices backend where developers can manage projects, edit code, preview web apps live, run commands in an integrated terminal, and build faster with an AI coding agent.

> **Status:** Initial setup — actively being built.

## Planned Features

- **Authentication & Sessions:** Google sign-in via Firebase Auth with Redis-backed HTTP-only cookie sessions.
- **Project Management:** Create, browse, star, and delete coding projects with Redis caching.
- **Cloud File Explorer & Editor:** Hierarchical file/folder management with tabbed code editing powered by Monaco Editor.
- **Live Preview:** Instant in-browser HTML/CSS/JS preview inside a sandboxed iframe.
- **AI Coding Agent:** LangGraph-powered coding assistant using OpenRouter with real-time SSE streaming and automated file/folder tool execution.
- **Integrated Terminal:** Real-time interactive shell powered by Socket.IO, `node-pty`, and xterm.js.
- **Credits & Payments:** AI credit tracking with Razorpay checkout and payment verification.
- **Responsive UI:** Adaptive workspace designed for both desktop and mobile screens.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS v4, Redux Toolkit, React Router DOM, Motion, Monaco Editor, xterm.js, Socket.IO Client, Axios, Firebase Web SDK, Lucide React, React Icons
- **Backend & Gateway:** Node.js (ESM), Express, `express-http-proxy`, `http-proxy` (WebSocket proxying), Socket.IO, `node-pty`
- **Database & Caching:** MongoDB (Mongoose), Redis (`ioredis`)
- **AI & Agents:** LangChain Core, LangGraph, OpenRouter (`deepseek/deepseek-chat`), Zod
- **Auth & Payments:** Firebase Admin SDK, Razorpay
- **Deployment:** Docker, Docker Compose, AWS

## Architecture Overview

```text
frontend (React + Vite + Tailwind CSS + Redux Toolkit + Monaco + xterm.js)
        │
        ▼
backend/gateway (Express + HTTP/WebSocket Proxy) :8000
   ├── /api/auth       ──▶ services/auth     :8001  (Firebase Admin, MongoDB, Redis sessions, Credits)
   ├── /api/project    ──▶ services/project  :8002  (MongoDB, Redis caching)
   ├── /api/file       ──▶ services/file     :8003  (MongoDB, hierarchical file tree)
   ├── /api/ai         ──▶ services/ai       :8004  (LangGraph + OpenRouter, SSE streaming)
   ├── /api/terminal   ──▶ services/terminal :8005  (Socket.IO + node-pty shell)
   ├── /socket.io (WS) ──▶ services/terminal :8005
   ├── /api/payment    ──▶ services/payment  :8006  (Razorpay orders & HMAC verification)
   └── /api/me         ──▶ gateway session lookup (Redis)
```

Each backend service runs independently behind the API gateway, which handles CORS, cookie-based session verification against Redis, `x-user-id` header forwarding, and WebSocket upgrades for the terminal service.
