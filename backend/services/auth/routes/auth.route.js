import express from "express"
import {
  addCredits,
  deductCredits,
  forgotPassword,
  linkedinAuth,
  linkedinCallback,
  login,
  loginEmail,
  logout,
  resetPassword,
  signup,
  verifyOtp,
} from "../controllers/auth.controller.js"

const router = express.Router()

router.post("/login", login)
router.post("/signup", signup)
router.post("/login-email", loginEmail)
router.get("/logout", logout)
router.get("/linkedin", linkedinAuth)
router.get("/linkedin/callback", linkedinCallback)
router.post("/forgot-password", forgotPassword)
router.post("/verify-otp", verifyOtp)
router.post("/reset-password", resetPassword)
router.post("/user/deduct-credits", deductCredits)
router.post("/user/add-credits", addCredits)

export default router
