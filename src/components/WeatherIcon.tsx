import { getWmoMeta } from '../utils/wmo'

interface WeatherIconProps {
  code: number | null | undefined
  isDay?: boolean
  size?: number
  animated?: boolean
  className?: string
}

export function WeatherIcon({
  code,
  isDay = true,
  size = 44,
  animated = true,
  className = '',
}: WeatherIconProps) {
  const { icon } = getWmoMeta(code)
  const animSun = animated ? 'animate-spin-slow' : ''
  const animFloat = animated ? 'animate-float' : ''
  const animRain = animated ? 'animate-rain' : ''
  const animSnow = animated ? 'animate-snow' : ''
  const animBolt = animated ? 'animate-bolt' : ''

  const idSuffix = `${icon}-${isDay ? 'd' : 'n'}`

  const renderSun = (cx = 32, cy = 32, r = 11) => (
    <g>
      <circle cx={cx} cy={cy} r={r * 1.45} fill="#fbbf24" opacity="0.2" />
      <g className={animSun} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {Array.from({ length: 8 }, (_, i) => {
          const ang = (i * Math.PI) / 4
          const x1 = cx + Math.cos(ang) * (r + 3.5)
          const y1 = cy + Math.sin(ang) * (r + 3.5)
          const x2 = cx + Math.cos(ang) * (r + 7.5)
          const y2 = cy + Math.sin(ang) * (r + 7.5)
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fde047"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#sunGrad-${idSuffix})`} />
    </g>
  )

  const renderMoon = (cx = 34, cy = 28, r = 11) => (
    <g className={animFloat}>
      <circle cx={cx} cy={cy} r={r * 1.4} fill="#93c5fd" opacity="0.16" />
      <path
        d={`M ${cx + 2} ${cy - r} A ${r} ${r} 0 1 0 ${cx + r} ${cy + 2} A ${r * 0.78} ${r * 0.78} 0 1 1 ${cx + 2} ${cy - r} Z`}
        fill="#e2e8f0"
      />
      <circle cx={cx - 12} cy={cy - 10} r="1.4" fill="#fde047" />
      <circle cx={cx + 12} cy={cy - 8} r="1" fill="#f8fafc" />
    </g>
  )

  const renderCloud = (dark = false, yOffset = 0) => (
    <g transform={`translate(0, ${yOffset})`} className={animFloat}>
      <path
        d="M19 46h27a9.5 9.5 0 0 0 1.3-18.92A13 13 0 0 0 21.8 24.4 8.8 8.8 0 0 0 19 46Z"
        fill={dark ? `url(#cloudDark-${idSuffix})` : `url(#cloudLight-${idSuffix})`}
      />
    </g>
  )

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sunGrad-${idSuffix}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={`cloudLight-${idSuffix}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={`cloudDark-${idSuffix}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>

      {icon === 'clear' && (isDay ? renderSun(32, 32, 12) : renderMoon(32, 32, 13))}

      {icon === 'partly-cloudy' && (
        <>
          {isDay ? renderSun(40, 22, 9.5) : renderMoon(42, 20, 8.5)}
          {renderCloud(false, 2)}
        </>
      )}

      {icon === 'cloudy' && (
        <>
          <g transform="translate(8, -10) scale(0.8)" opacity="0.65">
            {renderCloud(true, 0)}
          </g>
          {renderCloud(false, 2)}
        </>
      )}

      {icon === 'fog' && (
        <>
          {renderCloud(false, -4)}
          <line x1="14" y1="45" x2="50" y2="45" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
          <line x1="18" y1="52" x2="46" y2="52" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </>
      )}

      {(icon === 'drizzle' || icon === 'rain' || icon === 'heavy-rain' || icon === 'freezing-rain') && (
        <>
          {icon === 'drizzle' && isDay && renderSun(42, 20, 7.5)}
          {renderCloud(icon === 'heavy-rain', -4)}
          <g className={animRain}>
            <line x1="23" y1="46" x2="20" y2="53" stroke={icon === 'freezing-rain' ? '#a5f3fc' : '#38bdf8'} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="33" y1="46" x2="30" y2="55" stroke={icon === 'freezing-rain' ? '#a5f3fc' : '#38bdf8'} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="43" y1="46" x2="40" y2="53" stroke={icon === 'freezing-rain' ? '#a5f3fc' : '#38bdf8'} strokeWidth="2.8" strokeLinecap="round" />
            {icon === 'heavy-rain' && (
              <line x1="28" y1="51" x2="25" y2="58" stroke="#0ea5e9" strokeWidth="2.8" strokeLinecap="round" />
            )}
          </g>
        </>
      )}

      {(icon === 'snow' || icon === 'heavy-snow' || icon === 'sleet') && (
        <>
          {renderCloud(false, -4)}
          <g className={animSnow}>
            <circle cx="23" cy="49" r="2.7" fill="#f8fafc" />
            <circle cx="33" cy="52" r="2.9" fill="#e0f2fe" />
            <circle cx="43" cy="48" r="2.5" fill="#f8fafc" />
            {icon === 'heavy-snow' && (
              <>
                <circle cx="28" cy="56" r="2.3" fill="#f8fafc" />
                <circle cx="39" cy="56" r="2.3" fill="#e0f2fe" />
              </>
            )}
          </g>
        </>
      )}

      {(icon === 'thunder' || icon === 'thunder-hail') && (
        <>
          {renderCloud(true, -5)}
          <path
            d="M34 39 L26 51 H32 L29 61 L41 47 H34.5 L38 39 Z"
            fill="#fde047"
            className={animBolt}
          />
          {icon === 'thunder-hail' && (
            <>
              <circle cx="20" cy="50" r="2.4" fill="#bae6fd" className={animSnow} />
              <circle cx="46" cy="52" r="2.4" fill="#bae6fd" className={animSnow} />
            </>
          )}
        </>
      )}
    </svg>
  )
}
