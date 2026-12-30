import { useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { Code2, Eye, Folder, Moon, Sun } from "lucide-react"
import BrandLogo from "./BrandLogo"
import { useTheme } from "../hooks/useTheme"

function TopBar({ showPreview, setShowPreview }) {
  const { currentProject } = useSelector((state) => state.project)
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()

  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-3.5 transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#0E0E10]">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate("/")}
          title="Back to projects"
          className="shrink-0 transition-opacity hover:opacity-80"
        >
          <BrandLogo
            size={22}
            textClassName="text-[14px] text-zinc-950 dark:text-white"
          />
        </button>

        <span className="h-3.5 w-px shrink-0 bg-zinc-200 dark:bg-white/[0.12]" />

        <div className="flex min-w-0 items-center gap-1.5">
          <Folder
            size={13}
            strokeWidth={1.75}
            className="shrink-0 text-zinc-400 dark:text-zinc-500"
          />
          <span className="max-w-[200px] truncate text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
            {currentProject?.name || "project"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
        >
          {isDark ? (
            <Sun size={15} strokeWidth={1.75} />
          ) : (
            <Moon size={15} strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowPreview?.((v) => !v)}
          title={showPreview ? "Show editor" : "Show preview"}
          aria-label={showPreview ? "Show editor" : "Show preview"}
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
            showPreview
              ? "bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
          }`}
        >
          {showPreview ? (
            <Eye size={15} strokeWidth={1.75} />
          ) : (
            <Code2 size={15} strokeWidth={1.75} />
          )}
        </button>
      </div>
    </header>
  )
}

export default TopBar
