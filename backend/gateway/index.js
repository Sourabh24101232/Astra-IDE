import express from "express"
import dotenv from "dotenv"
dotenv.config()
import cors from "cors"
import cookieParser from "cookie-parser"
import morgan from "morgan"
import http from "http"

const port = process.env.PORT || 8000

const app = express()
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}))

app.use(cookieParser())
app.use(morgan("dev"))

const server = http.createServer(app)

app.get("/", (req, res) => {
  res.json({ message: "hello from gateway" })
})

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "gateway" })
})

server.listen(port, "0.0.0.0", () => {
  console.log(`gateway started at ${port}`)
})
