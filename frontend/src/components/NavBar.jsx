import { useEffect, useState } from "react"
import { ChevronDown, LogOut } from "lucide-react"
import { FiMoon } from "react-icons/fi"
import { IoSunnyOutline } from "react-icons/io5"
import { logout } from "../features/logout"

function NavBar({ userData, onLogout }) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return true
    const theme = window.localStorage.getItem("theme")
    return theme ? theme === "dark" : true
  })
  const [menuOpen, setMenuOpen] = useState(false)

  const name = userData?.name || "Guest"
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "G"

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    onLogout?.()
  }

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark)
  }, [isDark])

  const toggleTheme = () => {
    const next = !isDark
    setIsDark(next)
    window.localStorage.setItem("theme", next ? "dark" : "light")
  }

  return (
    <header className="flex h-14 w-full shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-4 transition-colors duration-200 sm:px-6 dark:border-white/[0.08] dark:bg-[#0A0A0B]">
      <div className="flex shrink-0 items-center gap-2.5">
        <span className="font-display text-[15px] font-semibold tracking-tight text-zinc-950 dark:text-white">
          Astra IDE
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
        >
          {isDark ? <FiMoon size={16} /> : <IoSunnyOutline size={16} />}
        </button>

        <div className="relative ml-1">
          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            className="flex h-8 items-center gap-2 rounded-md pr-2 pl-1 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
          >
            <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-zinc-900 dark:bg-zinc-100">
              {userData?.avatar ? (
                <img
                  src={userData.avatar}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-semibold text-white dark:text-zinc-950">
                  {initials}
                </span>
              )}
            </div>
            <span className="hidden text-[13px] font-medium whitespace-nowrap text-zinc-700 sm:inline dark:text-zinc-200">
              {name}
            </span>
            <ChevronDown
              size={14}
              className={`text-zinc-400 transition-transform duration-150 ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg shadow-black/8 dark:border-white/[0.1] dark:bg-[#141417] dark:shadow-black/50">
              <div className="flex items-center gap-2.5 border-b border-zinc-100 px-3 py-2.5 dark:border-white/[0.07]">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-900 dark:bg-zinc-100">
                  <span className="text-[11px] font-semibold text-white dark:text-zinc-950">
                    {initials}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                    {name}
                  </p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {userData?.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2 text-[13px] text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default NavBar
