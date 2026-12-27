import "dotenv/config"
import express from "express"
import { connectDb } from "./config/db.js"
import router from "./routes/file.route.js"

const port = process.env.PORT || 8003

const app = express()
app.use(express.json())

// Register /health before router so /:id does not capture it
app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "file" })
})

app.use("/", router)

app.get("/", (req, res) => {
  res.json({ message: "hello from file service" })
})

app.listen(port, () => {
  connectDb()
  console.log(`file service started at ${port}`)
})
