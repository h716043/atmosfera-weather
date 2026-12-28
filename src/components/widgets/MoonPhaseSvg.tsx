interface MoonPhaseSvgProps {
  phase: number // 0..1
  size?: number
}

export function MoonPhaseSvg({ phase, size = 68 }: MoonPhaseSvgProps) {
  const r = 26
  const cx = 32
  const cy = 32
  const p = ((phase % 1) + 1) % 1

  // Compute SVG terminator path for lit hemisphere
  const cosPhase = Math.cos(p * 2 * Math.PI)
  const rx = Math.abs(cosPhase) * r
  const waxing = p <= 0.5
  const sweepOuter = waxing ? 1 : 0
  const sweepInner =
    p <= 0.25 ? 0 : p <= 0.5 ? 1 : p <= 0.75 ? 0 : 1

  const isNew = p < 0.02 || p > 0.98
  const isFull = p > 0.48 && p < 0.52

  const litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="moonLitGrad" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="65%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="50%" stopColor="#cbd5e1" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r="31" fill="url(#moonGlow)" />
      {/* Dark lunar body */}
      <circle cx={cx} cy={cy} r={r} fill="#1e293b" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
      {/* Subtle craters on dark side */}
      <circle cx={24} cy={26} r="3" fill="#0f172a" opacity="0.5" />
      <circle cx={38} cy={38} r="4" fill="#0f172a" opacity="0.45" />
      {/* Illuminated portion */}
      {isFull ? (
        <circle cx={cx} cy={cy} r={r} fill="url(#moonLitGrad)" />
      ) : !isNew ? (
        <path d={litPath} fill="url(#moonLitGrad)" />
      ) : null}
    </svg>
  )
}
