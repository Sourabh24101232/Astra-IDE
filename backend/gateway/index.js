import "dotenv/config"
import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import morgan from "morgan"
import http from "http"
import httpProxy from "http-proxy"
import redis from "../shared/redis/redis.js"
import { createProxy, proxyWithHeader } from "./utils/proxyWithHeader.js"
import { createRateLimiter } from "./middleware/rateLimit.js"
import { protect } from "./middleware/protect.js"
import { getCurrentUser } from "./controllers/user.controller.js"

const port = process.env.PORT || 8000
const authServiceUrl = (process.env.AUTH_SERVICE || "http://localhost:8001").replace(/\/+$/, "")
const projectServiceUrl = (process.env.PROJECT_SERVICE || "http://localhost:8002").replace(/\/+$/, "")
const fileServiceUrl = (process.env.FILE_SERVICE || "http://localhost:8003").replace(/\/+$/, "")
const aiServiceUrl = (process.env.AI_SERVICE || "http://localhost:8004").replace(/\/+$/, "")
const terminalServiceUrl = (process.env.TERMINAL_SERVICE || "http://localhost:8005").replace(/\/+$/, "")
const paymentServiceUrl = (process.env.PAYMENT_SERVICE || "http://localhost:8006").replace(/\/+$/, "")

const HEALTH_TARGETS = [
  ["auth", authServiceUrl],
  ["project", projectServiceUrl],
  ["file", fileServiceUrl],
  ["ai", aiServiceUrl],
  ["terminal", terminalServiceUrl],
  ["payment", paymentServiceUrl],
]

const probeServiceHealth = async (url) => {
  try {
    const response = await fetch(`${url}/health`, {
      signal: AbortSignal.timeout(2500),
    })
    return { ok: response.ok, status: response.status }
  } catch (error) {
    return { ok: false, error: error?.message || "unreachable" }
  }
}

const probeRedisHealth = async () => {
  try {
    const pong = await Promise.race([
      redis.ping(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 2500)
      ),
    ])
    return { ok: pong === "PONG" }
  } catch (error) {
    return { ok: false, error: error?.message || "unreachable" }
  }
}

const parseSessionCookie = (cookieHeader = "") => {
  if (!cookieHeader) return null
  for (const pair of cookieHeader.split(";")) {
    const idx = pair.indexOf("=")
    if (idx === -1) continue
    const key = pair.slice(0, idx).trim()
    if (key !== "session") continue
    const rawValue = pair.slice(idx + 1).trim()
    try {
      return decodeURIComponent(rawValue)
    } catch {
      return rawValue
    }
  }
  return null
}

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

app.use("/api/auth", authLimiter, createProxy(authServiceUrl, "auth"))
app.use("/api/project", protect, proxyWithHeader(projectServiceUrl, "project"))
app.use("/api/file", protect, proxyWithHeader(fileServiceUrl, "file"))
app.use("/api/ai", protect, aiLimiter, proxyWithHeader(aiServiceUrl, "ai"))
app.use("/api/terminal", protect, createProxy(terminalServiceUrl, "terminal"))
app.use("/api/payment", protect, proxyWithHeader(paymentServiceUrl, "payment"))
app.get("/api/me", protect, getCurrentUser)

app.get("/api/health", async (req, res) => {
  const [redisResult, ...serviceResults] = await Promise.all([
    probeRedisHealth(),
    ...HEALTH_TARGETS.map(([, url]) => probeServiceHealth(url)),
  ])

  const services = { redis: redisResult }
  HEALTH_TARGETS.forEach(([name], idx) => {
    services[name] = serviceResults[idx]
  })

  const allHealthy = Object.values(services).every((entry) => entry.ok)
  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? "ok" : "degraded",
    service: "gateway",
    timestamp: new Date().toISOString(),
    services,
  })
})

const socketProxy = httpProxy.createProxyServer({
  target: terminalServiceUrl,
  ws: true,
  changeOrigin: true,
})

socketProxy.on("error", (err, req, resOrSocket) => {
  if (resOrSocket && typeof resOrSocket.writeHead === "function") {
    if (!resOrSocket.headersSent) {
      resOrSocket.writeHead(502, { "Content-Type": "application/json" })
    }
    if (!resOrSocket.writableEnded) {
      resOrSocket.end(JSON.stringify({ message: "terminal service unavailable" }))
    }
    return
  }
  if (resOrSocket && typeof resOrSocket.destroy === "function") {
    resOrSocket.destroy()
  }
})

app.use("/socket.io", protect, (req, res) => {
  req.url = req.originalUrl
  socketProxy.web(req, res, { target: terminalServiceUrl })
})

app.get("/", (req, res) => {
  res.json({ message: "hello from gateway" })
})

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "gateway" })
})

server.on("upgrade", async (req, socket, head) => {
  if (!req.url?.startsWith("/socket.io")) return
  try {
    const sessionId = parseSessionCookie(req.headers.cookie)
    const sessionData = sessionId ? await redis.get(`session-${sessionId}`) : null
    if (!sessionData) {
      socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n")
      socket.destroy()
      return
    }
    socketProxy.ws(req, socket, head, { target: terminalServiceUrl })
  } catch {
    socket.write("HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n")
    socket.destroy()
  }
})

server.listen(port, "0.0.0.0", () => {
  console.log(`gateway started at ${port}`)
})
