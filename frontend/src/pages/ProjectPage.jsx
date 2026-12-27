import { useCallback, useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { useDispatch } from "react-redux"
import { AnimatePresence, motion } from "motion/react"
import {
  Bot,
  Code2,
  Eye,
  Files,
  Maximize2,
  Minimize2,
  TerminalSquare,
  X,
} from "lucide-react"
import TopBar from "../components/TopBar"
import ActivityBar from "../components/ActivityBar"
import Explorer from "../components/Explorer"
import Preview from "../components/Preview"
import Editor from "../components/Editor"
import { getProjectById } from "../features/project"
import { getTree } from "../features/file"
import { setCurrentProject } from "../redux/projectSlice"

function ProjectPage() {
  const { id } = useParams()
  const [showExplorer, setShowExplorer] = useState(true)
  const [showAiChat, setShowAiChat] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [isPreviewFullScreen, setIsPreviewFullScreen] = useState(false)
  const [tree, setTree] = useState([])
  const [mobilePane, setMobilePane] = useState("explorer")
  const [openTabs, setOpenTabs] = useState([])
  const [activeTab, setActiveTab] = useState(null)
  const [showBottomPanel, setShowBottomPanel] = useState(false)
  const dispatch = useDispatch()

  const loadTree = useCallback(async () => {
    const data = await getTree(id)
    setTree(Array.isArray(data) ? data : [])
  }, [id])

  useEffect(() => {
    let cancelled = false

    const initProject = async () => {
      const [projectData, treeData] = await Promise.all([
        getProjectById(id),
        getTree(id),
      ])
      if (cancelled) return
      dispatch(setCurrentProject(projectData))
      setTree(Array.isArray(treeData) ? treeData : [])
    }

    initProject()
    return () => {
      cancelled = true
    }
  }, [id, dispatch])

  const openFile = (file) => {
    const exist = openTabs.find((tab) => tab._id === file._id)
    if (!exist) setOpenTabs((prev) => [...prev, file])
    setActiveTab(file)
    setShowPreview(false)
    setMobilePane("editor")
  }

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#0a0a0c]">
      <div className="pointer-events-none absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-sky-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute -top-20 right-1/4 h-80 w-80 rounded-full bg-violet-500/10 blur-[140px]" />

      <TopBar showPreview={showPreview} setShowPreview={setShowPreview} />

      <div className="flex flex-1 overflow-hidden">
        <div className="hidden md:block">
          <ActivityBar
            showAiChat={showAiChat}
            showExplorer={showExplorer}
            showTerminal={showBottomPanel}
            setShowAiChat={setShowAiChat}
            setShowExplorer={setShowExplorer}
            setShowTerminal={setShowBottomPanel}
          />
        </div>

        <div
          className={`${
            mobilePane === "explorer" ? "flex" : "hidden"
          } w-full md:flex md:w-auto`}
        >
          <AnimatePresence initial={false}>
            {showExplorer && (
              <Explorer
                projectId={id}
                tree={tree}
                openFile={openFile}
                reloadTree={loadTree}
              />
            )}
          </AnimatePresence>
        </div>

        <div
          className={`${
            mobilePane === "editor" ? "flex" : "hidden"
          } relative w-full min-w-0 flex-1 flex-col overflow-hidden border-x border-white/[0.05] md:flex`}
        >
          <div className="pointer-events-none absolute top-2 right-2 z-40 flex items-center gap-1.5 sm:top-3 sm:right-4 sm:gap-2">
            {showPreview && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => setIsPreviewFullScreen((v) => !v)}
                title={
                  isPreviewFullScreen ? "Exit fullscreen" : "Fullscreen preview"
                }
                aria-label="Toggle fullscreen preview"
                className="pointer-events-auto flex items-center justify-center rounded-lg border border-white/10 bg-[#111113]/95 p-1.5 text-zinc-400 shadow-lg shadow-black/40 backdrop-blur hover:text-white sm:p-2"
              >
                {isPreviewFullScreen ? (
                  <Minimize2 size={13} />
                ) : (
                  <Maximize2 size={13} />
                )}
              </motion.button>
            )}

            <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#111113]/95 p-1 shadow-lg shadow-black/40 backdrop-blur">
              <button
                type="button"
                onClick={() => {
                  setShowPreview(false)
                  setIsPreviewFullScreen(false)
                }}
                className={`relative flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors sm:px-3 sm:py-1.5 sm:text-xs ${
                  !showPreview
                    ? "text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {!showPreview && (
                  <motion.div
                    className="absolute inset-0 rounded-md bg-gradient-to-b from-zinc-700 to-zinc-800"
                    transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                  />
                )}
                <Code2 size={13} className="relative" />
                <span className="relative hidden sm:inline">Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className={`relative flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors sm:px-3 sm:py-1.5 sm:text-xs ${
                  showPreview
                    ? "text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {showPreview && (
                  <motion.div
                    className="absolute inset-0 rounded-md bg-gradient-to-b from-zinc-700 to-zinc-800"
                    transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                  />
                )}
                <Eye size={13} className="relative" />
                <span className="relative hidden sm:inline">Preview</span>
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 overflow-hidden">
            {showPreview ? (
              <Preview tree={tree} />
            ) : (
              <Editor
                activeTab={activeTab}
                openTabs={openTabs}
                setOpenTabs={setOpenTabs}
                setActiveTab={setActiveTab}
              />
            )}
          </div>

          <AnimatePresence>
            {showPreview && isPreviewFullScreen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="fixed inset-0 z-[100] bg-white"
              >
                <Preview tree={tree} />
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => setIsPreviewFullScreen(false)}
                  aria-label="Exit fullscreen preview"
                  className="absolute top-2 right-2 z-[110] flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111113]/95 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 shadow-lg shadow-black/40 backdrop-blur hover:text-white sm:top-3 sm:right-4 sm:px-3 sm:text-xs"
                >
                  <Minimize2 size={13} />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showBottomPanel && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 180, opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex shrink-0 flex-col overflow-hidden border-t border-white/[0.06] bg-[#111113]"
              >
                <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/[0.06] px-3">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                    <TerminalSquare size={13} />
                    Terminal
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBottomPanel(false)}
                    aria-label="Close terminal panel"
                    className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="flex flex-1 items-center justify-center text-xs text-zinc-500">
                  Integrated terminal will be connected in Part 2 (Step 70).
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div
          className={`${
            mobilePane === "chat" ? "flex" : "hidden"
          } w-full md:flex md:w-auto`}
        >
          <AnimatePresence initial={false}>
            {showAiChat && (
              <motion.div
                initial={{ opacity: 0, x: 16, width: 0 }}
                animate={{ opacity: 1, x: 0, width: 340 }}
                exit={{ opacity: 0, x: 16, width: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex flex-col overflow-hidden border-l border-white/[0.06] bg-[#111113]/90 backdrop-blur-xl"
              >
                <div className="flex h-10 w-[340px] shrink-0 items-center justify-between border-b border-white/[0.06] px-3">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400">
                    <Bot size={14} className="text-sky-400" />
                    ASTRA IDE CHAT
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAiChat(false)}
                    aria-label="Close AI chat"
                    className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="flex w-[340px] flex-1 items-center justify-center px-6 text-center text-xs text-zinc-500">
                  Multi-agent AI chat will be connected in Part 2 (Step 66).
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center justify-around border-t border-white/[0.06] bg-[#0f0f12] py-2 md:hidden">
        <button
          type="button"
          onClick={() => {
            setMobilePane("explorer")
            setShowExplorer(true)
          }}
          className={`flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-medium transition-colors ${
            mobilePane === "explorer" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Files size={18} />
          Files
        </button>

        <button
          type="button"
          onClick={() => setMobilePane("editor")}
          className={`flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-medium transition-colors ${
            mobilePane === "editor" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Code2 size={18} />
          Editor
        </button>

        <button
          type="button"
          onClick={() => {
            setMobilePane("chat")
            setShowAiChat(true)
          }}
          className={`flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-medium transition-colors ${
            mobilePane === "chat" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Bot size={18} />
          AI Chat
        </button>

        <button
          type="button"
          onClick={() => setShowBottomPanel((v) => !v)}
          className={`flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-medium transition-colors ${
            showBottomPanel ? "text-white" : "text-zinc-500"
          }`}
        >
          <TerminalSquare size={18} />
          Terminal
        </button>
      </div>
    </div>
  )
}

export default ProjectPage
