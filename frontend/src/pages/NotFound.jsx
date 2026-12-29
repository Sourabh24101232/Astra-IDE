import { useLocation, useNavigate } from "react-router-dom"
import { motion } from "motion/react"
import { ArrowLeft, Code2, Home } from "lucide-react"

function CutePandaMascot() {
  return (
    <div className="relative mx-auto flex h-56 w-64 items-center justify-center sm:h-60 sm:w-72">
      {/* Soft ambient halo behind panda */}
      <div className="pointer-events-none absolute inset-4 rounded-full bg-indigo-500/15 blur-2xl dark:bg-indigo-500/20" />

      {/* Ground shadow pulsing softly with the float */}
      <motion.div
        animate={{ scaleX: [1, 0.92, 1], opacity: [0.22, 0.14, 0.22] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-3 h-4 w-36 rounded-full bg-slate-900 blur-md dark:bg-black"
      />

      <motion.svg
        viewBox="0 0 260 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Cute sad panda mascot holding an unplugged cable"
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        className="relative h-full w-full drop-shadow-lg"
      >
        {/* Unplugged cable curling from the right */}
        <path
          d="M174 176 C202 184, 212 162, 200 148 C191 138, 206 128, 222 134"
          stroke="#475569"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Connector plug head */}
        <g transform="translate(216 125) rotate(18)">
          <rect
            x="0"
            y="2"
            width="16"
            height="12"
            rx="3.5"
            fill="#1e293b"
            stroke="#38bdf8"
            strokeWidth="1.8"
          />
          <line
            x1="16"
            y1="5.5"
            x2="22"
            y2="5.5"
            stroke="#94a3b8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="16"
            y1="10.5"
            x2="22"
            y2="10.5"
            stroke="#94a3b8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <motion.circle
            cx="7"
            cy="8"
            r="2"
            fill="#38bdf8"
            animate={{ opacity: [0.35, 1, 0.35] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </g>

        {/* Ears */}
        <circle
          cx="82"
          cy="52"
          r="21"
          fill="#252c3f"
          stroke="#111827"
          strokeWidth="4"
        />
        <circle cx="84" cy="54" r="10" fill="#3a435c" />
        <circle
          cx="178"
          cy="52"
          r="21"
          fill="#252c3f"
          stroke="#111827"
          strokeWidth="4"
        />
        <circle cx="176" cy="54" r="10" fill="#3a435c" />

        {/* Sitting body */}
        <ellipse
          cx="130"
          cy="166"
          rx="52"
          ry="44"
          fill="#f8fafc"
          stroke="#111827"
          strokeWidth="4"
        />
        {/* Soft belly shading */}
        <ellipse cx="130" cy="176" rx="34" ry="26" fill="#eef2f6" />

        {/* Shoulder / Arm patches */}
        <path
          d="M84 142 C72 156, 76 184, 96 186 C108 187, 112 172, 102 156 C96 146, 92 140, 84 142 Z"
          fill="#252c3f"
          stroke="#111827"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M176 142 C188 156, 184 184, 164 186 C152 187, 148 172, 158 156 C164 146, 168 140, 176 142 Z"
          fill="#252c3f"
          stroke="#111827"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Back sitting feet with cute pink paw pads */}
        <g>
          <ellipse
            cx="88"
            cy="194"
            rx="22"
            ry="20"
            transform="rotate(-18 88 194)"
            fill="#252c3f"
            stroke="#111827"
            strokeWidth="4"
          />
          <ellipse
            cx="86"
            cy="199"
            rx="9"
            ry="7.5"
            transform="rotate(-18 86 199)"
            fill="#f497b6"
          />
          <circle cx="77" cy="188" r="3" fill="#f497b6" />
          <circle cx="85" cy="184" r="3" fill="#f497b6" />
          <circle cx="94" cy="187" r="3" fill="#f497b6" />
        </g>

        <g>
          <ellipse
            cx="172"
            cy="194"
            rx="22"
            ry="20"
            transform="rotate(18 172 194)"
            fill="#252c3f"
            stroke="#111827"
            strokeWidth="4"
          />
          <ellipse
            cx="174"
            cy="199"
            rx="9"
            ry="7.5"
            transform="rotate(18 174 199)"
            fill="#f497b6"
          />
          <circle cx="166" cy="187" r="3" fill="#f497b6" />
          <circle cx="175" cy="184" r="3" fill="#f497b6" />
          <circle cx="183" cy="188" r="3" fill="#f497b6" />
        </g>

        {/* Sleek developer headphone band resting gently across head */}
        <path
          d="M66 96 C66 42, 194 42, 194 96"
          stroke="#4f46e5"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M70 94 C70 46, 190 46, 190 94"
          stroke="#38bdf8"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        {/* Chubby head */}
        <ellipse
          cx="130"
          cy="98"
          rx="62"
          ry="52"
          fill="#ffffff"
          stroke="#111827"
          strokeWidth="4"
        />
        {/* Subtle top head highlight */}
        <ellipse cx="130" cy="64" rx="28" ry="8" fill="#f1f5f9" />

        {/* Headphone earcups */}
        <rect
          x="59"
          y="85"
          width="15"
          height="32"
          rx="7.5"
          fill="#1e293b"
          stroke="#111827"
          strokeWidth="3"
        />
        <rect x="64" y="92" width="4" height="18" rx="2" fill="#38bdf8" />
        <rect
          x="186"
          y="85"
          width="15"
          height="32"
          rx="7.5"
          fill="#1e293b"
          stroke="#111827"
          strokeWidth="3"
        />
        <rect x="192" y="92" width="4" height="18" rx="2" fill="#38bdf8" />

        {/* Tilted eye patches */}
        <ellipse
          cx="103"
          cy="101"
          rx="18"
          ry="15"
          transform="rotate(-22 103 101)"
          fill="#252c3f"
        />
        <ellipse
          cx="157"
          cy="101"
          rx="18"
          ry="15"
          transform="rotate(22 157 101)"
          fill="#252c3f"
        />

        {/* Sad droopy eyebrows */}
        <path
          d="M90 83 Q101 79 111 76"
          stroke="#111827"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M170 83 Q159 79 149 76"
          stroke="#111827"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Blinking sad eyes */}
        <motion.g
          animate={{ scaleY: [1, 1, 0.12, 1, 1] }}
          transition={{
            duration: 4.5,
            repeat: Infinity,
            times: [0, 0.44, 0.48, 0.52, 1],
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "130px 101px" }}
        >
          <circle cx="105" cy="101" r="6.2" fill="#0f172a" />
          <circle cx="107.2" cy="98.6" r="2.2" fill="#ffffff" />
          <circle cx="103" cy="103" r="1" fill="#e2e8f0" />

          <circle cx="155" cy="101" r="6.2" fill="#0f172a" />
          <circle cx="152.8" cy="98.6" r="2.2" fill="#ffffff" />
          <circle cx="157" cy="103" r="1" fill="#e2e8f0" />
        </motion.g>

        {/* Rosy blush cheeks */}
        <ellipse cx="86" cy="119" rx="9" ry="5" fill="#f9a8c4" opacity="0.72" />
        <ellipse cx="174" cy="119" rx="9" ry="5" fill="#f9a8c4" opacity="0.72" />

        {/* Nose */}
        <path
          d="M122.5 110.5 C122.5 107.5, 137.5 107.5, 137.5 110.5 C137.5 114.5, 132.5 118.5, 130 118.5 C127.5 118.5, 122.5 114.5, 122.5 110.5 Z"
          fill="#111827"
        />

        {/* Little downturned sad mouth */}
        <path
          d="M119 130 Q130 121 141 130"
          stroke="#111827"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </motion.svg>
    </div>
  )
}

function NotFound({
  title = "Uh oh",
  description = "The page you're looking for doesn't exist or has been moved. Don't be sad, it will be okay.",
  codeLabel = "404 ERROR",
}) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate("/")
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-slate-50 px-5 py-6 text-slate-900 transition-colors duration-300 dark:bg-[#07070c] dark:text-white">
      {/* Ambient radial glow + subtle grid matching Dashboard/Plan */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_52%),radial-gradient(ellipse_at_bottom_right,_rgba(14,165,233,0.08),_transparent_45%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.16),_transparent_52%),radial-gradient(ellipse_at_bottom_right,_rgba(14,165,233,0.11),_transparent_45%)]" />
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:44px_44px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)]" />

      {/* Minimal top bar matching Plan.jsx */}
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between">
        <button
          type="button"
          onClick={handleGoBack}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-sm font-medium text-slate-600 backdrop-blur transition hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
        >
          <ArrowLeft size={15} />
          Back
        </button>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2 rounded-lg px-2 py-1 transition hover:opacity-90"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 shadow-sm shadow-indigo-500/25">
            <Code2 size={15} className="text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight">Astra IDE</span>
        </button>
      </header>

      {/* Centered 404 focal stack */}
      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center py-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex w-full flex-col items-center"
        >
          <CutePandaMascot />

          <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            {title}
          </h1>

          <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
            {description}
          </p>

          <div className="mt-4 max-w-full truncate rounded-full border border-slate-200/80 bg-white/75 px-3.5 py-1 font-mono text-xs text-slate-500 backdrop-blur dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400">
            {location.pathname}
          </div>

          <div className="mt-7 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("/")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-7 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-opacity hover:opacity-90 sm:w-auto dark:bg-white dark:text-slate-900 dark:shadow-black/30"
            >
              <Home size={15} />
              Go to homepage
            </motion.button>

            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-700 backdrop-blur transition hover:bg-white sm:w-auto dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08]"
            >
              <ArrowLeft size={14} />
              Go back
            </button>
          </div>

          <span className="mt-8 text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase dark:text-slate-600">
            {codeLabel}
          </span>
        </motion.div>
      </main>
    </div>
  )
}

export default NotFound
