import axios from "axios"

export const addCredits = async ({ userId, credits }) => {
  try {
    const authService = (process.env.AUTH_SERVICE || "http://localhost:8001").replace(
      /\/+$/,
      ""
    )
    const { data } = await axios.post(
      `${authService}/user/add-credits`,
      { userId, credits },
      {
        headers: {
          "x-internal-secret": process.env.INTERNAL_SERVICE_SECRET || "",
        },
      }
    )
    return data?.credits ?? null
  } catch (error) {
    console.log("addCredits error:", error?.response?.data || error.message)
    return null
  }
}
