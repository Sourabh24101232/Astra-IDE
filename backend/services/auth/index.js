import "dotenv/config"
import express from "express"
import cookieParser from "cookie-parser"
import { connectDb } from "./config/db.js"
import router from "./routes/auth.route.js"

const port = process.env.PORT || 8001

const app = express()
app.use(express.json())
app.use(cookieParser())

app.use("/", router)

app.get("/", (req, res) => {
  res.json({ message: "hello from auth" })
})

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "auth" })
})

app.listen(port, () => {
  connectDb()
  console.log(`auth started at ${port}`)
})
