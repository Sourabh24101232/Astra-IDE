import crypto from "crypto"
import bcrypt from "bcryptjs"
import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import { sendOtpEmail } from "../config/mailer.js"
import User from "../models/user.model.js"
import redis from "../../../shared/redis/redis.js"
import { generateOtp, hashOtp } from "../utils/otp.js"
import {
  clearSessionCookie,
  createSessionAndCookie,
  invalidateUserSession,
  sanitizeUser,
} from "../utils/session.js"

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

const isAuthorizedInternal = (req) => {
  const expected = process.env.INTERNAL_SERVICE_SECRET
  const provided = req.headers["x-internal-secret"]
  if (!expected || typeof provided !== "string") return false
  const a = Buffer.from(expected)
  const b = Buffer.from(provided)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

const syncUserSession = async (user) => {
  const sessionId = await redis.get(`user-session-${user._id}`)
  if (!sessionId) return
  await redis.set(
    `session-${sessionId}`,
    JSON.stringify(sanitizeUser(user)),
    "EX",
    SESSION_TTL_SECONDS
  )
}

const FIREBASE_PROVIDER_MAP = {
  "google.com": "google",
  "github.com": "github",
}

const PROVIDER_LABELS = {
  google: "Google",
  github: "GitHub",
  linkedin: "LinkedIn",
  local: "Email & Password",
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const login = async (req, res) => {
  try {
    if (!app) {
      return res.status(500).json({ message: "Firebase Admin is not configured" })
    }

    const { token } = req.body || {}
    if (!token) {
      return res.status(400).json({ message: "Token is required" })
    }

    const decoded = await getAuth(app).verifyIdToken(token)
    const provider = FIREBASE_PROVIDER_MAP[decoded.firebase?.sign_in_provider]
    if (!provider) {
      return res.status(400).json({ message: "Unsupported sign-in provider" })
    }

    const email = decoded.email?.trim().toLowerCase()
    if (!email) {
      return res.status(400).json({ message: "Email is required from OAuth provider" })
    }

    const name = decoded.name?.trim() || email.split("@")[0]

    let user = await User.findOne({
      $or: [{ firebaseUid: decoded.uid }, { email }],
    })

    if (!user) {
      user = await User.create({
        firebaseUid: decoded.uid,
        name,
        email,
        avatar: decoded.picture || "",
        authProviders: [provider],
      })
    } else {
      let modified = false

      if (!user.firebaseUid) {
        user.firebaseUid = decoded.uid
        modified = true
      }

      if (!user.authProviders.includes(provider)) {
        user.authProviders.push(provider)
        modified = true
      }

      if (!user.avatar && decoded.picture) {
        user.avatar = decoded.picture
        modified = true
      }

      if (modified) {
        await user.save()
      }
    }

    const safeUser = await createSessionAndCookie(res, user)
    return res.status(200).json(safeUser)
  } catch (error) {
    if (error?.code?.startsWith("auth/")) {
      return res.status(401).json({ message: "Invalid or expired Firebase token" })
    }
    return res.status(500).json({ message: `login error ${error}` })
  }
}

export const signup = async (req, res) => {
  try {
    const name = req.body?.name?.trim()
    const email = req.body?.email?.trim().toLowerCase()
    const password = req.body?.password

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" })
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address" })
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" })
    }

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" })
    }

    const hashedPassword = await bcrypt.hash(String(password), 10)

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      authProviders: ["local"],
    })

    const safeUser = await createSessionAndCookie(res, user)
    return res.status(201).json(safeUser)
  } catch (error) {
    return res.status(500).json({ message: `signup error ${error}` })
  }
}

export const loginEmail = async (req, res) => {
  try {
    const email = req.body?.email?.trim().toLowerCase()
    const password = req.body?.password

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" })
    }

    const user = await User.findOne({ email }).select("+password")
    if (!user) {
      return res.status(404).json({ message: "Email not registered" })
    }

    if (!user.password) {
      const providers = (user.authProviders || [])
        .map((p) => PROVIDER_LABELS[p] || p)
        .join(" or ")
      return res.status(400).json({
        message: `This email is registered with ${providers || "an OAuth provider"}. Please sign in with ${providers || "that provider"} or reset your password.`,
      })
    }

    const isMatch = await bcrypt.compare(String(password), user.password)
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid password" })
    }

    const safeUser = await createSessionAndCookie(res, user)
    return res.status(200).json(safeUser)
  } catch (error) {
    return res.status(500).json({ message: `loginEmail error ${error}` })
  }
}

