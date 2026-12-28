import type { Language } from '../../types/weather'

interface WindRoseChartProps {
  directions: (number | null)[]
  speeds: (number | null)[]
  lang: Language
}

export function WindRoseChart({ directions, speeds, lang }: WindRoseChartProps) {
  const sectors = 16
  const counts = new Array(sectors).fill(0)
  const speedSums = new Array(sectors).fill(0)

  for (let i = 0; i < directions.length; i++) {
    const dir = directions[i]
    const spd = speeds[i] ?? 0
    if (dir == null) continue
    const idx = Math.round(((dir % 360) + 360) % 360 / (360 / sectors)) % sectors
    counts[idx] += 1
    speedSums[idx] += spd
  }

  const maxCount = Math.max(1, ...counts)
  const cx = 120
  const cy = 120
  const maxR = 84
  const labels = lang === 'tr' ? ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'] : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

  return (
    <svg viewBox="0 0 240 240" className="w-full max-w-[260px] mx-auto">
      {/* Concentric rings */}
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <circle
          key={f}
          cx={cx}
          cy={cy}
          r={maxR * f}
          fill="none"
          stroke="var(--border-color)"
          strokeWidth="1"
          strokeDasharray={f === 1 ? undefined : '2 3'}
        />
      ))}
      {/* Axes */}
      {labels.map((lbl, i) => {
        const ang = ((i * 45 - 90) * Math.PI) / 180
        return (
          <g key={lbl}>
            <line
              x1={cx}
              y1={cy}
              x2={cx + Math.cos(ang) * maxR}
              y2={cy + Math.sin(ang) * maxR}
              stroke="var(--border-color)"
              strokeWidth="0.7"
            />
            <text
              x={cx + Math.cos(ang) * (maxR + 15)}
              y={cy + Math.sin(ang) * (maxR + 15) + 3.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill={i === 0 ? 'var(--accent)' : 'var(--text-muted)'}
            >
              {lbl}
            </text>
          </g>
        )
      })}
      {/* Petals */}
      {counts.map((cnt, i) => {
        if (cnt === 0) return null
        const avg = speedSums[i] / cnt
        const r = Math.max(10, (cnt / maxCount) * maxR)
        const halfSpread = (11.25 - 1.8) * (Math.PI / 180)
        const centerAng = ((i * 22.5 - 90) * Math.PI) / 180
        const x1 = cx + Math.cos(centerAng - halfSpread) * r
        const y1 = cy + Math.sin(centerAng - halfSpread) * r
        const x2 = cx + Math.cos(centerAng + halfSpread) * r
        const y2 = cy + Math.sin(centerAng + halfSpread) * r
        const color =
          avg < 10 ? '#38bdf8' : avg < 20 ? '#34d399' : avg < 32 ? '#facc15' : '#f97316'
        return (
          <path
            key={i}
            d={`M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`}
            fill={color}
            fillOpacity="0.68"
            stroke={color}
            strokeWidth="1"
          >
            <title>{`${Math.round(i * 22.5)}° · ${cnt}h · ${avg.toFixed(1)} km/h`}</title>
          </path>
        )
      })}
      <circle cx={cx} cy={cy} r="4" fill="var(--text-primary)" />
    </svg>
  )
}
