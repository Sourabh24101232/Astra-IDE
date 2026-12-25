import nodemailer from "nodemailer"
import { buildOtpEmailHtml } from "../utils/otp.js"

let transporter = null

const getTransporter = () => {
  if (transporter) return transporter

  const port = Number(process.env.SMTP_PORT) || 587
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  return transporter
}

export const sendOtpEmail = async ({ to, name, otp }) => {
  const mailer = getTransporter()
  return mailer.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: "Astra IDE — Your Password Reset OTP",
    html: buildOtpEmailHtml({ name, otp }),
  })
}
