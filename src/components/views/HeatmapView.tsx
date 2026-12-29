import { useMemo, useState } from 'react'
import { CalendarDays, Droplets, Flame, Sparkles, Sun, Wind } from 'lucide-react'
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import {
  convertTemp,
  convertWind,
  formatDayName,
  formatShortDate,
  formatTemp,
  formatWind,
  getTempColor,
  windUnitLabel,
} from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { CommutePlannerCard } from '../widgets/CommutePlannerCard'
import { EventPlannerCard } from '../widgets/EventPlannerCard'
import { LifestylePlannerCard } from '../widgets/LifestylePlannerCard'

interface HeatmapViewProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

type MatrixMetric = 'temp' | 'precip' | 'wind' | 'uv'

function cellColor(metric: MatrixMetric, val: number): string {
  if (metric === 'temp') return getTempColor(val)
  if (metric === 'precip') {
    if (val < 10) return 'rgba(148, 163, 184, 0.16)'
    if (val < 30) return '#38bdf866'
    if (val < 60) return '#0ea5e9aa'
    if (val < 85) return '#2563ebcc'
    return '#4f46e5ee'
  }
  if (metric === 'wind') {
    if (val < 10) return '#38bdf855'
    if (val < 20) return '#10b981aa'
    if (val < 32) return '#facc15cc'
    if (val < 48) return '#f97316dd'
    return '#ef4444ee'
  }
  // UV
  if (val < 0.5) return 'rgba(148, 163, 184, 0.14)'
  if (val < 3) return '#10b98199'
  if (val < 6) return '#eab308cc'
  if (val < 8) return '#f97316dd'
  return '#a855f7ee'
}

