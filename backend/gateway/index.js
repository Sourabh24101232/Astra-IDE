import "dotenv/config"
import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import morgan from "morgan"
import http from "http"
import { createProxy, proxyWithHeader } from "./utils/proxyWithHeader.js"
import { createRateLimiter } from "./middleware/rateLimit.js"
import { protect } from "./middleware/protect.js"
import { getCurrentUser } from "./controllers/user.controller.js"

const port = process.env.PORT || 8000

const app = express()
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}))

app.use(cookieParser())
app.use(morgan("dev"))

const server = http.createServer(app)

const authLimiter = createRateLimiter({ windowSec: 60, maxRequests: 30, prefix: "rl:auth" })
const aiLimiter = createRateLimiter({ windowSec: 60, maxRequests: 15, prefix: "rl:ai" })

app.use("/api/auth", authLimiter, createProxy(process.env.AUTH_SERVICE || "http://localhost:8001", "auth"))
app.use("/api/project", protect, proxyWithHeader(process.env.PROJECT_SERVICE || "http://localhost:8002", "project"))
app.use("/api/file", protect, proxyWithHeader(process.env.FILE_SERVICE || "http://localhost:8003", "file"))
app.use("/api/ai", protect, aiLimiter, proxyWithHeader(process.env.AI_SERVICE || "http://localhost:8004", "ai"))
app.use("/api/terminal", protect, createProxy(process.env.TERMINAL_SERVICE || "http://localhost:8005", "terminal"))
app.use("/api/payment", protect, proxyWithHeader(process.env.PAYMENT_SERVICE || "http://localhost:8006", "payment"))
app.get("/api/me", protect, getCurrentUser)

app.get("/", (req, res) => {
  res.json({ message: "hello from gateway" })
})

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "gateway" })
})

server.listen(port, "0.0.0.0", () => {
  console.log(`gateway started at ${port}`)
})
