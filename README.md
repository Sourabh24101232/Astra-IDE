# Astra IDE

**Astra IDE** is a full-stack, AI-powered cloud code editor built with a microservices backend, a Python multi-agent LangGraph AI engine, real-time Socket.IO terminal access, Monaco editing with diff previews, and Razorpay credit billing.

## Features

- **Multi-Provider & OTP Authentication:** Google & GitHub (Firebase Auth), LinkedIn (OAuth 2.0/OIDC with CSRF state), Email/Password (`bcryptjs`), and 3-step Forgot Password OTP verification (SHA-256 hashed 6-digit OTP in Redis + Nodemailer SMTP).
- **Project Management:** Create, browse, star, and delete coding projects with Redis caching and cascading file cleanup protected by `INTERNAL_SERVICE_SECRET`.
- **Cloud File Explorer & Monaco Editor:** Hierarchical file/folder management with tabbed Monaco editing, `Ctrl/Cmd + S` save shortcut, unsaved tab dot indicators, and auto language detection.
- **Live Preview:** Instant in-browser HTML/CSS/JS preview inside a sandboxed iframe with fullscreen toggle.
- **Multi-Agent AI Service (Python + FastAPI + LangGraph):**
  - Supervisor / Router (`qa` / `generate` / `debug`), read-only Planner, Coder (6 filesystem tools), and read-only Reviewer / Debugger with retry loop (`MAX_REVIEW_RETRIES`).
  - Real-time SSE streaming with agent phase badges (`agent_start`, `plan`, `review`, `tool_start`, file operations).
  - Persistent per-project chat history in MongoDB (`motor`) with clear-history support.
  - Clickable **View Diff** modal using Monaco `<DiffEditor />` for created and updated files.
  - Credit pre-check & reservation before starting the LLM run, with automatic refund on failure.
- **Integrated Terminal:** Real-time shell via Socket.IO, `node-pty`, and xterm.js with server-side Redis session auth and a stripped shell environment allowlist.
- **Credits & Payments:** Razorpay order creation, HMAC-SHA256 verification (`crypto.timingSafeEqual`), ownership checks, and Redis session credit syncing.
- **Responsive UI & Health Checks:** Adaptive desktop/mobile Dashboard drawer and 5-pane mobile IDE switcher (`Files`, `Editor`, `Preview`, `AI`, `Terminal`), plus standardized `/health` endpoints and aggregated `GET /api/health` on the gateway.

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Redux Toolkit, React Router DOM, Motion, Monaco Editor (`@monaco-editor/react`), xterm.js, Socket.IO Client, Axios, Firebase Web SDK, Lucide React
- **API Gateway & Node Services:** Node.js 22 (ESM), Express 5, `express-http-proxy`, `http-proxy` (WebSocket proxying), Socket.IO, `node-pty`, `bcryptjs`, `nodemailer`
- **AI Service:** Python 3.11, FastAPI, Uvicorn, LangGraph, LangChain Core & OpenAI (OpenRouter), Motor, Pydantic v2, HTTPX
- **Data & Caching:** MongoDB (Mongoose / Motor), Redis (`ioredis`)
- **Auth & Payments:** Firebase Admin SDK, LinkedIn OAuth 2.0/OIDC, Razorpay
- **Deployment:** Docker, Docker Compose, AWS

## Architecture Overview

```text
frontend (React + Vite + Tailwind CSS + Redux Toolkit + Monaco + xterm.js)
        │
        ▼
backend/gateway (Express + HTTP/WebSocket Proxy + Rate Limiter) :8000
   ├── /api/health     ──▶ aggregated probe (Redis + all 6 services)
   ├── /api/me         ──▶ gateway session lookup (Redis)
   ├── /api/auth       ──▶ services/auth     :8001  (Firebase Admin, OAuth, OTP, Credits)
   ├── /api/project    ──▶ services/project  :8002  (MongoDB, Redis caching)
   ├── /api/file       ──▶ services/file     :8003  (MongoDB, hierarchical file tree)
   ├── /api/ai         ──▶ services/ai       :8004  (Python FastAPI + Multi-Agent LangGraph, SSE)
   ├── /api/terminal   ──▶ services/terminal :8005  (Socket.IO + node-pty shell)
   ├── /socket.io (WS) ──▶ services/terminal :8005  (Redis-authenticated WS upgrade)
   └── /api/payment    ──▶ services/payment  :8006  (Razorpay orders & HMAC verification)
```

## Docker Compose Deployment (Backend)

1. Ensure each local gitignored `.env` file is populated (no secrets are baked into images):
   - `backend/gateway/.env`
   - `backend/services/auth/.env` *(plus `backend/services/auth/serviceAccountKey.json`, bind-mounted read-only)*
   - `backend/services/project/.env`
   - `backend/services/file/.env`
   - `backend/services/ai/.env`
   - `backend/services/terminal/.env`
   - `backend/services/payment/.env`
   - Ensure `INTERNAL_SERVICE_SECRET` matches across `gateway`, `auth`, `project`, `file`, `ai`, and `payment`.

2. Build and start the full backend stack:
   ```bash
   cd backend
   docker compose up --build -d
   ```

3. Verify stack health:
   ```bash
   curl http://localhost:8000/api/health
   ```
   Returns HTTP `200` with `"status": "ok"` when Redis and all 6 services are healthy, or HTTP `503` with `"status": "degraded"` identifying any unreachable dependency.

4. Stop the stack:
   ```bash
   docker compose down
   ```

## Production & AWS Deployment Notes

- Set `NODE_ENV=production` on `services/auth` so session cookies are marked `Secure` and `SameSite=None` over HTTPS.
- Set `FRONTEND_URL` on `backend/gateway` to your exact production frontend origin (CORS runs with `credentials: true`).
- On AWS:
  - Host the built `frontend/dist` bundle on **S3 + CloudFront** with HTTPS.
  - Deploy the backend containers on **ECS (Fargate)** or **EC2** behind an **Application Load Balancer (ALB)** with WebSocket support enabled (required for `/socket.io`) and proxy buffering disabled / idle timeouts increased for `/api/ai/chat` SSE streams.
  - Use **MongoDB Atlas** and **Amazon ElastiCache (Redis)** for managed persistence and sessions.
  - Store all `.env` secrets and `serviceAccountKey.json` in **AWS Secrets Manager / SSM Parameter Store** rather than committing or baking them into container images.
