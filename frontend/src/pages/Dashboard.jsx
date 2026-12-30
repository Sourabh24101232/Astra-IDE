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
      <div className="min-h-screen w-full bg-[#0A0A0B] text-zinc-100">
        <div className="mx-auto grid min-h-screen max-w-5xl grid-cols-1 items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:gap-16">
          <div className="hidden flex-col lg:flex">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600">
                <Code2 size={17} className="text-white" strokeWidth={2} />
              </div>
              <span className="font-display text-base font-semibold tracking-tight text-white">
                Astra IDE
              </span>
            </div>

            <h1 className="mt-8 font-display text-4xl leading-[1.12] font-semibold tracking-tight text-white">
              Write, run, and ship code from your browser.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-zinc-400">
              A browser-based code editor with multi-agent editing, live app
              preview, and an integrated project shell.
            </p>

            <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {FEATURES.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.title} className="flex items-start gap-3.5 py-4">
                    <Icon
                      size={17}
                      strokeWidth={1.75}
                      className="mt-0.5 shrink-0 text-blue-400"
                    />
                    <div>
                      <h3 className="font-display text-[13.5px] font-medium text-zinc-100">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[13px] leading-snug text-zinc-500">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600">
                <Code2 size={17} className="text-white" strokeWidth={2} />
              </div>
              <span className="font-display text-lg font-semibold tracking-tight text-white">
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
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-zinc-50 transition-colors duration-200 dark:bg-[#0A0A0B]">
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
                className="absolute inset-0 bg-black/50"
              />
              <div className="absolute top-0 left-0 flex h-full w-72 max-w-[80vw] flex-col border-r border-zinc-200 bg-white shadow-xl dark:border-white/[0.08] dark:bg-[#0E0E10]">
                <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-4 py-3.5 dark:border-white/[0.08]">
                  <span className="font-display text-[13.5px] font-semibold text-zinc-950 dark:text-white">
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

            <div className="mb-6 flex flex-col gap-3 border-b border-zinc-200 pb-5 sm:mb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-4 dark:border-white/[0.08]">
              <div>
                <h1 className="font-display text-[22px] font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">
                  {activeSession === "starred" ? "Starred projects" : "Projects"}
                </h1>
                <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                  Signed in as {userData?.name?.split(" ")[0] || "Developer"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(true)}
                className="flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-[13px] font-medium whitespace-nowrap text-white transition-colors hover:bg-blue-700 sm:w-auto dark:bg-blue-500 dark:hover:bg-blue-400"
              >
                <Plus size={15} strokeWidth={2} />
                New project
              </button>
            </div>

            {loadingProjects ? (
              <div className="flex min-h-[260px] items-center justify-center">
                <Loader2
                  size={22}
                  className="animate-spin text-zinc-400 dark:text-zinc-500"
                />
              </div>
            ) : projects?.length === 0 ? (
              <div className="mb-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white px-4 py-14 text-center dark:border-white/[0.12] dark:bg-[#0E0E10]">
                <Folder size={22} strokeWidth={1.6} className="mb-3 text-zinc-400 dark:text-zinc-500" />
                <h3 className="font-display text-[15px] font-semibold text-zinc-900 dark:text-white">
                  {activeSession === "starred"
                    ? "No starred projects"
                    : "No projects yet"}
                </h3>
                <p className="mt-1 max-w-xs text-[13px] text-zinc-500">
                  {activeSession === "starred"
                    ? "Star any project to pin it here."
                    : "Create a project to open the editor, preview, and terminal."}
                </p>
              </div>
            ) : (
              <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
