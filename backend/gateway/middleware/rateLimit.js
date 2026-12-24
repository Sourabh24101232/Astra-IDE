import Redis from "ioredis"

let redisClient = null
let warnedOffline = false

const getRedisClient = () => {
  if (redisClient) return redisClient

  redisClient = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 1000,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  })

  redisClient.on("error", () => {
    if (!warnedOffline) {
      warnedOffline = true
      console.warn("rateLimit: redis unavailable, failing open")
    }
  })

  redisClient.on("ready", () => {
    warnedOffline = false
  })

  return redisClient
}

export const createRateLimiter = ({
  windowSec = 60,
  maxRequests = 30,
  prefix = "rl",
} = {}) => {
  return async (req, res, next) => {
    try {
      const client = getRedisClient()
      if (client.status === "wait") {
        await client.connect()
      }
      if (client.status !== "ready") {
        return next()
      }

      const identifier = req.user?._id || req.ip || "unknown"
      const key = `${prefix}:${identifier}`

      const count = await client.incr(key)
      if (count === 1) {
        await client.expire(key, windowSec)
      }

      if (count > maxRequests) {
        const ttl = await client.ttl(key)
        res.set("Retry-After", String(Math.max(ttl, 1)))
        return res.status(429).json({
          message: "Too many requests, please try again later",
        })
      }

      return next()
    } catch {
      return next()
    }
  }
}
