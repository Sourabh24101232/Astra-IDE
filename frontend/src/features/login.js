import { api } from "../utils/axios"

const extractError = (err) => ({
  data: null,
  error: err?.response?.data?.message || "Network error. Please try again.",
  status: err?.response?.status || 0,
})

export const login = async (token) => {
  try {
    const { data, status } = await api.post("/api/auth/login", { token })
    return { data, error: null, status }
  } catch (err) {
    return extractError(err)
  }
}

export const signupWithEmail = async ({ name, email, password }) => {
  try {
    const { data, status } = await api.post("/api/auth/signup", {
      name,
      email,
      password,
    })
    return { data, error: null, status }
  } catch (err) {
    return extractError(err)
  }
}

export const loginWithEmail = async ({ email, password }) => {
  try {
    const { data, status } = await api.post("/api/auth/login-email", {
      email,
      password,
    })
    return { data, error: null, status }
  } catch (err) {
    return extractError(err)
  }
}

export const startLinkedinLogin = () => {
  window.location.href = `${import.meta.env.VITE_SERVER_URL}/api/auth/linkedin`
}

export const forgotPassword = async (email) => {
  try {
    const { data, status } = await api.post("/api/auth/forgot-password", {
      email,
    })
    return { data, error: null, status }
  } catch (err) {
    return extractError(err)
  }
}

export const verifyOtp = async ({ email, otp }) => {
  try {
    const { data, status } = await api.post("/api/auth/verify-otp", {
      email,
      otp,
    })
    return { data, error: null, status }
  } catch (err) {
    return extractError(err)
  }
}

export const resetPassword = async ({ resetToken, newPassword }) => {
  try {
    const { data, status } = await api.post("/api/auth/reset-password", {
      resetToken,
      newPassword,
    })
    return { data, error: null, status }
  } catch (err) {
    return extractError(err)
  }
}
