import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import {
  Bot,
  Code2,
  Eye,
  Folder,
  Loader2,
  Menu,
  Plus,
  Sparkles,
  TerminalSquare,
  X,
} from "lucide-react"
import NavBar from "../components/NavBar"
import AuthCard from "../components/auth/AuthCard"
import SideBar from "../components/SideBar"
import ProjectCard from "../components/ProjectCard"
import CreateProjectModal from "../components/CreateProjectModal"
import { getProjects, getStarredProjects } from "../features/project"
import { setUserData } from "../redux/userSlice"
import { setProjects } from "../redux/projectSlice"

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
  const { projects } = useSelector((state) => state.project)
  const [activeSession, setActiveSession] = useState("projects")
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [openModal, setOpenModal] = useState(false)
  const [mobileSideBarOpen, setMobileSidebarOpen] = useState(false)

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

  useEffect(() => {
    if (!userData) return undefined
    let cancelled = false

    const loadProjects = async () => {
      setLoadingProjects(true)
      const data =
        activeSession === "starred"
          ? await getStarredProjects()
          : await getProjects()
      if (!cancelled) {
        dispatch(setProjects(data))
        setLoadingProjects(false)
      }
    }

    loadProjects()
    return () => {
      cancelled = true
    }
  }, [activeSession, userData, dispatch])

  useEffect(() => {
    if (!mobileSideBarOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMobileSidebarOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [mobileSideBarOpen])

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
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-slate-50 transition-colors duration-300 dark:bg-[#07070c]">
      <div className="pointer-events-none absolute -top-40 left-1/3 hidden h-[700px] w-[700px] rounded-full bg-white/[0.04] blur-[140px] dark:block" />
      <div className="pointer-events-none absolute top-1/3 right-0 hidden h-[500px] w-[500px] rounded-full bg-white/[0.03] blur-[130px] dark:block" />

      <div className="relative flex min-h-0 flex-1 flex-col">
        <NavBar
          userData={userData}
          onLogout={() => dispatch(setUserData(null))}
        />

        <div className="flex min-h-0 flex-1">
          <div className="hidden md:block">
            <SideBar
              activeSession={activeSession}
              setActiveSession={setActiveSession}
            />
          </div>

          {mobileSideBarOpen && (
            <div className="fixed inset-0 z-40 md:hidden">
              <div
                onClick={() => setMobileSidebarOpen(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <div className="absolute top-0 left-0 flex h-full w-72 max-w-[80vw] flex-col bg-slate-50 shadow-2xl dark:bg-[#0a0a10]">
                <div className="flex shrink-0 items-center justify-between border-b border-slate-200/70 px-4 py-4 dark:border-white/[0.07]">
                  <span className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                    Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
                    aria-label="Close menu"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <SideBar
                    activeSession={activeSession}
                    setActiveSession={(session) => {
                      setActiveSession(session)
                      setMobileSidebarOpen(false)
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 [scrollbar-color:rgba(100,116,139,0.35)_transparent] [scrollbar-width:thin] sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-expanded={mobileSideBarOpen}
              className="mb-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-medium text-slate-600 shadow-sm md:hidden dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300"
            >
              <Menu size={14} />
              Menu
            </button>

            <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div>
                <h1 className="flex flex-wrap items-center gap-2 text-[22px] font-bold text-slate-900 sm:text-[26px] dark:text-white">
                  Welcome Back, {userData?.name?.split(" ")[0] || "User"}
                  <span>👋</span>
                </h1>
                <p className="mt-1 text-[13.5px] text-slate-500 dark:text-slate-400">
                  Ready to build something amazing today?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(true)}
                className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-opacity duration-150 hover:opacity-90 sm:w-auto dark:bg-white dark:text-slate-900"
              >
                <Plus size={16} />
                New Project
              </button>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-slate-900 dark:text-white">
                {activeSession === "starred"
                  ? "Starred Projects"
                  : "Recent Projects"}
              </h2>
            </div>

            {loadingProjects ? (
              <div className="flex min-h-[300px] items-center justify-center">
                <Loader2
                  size={28}
                  className="animate-spin text-slate-400 dark:text-slate-500"
                />
              </div>
            ) : projects?.length === 0 ? (
              <div className="mb-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/40 px-4 py-12 text-center sm:py-16 dark:border-white/[0.1] dark:bg-white/[0.01]">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-900/5 dark:bg-white/10">
                  <Folder size={24} className="text-slate-500 dark:text-white" />
                </div>
                <h3 className="mb-1.5 text-[16px] font-semibold text-slate-900 dark:text-white">
                  {activeSession === "starred"
                    ? "No starred projects"
                    : "No projects yet"}
                </h3>
                <p className="mb-5 max-w-xs text-[13px] text-slate-500">
                  {activeSession === "starred"
                    ? "Star a project to see it here."
                    : "Create your first project and start building something amazing!"}
                </p>
              </div>
            ) : (
              <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {projects?.map((p) => (
                  <ProjectCard key={p._id} project={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {openModal && <CreateProjectModal onClose={() => setOpenModal(false)} />}
    </div>
  )
}

export default Dashboard
