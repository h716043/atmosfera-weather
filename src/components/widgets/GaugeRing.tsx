interface GaugeRingProps {
  value: number
  max?: number
  label: string
  sublabel?: string
  color: string
  size?: number
}

export function GaugeRing({ value, max = 100, label, sublabel, color, size = 110 }: GaugeRingProps) {
  const stroke = 9
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value / max))
  const offset = circumference * (1 - pct)

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-subtle)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.7s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        <span className="font-mono-num font-bold text-xl leading-none" style={{ color: 'var(--text-primary)' }}>
          {label}
        </span>
        {sublabel && (
          <span className="text-[10px] font-medium mt-1 leading-tight" style={{ color }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  )
}
