function BrandLogo({ size = 24, showText = true, textClassName = "" }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#2563EB" />
        <path
          d="M16 6.5L7.5 24.5h3.9l4.6-10.2 4.6 10.2h3.9L16 6.5z"
          fill="#FFFFFF"
        />
        <rect x="12.5" y="19.2" width="7" height="2.6" rx="1.3" fill="#93C5FD" />
      </svg>
      {showText && (
        <span
          className={`font-display font-semibold tracking-tight ${textClassName}`}
        >
          Astra IDE
        </span>
      )}
    </span>
  )
}

export default BrandLogo
