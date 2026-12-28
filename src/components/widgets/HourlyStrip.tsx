import { Droplets, Wind } from 'lucide-react'
import type { AppSettings, HourlyWeather } from '../../types/weather'
import { t6, tr } from '../../utils/i18n'
import {
  findCurrentHourIndex,
  formatHourLabel,
  formatTemp,
  formatWind,
  getTempColor,
} from '../../utils/units'
import { WeatherIcon } from '../WeatherIcon'

interface HourlyStripProps {
  hourly: HourlyWeather
  currentIso: string
  settings: AppSettings
}

export function HourlyStrip({ hourly, currentIso, settings }: HourlyStripProps) {
  const startIdx = findCurrentHourIndex(hourly.time, currentIso)
  const items = hourly.time.slice(startIdx, startIdx + 24).map((time, offset) => {
    const i = startIdx + offset
    return {
      time,
      temp: hourly.temperature_2m[i] ?? 0,
      code: hourly.weather_code[i] ?? 0,
      isDay: (hourly.is_day[i] ?? 1) === 1,
      prob: hourly.precipitation_probability[i] ?? 0,
      wind: hourly.wind_speed_10m[i] ?? 0,
    }
  })

  const minT = Math.min(...items.map((d) => d.temp))
  const maxT = Math.max(...items.map((d) => d.temp))
  const span = Math.max(1, maxT - minT)

  const sparkW = 1000
  const sparkH = 56
  const coords = items.map((d, idx) => {
    const x = (idx / Math.max(1, items.length - 1)) * sparkW
    const y = sparkH - 12 - ((d.temp - minT) / span) * (sparkH - 22)
    return { x, y, temp: d.temp }
  })
  const points = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const areaPath = `M 0,${sparkH} L ${coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')} L ${sparkW},${sparkH} Z`

  return (
    <div className="app-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Saatlik Tahmin (24 Saat)', 'Hourly Forecast (24 Hours)')}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {t6(settings.language, {
              tr: `Sıcaklık eğrisi, yağış olasılığı (%) ve rüzgâr (${settings.windUnit === 'kmh' ? 'km/sa' : settings.windUnit})`,
              en: `Temperature trend, precip chance (%) & wind (${settings.windUnit})`,
              de: `Temperaturverlauf, Regen (%) & Wind (${settings.windUnit})`,
              fr: `Courbe de température, pluie (%) & vent (${settings.windUnit})`,
              es: `Temperatura, probabilidad de lluvia (%) y viento (${settings.windUnit})`,
              ar: `منحنى الحرارة، احتمال المطر (%) والرياح (${settings.windUnit})`,
            })}
          </p>
        </div>
        <span className="app-pill px-2.5 py-1 rounded-full text-[11px] font-mono-num">
          {formatTemp(minT, settings.tempUnit)} — {formatTemp(maxT, settings.tempUnit)}
        </span>
      </div>

      {/* Gradient Area Sparkline */}
      <div className="w-full mb-3">
        <svg viewBox={`0 0 ${sparkW} ${sparkH}`} preserveAspectRatio="none" className="w-full h-12 overflow-visible">
          <defs>
            <linearGradient id="sparkLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={getTempColor(items[0]?.temp ?? 15)} />
              <stop offset="50%" stopColor={getTempColor(items[Math.floor(items.length / 2)]?.temp ?? 15)} />
              <stop offset="100%" stopColor={getTempColor(items[items.length - 1]?.temp ?? 15)} />
            </linearGradient>
            <linearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={getTempColor(items[Math.floor(items.length / 2)]?.temp ?? 15)} stopOpacity="0.30" />
              <stop offset="100%" stopColor={getTempColor(items[Math.floor(items.length / 2)]?.temp ?? 15)} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#sparkArea)" />
          <polyline
            fill="none"
            stroke="url(#sparkLine)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
          {coords.filter((_, i) => i === 0 || i % 6 === 0 || i === coords.length - 1).map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="4.5" fill={getTempColor(p.temp)} stroke="var(--surface-strong)" strokeWidth="2" />
          ))}
        </svg>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-2">
        {items.map((item, idx) => (
          <div
            key={item.time}
            className="flex flex-col items-center min-w-[78px] px-2.5 py-3 rounded-2xl shrink-0 transition-all"
            style={{
              background: idx === 0 ? 'var(--accent-soft)' : 'var(--surface-subtle)',
              border: idx === 0 ? '1px solid var(--border-strong)' : '1px solid var(--border-color)',
            }}
          >
            <span
              className="text-xs font-medium font-mono-num"
              style={{ color: idx === 0 ? 'var(--accent)' : 'var(--text-secondary)' }}
            >
              {idx === 0 ? tr(settings.language, 'Şimdi', 'Now') : formatHourLabel(item.time, settings.timeFormat)}
            </span>
            <WeatherIcon
              code={item.code}
              isDay={item.isDay}
              size={34}
              animated={!settings.reducedMotion && idx < 4}
              className="my-1.5"
            />
            <span className="font-mono-num font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {formatTemp(item.temp, settings.tempUnit)}
            </span>
            <span
              className="flex items-center gap-0.5 text-[10px] font-mono-num mt-1"
              style={{ color: item.prob >= 25 ? '#38bdf8' : 'var(--text-muted)' }}
            >
              <Droplets className="w-2.5 h-2.5" />
              {item.prob}%
            </span>
            <span
              className="flex items-center gap-0.5 text-[10px] font-mono-num mt-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <Wind className="w-2.5 h-2.5" />
              {formatWind(item.wind, settings.windUnit).split(' ')[0]}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
