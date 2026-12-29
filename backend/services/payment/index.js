import "dotenv/config"
import express from "express"
import { connectDb } from "./config/db.js"
import router from "./routes/payment.route.js"

const port = process.env.PORT || 8006
const app = express()
app.use(express.json())

app.get("/", (req, res) => {
  res.json({ message: "hello from payment service" })
})

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, service: "payment" })
})

app.use("/", router)

app.listen(port, () => {
  connectDb()
  console.log(`payment service started at ${port}`)
})
