import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Bot, Code2, Eye, Sparkles, TerminalSquare } from "lucide-react"
import NavBar from "../components/NavBar"
import AuthCard from "../components/auth/AuthCard"
import { setUserData } from "../redux/userSlice"

const AUTH_ERROR_MESSAGES = {
  linkedin_cancelled: "LinkedIn sign-in was cancelled.",
  linkedin_not_configured: "LinkedIn sign-in is not configured on the server.",
  invalid_state: "LinkedIn sign-in session expired. Please try again.",
  linkedin_failed: "LinkedIn sign-in failed. Please try again.",
}

const FEATURES = [
  {
    icon: Bot,
    title: "Multi-Agent AI Coding",
    desc: "Supervisor, Planner, Coder, and Reviewer agents collaborate inside your workspace.",
  },
  {
    icon: TerminalSquare,
    title: "Cloud Terminal",
    desc: "Real-time Socket.IO shell synced directly to your project files.",
  },
  {
    icon: Eye,
    title: "Live Preview",
    desc: "Inspect HTML, CSS, and JavaScript updates instantly as you code.",
  },
]

function Dashboard() {
  const dispatch = useDispatch()
  const { userData } = useSelector((state) => state.user)
  const [initialAuthError] = useState(() => {
    if (typeof window === "undefined") return ""
    const params = new URLSearchParams(window.location.search)
    const authError = params.get("auth_error")
    if (!authError) return ""
    return (
      AUTH_ERROR_MESSAGES[authError] || "Authentication failed. Please try again."
    )
  })

  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    if (params.has("auth_error")) {
      params.delete("auth_error")
      const nextUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : "")
      window.history.replaceState({}, "", nextUrl)
    }
  }, [])

  if (!userData) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[#09090b] text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.18),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(14,165,233,0.14),_transparent_45%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />

        <div className="relative mx-auto grid min-h-screen max-w-6xl grid-cols-1 items-center gap-10 px-6 py-10 lg:grid-cols-2 lg:gap-16">
          <div className="hidden flex-col gap-8 lg:flex">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-300">
              <Sparkles size={13} />
              <span>AI-Powered Cloud IDE</span>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 shadow-lg shadow-indigo-500/25">
                  <Code2 size={22} className="text-white" />
                </div>
                <span className="text-2xl font-bold tracking-tight text-white">
                  Astra IDE
                </span>
              </div>

              <h1 className="text-4xl leading-tight font-bold tracking-tight text-white">
                Plan, code, review, and ship{" "}
                <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
                  from your browser.
                </span>
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-zinc-400">
                A collaborative microservices cloud workspace with multi-agent
                LangGraph workflows, Monaco editing, live preview, and an
                integrated terminal.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#111114]/80 p-4 shadow-xl backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                <span className="ml-2 font-mono text-[11px] text-zinc-500">
                  astra-agent/workflow.py
                </span>
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-zinc-300">
                <code>
                  <span className="text-indigo-400">graph</span>
                  {" = StateGraph(AgentState)\n"}
                  {"graph.add_node("}
                  <span className="text-emerald-300">&quot;planner&quot;</span>
                  {", planner_agent)\n"}
                  {"graph.add_node("}
                  <span className="text-emerald-300">&quot;coder&quot;</span>
                  {", coder_agent)\n"}
                  {"graph.add_node("}
                  <span className="text-emerald-300">&quot;reviewer&quot;</span>
                  {", reviewer_agent)\n"}
                  <span className="text-zinc-500"># Ready to build Astra IDE</span>
                </code>
              </pre>
            </div>

            <div className="space-y-3.5">
              {FEATURES.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-indigo-300">
                      <Icon size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-zinc-400">{item.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500">
                <Code2 size={18} className="text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                Astra IDE
              </span>
            </div>

            <AuthCard
              initialError={initialAuthError}
              onAuthSuccess={(user) => dispatch(setUserData(user))}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09090b] dark:text-white">
      <NavBar userData={userData} onLogout={() => dispatch(setUserData(null))} />
      <main className="mx-auto max-w-4xl px-6 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome to Astra IDE, {userData.name}
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
            You are signed in as {userData.email}. Your projects dashboard will
            be wired up in the next steps.
          </p>
        </div>
      </main>
    </div>
  )
}

export default Dashboard
