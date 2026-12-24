export const protect = async (req, res, next) => {
  try {
    const sessionId = req.cookies?.session
    if (!sessionId) {
      return res.status(401).json({ message: "unauthorized" })
    }

    // Redis session lookup will be wired in Step 22 (fail-closed until then)
    return res.status(401).json({ message: "session not found" })
  } catch (error) {
    return res.status(500).json({ message: `protect middleware error ${error}` })
  }
}
