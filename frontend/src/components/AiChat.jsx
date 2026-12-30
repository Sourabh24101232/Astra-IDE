import { useCallback, useEffect, useRef, useState } from "react"
import { DiffEditor } from "@monaco-editor/react"
import { AnimatePresence, motion } from "motion/react"
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  FileDiff,
  FileMinus,
  FilePen,
  FilePlus2,
  FolderPlus,
  ListTree,
  Loader2,
  Send,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react"
import { api } from "../utils/axios"
import { useTheme } from "../hooks/useTheme"

const TOOL_META = {
  folder_created: {
    icon: FolderPlus,
    color: "text-sky-400",
    label: "Created folder",
  },
  file_created: {
    icon: FilePlus2,
    color: "text-emerald-400",
    label: "Created file",
  },
  file_updated: {
    icon: FilePen,
    color: "text-amber-400",
    label: "Updated file",
  },
  file_deleted: {
    icon: FileMinus,
    color: "text-red-400",
    label: "Deleted file",
  },
}

const AGENT_META = {
  supervisor: {
    icon: Compass,
    label: "Supervisor",
    className: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  },
  qa: {
    icon: Bot,
    label: "Q&A",
    className: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  },
  planner: {
    icon: ListTree,
    label: "Planner",
    className: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  },
  coder: {
    icon: Code2,
    label: "Coder",
    className: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  },
  reviewer: {
    icon: ShieldCheck,
    label: "Reviewer",
    className: "border-amber-500/25 bg-amber-500/10 text-amber-300",
  },
}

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

const detectDiffLanguage = (name = "", fallback = "plaintext") => {
  const lower = name.toLowerCase()
  if (lower === ".env" || lower.startsWith(".env.")) return "ini"
  const ext = lower.includes(".") ? lower.split(".").pop() : ""
  return LANGUAGE_MAP[ext] || fallback || "plaintext"
}

const hydrateHistory = (docs = []) => {
  const items = []
  docs.forEach((doc, idx) => {
    const baseId = doc._id || `hist-${idx}`
    if (doc.role === "user") {
      items.push({ id: baseId, role: "user", content: doc.content || "" })
      return
    }
    const meta = doc.meta || {}
    if (Array.isArray(meta.agents)) {
      meta.agents.forEach((agent, aIdx) => {
        items.push({
          id: `${baseId}-agent-${aIdx}`,
          role: "agent",
          agent,
        })
      })
    }
    if (meta.plan) {
      items.push({
        id: `${baseId}-plan`,
        role: "plan",
        content: meta.plan,
      })
    }
    if (Array.isArray(meta.operations)) {
      meta.operations.forEach((op, opIdx) => {
        const node = op.file || op.folder || {}
        items.push({
          id: `${baseId}-op-${opIdx}`,
          role: "tool",
          toolType: op.operation,
          detail: node.name || "",
          language: node.language || "plaintext",
          beforeContent: op.beforeContent,
          afterContent: op.afterContent,
        })
      })
    }
    if (meta.review?.status) {
      items.push({
        id: `${baseId}-review`,
        role: "review",
        status: meta.review.status,
        feedback: meta.review.feedback || "",
        revisionCount: meta.review.revisionCount || 0,
      })
    }
    if (doc.content) {
      items.push({
        id: baseId,
        role: "assistant",
        content: doc.content,
      })
    }
  })
  return items
}

