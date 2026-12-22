export function VistaLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vistaPrismGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="55%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
          <linearGradient id="vistaFacetGrad" x1="18" y1="6" x2="18" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="10"
          fill="#110e2b"
          stroke="url(#vistaPrismGrad)"
          strokeWidth="1.6"
        />
        <path
          d="M10.5 11.5L18 26.5L25.5 11.5"
          stroke="url(#vistaPrismGrad)"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M18 11.5L14.5 18.5L18 25.5L21.5 18.5L18 11.5Z" fill="url(#vistaFacetGrad)" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
        VISTA <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">AI</span>
      </span>
    </div>
  );
}
