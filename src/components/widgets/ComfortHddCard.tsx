import { useMemo } from 'react'
import { Flame, Snowflake, ThermometerSun } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AppSettings, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { formatDayName } from '../../utils/units'

interface ComfortHddCardProps {
  bundle: WeatherBundle
  settings: AppSettings
}

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
}

export function ComfortHddCard({ bundle, settings }: ComfortHddCardProps) {
  const d = bundle.forecast.daily

  const { rows, totalHdd, totalCdd, tip } = useMemo(() => {
    const out = d.time.slice(0, 7).map((dateStr, i) => {
      const avg = ((d.temperature_2m_max[i] ?? 15) + (d.temperature_2m_min[i] ?? 5)) / 2
      const hdd = Math.max(0, Number((18 - avg).toFixed(1)))
      const cdd = Math.max(0, Number((avg - 22).toFixed(1)))
      return {
        day: formatDayName(dateStr, settings.language, i),
        hdd,
        cdd,
      }
    })
    const hSum = out.reduce((a, b) => a + b.hdd, 0)
    const cSum = out.reduce((a, b) => a + b.cdd, 0)
    const minTonight = d.temperature_2m_min[0] ?? 10
    const hint =
      minTonight <= 0
        ? t6(settings.language, {
            tr: 'Gece don bekleniyor: boru donmasına karşı kombiyi düşük sabit sıcaklıkta bırakın ve pencereleri kontrol edin.',
            en: 'Overnight freeze expected: keep heating steady at a low setpoint to prevent pipe frost.',
          })
        : hSum > 45
          ? t6(settings.language, {
              tr: 'Yüksek ısıtma ihtiyacı (HDD): gündüz güneş alan perdeleri açarak pasif ısı kazancı sağlayın, akşam kapatın.',
              en: 'High heating demand (HDD): open sunlit curtains during the day and close them at dusk.',
            })
          : cSum > 25
            ? t6(settings.language, {
                tr: 'Yüksek soğutma ihtiyacı (CDD): öğlen perdeleri kapatın ve serin gece havalandırmasını kullanın.',
                en: 'High cooling demand (CDD): shade windows at midday and ventilate during cool nights.',
              })
            : t6(settings.language, {
                tr: 'Dengeli konfor haftası: doğal havalandırma yeterli, ek ısıtma/soğutmayı minimumda tutabilirsiniz.',
                en: 'Balanced comfort week: natural ventilation keeps energy use low.',
              })
    return { rows: out, totalHdd: hSum, totalCdd: cSum, tip: hint }
  }, [d, settings.language])

  return (
    <div className="app-card p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ThermometerSun className="w-5 h-5 text-orange-400" />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Isıtma / Soğutma Derece Gün (HDD / CDD) & Tasarruf İpuçları',
                en: 'Heating / Cooling Degree Days (HDD / CDD)',
              })}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Kombi (18°C baz) ve klima (22°C baz) göreli enerji talebi.',
                en: 'Relative heating (18°C base) and cooling (22°C base) demand over 7 days.',
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono-num">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full" style={{ background: 'rgba(251,146,60,0.16)', color: '#fb923c' }}>
            <Flame className="w-3.5 h-3.5" /> HDD: {totalHdd.toFixed(0)}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full" style={{ background: 'rgba(56,189,248,0.16)', color: '#38bdf8' }}>
            <Snowflake className="w-3.5 h-3.5" /> CDD: {totalCdd.toFixed(0)}
          </span>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl text-xs leading-relaxed" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
        {tip}
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows}>
            <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
            <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <YAxis width={36} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="hdd" name="HDD (18°C)" fill="#fb923c" radius={[4, 4, 0, 0]} />
            <Bar dataKey="cdd" name="CDD (22°C)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
