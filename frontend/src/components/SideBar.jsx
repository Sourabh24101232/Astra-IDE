import { ArrowUpRight, Folder, Star } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useSelector } from "react-redux"

function SideBar({ activeSession, setActiveSession }) {
  const navigate = useNavigate()
  const { userData } = useSelector((state) => state.user)

  return (
    <aside className="flex h-full w-full shrink-0 flex-col overflow-y-auto border-r border-zinc-200 bg-zinc-50/70 px-3 py-4 transition-colors duration-200 md:w-60 dark:border-white/[0.08] dark:bg-[#0E0E10]">
      <nav className="flex flex-col gap-0.5" aria-label="Workspace navigation">
        <button
          type="button"
          onClick={() => setActiveSession("projects")}
          className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
            activeSession === "projects"
              ? "bg-zinc-200/70 text-zinc-950 dark:bg-white/[0.09] dark:text-white"
              : "text-zinc-600 hover:bg-zinc-200/40 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
          }`}
        >
          <Folder size={15} strokeWidth={1.75} />
          <span>Projects</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSession("starred")}
          className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
            activeSession === "starred"
              ? "bg-zinc-200/70 text-zinc-950 dark:bg-white/[0.09] dark:text-white"
              : "text-zinc-600 hover:bg-zinc-200/40 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
          }`}
        >
          <Star size={15} strokeWidth={1.75} />
          <span>Starred</span>
        </button>
      </nav>

      <div className="mt-auto border-t border-zinc-200 pt-4 dark:border-white/[0.08]">
        <div className="flex items-baseline justify-between px-2.5">
          <span className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
            AI Credits
          </span>
          <span className="font-mono text-sm font-medium tabular-nums text-zinc-950 dark:text-white">
            {userData?.credits ?? 0}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("/plan")}
          className="mt-3 flex h-9 w-full items-center justify-between rounded-md border border-zinc-200 bg-white px-2.5 text-[12.5px] font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-white/[0.18] dark:hover:bg-white/[0.06]"
        >
          <span>Manage plan</span>
          <ArrowUpRight size={14} className="text-zinc-400" />
        </button>
      </div>
    </aside>
  )
}

export default SideBar
