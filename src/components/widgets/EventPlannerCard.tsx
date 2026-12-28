import { useMemo, useState } from 'react'
import { CalendarCheck2, CheckCircle2, AlertTriangle, ShieldAlert, ArrowRight } from 'lucide-react'
import type { AppSettings, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { formatDayName, formatShortDate, formatTemp, formatWind } from '../../utils/units'

interface EventPlannerCardProps {
  bundle: WeatherBundle
  settings: AppSettings
}

type EventKind = 'wedding' | 'picnic' | 'camp' | 'sports' | 'photo'

const EVENTS: Array<{
  id: EventKind
  labelTr: string
  labelEn: string
  idealTemp: number
  windWeight: number
  rainWeight: number
}> = [
  { id: 'wedding', labelTr: 'Düğün / Davet', labelEn: 'Wedding / Event', idealTemp: 22, windWeight: 1.5, rainWeight: 1.35 },
  { id: 'picnic', labelTr: 'Piknik', labelEn: 'Picnic', idealTemp: 21, windWeight: 1.1, rainWeight: 1.15 },
  { id: 'camp', labelTr: 'Kamp', labelEn: 'Camping', idealTemp: 19, windWeight: 1.7, rainWeight: 1.25 },
  { id: 'sports', labelTr: 'Maç / Spor', labelEn: 'Outdoor Sports', idealTemp: 16, windWeight: 1.0, rainWeight: 1.0 },
  { id: 'photo', labelTr: 'Fotoğraf Çekimi', labelEn: 'Photo Shoot', idealTemp: 20, windWeight: 0.9, rainWeight: 1.1 },
]

export function EventPlannerCard({ bundle, settings }: EventPlannerCardProps) {
  const [selectedDay, setSelectedDay] = useState(0)
  const [eventKind, setEventKind] = useState<EventKind>('picnic')

  const d = bundle.forecast.daily
  const ev = EVENTS.find((e) => e.id === eventKind) ?? EVENTS[1]

  const dayScores = useMemo(() => {
    return d.time.map((dateStr, i) => {
      const maxT = d.temperature_2m_max[i] ?? 15
      const minT = d.temperature_2m_min[i] ?? 5
      const avgT = (maxT + minT) / 2
      const rainProb = d.precipitation_probability_max[i] ?? 0
      const windMax = d.wind_gusts_10m_max[i] ?? 10
      const uv = d.uv_index_max[i] ?? 3
      const raw =
        100 -
        Math.abs(avgT - ev.idealTemp) * 2.3 -
        rainProb * 0.72 * ev.rainWeight -
        Math.max(0, windMax - 22) * 1.1 * ev.windWeight -
        Math.max(0, uv - 8) * 3
      const score = Math.max(5, Math.min(99, Math.round(raw)))
      return { i, dateStr, score, maxT, minT, rainProb, windMax, uv }
    })
  }, [d, ev])

  const current = dayScores[Math.min(selectedDay, dayScores.length - 1)]
  const bestAlternative = [...dayScores].sort((a, b) => b.score - a.score)[0]
  const showPlanB = bestAlternative && bestAlternative.i !== current.i && bestAlternative.score >= current.score + 12

  const status =
    current.score >= 70
      ? {
          label: t6(settings.language, { tr: 'Uygun (Go!)', en: 'Great (Go!)', de: 'Ideal', fr: 'Idéal', es: 'Ideal', ar: 'مناسب' }),
          color: '#10b981',
          bg: 'rgba(16,185,129,0.14)',
          Icon: CheckCircle2,
        }
      : current.score >= 45
        ? {
            label: t6(settings.language, { tr: 'Dikkat / Yedek Plan', en: 'Caution / Backup', de: 'Vorsicht', fr: 'Prudence', es: 'Precaución', ar: 'حذر / بديل' }),
            color: '#f59e0b',
            bg: 'rgba(245,158,11,0.14)',
            Icon: AlertTriangle,
          }
        : {
            label: t6(settings.language, { tr: 'Riskli — Erteleyin', en: 'Risky — Plan B', de: 'Riskant', fr: 'Risqué', es: 'Riesgoso', ar: 'خطر — تأجيل' }),
            color: '#ef4444',
            bg: 'rgba(239,68,68,0.14)',
            Icon: ShieldAlert,
          }

  const StatusIcon = status.Icon

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarCheck2 className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Etkinlik Planlayıcı — Açık Hava Uygun mu?',
                en: 'Event Planner — Is It Good Outside?',
                de: 'Event-Planer — Wettertauglich?',
                fr: 'Planificateur d’événement',
                es: 'Planificador de Eventos',
                ar: 'مخطط المناسبات الخارجية',
              })}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Tarih ve etkinlik seçin; uygunluk puanı ve Plan B önerisi alın.',
                en: 'Pick a date and activity to get a go/no-go score plus a Plan B day.',
                de: 'Datum und Aktivität wählen für Wetter-Score & Plan B.',
                fr: 'Choisissez une date pour obtenir un score et un Plan B.',
                es: 'Elige fecha y evento para obtener puntuación y Plan B.',
                ar: 'اختر التاريخ والنشاط للحصول على التقييم وخطة بديلة.',
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {EVENTS.map((item) => {
            const active = eventKind === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setEventKind(item.id)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  background: active ? 'var(--accent)' : 'var(--surface-subtle)',
                  color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {settings.language === 'tr' ? item.labelTr : item.labelEn}
              </button>
            )
          })}
        </div>
        <select
          value={selectedDay}
          onChange={(e) => setSelectedDay(Number(e.target.value))}
          className="rounded-full px-3 py-1.5 text-xs font-semibold outline-none cursor-pointer"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
        >
          {dayScores.map((ds) => (
            <option key={ds.dateStr} value={ds.i} style={{ background: '#0f172a', color: '#f8fafc' }}>
              {formatDayName(ds.dateStr, settings.language, ds.i)} — {formatShortDate(ds.dateStr, settings.language)} ({ds.score}/100)
            </option>
          ))}
        </select>
      </div>

      {/* Verdict Card */}
      <div
        className="p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4"
        style={{ background: status.bg, border: `1px solid ${status.color}55` }}
      >
        <div className="flex items-center gap-3">
          <StatusIcon className="w-7 h-7 shrink-0" style={{ color: status.color }} />
          <div>
            <div className="font-display font-bold text-lg" style={{ color: status.color }}>
              {status.label} · {current.score}/100
            </div>
            <div className="text-xs font-mono-num" style={{ color: 'var(--text-secondary)' }}>
              {formatDayName(current.dateStr, settings.language, current.i)} ({formatShortDate(current.dateStr, settings.language)}) ·{' '}
              {formatTemp(current.minT, settings.tempUnit)}–{formatTemp(current.maxT, settings.tempUnit)} · ☔ %{current.rainProb} · 💨 {formatWind(current.windMax, settings.windUnit)} · UV {current.uv.toFixed(1)}
            </div>
          </div>
        </div>

        {showPlanB && (
          <button
            type="button"
            onClick={() => setSelectedDay(bestAlternative.i)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--surface-strong)', color: 'var(--accent)', border: '1px solid var(--border-strong)' }}
          >
            Plan B: {formatDayName(bestAlternative.dateStr, settings.language, bestAlternative.i)} ({bestAlternative.score})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
