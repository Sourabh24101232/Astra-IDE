import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
} from "lucide-react"
import OtpInput from "./OtpInput"
import {
  forgotPassword,
  resetPassword,
  verifyOtp,
} from "../../features/login"

const STEP_LABELS = ["Email", "Verify OTP", "New Password"]

function ForgotPasswordForm({
  initialEmail = "",
  onBackToLogin,
  onSwitchToSignup,
}) {
  const [step, setStep] = useState("email")
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState("")
  const [resetToken, setResetToken] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [errorStatus, setErrorStatus] = useState(0)
  const [info, setInfo] = useState("")
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const clearFeedback = () => {
    setError("")
    setErrorStatus(0)
    setInfo("")
  }

  const handleSendOtp = async (e) => {
    e?.preventDefault()
    clearFeedback()

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail) {
      setError("Please enter your email address")
      return
    }

    setLoading(true)
    const res = await forgotPassword(trimmedEmail)
    setLoading(false)

    if (res.error) {
      setError(res.error)
      setErrorStatus(res.status)
      return
    }

    setEmail(trimmedEmail)
    setOtp("")
    setCooldown(60)
    setStep("otp")
    setInfo("A 6-digit OTP has been sent to your email.")
  }

  const handleResendOtp = async () => {
    if (cooldown > 0 || loading) return
    clearFeedback()

    setLoading(true)
    const res = await forgotPassword(email)
    setLoading(false)

    if (res.error) {
      setError(res.error)
      setErrorStatus(res.status)
      return
    }

    setOtp("")
    setCooldown(60)
    setInfo("A new OTP has been sent to your email.")
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    clearFeedback()

    if (otp.length !== 6) {
      setError("Please enter the complete 6-digit OTP")
      return
    }

    setLoading(true)
    const res = await verifyOtp({ email, otp })
    setLoading(false)

    if (res.error) {
      setError(res.error)
      setErrorStatus(res.status)
      return
    }

    setResetToken(res.data?.resetToken || "")
    setStep("reset")
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    clearFeedback()

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    const res = await resetPassword({ resetToken, newPassword })
    setLoading(false)

    if (res.error) {
      setError(res.error)
      setErrorStatus(res.status)
      return
    }

    setStep("done")
  }

  const activeIndex =
    step === "email" ? 0 : step === "otp" ? 1 : step === "reset" ? 2 : 3

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">
          Reset your password
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {step === "email" && "Enter your registered email to receive an OTP."}
          {step === "otp" && `Enter the 6-digit code sent to ${email}.`}
          {step === "reset" && "Choose a new strong password for your account."}
          {step === "done" && "Your password has been updated successfully."}
        </p>
      </div>

      {step !== "done" && (
        <div className="flex items-center gap-2">
          {STEP_LABELS.map((label, idx) => (
            <div key={label} className="flex flex-1 flex-col gap-1.5">
              <div
                className={`h-1 rounded-full transition-colors duration-200 ${
                  idx <= activeIndex ? "bg-indigo-500" : "bg-white/10"
                }`}
              />
              <span
                className={`text-[11px] font-medium ${
                  idx === activeIndex ? "text-indigo-300" : "text-zinc-500"
                }`}
              >
                {idx + 1} · {label}
              </span>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          <p>{error}</p>
          {errorStatus === 404 && onSwitchToSignup && (
            <button
              type="button"
              onClick={() => onSwitchToSignup(email.trim())}
              className="mt-1.5 text-xs font-medium text-indigo-300 underline underline-offset-2 hover:text-indigo-200"
            >
              Create an account instead
            </button>
          )}
        </div>
      )}

      {info && !error && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-300">
          {info}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === "email" && (
          <motion.form
            key="step-email"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleSendOtp}
            className="space-y-4"
          >
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Email address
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

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Send OTP
            </button>
          </motion.form>
        )}

        {step === "otp" && (
          <motion.form
            key="step-otp"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleVerifyOtp}
            className="space-y-4"
          >
            <div>
              <label className="mb-2 block text-xs font-medium text-zinc-400">
                Verification code
              </label>
              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={loading}
                error={Boolean(error)}
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Verify OTP
            </button>

            <div className="flex items-center justify-between text-xs text-zinc-400">
              <button
                type="button"
                onClick={() => {
                  clearFeedback()
                  setStep("email")
                }}
                className="hover:text-zinc-200"
              >
                Change email
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || loading}
                className="inline-flex items-center gap-1.5 font-medium text-indigo-300 hover:text-indigo-200 disabled:cursor-not-allowed disabled:text-zinc-500"
              >
                <RotateCcw size={13} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </motion.form>
        )}

        {step === "reset" && (
          <motion.form
            key="step-reset"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleResetPassword}
            className="space-y-4"
          >
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                New password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-10 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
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
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-10 pl-10 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Reset Password
            </button>
          </motion.form>
        )}

        {step === "done" && (
          <motion.div
            key="step-done"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] p-5 text-center"
          >
            <CheckCircle2 size={36} className="mx-auto text-emerald-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">
                Password updated!
              </p>
              <p className="text-xs text-zinc-400">
                Please sign in with your new password.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToLogin}
              className="w-full rounded-xl bg-white py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-200"
            >
              Back to Sign In
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {step !== "done" && (
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
        >
          <ArrowLeft size={14} />
          Back to Sign In
        </button>
      )}
    </div>
  )
}

export default ForgotPasswordForm
