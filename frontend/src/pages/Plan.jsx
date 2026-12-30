import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useDispatch } from "react-redux"
import { ArrowLeft, Check, Code2, Loader2 } from "lucide-react"
import { createPayment, verifyPayment } from "../features/payment"
import { me } from "../features/me"
import { setUserData } from "../redux/userSlice"

const plans = [
  {
    key: "free",
    name: "Free",
    description: "Try the editor, preview, and AI chat on small projects.",
    price: "₹0",
    period: "/month",
    credits: "100 credits / mo",
    features: [
      "100 AI credits per month",
      "Code editor and live preview",
      "HTML / CSS / JS and React templates",
      "Basic project management",
    ],
    button: "Current plan",
    current: true,
  },
  {
    key: "pro",
    name: "Pro",
    description: "More monthly credits for daily coding and iteration.",
    price: "₹299",
    period: "/month",
    credits: "500 credits / mo",
    recommended: true,
    features: [
      "500 AI credits per month",
      "Everything in Free",
      "Larger multi-file generations",
      "Unlimited projects",
      "Priority queue",
    ],
    button: "Upgrade to Pro",
  },
  {
    key: "team",
    name: "Team",
    description: "Higher credit limits for teams building together.",
    price: "₹799",
    period: "/month",
    credits: "2,000 credits / mo",
    features: [
      "2,000 AI credits per month",
      "Everything in Pro",
      "Higher AI usage limits",
      "Priority processing",
      "Dedicated support",
    ],
    button: "Upgrade to Team",
  },
]

function Plan() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [busyPlan, setBusyPlan] = useState("")
  const [status, setStatus] = useState(null)

  const handlePayment = async (plan) => {
    if (plan.key === "free" || plan.current || busyPlan) return
    setStatus(null)
    setBusyPlan(plan.key)

    try {
      if (!window.Razorpay) {
        setStatus({
          type: "error",
          text: "Razorpay checkout failed to load. Please refresh and try again.",
        })
        return
      }

      const data = await createPayment(plan.key)
      if (!data?.order?.id || !data?.key_id) {
        setStatus({
          type: "error",
          text: "Could not start payment order. Please try again.",
        })
        return
      }

      const options = {
        key: data.key_id,
        amount: data.order.amount,
        currency: data.order.currency || "INR",
        name: "Astra IDE",
        description: `Plan ${plan.name}`,
        order_id: data.order.id,
        handler: async (response) => {
          const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
          } = response
          const verified = await verifyPayment({
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
          })
          if (!verified) {
            setStatus({
              type: "error",
              text: "Payment verification failed. Please contact support if charged.",
            })
            return
          }
          const updatedUser = await me()
          if (updatedUser) {
            dispatch(setUserData(updatedUser))
          }
          setStatus({
            type: "success",
            text: `${plan.name} plan activated. Your AI credits are updated.`,
          })
        },
        theme: {
          color: "#2563eb",
        },
      }

      const razorpay = new window.Razorpay(options)
      razorpay.open()
    } catch {
      setStatus({
        type: "error",
        text: "Something went wrong while initiating checkout.",
      })
    } finally {
      setBusyPlan("")
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-5 py-6 text-zinc-950 transition-colors duration-200 dark:bg-[#0A0A0B] dark:text-zinc-100">
      <div className="mx-auto max-w-5xl">
        <header className="mb-12 flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.07]"
          >
            <ArrowLeft size={14} />
            Back
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600">
              <Code2 size={14} className="text-white" strokeWidth={2} />
            </div>
            <span className="font-display text-sm font-semibold tracking-tight">
              Astra IDE
            </span>
          </button>
        </header>

        <div className="mb-10 max-w-xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Plans and credits
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
            Every AI agent request uses 10 credits. Pick a monthly allowance
            that matches how often you build.
          </p>

          {status && (
            <div
              className={`mt-5 rounded-md border px-4 py-2.5 text-[13px] font-medium ${
                status.type === "success"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
              }`}
            >
              {status.text}
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const isBusy = busyPlan === plan.key
            return (
              <div
                key={plan.key}
                className={`flex flex-col rounded-lg border p-6 transition-colors ${
                  plan.recommended
                    ? "border-blue-600 bg-white dark:border-blue-500 dark:bg-[#111113]"
                    : "border-zinc-200 bg-white dark:border-white/[0.08] dark:bg-[#0E0E10]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold">
                    {plan.name}
                  </h2>
                  {plan.recommended && (
                    <span className="rounded bg-blue-600/10 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                      Recommended
                    </span>
                  )}
                </div>

                <p className="mt-1.5 min-h-[40px] text-[13px] leading-snug text-zinc-500 dark:text-zinc-400">
                  {plan.description}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-semibold tracking-tight tabular-nums">
                    {plan.price}
                  </span>
                  <span className="text-xs text-zinc-500">{plan.period}</span>
                </div>

                <div className="mt-2 font-mono text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  {plan.credits}
                </div>

                <button
                  type="button"
                  disabled={plan.current || Boolean(busyPlan)}
                  onClick={() => handlePayment(plan)}
                  className={`mt-5 flex h-9 w-full items-center justify-center gap-2 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors ${
                    plan.current
                      ? "cursor-default border border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-500"
                      : plan.recommended
                        ? "bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400"
                        : "bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                  }`}
                >
                  {isBusy && <Loader2 size={13} className="animate-spin" />}
                  {plan.button}
                </button>

                <ul className="mt-6 space-y-2.5 border-t border-zinc-200 pt-5 dark:border-white/[0.08]">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-[13px] text-zinc-600 dark:text-zinc-300"
                    >
                      <Check
                        size={14}
                        strokeWidth={2}
                        className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <p className="mt-8 text-xs text-zinc-500">
          Credits reset monthly. Unused credits do not roll over.
        </p>
      </div>
    </div>
  )
}

export default Plan
