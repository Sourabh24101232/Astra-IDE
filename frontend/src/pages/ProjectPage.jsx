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
} from "lucide-react"
import TopBar from "../components/TopBar"
import ActivityBar from "../components/ActivityBar"
import Explorer from "../components/Explorer"
import Preview from "../components/Preview"
import Editor from "../components/Editor"
import AiChat from "../components/AiChat"
import BottomPanel from "../components/BottomPanel"
import NotFound from "./NotFound"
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
  const [missingProjectId, setMissingProjectId] = useState(null)
  const [explorerWidth, setExplorerWidth] = useState(() => {
    if (typeof window === "undefined") return 260
    const saved = Number(window.localStorage.getItem("astra.explorerWidth"))
    return Number.isFinite(saved) && saved >= 180 && saved <= 520 ? saved : 260
  })
  const [chatWidth, setChatWidth] = useState(() => {
    if (typeof window === "undefined") return 340
    const saved = Number(window.localStorage.getItem("astra.chatWidth"))
    return Number.isFinite(saved) && saved >= 260 && saved <= 600 ? saved : 340
  })
  const [terminalHeight, setTerminalHeight] = useState(() => {
    if (typeof window === "undefined") return 256
    const saved = Number(window.localStorage.getItem("astra.terminalHeight"))
    const maxH = Math.floor(window.innerHeight * 0.75)
    return Number.isFinite(saved) && saved >= 120 && saved <= maxH ? saved : 256
  })
  const [terminalMaximized, setTerminalMaximized] = useState(false)
  const [resizingPane, setResizingPane] = useState(null)
  const dispatch = useDispatch()

  const startResize = useCallback(
    (pane, e) => {
      e.preventDefault()
      const isRow = pane === "terminal"
      const startPos = isRow ? e.clientY : e.clientX
      const startSize =
        pane === "explorer"
          ? explorerWidth
          : pane === "chat"
            ? chatWidth
            : terminalHeight
      setResizingPane(pane)
      if (isRow && terminalMaximized) setTerminalMaximized(false)

      const prevCursor = document.body.style.cursor
      const prevSelect = document.body.style.userSelect
      document.body.style.cursor = isRow ? "row-resize" : "col-resize"
      document.body.style.userSelect = "none"

      const onMove = (moveEvent) => {
        if (pane === "explorer") {
          const delta = moveEvent.clientX - startPos
          const next = Math.min(520, Math.max(180, startSize + delta))
          setExplorerWidth(next)
          window.localStorage.setItem("astra.explorerWidth", String(next))
        } else if (pane === "chat") {
          const delta = moveEvent.clientX - startPos
          const next = Math.min(600, Math.max(260, startSize - delta))
          setChatWidth(next)
          window.localStorage.setItem("astra.chatWidth", String(next))
        } else {
          const delta = startPos - moveEvent.clientY
          const maxH = Math.floor(window.innerHeight * 0.75)
          const next = Math.min(maxH, Math.max(120, startSize + delta))
          setTerminalHeight(next)
          window.localStorage.setItem("astra.terminalHeight", String(next))
        }
      }

      const onUp = () => {
        setResizingPane(null)
        document.body.style.cursor = prevCursor
        document.body.style.userSelect = prevSelect
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("pointerup", onUp)
      }

      window.addEventListener("pointermove", onMove)
      window.addEventListener("pointerup", onUp)
    },
    [explorerWidth, chatWidth, terminalHeight, terminalMaximized]
  )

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
      if (!projectData) {
        setMissingProjectId(id)
        dispatch(setCurrentProject(null))
        setTree([])
        return
      }
      setMissingProjectId(null)
      dispatch(setCurrentProject(projectData))
      setTree(Array.isArray(treeData) ? treeData : [])
    }

    initProject()
    return () => {
      cancelled = true
    }
  }, [id, dispatch])

  if (missingProjectId === id) {
    return (
      <NotFound
        title="Uh oh, project not found"
        description="This project doesn't exist, was deleted, or you don't have access to it. Don't be sad, it will be okay."
        codeLabel="404 PROJECT NOT FOUND"
      />
    )
  }

  const openFile = (file) => {
    const exist = openTabs.find((tab) => tab._id === file._id)
    if (!exist) setOpenTabs((prev) => [...prev, file])
    setActiveTab(file)
    setShowPreview(false)
    setMobilePane("editor")
  }

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-zinc-50 transition-colors duration-200 dark:bg-[#0A0A0B]">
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

        {showExplorer && (
          <>
            <div
              style={{ "--explorer-w": `${explorerWidth}px` }}
              className={`${
                mobilePane === "explorer" ? "flex" : "hidden"
              } h-full w-full shrink-0 overflow-hidden md:flex md:w-[var(--explorer-w)]`}
            >
              <Explorer
                projectId={id}
                tree={tree}
                openFile={openFile}
                reloadTree={loadTree}
              />
            </div>

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize explorer panel"
              onPointerDown={(e) => startResize("explorer", e)}
              onDoubleClick={() => {
                setExplorerWidth(260)
                window.localStorage.setItem("astra.explorerWidth", "260")
              }}
              title="Drag to resize · Double-click to reset"
              className="group relative z-20 hidden w-[5px] shrink-0 cursor-col-resize items-center justify-center bg-transparent md:flex"
            >
              <span
                className={`h-full transition-colors ${
                  resizingPane === "explorer"
                    ? "w-[2px] bg-blue-500"
                    : "w-px bg-zinc-200 group-hover:w-[2px] group-hover:bg-blue-500/80 dark:bg-white/[0.08]"
                }`}
              />
            </div>
          </>
        )}

        <div
          className={`${
            mobilePane === "editor" ||
            mobilePane === "preview" ||
            mobilePane === "terminal"
              ? "flex"
              : "hidden"
          } relative w-full min-w-0 flex-1 flex-col overflow-hidden md:flex`}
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
                className="pointer-events-auto flex items-center justify-center rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-600 shadow-sm hover:text-zinc-950 sm:p-2 dark:border-white/[0.1] dark:bg-[#141417] dark:text-zinc-400 dark:shadow-none dark:hover:text-white"
              >
                {isPreviewFullScreen ? (
                  <Minimize2 size={13} />
                ) : (
                  <Maximize2 size={13} />
                )}
              </motion.button>
            )}

            <div className="pointer-events-auto flex items-center gap-0.5 rounded-md border border-zinc-200 bg-white p-0.5 shadow-sm dark:border-white/[0.1] dark:bg-[#141417] dark:shadow-none">
              <button
                type="button"
                onClick={() => {
                  setShowPreview(false)
                  setIsPreviewFullScreen(false)
                }}
                className={`relative flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                  !showPreview
                    ? "bg-zinc-100 text-zinc-950 dark:bg-white/[0.1] dark:text-white"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Code2 size={13} />
                <span className="hidden sm:inline">Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className={`relative flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                  showPreview
                    ? "bg-zinc-100 text-zinc-950 dark:bg-white/[0.1] dark:text-white"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Eye size={13} />
                <span className="hidden sm:inline">Preview</span>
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
                  className="absolute top-2 right-2 z-[110] flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#141417] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:text-white sm:top-3 sm:right-4 sm:px-3 sm:text-xs"
                >
                  <Minimize2 size={13} />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          {showBottomPanel && (
            <BottomPanel
              projectId={id}
              height={
                terminalMaximized
                  ? Math.floor(
                      (typeof window !== "undefined"
                        ? window.innerHeight
                        : 900) * 0.68
                    )
                  : terminalHeight
              }
              maximized={terminalMaximized}
              onToggleMaximize={() => setTerminalMaximized((v) => !v)}
              onResizeStart={(e) => startResize("terminal", e)}
              onResetHeight={() => {
                setTerminalMaximized(false)
                setTerminalHeight(256)
                window.localStorage.setItem("astra.terminalHeight", "256")
              }}
              isResizing={resizingPane === "terminal"}
              onClose={() => {
                setShowBottomPanel(false)
                setTerminalMaximized(false)
                setMobilePane((pane) => (pane === "terminal" ? "editor" : pane))
              }}
            />
          )}
        </div>

        {showAiChat && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize AI chat panel"
              onPointerDown={(e) => startResize("chat", e)}
              onDoubleClick={() => {
                setChatWidth(340)
                window.localStorage.setItem("astra.chatWidth", "340")
              }}
              title="Drag to resize · Double-click to reset"
              className="group relative z-20 hidden w-[5px] shrink-0 cursor-col-resize items-center justify-center bg-transparent md:flex"
            >
              <span
                className={`h-full transition-colors ${
                  resizingPane === "chat"
                    ? "w-[2px] bg-blue-500"
                    : "w-px bg-zinc-200 group-hover:w-[2px] group-hover:bg-blue-500/80 dark:bg-white/[0.08]"
                }`}
              />
            </div>

            <div
              style={{ "--chat-w": `${chatWidth}px` }}
              className={`${
                mobilePane === "ai" ? "flex" : "hidden"
              } h-full w-full shrink-0 overflow-hidden md:flex md:w-[var(--chat-w)]`}
            >
              <AiChat
                projectId={id}
                reloadTree={loadTree}
                onClose={() => {
                  setShowAiChat(false)
                  setMobilePane((pane) => (pane === "ai" ? "editor" : pane))
                }}
              />
            </div>
          </>
        )}
      </div>

      {resizingPane && (
        <div
          className={`fixed inset-0 z-[150] ${
            resizingPane === "terminal" ? "cursor-row-resize" : "cursor-col-resize"
          }`}
        />
      )}

      <div className="flex items-center justify-around border-t border-zinc-200 bg-white px-1 py-2 md:hidden dark:border-white/[0.06] dark:bg-[#0f0f12]">
        <button
          type="button"
          onClick={() => {
            setMobilePane("explorer")
            setShowExplorer(true)
          }}
          className={`flex flex-1 flex-col items-center gap-1 py-1 text-[10.5px] font-medium transition-colors ${
            mobilePane === "explorer" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Files size={17} />
          Files
        </button>

        <button
          type="button"
          onClick={() => {
            setMobilePane("editor")
            setShowPreview(false)
            setIsPreviewFullScreen(false)
          }}
          className={`flex flex-1 flex-col items-center gap-1 py-1 text-[10.5px] font-medium transition-colors ${
            mobilePane === "editor" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Code2 size={17} />
          Editor
        </button>

        <button
          type="button"
          onClick={() => {
            setMobilePane("preview")
            setShowPreview(true)
          }}
          className={`flex flex-1 flex-col items-center gap-1 py-1 text-[10.5px] font-medium transition-colors ${
            mobilePane === "preview" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Eye size={17} />
          Preview
        </button>

        <button
          type="button"
          onClick={() => {
            setMobilePane("ai")
            setShowAiChat(true)
          }}
          className={`flex flex-1 flex-col items-center gap-1 py-1 text-[10.5px] font-medium transition-colors ${
            mobilePane === "ai" ? "text-white" : "text-zinc-500"
          }`}
        >
          <Bot size={17} />
          AI
        </button>

        <button
          type="button"
          onClick={() => {
            setShowBottomPanel(true)
            setMobilePane("terminal")
          }}
          className={`flex flex-1 flex-col items-center gap-1 py-1 text-[10.5px] font-medium transition-colors ${
            mobilePane === "terminal" ? "text-white" : "text-zinc-500"
          }`}
        >
          <TerminalSquare size={17} />
          Terminal
        </button>
      </div>
    </div>
  )
}

export default ProjectPage
