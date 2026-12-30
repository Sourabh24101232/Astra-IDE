import { useEffect, useRef, useState } from "react"
import { Terminal as XTerminal } from "@xterm/xterm"
import { FitAddon } from "@xterm/addon-fit"
import "@xterm/xterm/css/xterm.css"
import { io } from "socket.io-client"
import { Eraser } from "lucide-react"
import { useTheme } from "../hooks/useTheme"

const DARK_XTERM_THEME = {
  background: "#0d0d0f",
  foreground: "#e4e4e7",
  cursor: "#3b82f6",
  selectionBackground: "#1d4ed8",
}

const LIGHT_XTERM_THEME = {
  background: "#fafafa",
  foreground: "#18181b",
  cursor: "#2563eb",
  selectionBackground: "#bfdbfe",
}

function Terminal({ projectId }) {
  const { isDark } = useTheme()
  const containerRef = useRef(null)
  const terminalRef = useRef(null)
  const isDarkRef = useRef(isDark)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    isDarkRef.current = isDark
    if (terminalRef.current) {
      terminalRef.current.options.theme = isDark
        ? DARK_XTERM_THEME
        : LIGHT_XTERM_THEME
    }
  }, [isDark])

  useEffect(() => {
    const container = containerRef.current
    if (!projectId || !container) return undefined

    const terminal = new XTerminal({
      cursorBlink: true,
      cursorStyle: "block",
      fontSize: 13,
      fontFamily: "JetBrains Mono, Menlo, Monaco, Consolas, monospace",
      scrollback: 5000,
      theme: isDarkRef.current ? DARK_XTERM_THEME : LIGHT_XTERM_THEME,
    })

    const fitAddon = new FitAddon()
    terminal.loadAddon(fitAddon)
    terminal.open(container)
    terminalRef.current = terminal

    const fitTerminal = () => {
      try {
        fitAddon.fit()
      } catch {
        // ignore transient fit errors while container is hidden
      }
    }
    fitTerminal()

    const terminalUrl =
      import.meta.env.VITE_TERMINAL_SERVICE_URL ||
      import.meta.env.VITE_SERVER_URL

    if (!terminalUrl) {
      terminal.write("\r\n\x1b[31mVITE_TERMINAL_SERVICE_URL missing\x1b[0m\r\n")
      return () => {
        terminal.dispose()
        terminalRef.current = null
      }
    }

    const socket = io(terminalUrl, {
      transports: ["websocket"],
      withCredentials: true,
    })

    socket.on("connect", () => {
      setConnected(true)
      fitTerminal()
      socket.emit("terminal:init", {
        projectId,
        rows: terminal.rows,
        cols: terminal.cols,
      })
    })

    socket.on("terminal:data", (data) => {
      terminal.write(String(data || ""))
    })

    socket.on("terminal:ready", () => {
      fitTerminal()
      socket.emit("terminal:resize", {
        rows: terminal.rows,
        cols: terminal.cols,
      })
      terminal.focus()
    })

    const input = terminal.onData((data) => {
      if (!socket.connected) return
      socket.emit("terminal:write", data)
    })

    const resizeTerminal = () => {
      fitTerminal()
      if (!socket.connected) return
      socket.emit("terminal:resize", {
        cols: terminal.cols,
        rows: terminal.rows,
      })
    }

    window.addEventListener("resize", resizeTerminal)
    const resizeObserver = new ResizeObserver(resizeTerminal)
    resizeObserver.observe(container)

    const focusTerminal = () => {
      terminal.focus()
    }
    container.addEventListener("click", focusTerminal)

    socket.on("connect_error", (error) => {
      setConnected(false)
      terminal.write(`\r\n\x1b[31m${error.message}\x1b[0m\r\n`)
    })

    socket.on("disconnect", () => {
      setConnected(false)
    })

    return () => {
      window.removeEventListener("resize", resizeTerminal)
      resizeObserver.disconnect()
      container.removeEventListener("click", focusTerminal)
      input.dispose()
      socket.disconnect()
      terminal.dispose()
      terminalRef.current = null
    }
  }, [projectId])

  const clearTerminal = () => {
    const terminal = terminalRef.current
    if (!terminal) return
    terminal.clear()
    terminal.write("\x1b[2J\x1b[H")
    terminal.focus()
  }

  return (
    <div className="flex h-full flex-col bg-[#fafafa] transition-colors duration-200 dark:bg-[#0d0d0f]">
      <div className="flex h-7 shrink-0 items-center justify-between border-b border-zinc-200 px-3 dark:border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              connected ? "bg-emerald-500" : "bg-zinc-400 dark:bg-zinc-600"
            }`}
          />
          <span className="font-mono text-[11px] text-zinc-500">
            {connected ? "connected" : "disconnected"}
          </span>
        </div>
        <button
          type="button"
          onClick={clearTerminal}
          title="Clear terminal"
          aria-label="Clear terminal"
          className="rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Eraser size={12} />
        </button>
      </div>

      <div
        ref={containerRef}
        className="min-h-0 flex-1 cursor-text overflow-hidden"
      />
    </div>
  )
}

export default Terminal