export const logout = async (req, res) => {
  try {
    await clearSessionCookie(req, res)
    return res.status(200).json({ message: "Logout successfully" })
  } catch (error) {
    return res.status(500).json({ message: `logout error ${error}` })
  }
}

export const linkedinAuth = async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173"
  try {
    const clientId = process.env.LINKEDIN_CLIENT_ID
    const clientSecret = process.env.LINKEDIN_CLIENT_SECRET
    const redirectUri = process.env.LINKEDIN_REDIRECT_URI

    if (!clientId || !clientSecret || !redirectUri) {
      return res.redirect(`${frontendUrl}?auth_error=linkedin_not_configured`)
    }

    const state = crypto.randomBytes(24).toString("hex")
    await redis.set(`oauth:linkedin:${state}`, "1", "EX", 300)

    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      scope: "openid profile email",
    })

    return res.redirect(`https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`)
  } catch (error) {
    console.error("linkedinAuth error:", error)
    return res.redirect(`${frontendUrl}?auth_error=linkedin_failed`)
  }
}

export const linkedinCallback = async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173"
  try {
    const { code, state, error: oauthError } = req.query

    if (oauthError) {
      return res.redirect(`${frontendUrl}?auth_error=linkedin_cancelled`)
    }

    if (!code || !state) {
      return res.redirect(`${frontendUrl}?auth_error=invalid_state`)
    }

    const stateKey = `oauth:linkedin:${state}`
    const storedState = await redis.get(stateKey)
    if (!storedState) {
      return res.redirect(`${frontendUrl}?auth_error=invalid_state`)
    }
    await redis.del(stateKey)

    const tokenResponse = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: process.env.LINKEDIN_REDIRECT_URI,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET,
      }),
    })

    const tokenData = await tokenResponse.json()
    if (!tokenResponse.ok || !tokenData?.access_token) {
      return res.redirect(`${frontendUrl}?auth_error=linkedin_failed`)
    }

    const profileResponse = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    })

    const profile = await profileResponse.json()
    const email = profile?.email?.trim().toLowerCase()

    if (!profileResponse.ok || !profile?.sub || !email) {
      return res.redirect(`${frontendUrl}?auth_error=linkedin_failed`)
    }

    const name = profile.name?.trim() || email.split("@")[0]

    let user = await User.findOne({
      $or: [{ linkedinId: profile.sub }, { email }],
    })

    if (!user) {
      user = await User.create({
        linkedinId: profile.sub,
        name,
        email,
        avatar: profile.picture || "",
        authProviders: ["linkedin"],
      })
    } else {
      let modified = false

      if (!user.linkedinId) {
        user.linkedinId = profile.sub
        modified = true
      }

      if (!user.authProviders.includes("linkedin")) {
        user.authProviders.push("linkedin")
        modified = true
      }

      if (!user.avatar && profile.picture) {
        user.avatar = profile.picture
        modified = true
      }

      if (modified) {
        await user.save()
      }
    }

    await createSessionAndCookie(res, user)
    return res.redirect(frontendUrl)
  } catch (error) {
    console.error("linkedinCallback error:", error)
    return res.redirect(`${frontendUrl}?auth_error=linkedin_failed`)
  }
}

const OTP_TTL_SECONDS = 10 * 60
const OTP_COOLDOWN_SECONDS = 60
const OTP_MAX_ATTEMPTS = 5
const RESET_TOKEN_TTL_SECONDS = 10 * 60

export const forgotPassword = async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase()
  const otpKey = `otp:reset:${email}`
  const cooldownKey = `otp:cooldown:${email}`
  let keysSet = false

  try {
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address" })
    }

    const user = await User.findOne({ email })
    if (!user) {
      return res.status(404).json({ message: "Email not registered" })
    }

    const onCooldown = await redis.get(cooldownKey)
    if (onCooldown) {
      const ttl = await redis.ttl(cooldownKey)
      return res.status(429).json({
        message: `Please wait ${Math.max(ttl, 1)}s before requesting another OTP`,
      })
    }

    const otp = generateOtp()
    const otpHash = hashOtp(otp)

    await redis.set(otpKey, JSON.stringify({ otpHash, attempts: 0 }), "EX", OTP_TTL_SECONDS)
    await redis.set(cooldownKey, "1", "EX", OTP_COOLDOWN_SECONDS)
    keysSet = true

    await sendOtpEmail({ to: user.email, name: user.name, otp })

    return res.status(200).json({ message: "OTP sent to your email" })
  } catch (error) {
    if (keysSet) {
      await redis.del(otpKey, cooldownKey).catch(() => {})
    }
    return res.status(500).json({ message: `forgotPassword error ${error}` })
  }
}

