import { useEffect, useState } from 'react'
import { Droplets, ExternalLink, Loader2, Wind } from 'lucide-react'
import { fetchForecast } from '../services/weatherApi'
import type { ForecastResponse, Language, TempUnit } from '../types/weather'
import { tr } from '../utils/i18n'
import { findCurrentHourIndex, formatTemp, formatWind, getTempColor } from '../utils/units'
import { getWmoLabel } from '../utils/wmo'
import { WeatherIcon } from './WeatherIcon'

interface EmbedWidgetProps {
  lat: number
  lon: number
  name: string
  styleMode: 'dark' | 'light' | 'glass'
  unit: TempUnit
  lang: Language
}

export function EmbedWidget({ lat, lon, name, styleMode, unit, lang }: EmbedWidgetProps) {
  const [data, setData] = useState<ForecastResponse | null>(null)
  const [err, setErr] = useState(false)

  useEffect(() => {
    let alive = true
    fetchForecast(lat, lon)
      .then((res) => { if (alive) setData(res) })
      .catch(() => { if (alive) setErr(true) })
    return () => { alive = false }
  }, [lat, lon])

  const isLight = styleMode === 'light'
  const bg =
    styleMode === 'light'
      ? 'linear-gradient(135deg, #f8fafc, #e0f2fe)'
      : styleMode === 'glass'
        ? 'rgba(15, 29, 54, 0.72)'
        : 'linear-gradient(135deg, #070b12, #0f2547)'
  const fg = isLight ? '#0f172a' : '#f8fafc'
  const muted = isLight ? '#475569' : '#94a3b8'
  const border = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)'

  if (err) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-xs" style={{ background: bg, color: fg }}>
        {tr(lang, 'Veri yüklenemedi.', 'Failed to load data.')}
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: bg, color: fg }}>
        <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
      </div>
    )
  }

  const c = data.current
  const d = data.daily
  const h = data.hourly
  const idx = findCurrentHourIndex(h.time, c.time)
  const next12 = h.temperature_2m.slice(idx, idx + 12).map((v) => v ?? c.temperature_2m)
  const minT = Math.min(...next12)
  const maxT = Math.max(...next12)
  const span = Math.max(1, maxT - minT)
  const pts = next12.map((t, i) => `${(i / 11) * 260},${36 - ((t - minT) / span) * 28}`).join(' ')

  return (
    <div
      className="min-h-screen flex items-center justify-center p-3"
      style={{ background: styleMode === 'glass' ? 'transparent' : bg }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-4 shadow-xl backdrop-blur-md"
        style={{ background: bg, color: fg, border: `1px solid ${border}` }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-display font-bold text-lg leading-tight">{name}</div>
            <div className="text-xs mt-0.5" style={{ color: muted }}>
              {getWmoLabel(c.weather_code, lang)}
            </div>
          </div>
          <a
            href={`https://hava.yildizhanpos.com/#lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&name=${encodeURIComponent(name)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(56,189,248,0.18)', color: '#38bdf8' }}
          >
            Atmosfer <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>

        <div className="flex items-center justify-between gap-3 my-3">
          <div className="flex items-center gap-2.5">
            <WeatherIcon code={c.weather_code} isDay={c.is_day === 1} size={56} animated={false} />
            <div>
              <div className="font-mono-num font-bold text-4xl leading-none">
                {formatTemp(c.temperature_2m, unit)}
              </div>
              <div className="text-[11px] font-mono-num mt-1" style={{ color: muted }}>
                {formatTemp(d.temperature_2m_min[0], unit)} / {formatTemp(d.temperature_2m_max[0], unit)}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 text-[11px] font-mono-num" style={{ color: muted }}>
            <span className="flex items-center gap-1"><Droplets className="w-3 h-3 text-sky-400" /> %{c.relative_humidity_2m}</span>
            <span className="flex items-center gap-1"><Wind className="w-3 h-3 text-cyan-400" /> {formatWind(c.wind_speed_10m, 'kmh')}</span>
          </div>
        </div>

        <svg viewBox="0 0 260 40" className="w-full h-9">
          <polyline fill="none" stroke={getTempColor(c.temperature_2m)} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pts} />
        </svg>
      </div>
    </div>
  )
}
