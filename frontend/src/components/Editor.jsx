import { useCallback, useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, Circle, Loader2, Save, X } from "lucide-react"
import MonacoEditor from "@monaco-editor/react"
import { getFileIcon } from "../utils/customizeIcon"
import { updateFile } from "../features/file"

const LANGUAGE_MAP = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  html: "html",
  htm: "html",
  css: "css",
  json: "json",
  md: "markdown",
  yml: "yaml",
  yaml: "yaml",
  xml: "xml",
  svg: "xml",
  sh: "shell",
  bash: "shell",
  sql: "sql",
  env: "ini",
}

const detectLanguage = (name = "", fallback = "plaintext") => {
  const lower = name.toLowerCase()
  if (lower === ".env" || lower.startsWith(".env.")) return "ini"
  const ext = lower.includes(".") ? lower.split(".").pop() : ""
  return LANGUAGE_MAP[ext] || fallback || "plaintext"
}

function Editor({ activeTab, openTabs, setOpenTabs, setActiveTab }) {
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [drafts, setDrafts] = useState({})

  const activeId = activeTab?._id
  const currentCode = activeTab
    ? activeId in drafts
      ? drafts[activeId]
      : activeTab.content ?? ""
    : ""

  const isTabDirty = (tab) => {
    if (!tab || !(tab._id in drafts)) return false
    return drafts[tab._id] !== (tab.content ?? "")
  }

  const handleCloseTab = (e, id) => {
    e.stopPropagation()
    const result = openTabs.filter((tab) => tab._id !== id)
    setOpenTabs(result)
    setDrafts((prev) => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
    if (activeTab?._id === id) {
      setActiveTab(result.length ? result[result.length - 1] : null)
    }
  }

  const save = useCallback(async () => {
    if (!activeTab || saving) return
    try {
      setSaving(true)
      const updated = await updateFile({
        name: activeTab.name,
        content: currentCode,
        id: activeTab._id,
      })
      if (updated) {
        setActiveTab((prev) =>
          prev?._id === activeTab._id ? { ...prev, content: currentCode } : prev
        )
        setOpenTabs((tabs) =>
          tabs.map((tab) =>
            tab._id === activeTab._id ? { ...tab, content: currentCode } : tab
          )
        )
        setDrafts((prev) => {
          const next = { ...prev }
          delete next[activeTab._id]
          return next
        })
        setJustSaved(true)
        setTimeout(() => {
          setJustSaved(false)
        }, 1500)
      }
    } catch (error) {
      console.log(error)
    } finally {
      setSaving(false)
    }
  }, [activeTab, currentCode, saving, setActiveTab, setOpenTabs])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        if (!activeTab) return
        e.preventDefault()
        save()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [activeTab, save])

  if (!activeTab) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-[#0a0a0c] text-zinc-600">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
          <Circle size={22} className="text-zinc-700" />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-sm font-medium text-zinc-400">No File Open</span>
          <span className="text-xs text-zinc-600">
            Select a file from Explorer to start editing
          </span>
        </div>
      </div>
    )
  }

  const { icon: ActiveIcon, color: activeColor } = getFileIcon(activeTab?.name)
  const detectedLanguage = detectLanguage(activeTab?.name, activeTab?.language)
  const activeDirty = isTabDirty(activeTab)

  return (
    <div className="flex flex-1 flex-col bg-[#0a0a0c]">
      <div className="flex h-10 shrink-0 items-center overflow-x-auto border-b border-white/[0.06] bg-[#111113]/90">
        <AnimatePresence initial={false}>
          {openTabs.map((tab) => {
            const active = activeTab?._id === tab?._id
            const dirty = isTabDirty(tab)
            const { icon: Icon, color } = getFileIcon(tab?.name)

            return (
              <motion.div
                key={tab._id}
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setActiveTab(tab)}
                className={`group relative flex h-full cursor-pointer items-center gap-2 border-r border-white/[0.05] px-3.5 whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#0a0a0c] text-white"
                    : "text-zinc-500 hover:bg-white/[0.02] hover:text-zinc-300"
                }`}
              >
                <Icon size={14} className={color} />
                <span className="text-[13px]">{tab?.name}</span>

                <button
                  type="button"
                  aria-label={`Close ${tab?.name}`}
                  className="relative flex h-4 w-4 items-center justify-center rounded text-zinc-500 hover:bg-white/10 hover:text-white"
                  onClick={(e) => handleCloseTab(e, tab?._id)}
                >
                  {dirty && (
                    <span className="h-2 w-2 rounded-full bg-amber-400 group-hover:hidden" />
                  )}
                  <X
                    size={13}
                    className={
                      dirty ? "hidden group-hover:block" : "opacity-0 group-hover:opacity-100"
                    }
                  />
                </button>

                {active && (
                  <motion.div
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-sky-400 to-violet-400"
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  />
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      <div className="flex h-10 shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] px-4">
        <div className="flex items-center gap-2 text-zinc-400">
          <ActiveIcon size={14} className={activeColor} />
          <span className="text-[13px]">{activeTab?.name}</span>
          {activeDirty && (
            <span className="text-[11px] font-medium text-amber-400">
              • Unsaved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 sm:inline">
            Ctrl+S
          </span>
          <span className="hidden text-[11px] text-zinc-600 sm:inline">
            {detectedLanguage}
          </span>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-gradient-to-b from-sky-500 to-sky-600 px-3 py-1.5 text-xs font-medium text-white shadow-[0_1px_0_rgba(255,255,255,0.2)_inset] transition-colors hover:from-sky-400 hover:to-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <AnimatePresence initial={false} mode="wait">
              {saving ? (
                <motion.span
                  key="saving"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <Loader2 size={13} className="animate-spin" />
                  Saving
                </motion.span>
              ) : justSaved ? (
                <motion.span
                  key="saved"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <Check size={13} />
                  Saved
                </motion.span>
              ) : (
                <motion.span
                  key="save"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2"
                >
                  <Save size={13} />
                  Save
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <MonacoEditor
          height="100%"
          theme="vs-dark"
          language={detectedLanguage}
          value={currentCode}
          onChange={(value) => {
            setDrafts((prev) => ({
              ...prev,
              [activeTab._id]: value ?? "",
            }))
          }}
          options={{
            fontSize: 14,
            automaticLayout: true,
            minimap: { enabled: false },
            wordWrap: "on",
            scrollBeyondLastLine: false,
            padding: { top: 12 },
          }}
        />
      </div>
    </div>
  )
}

export default Editor
