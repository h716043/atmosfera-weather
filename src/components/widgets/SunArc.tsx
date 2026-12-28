import type { Language, TimeFormat } from '../../types/weather'
import { getSolarWindows } from '../../utils/astronomy'
import { formatTimeFromIso } from '../../utils/units'

interface SunArcProps {
  sunriseIso: string | null | undefined
  sunsetIso: string | null | undefined
  currentIso: string | null | undefined
  timeFormat: TimeFormat
  lang: Language
  compact?: boolean
}

export function SunArc({ sunriseIso, sunsetIso, currentIso, timeFormat, lang, compact = false }: SunArcProps) {
  const win = getSolarWindows(sunriseIso, sunsetIso, currentIso)
  const clamped = Math.max(0, Math.min(1, win.progress))
  const isDayNow = win.progress >= 0 && win.progress <= 1

  const w = 280
  const h = compact ? 112 : 132
  const cx = w / 2
  const cy = h - 18
  const rx = 108
  const ry = compact ? 74 : 90

  const angle = Math.PI - clamped * Math.PI
  const sunX = cx + rx * Math.cos(angle)
  const sunY = cy - ry * Math.sin(angle)

  const pathFull = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`
  const pathActive = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="sunArcGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="50%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        {/* Horizon line */}
        <line x1="14" y1={cy} x2={w - 14} y2={cy} stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="3 4" />
        {/* Base dashed arc */}
        <path d={pathFull} fill="none" stroke="var(--border-color)" strokeWidth="3" strokeDasharray="4 4" />
        {/* Elapsed arc */}
        {isDayNow && (
          <path d={pathActive} fill="none" stroke="url(#sunArcGrad)" strokeWidth="3.5" strokeLinecap="round" />
        )}
        {/* Golden markers */}
        <circle cx={cx - rx} cy={cy} r="4" fill="#fb923c" />
        <circle cx={cx + rx} cy={cy} r="4" fill="#f97316" />
        {/* Current Sun orb */}
        {isDayNow && (
          <g>
            <circle cx={sunX} cy={sunY} r="14" fill="#fde047" opacity="0.22" />
            <circle cx={sunX} cy={sunY} r="7" fill="#fef08a" stroke="#f59e0b" strokeWidth="2" />
          </g>
        )}
        {/* Status text */}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          fontSize="11"
          fill="var(--text-muted)"
          fontFamily="var(--font-sans)"
        >
          {isDayNow
            ? `${lang === 'tr' ? 'Gün İlerlemesi' : 'Day Progress'}: %${Math.round(clamped * 100)}`
            : lang === 'tr'
              ? 'Güneş Ufkun Altında'
              : 'Sun Below Horizon'}
        </text>
      </svg>

      <div className="flex items-center justify-between text-xs mt-1 px-1">
        <div>
          <div style={{ color: 'var(--text-muted)' }}>{lang === 'tr' ? 'Gün Doğumu' : 'Sunrise'}</div>
          <div className="font-mono-num font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            {formatTimeFromIso(sunriseIso, timeFormat)}
          </div>
        </div>
        {!compact && (
          <div className="text-center">
            <div style={{ color: 'var(--text-muted)' }}>{lang === 'tr' ? 'Altın Saat (Akşam)' : 'Golden Hour'}</div>
            <div className="font-mono-num text-xs font-medium" style={{ color: '#fbbf24' }}>
              {win.goldenEvening}
            </div>
          </div>
        )}
        <div className="text-right">
          <div style={{ color: 'var(--text-muted)' }}>{lang === 'tr' ? 'Gün Batımı' : 'Sunset'}</div>
          <div className="font-mono-num font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            {formatTimeFromIso(sunsetIso, timeFormat)}
          </div>
        </div>
      </div>
    </div>
  )
}
