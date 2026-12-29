import { useMemo } from 'react'
import { Bike, Car, Footprints, Shirt, Sparkles, Timer } from 'lucide-react'
import type { AppSettings, WeatherBundle } from '../../types/weather'
import { t6, tr } from '../../utils/i18n'
import { formatDayName, formatTemp } from '../../utils/units'

interface LifestylePlannerCardProps {
  bundle: WeatherBundle
  settings: AppSettings
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)))
}

function scoreColor(score: number): string {
  if (score >= 78) return '#10b981'
  if (score >= 58) return '#f59e0b'
  return '#f43f5e'
}

export function LifestylePlannerCard({ bundle, settings }: LifestylePlannerCardProps) {
  const { forecast, airQuality } = bundle
  const h = forecast.hourly
  const d = forecast.daily

  const plan = useMemo(() => {
    const daysCount = Math.min(7, d.time.length)
    const aqTimes = airQuality?.hourly?.time ?? []
    const aqPm10 = airQuality?.hourly?.pm10 ?? []

    const rows = Array.from({ length: daysCount }, (_, di) => {
      const dateStr = d.time[di]
      const base = di * 24

      // Daytime window 09..17 for laundry drying
      let tempSum = 0
      let humSum = 0
      let windSum = 0
      let radSum = 0
      let maxProb = 0
      let bestRunScore = -999
      let bestRunHr = 9
      let bestBikeScore = -999
      let bestWalkScore = -999

      for (let hr = 0; hr < 24; hr++) {
        const idx = base + hr
        const t = h.temperature_2m[idx] ?? 15
        const hum = h.relative_humidity_2m[idx] ?? 60
        const w = h.wind_speed_10m[idx] ?? 10
        const p = h.precipitation_probability[idx] ?? 0
        const rad = h.shortwave_radiation[idx] ?? 0
        const uv = h.uv_index[idx] ?? 0

        if (hr >= 9 && hr <= 17) {
          tempSum += t
          humSum += hum
          windSum += w
          radSum += rad
          if (p > maxProb) maxProb = p
        }

        if (hr >= 6 && hr <= 20) {
          const runS = 100 - Math.abs(t - 14) * 3 - p * 0.9 - w * 1.2 - Math.max(0, uv - 6) * 4
          if (runS > bestRunScore) {
            bestRunScore = runS
            bestRunHr = hr
          }
          const bikeS = 100 - Math.abs(t - 19) * 2.5 - p * 1.0 - Math.max(0, w - 12) * 2.2 - Math.max(0, uv - 7) * 3
          if (bikeS > bestBikeScore) bestBikeScore = bikeS
          const walkS = 100 - Math.abs(t - 20) * 2.2 - p * 0.85 - Math.max(0, w - 18) * 1.6 - Math.max(0, uv - 7) * 3
          if (walkS > bestWalkScore) bestWalkScore = walkS
        }
      }

      const avgT = tempSum / 9
      const avgHum = humSum / 9
      const avgWind = windSum / 9
      const avgRad = radSum / 9

      // Estimate drying time (hours)
      const indoorLaundry = maxProb >= 45 || avgT < 4 || avgHum >= 88
      const dryingIndex = Math.max(
        0.2,
        ((avgT + 8) / 28) * 0.9 + ((100 - avgHum) / 60) * 0.9 + Math.min(avgWind, 28) / 36 + Math.min(avgRad, 600) / 800,
      )
      const dryHours = indoorLaundry ? null : Math.max(2, Math.min(14, Math.round(11 / dryingIndex)))

      // Check average PM10 for that day if available
      let pm10Avg: number | null = null
      if (aqTimes.length > 0) {
        const dayPrefix = dateStr.slice(0, 10)
        const vals: number[] = []
        for (let k = 0; k < aqTimes.length; k++) {
          if (aqTimes[k].startsWith(dayPrefix) && aqPm10[k] != null) {
            vals.push(aqPm10[k] as number)
          }
        }
        if (vals.length > 0) pm10Avg = vals.reduce((a, b) => a + b, 0) / vals.length
      }

      // Check next 48 hours precipitation for Car Wash
      let rainNext48 = 0
      let maxProbNext48 = 0
      for (let off = 0; off < 2 && di + off < d.time.length; off++) {
        rainNext48 += d.precipitation_sum[di + off] ?? 0
        maxProbNext48 = Math.max(maxProbNext48, d.precipitation_probability_max[di + off] ?? 0)
      }
      const dusty = pm10Avg != null && pm10Avg >= 50
      const carWashOk = maxProbNext48 < 30 && rainNext48 < 0.8 && !dusty
      const carWashWarn = !carWashOk && maxProbNext48 < 55 && rainNext48 < 2.5

      return {
        di,
        dateStr,
        avgT,
        avgHum,
        avgWind,
        maxProb,
        dryHours,
        indoorLaundry,
        carWashOk,
        carWashWarn,
        pm10Avg,
        dusty,
        runScore: clamp(bestRunScore),
        bikeScore: clamp(bestBikeScore),
        walkScore: clamp(bestWalkScore),
        bestRunHr,
      }
    })

    const bestLaundryDay = rows.filter((r) => r.dryHours != null).sort((a, b) => (a.dryHours ?? 99) - (b.dryHours ?? 99))[0] ?? null
    const bestCarDay = rows.find((r) => r.carWashOk) ?? null
    const bestSportDay = [...rows].sort((a, b) => b.runScore + b.bikeScore - (a.runScore + a.bikeScore))[0] ?? null

    return { rows, bestLaundryDay, bestCarDay, bestSportDay }
  }, [d, h, airQuality])

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: '7 Günlük Akıllı Ev & Yaşam Planlayıcı',
                en: '7-Day Home & Lifestyle Planner',
                de: '7-Tage Haushalts- & Freizeitplaner',
                fr: 'Planificateur Maison & Loisirs 7j',
                es: 'Planificador Hogar y Deporte 7d',
                ar: 'مخطط المنزل والأنشطة لـ 7 أيام',
              })}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(
                settings.language,
                'Çamaşır kuruma süresi, 48 saat yağış/toz kontrollü araba yıkama penceresi ve haftalık spor matrisi.',
                'Outdoor laundry drying estimate, 48h dry car-wash window, and weekly activity score matrix.',
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Highlights strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-3.5 rounded-2xl flex items-start gap-2.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
          <Shirt className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
          <div>
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'En İyi Çamaşır Günü', 'Best Laundry Day')}
            </div>
            <div className="mt-0.5 font-mono-num" style={{ color: plan.bestLaundryDay ? '#10b981' : 'var(--text-muted)' }}>
              {plan.bestLaundryDay
                ? `${formatDayName(plan.bestLaundryDay.dateStr, settings.language, plan.bestLaundryDay.di)} · ~${plan.bestLaundryDay.dryHours} ${tr(settings.language, 'saat', 'hrs')}`
                : tr(settings.language, 'Bu hafta içeride kurutma önerilir', 'Indoor drying recommended')}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl flex items-start gap-2.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
          <Car className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <div>
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Araba Yıkama Penceresi', 'Car Wash Window')}
            </div>
            <div className="mt-0.5 font-mono-num" style={{ color: plan.bestCarDay ? '#10b981' : '#f59e0b' }}>
              {plan.bestCarDay
                ? `${formatDayName(plan.bestCarDay.dateStr, settings.language, plan.bestCarDay.di)} · ${tr(settings.language, '48 saat kuru', '48h dry')}`
                : tr(settings.language, '48 saatlik tam kuru aralık yok', 'No clean 48h dry window')}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl flex items-start gap-2.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
          <Bike className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'En İdeal Spor Günü', 'Best Outdoor Day')}
            </div>
            <div className="mt-0.5 font-mono-num" style={{ color: 'var(--accent)' }}>
              {plan.bestSportDay
                ? `${formatDayName(plan.bestSportDay.dateStr, settings.language, plan.bestSportDay.di)} · ${String(plan.bestSportDay.bestRunHr).padStart(2, '0')}:00`
                : '--'}
            </div>
          </div>
        </div>
      </div>

      {/* 7-day matrix */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-separate border-spacing-y-1.5 min-w-[600px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <th className="text-left px-3 py-1">{tr(settings.language, 'Gün', 'Day')}</th>
              <th className="text-left px-2 py-1">{tr(settings.language, 'Çamaşır', 'Laundry')}</th>
              <th className="text-left px-2 py-1">{tr(settings.language, 'Araba Yıkama', 'Car Wash')}</th>
              <th className="text-center px-2 py-1"><span className="inline-flex items-center gap-1"><Timer className="w-3 h-3" /> {tr(settings.language, 'Koşu', 'Run')}</span></th>
              <th className="text-center px-2 py-1"><span className="inline-flex items-center gap-1"><Bike className="w-3 h-3" /> {tr(settings.language, 'Bisiklet', 'Bike')}</span></th>
              <th className="text-center px-2 py-1"><span className="inline-flex items-center gap-1"><Footprints className="w-3 h-3" /> {tr(settings.language, 'Yürüyüş', 'Walk')}</span></th>
              <th className="text-right px-3 py-1">{tr(settings.language, 'İdeal Saat', 'Best Hour')}</th>
            </tr>
          </thead>
          <tbody>
            {plan.rows.map((r) => (
              <tr key={r.dateStr} style={{ background: 'var(--surface-subtle)' }}>
                <td className="px-3 py-2.5 rounded-l-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {formatDayName(r.dateStr, settings.language, r.di)}
                  <span className="ml-1.5 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                    {formatTemp(r.avgT, settings.tempUnit)}
                  </span>
                </td>
                <td className="px-2 py-2.5 font-mono-num">
                  {r.indoorLaundry ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'rgba(244,63,94,0.16)', color: '#fb7185' }}>
                      {tr(settings.language, 'İçeride', 'Indoors')}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'rgba(16,185,129,0.16)', color: '#34d399' }}>
                      ~{r.dryHours} {tr(settings.language, 'sa', 'h')}
                    </span>
                  )}
                </td>
                <td className="px-2 py-2.5">
                  {r.carWashOk ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: 'rgba(16,185,129,0.18)', color: '#34d399' }}>
                      {tr(settings.language, 'Uygun ✓', 'Good ✓')}
                    </span>
                  ) : r.carWashWarn ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'rgba(245,158,11,0.18)', color: '#fbbf24' }}>
                      {r.dusty ? tr(settings.language, 'Toz riski', 'Dusty') : tr(settings.language, 'Riskli', 'Risky')}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'rgba(244,63,94,0.16)', color: '#fb7185' }}>
                      {tr(settings.language, 'Bekle', 'Wait')}
                    </span>
                  )}
                </td>
                {[r.runScore, r.bikeScore, r.walkScore].map((sc, idx) => (
                  <td key={idx} className="px-2 py-2.5 text-center font-mono-num font-bold" style={{ color: scoreColor(sc) }}>
                    {sc}
                  </td>
                ))}
                <td className="px-3 py-2.5 rounded-r-xl text-right font-mono-num font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {String(r.bestRunHr).padStart(2, '0')}:00
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