export function HeatmapView({ city, bundle, settings }: HeatmapViewProps) {
  const [metric, setMetric] = useState<MatrixMetric>('temp')
  const [selectedCell, setSelectedCell] = useState<{ dayIdx: number; hour: number } | null>(null)

  const h = bundle.forecast.hourly
  const d = bundle.forecast.daily

  // Reshape flat hourly arrays into 14 x 24 matrix
  const matrix = useMemo(() => {
    const days: Array<{ date: string; hours: Array<{ hour: number; idx: number; temp: number; precip: number; wind: number; uv: number; code: number }> }> = []
    for (let dayIdx = 0; dayIdx < Math.min(14, d.time.length); dayIdx++) {
      const dateStr = d.time[dayIdx]
      const hours = []
      for (let hr = 0; hr < 24; hr++) {
        const idx = dayIdx * 24 + hr
        hours.push({
          hour: hr,
          idx,
          temp: h.temperature_2m[idx] ?? 0,
          precip: h.precipitation_probability[idx] ?? 0,
          wind: h.wind_speed_10m[idx] ?? 0,
          uv: h.uv_index[idx] ?? 0,
          code: h.weather_code[idx] ?? 0,
        })
      }
      days.push({ date: dateStr, hours })
    }
    return days
  }, [h, d.time])

  const firstDate = d.time[0]
  // Smart "Best-Time" Finder across next 14 days
  const bestTimes = useMemo(() => {
    let warmest = { day: 0, hr: 12, val: -999 }
    let coldest = { day: 0, hr: 6, val: 999 }
    let calmestDay = { day: 0, hr: 9, val: 999 }
    let bestRun = { day: 0, hr: 8, score: -999, temp: 0, wind: 0, precip: 0 }
    let bestDryStart = { day: 0, hr: 0, sumProb: 9999 }

    for (const dayObj of matrix) {
      const di = matrix.indexOf(dayObj)
      for (const cell of dayObj.hours) {
        if (cell.temp > warmest.val) warmest = { day: di, hr: cell.hour, val: cell.temp }
        if (cell.temp < coldest.val) coldest = { day: di, hr: cell.hour, val: cell.temp }
        if (cell.hour >= 6 && cell.hour <= 20) {
          if (cell.wind < calmestDay.val) calmestDay = { day: di, hr: cell.hour, val: cell.wind }
          const runScore = 100 - Math.abs(cell.temp - 15) * 3 - cell.precip * 0.9 - cell.wind * 1.4 - Math.max(0, cell.uv - 6) * 4
          if (runScore > bestRun.score) {
            bestRun = { day: di, hr: cell.hour, score: runScore, temp: cell.temp, wind: cell.wind, precip: cell.precip }
          }
        }
        // Best 6-hour dry daytime window
        if (cell.hour >= 8 && cell.hour <= 16) {
          const sum = dayObj.hours.slice(cell.hour, cell.hour + 6).reduce((a, b) => a + b.precip, 0)
          if (sum < bestDryStart.sumProb) bestDryStart = { day: di, hr: cell.hour, sumProb: sum }
        }
      }
    }

    const fmtSlot = (di: number, hr: number) =>
      `${formatDayName(matrix[di]?.date ?? firstDate, settings.language, di)} ${String(hr).padStart(2, '0')}:00`

    return {
      warmest: { when: fmtSlot(warmest.day, warmest.hr), val: formatTemp(warmest.val, settings.tempUnit, 1), day: warmest.day, hr: warmest.hr },
      coldest: { when: fmtSlot(coldest.day, coldest.hr), val: formatTemp(coldest.val, settings.tempUnit, 1), day: coldest.day, hr: coldest.hr },
      calmest: { when: fmtSlot(calmestDay.day, calmestDay.hr), val: formatWind(calmestDay.val, settings.windUnit), day: calmestDay.day, hr: calmestDay.hr },
      bestRun: { when: fmtSlot(bestRun.day, bestRun.hr), val: `${formatTemp(bestRun.temp, settings.tempUnit)} · %${bestRun.precip}`, day: bestRun.day, hr: bestRun.hr },
      bestDry: { when: `${fmtSlot(bestDryStart.day, bestDryStart.hr)} (+6h)`, val: `~%${Math.round(bestDryStart.sumProb / 6)}`, day: bestDryStart.day, hr: bestDryStart.hr },
    }
  }, [matrix, firstDate, settings.language, settings.tempUnit, settings.windUnit])

  const inspected = selectedCell ? matrix[selectedCell.dayIdx]?.hours[selectedCell.hour] : null

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Header & Metric Switch */}
      <div className="app-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: '14 Gün × 24 Saat Isı Haritası & En İyi Zaman Bulucu',
                en: '14-Day × 24h Heatmap & Best-Time Finder',
                de: '14-Tage × 24h Heatmap & Bestzeit-Finder',
                fr: 'Carte Thermique 14j × 24h',
                es: 'Mapa de Calor 14d × 24h',
                ar: 'خريطة حرارية 14 يوماً × 24 ساعة',
              })}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {city.name} · {t6(settings.language, {
                tr: 'Detayları görmek için herhangi bir hücreye tıklayın.',
                en: 'Click any cell to inspect exact hourly weather.',
                de: 'Zelle anklicken für Details.',
                fr: 'Cliquez sur une cellule pour les détails.',
                es: 'Haz clic en una celda para ver detalles.',
                ar: 'انقر على أي خلية لعرض تفاصيل الساعة.',
              })}
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-full gap-0.5 flex-wrap" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
          {([
            { id: 'temp', label: t6(settings.language, { tr: 'Sıcaklık', en: 'Temp', de: 'Temp', fr: 'Temp', es: 'Temp', ar: 'حرارة' }), Icon: Flame },
            { id: 'precip', label: t6(settings.language, { tr: 'Yağış %', en: 'Rain %', de: 'Regen %', fr: 'Pluie %', es: 'Lluvia %', ar: 'مطر %' }), Icon: Droplets },
            { id: 'wind', label: t6(settings.language, { tr: 'Rüzgâr', en: 'Wind', de: 'Wind', fr: 'Vent', es: 'Viento', ar: 'رياح' }), Icon: Wind },
            { id: 'uv', label: 'UV', Icon: Sun },
          ] as const).map(({ id, label, Icon }) => {
            const active = metric === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMetric(id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
                style={{
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Best-Time Finder Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          {
            title: t6(settings.language, { tr: 'En Sıcak An', en: 'Warmest Peak', de: 'Wärmste Zeit', fr: 'Plus chaud', es: 'Más cálido', ar: 'الأكثر دفئاً' }),
            data: bestTimes.warmest,
            color: '#fb923c',
          },
          {
            title: t6(settings.language, { tr: 'En Serin An', en: 'Coldest Hour', de: 'Kälteste Zeit', fr: 'Plus froid', es: 'Más frío', ar: 'الأبرد' }),
            data: bestTimes.coldest,
            color: '#38bdf8',
          },
          {
            title: t6(settings.language, { tr: 'En Kuru 6s Pencere', en: 'Driest 6h Window', de: 'Trockenste 6h', fr: '6h les plus sèches', es: '6h más secas', ar: 'أجف 6 ساعات' }),
            data: bestTimes.bestDry,
            color: '#10b981',
          },
          {
            title: t6(settings.language, { tr: 'En Sakin Rüzgâr', en: 'Calmest Wind', de: 'Ruhigster Wind', fr: 'Vent le plus calme', es: 'Viento más calmo', ar: 'أهدأ رياح' }),
            data: bestTimes.calmest,
            color: '#22d3ee',
          },
          {
            title: t6(settings.language, { tr: 'En İdeal Koşu Saati', en: 'Best Run Slot', de: 'Beste Laufzeit', fr: 'Meilleure course', es: 'Mejor hora correr', ar: 'أفضل وقت للجري' }),
            data: bestTimes.bestRun,
            color: '#a78bfa',
          },
        ].map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={() => setSelectedCell({ dayIdx: card.data.day, hour: card.data.hr })}
            className="app-card app-card-interactive p-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Sparkles className="w-3 h-3" style={{ color: card.color }} />
              {card.title}
            </div>
            <div className="font-mono-num font-bold text-base mt-1" style={{ color: card.color }}>
              {card.data.val}
            </div>
            <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
              {card.data.when}
            </div>
          </button>
        ))}
      </div>

      {/* Selected Cell Inspector */}
      {inspected && selectedCell && (
        <div className="app-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3" style={{ borderLeft: '4px solid var(--accent)' }}>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-display font-bold" style={{ color: 'var(--text-primary)' }}>
              {formatDayName(matrix[selectedCell.dayIdx].date, settings.language, selectedCell.dayIdx)} ({formatShortDate(matrix[selectedCell.dayIdx].date, settings.language)}) · {String(inspected.hour).padStart(2, '0')}:00
            </span>
            <span className="app-pill px-2.5 py-0.5 rounded-full text-xs">
              {getWmoLabel(inspected.code, settings.language)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num" style={{ color: 'var(--text-secondary)' }}>
            <span><strong style={{ color: 'var(--text-primary)' }}>{formatTemp(inspected.temp, settings.tempUnit, 1)}</strong></span>
            <span>%{inspected.precip}</span>
            <span>{formatWind(inspected.wind, settings.windUnit)}</span>
            <span>UV {inspected.uv.toFixed(1)}</span>
          </div>
        </div>
      )}

      {/* Heatmap Matrix */}
      <div className="app-card p-4 overflow-x-auto">
        <div className="min-w-[820px]">
          {/* Hour headers */}
          <div className="grid grid-cols-[100px_repeat(24,minmax(0,1fr))] gap-1 mb-1.5 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
            <div />
            {Array.from({ length: 24 }, (_, hr) => (
              <div key={hr} className="text-center font-semibold">
                {hr % 2 === 0 ? String(hr).padStart(2, '0') : ''}
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            {matrix.map((dayObj, di) => (
              <div key={dayObj.date} className="grid grid-cols-[100px_repeat(24,minmax(0,1fr))] gap-1 items-center">
                <div className="pr-2 text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {formatDayName(dayObj.date, settings.language, di)}{' '}
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {dayObj.date.slice(8, 10)}.{dayObj.date.slice(5, 7)}
                  </span>
                </div>
                {dayObj.hours.map((cell) => {
                  const val =
                    metric === 'temp'
                      ? cell.temp
                      : metric === 'precip'
                        ? cell.precip
                        : metric === 'wind'
                          ? cell.wind
                          : cell.uv
                  const display =
                    metric === 'temp'
                      ? Math.round(convertTemp(cell.temp, settings.tempUnit))
                      : metric === 'precip'
                        ? cell.precip
                        : metric === 'wind'
                          ? Math.round(convertWind(cell.wind, settings.windUnit))
                          : cell.uv.toFixed(0)
                  const isSelected = selectedCell?.dayIdx === di && selectedCell?.hour === cell.hour
                  return (
                    <button
                      key={cell.hour}
                      type="button"
                      onClick={() => setSelectedCell({ dayIdx: di, hour: cell.hour })}
                      title={`${formatShortDate(dayObj.date, settings.language)} ${String(cell.hour).padStart(2, '0')}:00 · ${display}${metric === 'temp' ? '°' : metric === 'precip' ? '%' : metric === 'wind' ? ` ${windUnitLabel(settings.windUnit)}` : ' UV'}`}
                      className="h-7 rounded-md text-[10px] font-mono-num font-bold flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                      style={{
                        background: cellColor(metric, val),
                        color: metric === 'temp' || (metric === 'wind' && val >= 20) ? '#0f172a' : 'var(--text-primary)',
                        outline: isSelected ? '2px solid #ffffff' : 'none',
                        zIndex: isSelected ? 2 : 0,
                      }}
                    >
                      {metric === 'precip' && cell.precip < 10 ? '' : metric === 'uv' && cell.uv < 0.5 ? '' : display}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Event Planner, Commute Analysis & Lifestyle Planner */}
      <EventPlannerCard bundle={bundle} settings={settings} />
      <CommutePlannerCard bundle={bundle} settings={settings} />
      <LifestylePlannerCard bundle={bundle} settings={settings} />
    </div>
  )
}