export const verifyOtp = async (req, res) => {
  try {
    const email = req.body?.email?.trim().toLowerCase()
    const otp = String(req.body?.otp || "").trim()

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" })
    }

    const otpKey = `otp:reset:${email}`
    const raw = await redis.get(otpKey)
    if (!raw) {
      return res.status(400).json({ message: "OTP expired or not requested" })
    }

    const { otpHash, attempts = 0 } = JSON.parse(raw)
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await redis.del(otpKey)
      return res.status(429).json({
        message: "Too many invalid attempts. Please request a new OTP.",
      })
    }

    const submittedBuf = Buffer.from(hashOtp(otp), "hex")
    const storedBuf = Buffer.from(otpHash, "hex")
    const isMatch =
      submittedBuf.length === storedBuf.length &&
      crypto.timingSafeEqual(submittedBuf, storedBuf)

    if (!isMatch) {
      const remainingTtl = Math.max(await redis.ttl(otpKey), 1)
      await redis.set(
        otpKey,
        JSON.stringify({ otpHash, attempts: attempts + 1 }),
        "EX",
        remainingTtl
      )
      return res.status(400).json({ message: "Invalid OTP" })
    }

    await redis.del(otpKey)
    const resetToken = crypto.randomBytes(32).toString("hex")
    await redis.set(`reset-token:${resetToken}`, email, "EX", RESET_TOKEN_TTL_SECONDS)

    return res.status(200).json({ message: "OTP verified", resetToken })
  } catch (error) {
    return res.status(500).json({ message: `verifyOtp error ${error}` })
  }
}

export const resetPassword = async (req, res) => {
  try {
    const resetToken = req.body?.resetToken
    const newPassword = req.body?.newPassword

    if (!resetToken || !newPassword) {
      return res.status(400).json({ message: "Reset token and new password are required" })
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" })
    }

    const tokenKey = `reset-token:${resetToken}`
    const email = await redis.get(tokenKey)
    if (!email) {
      return res.status(400).json({ message: "Invalid or expired reset token" })
    }

    const user = await User.findOne({ email })
    if (!user) {
      await redis.del(tokenKey)
      return res.status(404).json({ message: "Email not registered" })
    }

    user.password = await bcrypt.hash(String(newPassword), 10)
    if (!user.authProviders.includes("local")) {
      user.authProviders.push("local")
    }
    await user.save()

    await redis.del(tokenKey)
    await invalidateUserSession(user._id)

    return res.status(200).json({ message: "Password reset successfully" })
  } catch (error) {
    return res.status(500).json({ message: `resetPassword error ${error}` })
  }
}

export const deductCredits = async (req, res) => {
  try {
    if (!isAuthorizedInternal(req)) {
      return res.status(403).json({ message: "forbidden" })
    }

    const { userId, amount } = req.body || {}
    const numericAmount = Number(amount)
    if (!userId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res
        .status(400)
        .json({ message: "userId and positive amount are required" })
    }

    const user = await User.findOneAndUpdate(
      { _id: userId, credits: { $gte: numericAmount } },
      { $inc: { credits: -numericAmount } },
      { returnDocument: "after" }
    )

    if (!user) {
      const exists = await User.exists({ _id: userId })
      if (!exists) {
        return res.status(404).json({ message: "user not found" })
      }
      return res.status(402).json({ message: "insufficient credits" })
    }

    await syncUserSession(user)
    return res.status(200).json({ credits: user.credits })
  } catch (error) {
    return res.status(500).json({ message: `deductCredits error ${error}` })
  }
}

export const addCredits = async (req, res) => {
  try {
    if (!isAuthorizedInternal(req)) {
      return res.status(403).json({ message: "forbidden" })
    }

    const { userId, credits, amount } = req.body || {}
    const numericCredits = Number(credits ?? amount)
    if (!userId || !Number.isFinite(numericCredits) || numericCredits <= 0) {
      return res
        .status(400)
        .json({ message: "userId and positive credits are required" })
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $inc: { credits: numericCredits } },
      { returnDocument: "after" }
    )

    if (!user) {
      return res.status(404).json({ message: "user not found" })
    }

    await syncUserSession(user)
    return res.status(200).json({ credits: user.credits })
  } catch (error) {
    return res.status(500).json({ message: `addCredits error ${error}` })
  }
}
