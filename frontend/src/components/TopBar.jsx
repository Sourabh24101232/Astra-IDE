import { useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { Code2, Eye, Folder } from "lucide-react"

function TopBar({ showPreview, setShowPreview }) {
  const { currentProject } = useSelector((state) => state.project)
  const navigate = useNavigate()

  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#0E0E10] px-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex shrink-0 items-center gap-2 font-display text-[14px] font-semibold tracking-tight text-white transition-opacity hover:opacity-80"
        >
          Astra IDE
        </button>

        <span className="h-3.5 w-px shrink-0 bg-white/[0.12]" />

        <div className="flex min-w-0 items-center gap-1.5">
          <Folder size={13} strokeWidth={1.75} className="shrink-0 text-zinc-500" />
          <span className="max-w-[200px] truncate text-[13px] font-medium text-zinc-300">
            {currentProject?.name || "project"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setShowPreview?.((v) => !v)}
          title={showPreview ? "Show editor" : "Show preview"}
          aria-label={showPreview ? "Show editor" : "Show preview"}
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
            showPreview
              ? "bg-blue-500/15 text-blue-400"
              : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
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
