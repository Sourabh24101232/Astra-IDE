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
    <div className="flex h-16 w-full items-center gap-6 border-b border-slate-200/70 bg-white/70 px-6 font-sans backdrop-blur-xl transition-colors duration-300 dark:border-white/[0.07] dark:bg-white/[0.03]">
      <div className="flex shrink-0 items-center gap-2.5">
        <span className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
          Astra IDE
        </span>
      </div>

      <div className="flex-1" />

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
        >
          {isDark ? <FiMoon size={18} /> : <IoSunnyOutline size={18} />}
        </button>

        <div className="relative ml-1">
          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            className="flex h-10 items-center gap-2 rounded-lg pr-2 pl-1.5 transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
          >
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-slate-600 to-slate-700 ring-1 ring-black/5 dark:from-slate-200 dark:to-white dark:ring-white/20">
              {userData?.avatar ? (
                <img
                  src={userData.avatar}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[12px] font-semibold text-white dark:text-slate-900">
                  {initials}
                </span>
              )}
            </div>
            <span className="hidden text-[13.5px] font-medium text-slate-700 sm:inline dark:text-slate-200">
              {name}
            </span>
            <ChevronDown
              size={14}
              className={`text-slate-400 transition-transform duration-150 dark:text-slate-500 ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-slate-200 bg-white/95 py-1.5 shadow-xl backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#12121c]/95">
              <div className="flex items-center gap-2.5 border-b border-slate-100 px-3.5 py-2.5 dark:border-white/[0.06]">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-slate-600 to-slate-700 ring-1 ring-black/5 dark:from-slate-200 dark:to-white dark:ring-white/20">
                  <span className="text-[12px] font-semibold text-white dark:text-slate-900">
                    {initials}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-200">
                    {name}
                  </p>
                  <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                    {userData?.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] text-red-500 transition-colors duration-150 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default NavBar
