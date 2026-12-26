import "dotenv/config"
import express from "express"
import { connectDb } from "./config/db.js"
import router from "./routes/project.route.js"

const port = process.env.PORT || 8002

const app = express()
app.use(express.json())

// Register /health before router so /:id does not capture it
app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "project" })
})

app.use("/", router)

app.get("/", (req, res) => {
  res.json({ message: "hello from project service" })
})

app.listen(port, () => {
  connectDb()
  console.log(`project service started at ${port}`)
})
