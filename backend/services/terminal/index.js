import "dotenv/config"
import express from "express"
import http from "http"
import os from "os"
import path from "path"
import fs from "fs/promises"
import pty from "node-pty"
import { Server } from "socket.io"
import { connectDb } from "./config/db.js"
import redis from "../../shared/redis/redis.js"

const port = process.env.PORT || 8005
const fileServiceUrl = (process.env.FILE_SERVICE_URL || "http://localhost:8003").replace(/\/+$/, "")
const WORKSPACE_ROOT = path.join(os.tmpdir(), "astra-ide")
const SHELL = process.platform === "win32" ? "powershell.exe" : "bash"
const SAFE_PROJECT_ID = /^[a-zA-Z0-9_-]+$/

const SAFE_ENV_KEYS = [
  "PATH",
  "HOME",
  "LANG",
  "LC_ALL",
  "USER",
  "LOGNAME",
  "SHELL",
  ...(process.platform === "win32"
    ? [
        "SystemRoot",
        "WINDIR",
        "COMSPEC",
        "USERPROFILE",
        "APPDATA",
        "LOCALAPPDATA",
        "TEMP",
        "TMP",
        "PATHEXT",
        "NUMBER_OF_PROCESSORS",
        "PROCESSOR_ARCHITECTURE",
        "HOMEDRIVE",
        "HOMEPATH",
        "SystemDrive",
      ]
    : []),
]

const buildSafeEnv = () => {
  const env = {
    TERM: "xterm-256color",
    FORCE_COLOR: "1",
  }
  for (const key of SAFE_ENV_KEYS) {
    if (process.env[key] !== undefined) {
      env[key] = process.env[key]
    }
  }
  return env
}

const parseCookies = (cookieHeader = "") => {
  const cookies = {}
  if (!cookieHeader) return cookies
  for (const pair of cookieHeader.split(";")) {
    const idx = pair.indexOf("=")
    if (idx === -1) continue
    const key = pair.slice(0, idx).trim()
    const rawValue = pair.slice(idx + 1).trim()
    if (!key) continue
    try {
      cookies[key] = decodeURIComponent(rawValue)
    } catch {
      cookies[key] = rawValue
    }
  }
  return cookies
}

const app = express()
app.use(express.json())

app.get("/", (req, res) => {
  return res.json({
    success: true,
    service: "terminal",
  })
})

app.get("/health", (req, res) => {
  return res.json({
    success: true,
    service: "terminal",
  })
})

const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
})

io.use(async (socket, next) => {
  try {
    const cookies = parseCookies(socket.handshake.headers?.cookie || "")
    const sessionId = cookies.session
    if (!sessionId) {
      return next(new Error("Unauthorized"))
    }

    const raw = await redis.get(`session-${sessionId}`)
    if (!raw) {
      return next(new Error("Unauthorized"))
    }

    const sessionData = JSON.parse(raw)
    const userId = sessionData?.id || sessionData?._id || sessionData?.userId
    if (!userId) {
      return next(new Error("Unauthorized"))
    }

    socket.data.userId = String(userId)
    return next()
  } catch {
    return next(new Error("Unauthorized"))
  }
})

const sessions = new Map()

const send = (socket, data) => {
  if (!socket.connected) return
  socket.emit("terminal:data", String(data || ""))
}

const safeName = (name) => {
  if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\\")) {
    throw new Error(`Invalid file/folder name: ${name}`)
  }
  return name
}

const workspace = (projectId) => {
  const cleanId = String(projectId || "")
  if (!SAFE_PROJECT_ID.test(cleanId)) {
    throw new Error("Invalid project ID")
  }
  const resolved = path.resolve(WORKSPACE_ROOT, cleanId)
  if (!resolved.startsWith(path.resolve(WORKSPACE_ROOT) + path.sep)) {
    throw new Error("Invalid workspace path")
  }
  return resolved
}

const normaliseCols = (cols) => {
  const value = Number(cols)
  if (!Number.isFinite(value)) return 80
  return Math.max(20, Math.min(Math.floor(value), 500))
}

