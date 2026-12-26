import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { signInWithPopup } from "firebase/auth"
import { Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react"
import { FcGoogle } from "react-icons/fc"
import { FaGithub, FaLinkedin } from "react-icons/fa6"
import { auth, githubProvider, googleProvider } from "../../../firebase"
import {
  login,
  loginWithEmail,
  signupWithEmail,
  startLinkedinLogin,
} from "../../features/login"
import ForgotPasswordForm from "./ForgotPasswordForm"

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: "", color: "bg-white/10" }
  let score = 0
  if (pwd.length >= 6) score += 1
  if (pwd.length >= 10) score += 1
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1
  if (/\d/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500" }
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" }
  if (score === 3) return { score: 3, label: "Good", color: "bg-sky-500" }
  return { score: 4, label: "Strong", color: "bg-emerald-500" }
}

const mapFirebaseError = (err) => {
  const code = err?.code || ""
  if (code === "auth/popup-closed-by-user") {
    return "Sign-in popup was closed before finishing."
  }
  if (code === "auth/account-exists-with-different-credential") {
    return "An account already exists with this email using a different sign-in provider."
  }
  if (code === "auth/network-request-failed") {
    return "Network error while contacting Firebase. Please try again."
  }
  return "OAuth sign-in failed. Please check your Firebase configuration and try again."
}

function AuthCard({ onAuthSuccess, initialError = "" }) {
  const [mode, setMode] = useState("login")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState("")
  const [error, setError] = useState(initialError)
  const [errorStatus, setErrorStatus] = useState(0)

  const strength = getPasswordStrength(password)
  const isBusy = loading || Boolean(oauthLoading)

  const clearErrors = () => {
    setError("")
    setErrorStatus(0)
  }

  const switchMode = (nextMode, prefillEmail) => {
    clearErrors()
    if (typeof prefillEmail === "string") {
      setEmail(prefillEmail)
    }
    setPassword("")
    setConfirmPassword("")
    setMode(nextMode)
  }

  const handleFirebaseOAuth = async (providerKey, provider) => {
    clearErrors()
    setOauthLoading(providerKey)
    try {
      const result = await signInWithPopup(auth, provider)
      const token = await result.user.getIdToken()
      const res = await login(token)
      if (res.error) {
        setError(res.error)
        setErrorStatus(res.status)
        return
      }
      onAuthSuccess?.(res.data)
    } catch (err) {
      setError(mapFirebaseError(err))
    } finally {
      setOauthLoading("")
    }
  }

  const handleLinkedin = () => {
    clearErrors()
    setOauthLoading("linkedin")
    startLinkedinLogin()
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    clearErrors()

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setError("Please enter your email and password")
      return
    }

    setLoading(true)
    const res = await loginWithEmail({ email: trimmedEmail, password })
    setLoading(false)

    if (res.error) {
      setError(res.error)
      setErrorStatus(res.status)
      return
    }

    onAuthSuccess?.(res.data)
  }

  const handleSignupSubmit = async (e) => {
    e.preventDefault()
    clearErrors()

    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()

    if (!trimmedName || !trimmedEmail || !password) {
      setError("All fields are required")
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    const res = await signupWithEmail({
      name: trimmedName,
      email: trimmedEmail,
      password,
    })
    setLoading(false)

    if (res.error) {
      setError(res.error)
      setErrorStatus(res.status)
      return
    }

    onAuthSuccess?.(res.data)
  }

  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-white/[0.08] bg-[#111114]/90 p-6 shadow-2xl shadow-black/50 backdrop-blur-2xl sm:p-8">
      <AnimatePresence mode="wait">
        {mode === "forgot" ? (
          <motion.div
            key="view-forgot"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <ForgotPasswordForm
              initialEmail={email}
              onBackToLogin={() => switchMode("login")}
              onSwitchToSignup={(prefill) => switchMode("signup", prefill)}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`view-${mode}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {mode === "login"
                  ? "Sign in to continue building in Astra IDE."
                  : "Start coding with multi-agent AI in seconds."}
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-lg py-2 text-xs font-medium transition-all ${
                  mode === "login"
                    ? "bg-white/10 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`rounded-lg py-2 text-xs font-medium transition-all ${
                  mode === "signup"
                    ? "bg-white/10 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
                <p>{error}</p>
                {mode === "login" && errorStatus === 404 && (
                  <button
                    type="button"
                    onClick={() => switchMode("signup", email.trim())}
                    className="mt-1.5 text-xs font-medium text-indigo-300 underline underline-offset-2 hover:text-indigo-200"
                  >
                    Create an account with this email
                  </button>
                )}
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-4 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-400">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        clearErrors()
                        setMode("forgot")
                      }}
                      className="text-xs font-medium text-indigo-300 transition-colors hover:text-indigo-200"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-10 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  Sign In
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Full name
                  </label>
                  <div className="relative">
                    <User
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ada Lovelace"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-4 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-4 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-10 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((level) => (
                          <div
                            key={level}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              level <= strength.score
                                ? strength.color
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-zinc-400">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-10 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label="Toggle confirm password visibility"
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  Create Account
                </button>
              </form>
            )}

            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-white/[0.08]" />
              <span className="px-3 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
                or continue with
              </span>
              <div className="flex-1 border-t border-white/[0.08]" />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleFirebaseOAuth("google", googleProvider)}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-medium text-zinc-200 transition-all hover:border-white/20 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {oauthLoading === "google" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <FcGoogle size={17} />
                )}
                <span>Google</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleFirebaseOAuth("github", githubProvider)}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-medium text-zinc-200 transition-all hover:border-white/20 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {oauthLoading === "github" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <FaGithub size={16} />
                )}
                <span>GitHub</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleLinkedin}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-medium text-zinc-200 transition-all hover:border-white/20 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {oauthLoading === "linkedin" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <FaLinkedin size={16} className="text-sky-400" />
                )}
                <span>LinkedIn</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AuthCard
