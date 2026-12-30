import { useEffect, useState } from "react"

const THEME_EVENT = "astra-theme-change"

const readInitialTheme = () => {
  if (typeof window === "undefined") return true
  const saved = window.localStorage.getItem("theme")
  return saved ? saved === "dark" : true
}

export function useTheme() {
  const [isDark, setIsDark] = useState(readInitialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark)
  }, [isDark])

  useEffect(() => {
    const syncTheme = (event) => {
      if (typeof event.detail === "boolean") {
        setIsDark(event.detail)
      } else {
        setIsDark(readInitialTheme())
      }
    }
    window.addEventListener(THEME_EVENT, syncTheme)
    window.addEventListener("storage", syncTheme)
    return () => {
      window.removeEventListener(THEME_EVENT, syncTheme)
      window.removeEventListener("storage", syncTheme)
    }
  }, [])

  const toggleTheme = () => {
    const next = !isDark
    setIsDark(next)
    window.localStorage.setItem("theme", next ? "dark" : "light")
    document.documentElement.classList.toggle("dark", next)
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }))
  }

  return { isDark, toggleTheme }
}
