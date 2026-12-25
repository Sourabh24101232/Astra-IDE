import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import { createSessionAndCookie } from "../utils/session.js"

const FIREBASE_PROVIDER_MAP = {
  "google.com": "google",
  "github.com": "github",
}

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