const normaliseRows = (rows) => {
  const value = Number(rows)
  if (!Number.isFinite(value)) return 30
  return Math.max(5, Math.min(Math.floor(value), 200))
}

const getTree = async (projectId, userId) => {
  const url = `${fileServiceUrl}/tree/${projectId}`
  const response = await fetch(url, {
    headers: {
      "x-user-id": String(userId),
    },
  })

  const text = await response.text()
  let data = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { message: text }
  }

  if (!response.ok) {
    throw new Error(data?.message || `File service returned ${response.status}`)
  }

  return Array.isArray(data) ? data : []
}

const writeNodes = async (nodes, directory) => {
  if (!Array.isArray(nodes)) return

  for (const node of nodes) {
    const name = safeName(node.name)
    const target = path.join(directory, name)
    if (node.type === "folder") {
      await fs.mkdir(target, { recursive: true })
      await writeNodes(node.children || [], target)
      continue
    }
    if (node.type === "file") {
      await fs.mkdir(path.dirname(target), { recursive: true })
      await fs.writeFile(target, node.content || "", "utf8")
    }
  }
}

const syncProject = async (projectId, userId) => {
  const root = workspace(projectId)
  const tree = await getTree(projectId, userId)
  await fs.mkdir(root, { recursive: true })

  if (tree.length === 1 && tree[0]?.type === "folder") {
    await writeNodes(tree[0].children || [], root)
  } else {
    await writeNodes(tree, root)
  }

  return { tree, root }
}

io.on("connection", (socket) => {
  const userId = socket.data.userId

  socket.on("terminal:init", async ({ projectId, cols = 80, rows = 30 } = {}) => {
    try {
      const cleanProjectId = String(projectId || "").trim()
      if (!cleanProjectId || !userId) {
        throw new Error("Project ID and authenticated session are required")
      }

      const existingSession = sessions.get(socket.id)
      if (existingSession) {
        try {
          existingSession.ptyProcess.kill()
        } catch {
          // ignore kill errors
        }
        sessions.delete(socket.id)
      }

      const safeCols = normaliseCols(cols)
      const safeRows = normaliseRows(rows)

      const { root } = await syncProject(cleanProjectId, userId)

      const ptyProcess = pty.spawn(SHELL, [], {
        name: "xterm-256color",
        cols: safeCols,
        rows: safeRows,
        cwd: root,
        env: buildSafeEnv(),
      })

      ptyProcess.onData((data) => {
        send(socket, data)
      })

      ptyProcess.onExit(({ exitCode }) => {
        send(socket, `\r\n\x1b[90m[shell exited: ${exitCode}]\x1b[0m\r\n`)
        const session = sessions.get(socket.id)
        if (session?.ptyProcess === ptyProcess) {
          sessions.delete(socket.id)
        }
      })

      sessions.set(socket.id, {
        projectId: cleanProjectId,
        userId,
        cwd: root,
        ptyProcess,
      })

      socket.emit("terminal:ready", { cols: safeCols, rows: safeRows })
    } catch (error) {
      send(socket, `\r\n\x1b[31m${error.message}\x1b[0m\r\n`)
    }
  })

  socket.on("terminal:write", (data) => {
    const session = sessions.get(socket.id)
    if (!session) return
    session.ptyProcess.write(String(data))
  })

  socket.on("terminal:resize", ({ cols, rows } = {}) => {
    const session = sessions.get(socket.id)
    if (!session) return
    const numCols = Number(cols)
    const numRows = Number(rows)
    if (!Number.isFinite(numCols) || !Number.isFinite(numRows)) return
    session.ptyProcess.resize(normaliseCols(numCols), normaliseRows(numRows))
  })

  socket.on("disconnect", () => {
    const session = sessions.get(socket.id)
    if (session) {
      try {
        session.ptyProcess.kill()
      } catch {
        // ignore kill errors
      }
      sessions.delete(socket.id)
    }
  })
})

server.listen(port, () => {
  connectDb()
  console.log(`terminal service started at ${port}`)
})