function AgentBadge({ agent, route }) {
  const meta = AGENT_META[agent]
  if (!meta) return null
  const Icon = meta.icon
  return (
    <motion.div
      initial={{ opacity: 0, y: -3 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center"
    >
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${meta.className}`}
      >
        <Icon size={11} />
        <span>{meta.label}</span>
        {route && <span className="opacity-70">&middot; {route}</span>}
      </span>
    </motion.div>
  )
}

function PlanCard({ content }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <motion.div
      initial={{ opacity: 0, y: -3 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border border-sky-500/20 bg-sky-500/[0.06] text-[11.5px] text-zinc-300"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-2.5 py-1.5 text-left font-medium text-sky-300 hover:bg-sky-500/[0.06]"
      >
        <span className="flex items-center gap-1.5">
          <ListTree size={12} />
          Implementation Plan
        </span>
        {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>
      {expanded && (
        <pre className="max-h-48 overflow-y-auto border-t border-sky-500/15 px-2.5 py-2 font-sans whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">
          {content}
        </pre>
      )}
    </motion.div>
  )
}

function ReviewBadge({ status, revisionCount }) {
  const approved = status === "approved"
  return (
    <motion.div
      initial={{ opacity: 0, y: -3 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center"
    >
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${
          approved
            ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
            : "border-amber-500/25 bg-amber-500/10 text-amber-300"
        }`}
      >
        <ShieldCheck size={11} />
        <span>{approved ? "Review approved" : "Changes requested"}</span>
        {!approved && revisionCount > 0 && (
          <span className="opacity-70">&middot; Retry {revisionCount}</span>
        )}
      </span>
    </motion.div>
  )
}

function ToolBadge({
  toolType,
  detail,
  language,
  beforeContent,
  afterContent,
  onViewDiff,
}) {
  const meta = TOOL_META[toolType]
  if (!meta) return null
  const Icon = meta.icon
  const canDiff =
    (toolType === "file_created" || toolType === "file_updated") &&
    afterContent !== undefined

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-center"
    >
      <div className="flex max-w-full items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[11px] text-zinc-400">
        <Icon size={13} className={`shrink-0 ${meta.color}`} />
        <span className="shrink-0">{meta.label}</span>
        {detail && <span className="truncate text-zinc-500">&middot; {detail}</span>}
        {canDiff && (
          <button
            type="button"
            onClick={() =>
              onViewDiff({
                name: detail || "file",
                language: detectDiffLanguage(detail, language),
                beforeContent: beforeContent ?? "",
                afterContent: afterContent ?? "",
                isNew: toolType === "file_created",
              })
            }
            className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-medium text-sky-300 transition-colors hover:bg-sky-500/20 hover:text-sky-200"
          >
            <FileDiff size={10} />
            View Diff
          </button>
        )}
      </div>
    </motion.div>
  )
}

