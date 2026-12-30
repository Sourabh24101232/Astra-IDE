import { useSelector } from "react-redux"
import { Maximize2, Minimize2, TerminalSquare, X } from "lucide-react"
import Terminal from "./Terminal"

function BottomPanel({
  projectId,
  height = 256,
  maximized = false,
  onToggleMaximize,
  onResizeStart,
  onResetHeight,
  isResizing = false,
  onClose,
}) {
  const { currentProject } = useSelector((state) => state.project)
  const resolvedProjectId = projectId || currentProject?._id

  return (
    <div
      style={{ height: `${height}px` }}
      className="relative flex shrink-0 flex-col overflow-hidden bg-zinc-50 transition-colors duration-200 dark:bg-[#111113]"
    >
      {/* Top horizontal resize handle */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize terminal panel"
        onPointerDown={onResizeStart}
        onDoubleClick={onResetHeight}
        title="Drag to resize · Double-click to reset"
        className="group relative z-20 flex h-[5px] w-full shrink-0 cursor-row-resize items-center justify-center bg-transparent"
      >
        <span
          className={`w-full transition-colors ${
            isResizing
              ? "h-[2px] bg-blue-500"
              : "h-px bg-zinc-200 group-hover:h-[2px] group-hover:bg-blue-500/80 dark:bg-white/[0.08]"
          }`}
        />
      </div>

      <div className="flex h-8 shrink-0 items-center justify-between border-b border-zinc-200 px-3 dark:border-white/[0.08]">
        <h2 className="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-zinc-600 uppercase dark:text-zinc-300">
          <TerminalSquare size={13} strokeWidth={1.75} />
          <span>Terminal</span>
        </h2>

        <div className="flex items-center gap-0.5">
          {onToggleMaximize && (
            <button
              type="button"
              onClick={onToggleMaximize}
              title={maximized ? "Restore panel height" : "Maximize terminal"}
              aria-label={maximized ? "Restore panel height" : "Maximize terminal"}
              className="rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {maximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close panel"
            aria-label="Close terminal panel"
            className="rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <Terminal projectId={resolvedProjectId} />
      </div>
    </div>
  )
}

export default BottomPanel
