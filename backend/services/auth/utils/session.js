import crypto from "crypto"
import redis from "../../../shared/redis/redis.js"

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production"
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "strict",
    maxAge: SESSION_TTL_SECONDS * 1000,
  }
}

export const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar || "",
  credits: user.credits ?? 100,
  authProviders: Array.isArray(user.authProviders) ? user.authProviders : [],
})

export const createSessionAndCookie = async (res, user) => {
  const safeUser = sanitizeUser(user)
  const sessionId = crypto.randomUUID()

  await redis.set(`user-session-${safeUser._id}`, sessionId, "EX", SESSION_TTL_SECONDS)
  await redis.set(`session-${sessionId}`, JSON.stringify(safeUser), "EX", SESSION_TTL_SECONDS)

  res.cookie("session", sessionId, getCookieOptions())
  return safeUser
}

export const clearSessionCookie = async (req, res) => {
  const sessionId = req.cookies?.session
  if (sessionId) {
    const raw = await redis.get(`session-${sessionId}`)
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        if (parsed?._id) {
          await redis.del(`user-session-${parsed._id}`)
        }
      } catch {
        // ignore malformed cached session
      }
    }
    await redis.del(`session-${sessionId}`)
  }

  const { maxAge, ...clearOptions } = getCookieOptions()
  res.clearCookie("session", clearOptions)
}

export const invalidateUserSession = async (userId) => {
  const sessionId = await redis.get(`user-session-${userId}`)
  if (sessionId) {
    await redis.del(`session-${sessionId}`)
  }
  await redis.del(`user-session-${userId}`)
}
