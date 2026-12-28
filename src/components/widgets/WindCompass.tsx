import type { Language, WindUnit } from '../../types/weather'
import { convertWind, getWindDirectionLabel, windUnitLabel } from '../../utils/units'

interface WindCompassProps {
  speedKmh: number
  gustKmh?: number
  directionDeg: number
  unit: WindUnit
  lang: Language
  size?: number
}

export function WindCompass({ speedKmh, gustKmh, directionDeg, unit, lang, size = 128 }: WindCompassProps) {
  const cx = 64
  const cy = 64
  const r = 48
  const labels = lang === 'tr' ? ['K', 'D', 'G', 'B'] : ['N', 'E', 'S', 'W']

  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
      {/* Outer ring */}
      <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke="var(--border-color)" strokeWidth="1.5" />
      {/* Tick marks */}
      {Array.from({ length: 36 }, (_, i) => {
        const deg = i * 10
        const rad = ((deg - 90) * Math.PI) / 180
        const isMajor = i % 9 === 0
        const r1 = isMajor ? r - 5 : r - 2
        const r2 = r + 2
        return (
          <line
            key={i}
            x1={cx + Math.cos(rad) * r1}
            y1={cy + Math.sin(rad) * r1}
            x2={cx + Math.cos(rad) * r2}
            y2={cy + Math.sin(rad) * r2}
            stroke={isMajor ? 'var(--accent)' : 'var(--border-strong)'}
            strokeWidth={isMajor ? '2' : '1'}
          />
        )
      })}
      {/* Cardinal letters */}
      <text x={cx} y={14} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent)">{labels[0]}</text>
      <text x={118} y={cy + 3.5} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-muted)">{labels[1]}</text>
      <text x={cx} y={122} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-muted)">{labels[2]}</text>
      <text x={10} y={cy + 3.5} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--text-muted)">{labels[3]}</text>

      {/* Rotating wind needle (meteorological direction: arrow shows where wind blows FROM) */}
      <g
        style={{
          transform: `rotate(${directionDeg}deg)`,
          transformOrigin: `${cx}px ${cy}px`,
          transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <polygon points={`${cx},18 ${cx - 5},32 ${cx + 5},32`} fill="var(--accent)" />
        <circle cx={cx} cy={cy + r - 3} r="3.5" fill="var(--accent-secondary)" />
      </g>

      {/* Center readout */}
      <circle cx={cx} cy={cy} r="28" fill="var(--surface-strong)" stroke="var(--border-color)" strokeWidth="1" />
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--text-primary)" fontFamily="var(--font-mono)">
        {Math.round(convertWind(speedKmh, unit))}
      </text>
      <text x={cx} y={cy + 11} textAnchor="middle" fontSize="8.5" fill="var(--text-muted)" fontFamily="var(--font-mono)">
        {windUnitLabel(unit)} · {getWindDirectionLabel(directionDeg, lang)}
      </text>
      {gustKmh != null && (
        <text x={cx} y={cy + 21} textAnchor="middle" fontSize="7.5" fill="var(--accent-secondary)" fontFamily="var(--font-mono)">
          G:{Math.round(convertWind(gustKmh, unit))}
        </text>
      )}
    </svg>
  )
}
