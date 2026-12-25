import bcrypt from "bcryptjs"
import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import { clearSessionCookie, createSessionAndCookie } from "../utils/session.js"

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
