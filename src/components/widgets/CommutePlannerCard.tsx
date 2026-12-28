import { useMemo } from 'react'
import { Briefcase, Umbrella, Wind } from 'lucide-react'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import type { AppSettings, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { formatDayName, formatTemp, formatWind } from '../../utils/units'

interface CommutePlannerCardProps {
  bundle: WeatherBundle
  settings: AppSettings
}

export function CommutePlannerCard({ bundle, settings }: CommutePlannerCardProps) {
  const [morningHr, setMorningHr] = useLocalStorage<number>('atmosfera-commute-am', 8)
  const [eveningHr, setEveningHr] = useLocalStorage<number>('atmosfera-commute-pm', 18)

  const h = bundle.forecast.hourly
  const d = bundle.forecast.daily

  const days = useMemo(() => {
    return d.time.slice(0, 7).map((dateStr, i) => {
      const amIdx = i * 24 + morningHr
      const pmIdx = i * 24 + eveningHr
      const am = {
        temp: h.temperature_2m[amIdx] ?? 0,
        prob: h.precipitation_probability[amIdx] ?? 0,
        wind: h.wind_speed_10m[amIdx] ?? 0,
      }
      const pm = {
        temp: h.temperature_2m[pmIdx] ?? 0,
        prob: h.precipitation_probability[pmIdx] ?? 0,
        wind: h.wind_speed_10m[pmIdx] ?? 0,
      }
      const needUmbrella = am.prob >= 45 || pm.prob >= 45
      const windy = am.wind >= 30 || pm.wind >= 30
      return { dateStr, i, am, pm, needUmbrella, windy }
    })
  }, [d.time, h, morningHr, eveningHr])

  const today = days[0]
  const verdict = today
    ? today.am.prob >= 45 && today.pm.prob >= 45
      ? t6(settings.language, {
          tr: `Bugün hem ${String(morningHr).padStart(2, '0')}:00 hem ${String(eveningHr).padStart(2, '0')}:00 saatlerinde yağış riski yüksek — şemsiye şart.`,
          en: `High rain risk at both ${String(morningHr).padStart(2, '0')}:00 and ${String(eveningHr).padStart(2, '0')}:00 — carry an umbrella.`,
        })
      : today.pm.prob >= 45
        ? t6(settings.language, {
            tr: `Sabah kuru, ancak dönüşte (${String(eveningHr).padStart(2, '0')}:00) %${today.pm.prob} yağmur ihtimali var — şemsiyeyi unutmayın!`,
            en: `Dry morning, but ${today.pm.prob}% rain chance at ${String(eveningHr).padStart(2, '0')}:00 — take an umbrella.`,
          })
        : today.am.prob >= 45
          ? t6(settings.language, {
              tr: `Sabah çıkışta (${String(morningHr).padStart(2, '0')}:00) %${today.am.prob} yağmur riski var; akşam daha açık.`,
              en: `${today.am.prob}% rain chance at ${String(morningHr).padStart(2, '0')}:00; clearer evening commute.`,
            })
          : t6(settings.language, {
              tr: `Bugünkü gidiş-dönüş saatleriniz kuru görünüyor.`,
              en: `Both commute windows look dry today.`,
            })
    : ''

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'İşe / Okula Gidiş-Dönüş Hava Analizi',
                en: 'Commute Weather Planner',
                de: 'Pendler-Wetteranalyse',
                fr: 'Météo Trajet Quotidien',
                es: 'Análisis de Trayecto Diario',
                ar: 'تحليل طقس التنقل اليومي',
              })}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Sadece yolda olduğunuz saatlerdeki yağış, rüzgâr ve sıcaklığı özetler.',
                en: 'Checks rain, wind & temperature strictly during your commute hours.',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono-num">
          <select
            value={morningHr}
            onChange={(e) => setMorningHr(Number(e.target.value))}
            aria-label="Morning commute hour"
            className="rounded-full px-3 py-1 outline-none cursor-pointer"
            style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
          >
            {[5, 6, 7, 8, 9, 10, 11].map((hr) => (
              <option key={hr} value={hr} style={{ background: '#0f172a', color: '#f8fafc' }}>
                {String(hr).padStart(2, '0')}:00
              </option>
            ))}
          </select>
          <span style={{ color: 'var(--text-muted)' }}>→</span>
          <select
            value={eveningHr}
            onChange={(e) => setEveningHr(Number(e.target.value))}
            aria-label="Evening commute hour"
            className="rounded-full px-3 py-1 outline-none cursor-pointer"
            style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
          >
            {[15, 16, 17, 18, 19, 20, 21, 22].map((hr) => (
              <option key={hr} value={hr} style={{ background: '#0f172a', color: '#f8fafc' }}>
                {String(hr).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        className="px-4 py-2.5 rounded-2xl text-xs font-medium"
        style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--border-strong)' }}
      >
        {verdict}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {days.map((day) => (
          <div
            key={day.dateStr}
            className="p-3 rounded-2xl flex flex-col gap-1.5 text-[11px]"
            style={{
              background: 'var(--surface-subtle)',
              border: day.needUmbrella ? '1px solid rgba(56,189,248,0.45)' : '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-center justify-between font-semibold" style={{ color: 'var(--text-primary)' }}>
              <span>{formatDayName(day.dateStr, settings.language, day.i)}</span>
              {day.needUmbrella && <Umbrella className="w-3 h-3 text-sky-400" />}
            </div>
            <div className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
              <span style={{ color: 'var(--text-muted)' }}>{String(morningHr).padStart(2, '0')}h:</span>{' '}
              <strong>{formatTemp(day.am.temp, settings.tempUnit)}</strong> · %{day.am.prob}
            </div>
            <div className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
              <span style={{ color: 'var(--text-muted)' }}>{String(eveningHr).padStart(2, '0')}h:</span>{' '}
              <strong>{formatTemp(day.pm.temp, settings.tempUnit)}</strong> · %{day.pm.prob}
            </div>
            {day.windy && (
              <div className="flex items-center gap-0.5 text-[10px] text-amber-400 font-mono-num">
                <Wind className="w-2.5 h-2.5" /> {formatWind(Math.max(day.am.wind, day.pm.wind), settings.windUnit)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