function DiffModal({ diff, isDark, onClose }) {
  useEffect(() => {
    if (!diff) return undefined
    const handleKey = (e) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [diff, onClose])

  return (
    <AnimatePresence>
      {diff && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-white/10 dark:bg-[#111113] dark:shadow-2xl"
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-zinc-200 px-4 dark:border-white/[0.08]">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                <FileDiff size={15} className="text-blue-600 dark:text-blue-400" />
                <span>{diff.name}</span>
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-400">
                  {diff.isNew ? "Created" : "Modified"}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close diff preview"
                className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <X size={15} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <DiffEditor
                original={diff.beforeContent}
                modified={diff.afterContent}
                language={diff.language}
                theme={isDark ? "vs-dark" : "light"}
                options={{
                  readOnly: true,
                  renderSideBySide: true,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  fontSize: 13,
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function AiChat({ projectId, reloadTree, onClose }) {
  const { isDark } = useTheme()
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [activeAgent, setActiveAgent] = useState("")
  const [diffTarget, setDiffTarget] = useState(null)

  const scrollRef = useRef(null)
  const abortRef = useRef(null)
  const seqRef = useRef(0)

  const nextId = useCallback((prefix) => {
    seqRef.current += 1
    return `${prefix}-${Date.now()}-${seqRef.current}`
  }, [])

  useEffect(() => {
    if (!projectId) return undefined
    let cancelled = false

    const fetchHistory = async () => {
      setLoadingHistory(true)
      try {
        const res = await api.get(`/api/ai/history/${projectId}`)
        if (cancelled) return
        const docs = Array.isArray(res.data?.messages) ? res.data.messages : []
        setMessages(hydrateHistory(docs))
      } catch {
        if (!cancelled) setMessages([])
      } finally {
        if (!cancelled) setLoadingHistory(false)
      }
    }

    fetchHistory()
    return () => {
      cancelled = true
    }
  }, [projectId])

  useEffect(() => {
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages, loading])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const handleClearHistory = async () => {
    if (clearing || loading || !projectId) return
    setClearing(true)
    try {
      await api.delete(`/api/ai/history/${projectId}`)
      setMessages([])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("err"),
          role: "assistant",
          error: true,
          content: "Failed to clear chat history.",
        },
      ])
    } finally {
      setClearing(false)
    }
  }

  const handleEvent = useCallback(
    (eventType, data) => {
      if (eventType === "agent_start") {
        const agent = data?.agent || ""
        setActiveAgent(agent)
        setMessages((prev) => {
          const last = prev[prev.length - 1]
          if (
            last?.role === "agent" &&
            last.agent === agent &&
            !data?.route
          ) {
            return prev
          }
          return [
            ...prev,
            {
              id: nextId("agent"),
              role: "agent",
              agent,
              route: data?.route,
            },
          ]
        })
        return
      }

      if (eventType === "plan") {
        if (!data?.plan) return
        setMessages((prev) => [
          ...prev,
          { id: nextId("plan"), role: "plan", content: data.plan },
        ])
        return
      }

      if (eventType === "review") {
        if (!data?.status) return
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("review"),
            role: "review",
            status: data.status,
            feedback: data.feedback || "",
            revisionCount: data.revisionCount || 0,
          },
        ])
        return
      }

      if (
        eventType === "folder_created" ||
        eventType === "file_created" ||
        eventType === "file_updated" ||
        eventType === "file_deleted"
      ) {
        reloadTree?.()
        const node = data?.file || data?.folder || {}
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("tool"),
            role: "tool",
            toolType: eventType,
            detail: node.name || "",
            language: node.language || "plaintext",
            beforeContent: data?.beforeContent,
            afterContent: data?.afterContent,
          },
        ])
        return
      }

      if (eventType === "message") {
        const content = data?.content
        if (!content) return
        setMessages((prev) => {
          const copy = [...prev]
          const last = copy[copy.length - 1]
          if (last?.role === "assistant" && !last.error) {
            copy[copy.length - 1] = { ...last, content }
          } else {
            copy.push({ id: nextId("assistant"), role: "assistant", content })
          }
          return copy
        })
        return
      }

      if (eventType === "error") {
        throw new Error(data?.message || "AI request failed.")
      }
    },
    [nextId, reloadTree]
  )

  const handleChat = async () => {
    const trimmed = message.trim()
    if (!trimmed || loading) return

    setLoading(true)
    setActiveAgent("supervisor")
    setMessage("")

    const historyPayload = messages
      .filter((m) => (m.role === "user" || m.role === "assistant") && !m.error && m.content)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [
      ...prev,
      { id: nextId("user"), role: "user", content: trimmed },
    ])

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SERVER_URL}/api/ai/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          credentials: "include",
          signal: controller.signal,
          body: JSON.stringify({
            projectId,
            message: trimmed,
            history: historyPayload,
          }),
        }
      )

      if (!response.ok) {
        let errorMsg = "AI request failed."
        try {
          const errData = await response.json()
          errorMsg = errData?.message || errData?.detail || errorMsg
        } catch {
          // keep fallback message
        }
        throw new Error(errorMsg)
      }

      if (!response.body) {
        throw new Error("AI streaming is not supported in this browser.")
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const events = buffer.split("\n\n")
          buffer = events.pop() || ""

          for (const eventText of events) {
            if (!eventText.trim()) continue

            let eventType = "message"
            let dataText = ""
            for (const line of eventText.split("\n")) {
              if (line.startsWith("event:")) {
                eventType = line.slice(6).trim()
              } else if (line.startsWith("data:")) {
                dataText += line.slice(5).trim()
              }
            }

            if (!dataText) continue

            let data
            try {
              data = JSON.parse(dataText)
            } catch {
              data = { content: dataText }
            }

            handleEvent(eventType, data)
          }
        }
      } finally {
        reader.releaseLock()
      }
    } catch (error) {
      if (error?.name === "AbortError") return
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("err"),
          role: "assistant",
          error: true,
          content: error?.message || "Something went wrong with AI chat.",
        },
      ])
    } finally {
      abortRef.current = null
      setLoading(false)
      setActiveAgent("")
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleChat()
    }
  }

  const activeLabel = AGENT_META[activeAgent]?.label || "AI"

  return (
    <div className="flex h-full w-full shrink-0 flex-col bg-zinc-50/70 transition-colors duration-200 dark:bg-[#111113]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-zinc-200 px-3 dark:border-white/[0.08]">
        <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-zinc-600 uppercase dark:text-zinc-400">
          <Bot size={14} className="text-blue-600 dark:text-blue-400" />
          Astra IDE Chat
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleClearHistory}
            disabled={clearing || loading || messages.length === 0}
            title="Clear chat history"
            aria-label="Clear chat history"
            className="rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-white/[0.06] dark:hover:text-red-400"
          >
            {clearing ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Trash2 size={13} />
            )}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI chat"
              className="rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {loadingHistory && (
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <Loader2 size={14} className="animate-spin" />
            Loading history...
          </div>
        )}

        {!loadingHistory && messages.length === 0 && (
          <div className="mt-10 px-4 text-center">
            <p className="font-display text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Ask about this workspace
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Request code changes, debug an error, or ask a question about the project files.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            if (msg.role === "agent") {
              return (
                <AgentBadge key={msg.id} agent={msg.agent} route={msg.route} />
              )
            }
            if (msg.role === "plan") {
              return <PlanCard key={msg.id} content={msg.content} />
            }
            if (msg.role === "review") {
              return (
                <ReviewBadge
                  key={msg.id}
                  status={msg.status}
                  revisionCount={msg.revisionCount}
                />
              )
            }
            if (msg.role === "tool") {
              return (
                <ToolBadge
                  key={msg.id}
                  toolType={msg.toolType}
                  detail={msg.detail}
                  language={msg.language}
                  beforeContent={msg.beforeContent}
                  afterContent={msg.afterContent}
                  onViewDiff={setDiffTarget}
                />
              )
            }

            const isUser = msg.role === "user"
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
                className={`flex items-start gap-2 ${
                  isUser ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    isUser
                      ? "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                      : "bg-blue-600/15 text-blue-600 dark:bg-blue-600/20 dark:text-blue-400"
                  }`}
                >
                  {isUser ? <User size={12} /> : <Bot size={12} />}
                </div>
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-[12.5px] ${
                    isUser
                      ? "bg-blue-600 text-white"
                      : msg.error
                        ? "border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
                        : "border border-zinc-200 bg-white text-zinc-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200"
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {loading && (
          <div className="flex items-center gap-2 pl-8 text-xs text-zinc-500">
            <Loader2 size={13} className="animate-spin" />
            <span>{activeLabel} is working...</span>
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200 p-3 dark:border-white/[0.06]">
        <div className="flex items-end gap-2 rounded-md border border-zinc-200 bg-white p-2 transition-colors focus-within:border-blue-600 dark:border-white/[0.1] dark:bg-[#0E0E10] dark:focus-within:border-blue-500">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe a change or ask a question..."
            rows={2}
            className="flex-1 resize-none bg-transparent text-[13px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-200 dark:placeholder:text-zinc-600"
          />
          <button
            type="button"
            onClick={handleChat}
            disabled={loading || !message.trim()}
            aria-label="Send message"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-blue-500"
          >
            {loading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Send size={14} />
            )}
          </button>
        </div>
      </div>

      <DiffModal diff={diffTarget} isDark={isDark} onClose={() => setDiffTarget(null)} />
    </div>
  )
}

export default AiChat
