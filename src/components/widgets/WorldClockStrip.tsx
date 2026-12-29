import { useEffect, useState } from 'react'
import { Clock, Moon, Sun } from 'lucide-react'
import type { AppSettings, CityLocation, CitySummary } from '../../types/weather'
import { tr } from '../../utils/i18n'

interface WorldClockStripProps {
  summaries: CitySummary[]
  activeCity: CityLocation
  settings: AppSettings
  onSelectCity: (city: CityLocation) => void
}

function getLocalClockInfo(nowMs: number, tz: string, utcOffsetSeconds: number) {
  try {
    const dt = new Date(nowMs)
    const timeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dt)
    const hourNum = Number(timeStr.slice(0, 2))
    return { timeStr, hourNum }
  } catch {
    const shifted = new Date(nowMs + utcOffsetSeconds * 1000)
    const hh = shifted.getUTCHours()
    const mm = shifted.getUTCMinutes()
    return {
      timeStr: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      hourNum: hh,
    }
  }
}

export function WorldClockStrip({ summaries, activeCity, settings, onSelectCity }: WorldClockStripProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000)
    return () => window.clearInterval(id)
  }, [])

  if (summaries.length === 0) return null

  const browserOffsetMin = -new Date(nowMs).getTimezoneOffset()

  return (
    <div className="app-card p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h3 className="font-display font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Dünya Saatleri & İş Saati Uygunluğu', 'World Clocks & Business Hours')}
          </h3>
        </div>
        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {tr(settings.language, 'Yeşil: 09:00–18:00 iş saati', 'Green: 09:00–18:00 business hours')}
        </span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {summaries.map((s) => {
          const { timeStr, hourNum } = getLocalClockInfo(nowMs, s.timezone, s.utcOffsetSeconds)
          const isBusiness = hourNum >= 9 && hourNum < 18
          const isDay = hourNum >= 6 && hourNum < 20
          const diffHours = Math.round(s.utcOffsetSeconds / 60 - browserOffsetMin) / 60
          const diffLabel =
            Math.abs(diffHours) < 0.05
              ? tr(settings.language, 'Aynı', 'Local')
              : `${diffHours > 0 ? '+' : ''}${Number.isInteger(diffHours) ? diffHours : diffHours.toFixed(1)} sa`
          const isActive = activeCity.id === s.city.id

          return (
            <button
              key={s.city.id}
              type="button"
              onClick={() => onSelectCity(s.city)}
              className="shrink-0 min-w-[148px] p-3 rounded-2xl text-left cursor-pointer transition-all hover:opacity-90"
              style={{
                background: 'var(--surface-subtle)',
                border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {s.city.name}
                </span>
                {isDay ? (
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                )}
              </div>

              <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {timeStr}
              </div>

              <div className="flex items-center justify-between gap-2 mt-1.5 text-[10px]">
                <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {diffLabel}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full font-semibold"
                  style={{
                    background: isBusiness ? 'rgba(16,185,129,0.18)' : 'rgba(148,163,184,0.14)',
                    color: isBusiness ? '#34d399' : 'var(--text-muted)',
                  }}
                >
                  {isBusiness ? tr(settings.language, 'Uygun', 'Open') : tr(settings.language, 'Mesai dışı', 'Off')}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
