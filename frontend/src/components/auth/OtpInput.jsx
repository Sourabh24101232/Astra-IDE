import { useRef } from "react"

function OtpInput({
  value = "",
  onChange,
  length = 6,
  disabled = false,
  error = false,
}) {
  const inputsRef = useRef([])
  const digits = Array.from({ length }, (_, idx) => value[idx] || "")

  const focusBox = (index) => {
    const target = inputsRef.current[index]
    if (target) {
      target.focus()
      target.select()
    }
  }

  const updateValue = (nextDigits) => {
    onChange?.(nextDigits.join("").slice(0, length))
  }

  const handleChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, "")
    if (!cleaned) {
      const next = [...digits]
      next[index] = ""
      updateValue(next)
      return
    }

    const next = [...digits]
    if (cleaned.length > 1) {
      cleaned
        .slice(0, length - index)
        .split("")
        .forEach((char, offset) => {
          next[index + offset] = char
        })
      updateValue(next)
      focusBox(Math.min(index + cleaned.length, length - 1))
      return
    }

    next[index] = cleaned
    updateValue(next)
    if (index < length - 1) {
      focusBox(index + 1)
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits]
        next[index] = ""
        updateValue(next)
      } else if (index > 0) {
        const next = [...digits]
        next[index - 1] = ""
        updateValue(next)
        focusBox(index - 1)
      }
      e.preventDefault()
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault()
      focusBox(index - 1)
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault()
      focusBox(index + 1)
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length)
    if (!pasted) return

    const next = Array.from({ length }, (_, idx) => pasted[idx] || "")
    updateValue(next)
    focusBox(Math.min(pasted.length - 1, length - 1))
  }

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-2.5">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          disabled={disabled}
          aria-label={`OTP digit ${index + 1}`}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-10 sm:h-13 sm:w-12 rounded-xl border bg-white/[0.04] text-center text-lg font-semibold text-white outline-none transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? "border-red-500/70 focus:border-red-400 focus:ring-2 focus:ring-red-500/20"
              : "border-white/10 hover:border-white/20 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/25"
          }`}
        />
      ))}
    </div>
  )
}

export default OtpInput
