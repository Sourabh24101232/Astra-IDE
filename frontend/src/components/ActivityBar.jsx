import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Bot, Files, SquareTerminal } from "lucide-react"

function ActivityIcon({ icon: Icon, label, active, onClick }) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={active}
        className={`relative flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
          active
            ? "bg-zinc-200/80 text-blue-600 dark:bg-white/[0.08] dark:text-blue-400"
            : "text-zinc-500 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-500 dark:hover:bg-white/[0.04] dark:hover:text-zinc-200"
        }`}
      >
        {active && (
          <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full bg-blue-600 dark:bg-blue-500" />
        )}
        <Icon size={18} strokeWidth={1.75} />

        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -4 }}
              transition={{ duration: 0.1 }}
              className="pointer-events-none absolute top-1/2 left-11 z-50 -translate-y-1/2 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium whitespace-nowrap text-zinc-800 shadow-md dark:border-white/[0.1] dark:bg-[#18181B] dark:text-zinc-200 dark:shadow-black/50"
            >
              {label}
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </div>
  )
}

function ActivityBar({
  showAiChat,
  showExplorer,
  showTerminal,
  setShowAiChat,
  setShowExplorer,
  setShowTerminal,
}) {
  return (
    <div className="flex h-full w-12 shrink-0 flex-col items-center gap-1.5 border-r border-zinc-200 bg-zinc-50 py-2.5 transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#0E0E10]">
      <ActivityIcon
        icon={Files}
        label="Explorer"
        active={showExplorer}
        onClick={() => setShowExplorer((v) => !v)}
      />

      <ActivityIcon
        icon={Bot}
        label="AI Chat"
        active={showAiChat}
        onClick={() => setShowAiChat((v) => !v)}
      />

      <div className="mt-auto flex flex-col items-center gap-1.5">
        <div className="mb-1 h-px w-6 bg-zinc-200 dark:bg-white/[0.08]" />
        <ActivityIcon
          icon={SquareTerminal}
          label="Terminal"
          active={showTerminal}
          onClick={() => setShowTerminal((v) => !v)}
        />
      </div>
    </div>
  )
}

export default ActivityBar
