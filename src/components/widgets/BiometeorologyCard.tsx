import { useMemo } from 'react'
import { Activity, BedDouble, Brain, Wind } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AppSettings, WeatherBundle } from '../../types/weather'
import { tr } from '../../utils/i18n'
import { findCurrentHourIndex, formatHourLabel, formatPressure } from '../../utils/units'

interface BiometeorologyCardProps {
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

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)))
}

function riskMeta(score: number, lang: AppSettings['language'], goodMode = false) {
  if (goodMode) {
    if (score >= 75) return { label: tr(lang, 'İdeal', 'Optimal'), color: '#10b981' }
    if (score >= 50) return { label: tr(lang, 'Orta', 'Moderate'), color: '#f59e0b' }
    return { label: tr(lang, 'Zorlayıcı', 'Poor'), color: '#f43f5e' }
  }
  if (score >= 68) return { label: tr(lang, 'Yüksek', 'High'), color: '#f43f5e' }
  if (score >= 38) return { label: tr(lang, 'Orta', 'Moderate'), color: '#f59e0b' }
  return { label: tr(lang, 'Düşük', 'Low'), color: '#10b981' }
}

export function BiometeorologyCard({ bundle, settings }: BiometeorologyCardProps) {
  const { forecast, airQuality } = bundle
  const h = forecast.hourly
  const c = forecast.current

  const aqiVal = airQuality?.current?.european_aqi ?? 20

  const analysis = useMemo(() => {
    const start = findCurrentHourIndex(h.time, c.time)
    const slice = h.time.slice(start, start + 24).map((t, k) => {
      const i = start + k
      return {
        label: formatHourLabel(t, settings.timeFormat),
        pressure: Number((h.pressure_msl[i] ?? c.pressure_msl).toFixed(1)),
        temp: h.temperature_2m[i] ?? c.temperature_2m,
        hum: h.relative_humidity_2m[i] ?? c.relative_humidity_2m,
        wind: h.wind_speed_10m[i] ?? c.wind_speed_10m,
      }
    })

    let max6hDrop = 0
    for (let i = 0; i + 6 < slice.length; i++) {
      max6hDrop = Math.max(max6hDrop, Math.abs(slice[i + 6].pressure - slice[i].pressure))
    }
    const pMin = Math.min(...slice.map((s) => s.pressure))
    const pMax = Math.max(...slice.map((s) => s.pressure))
    const delta24 = pMax - pMin
    const tempSwing = Math.max(...slice.map((s) => s.temp)) - Math.min(...slice.map((s) => s.temp))
    const avgHum = slice.reduce((a, b) => a + b.hum, 0) / Math.max(1, slice.length)
    const aqi = aqiVal
    const lowTemp = Math.min(...slice.map((s) => s.temp))
    const maxWind = Math.max(...slice.map((s) => s.wind))

    const migraine = clamp(max6hDrop * 11 + delta24 * 3.5 + (tempSwing > 10 ? 18 : tempSwing * 1.2))
    const joint = clamp(delta24 * 4.5 + Math.max(0, avgHum - 62) * 1.2 + (lowTemp < 6 ? 20 : 0))
    const asthma = clamp(aqi * 0.9 + (lowTemp < 4 ? 18 : 0) + (maxWind > 32 ? 15 : 0) + (avgHum < 35 ? 15 : 0))
    const sleep = clamp(100 - Math.abs(c.temperature_2m - 17) * 2.1 - Math.max(0, avgHum - 65) * 0.8 - (aqi > 50 ? 22 : 0))

    return { slice, max6hDrop, delta24, tempSwing, migraine, joint, asthma, sleep }
  }, [h, c, aqiVal, settings.timeFormat])

  const cards = [
    {
      title: tr(settings.language, 'Migren / Baş Ağrısı', 'Migraine Trigger'),
      score: analysis.migraine,
      meta: riskMeta(analysis.migraine, settings.language),
      tip: tr(settings.language, `Maks 6sa basınç değişimi: ${analysis.max6hDrop.toFixed(1)} hPa`, `Max 6h pressure swing: ${analysis.max6hDrop.toFixed(1)} hPa`),
      Icon: Brain,
    },
    {
      title: tr(settings.language, 'Eklem & Romatizma', 'Joint Sensitivity'),
      score: analysis.joint,
      meta: riskMeta(analysis.joint, settings.language),
      tip: tr(settings.language, `24sa basınç aralığı: ${analysis.delta24.toFixed(1)} hPa`, `24h pressure span: ${analysis.delta24.toFixed(1)} hPa`),
      Icon: Activity,
    },
    {
      title: tr(settings.language, 'Astım / Solunum', 'Respiratory Risk'),
      score: analysis.asthma,
      meta: riskMeta(analysis.asthma, settings.language),
      tip: tr(settings.language, `Sıcaklık salınımı: ${analysis.tempSwing.toFixed(1)}°C`, `Thermal swing: ${analysis.tempSwing.toFixed(1)}°C`),
      Icon: Wind,
    },
    {
      title: tr(settings.language, 'Uyku Kalitesi', 'Sleep Comfort'),
      score: analysis.sleep,
      meta: riskMeta(analysis.sleep, settings.language, true),
      tip: tr(settings.language, `Anlık basınç: ${formatPressure(c.pressure_msl, settings.pressureUnit)}`, `Current: ${formatPressure(c.pressure_msl, settings.pressureUnit)}`),
      Icon: BedDouble,
    },
  ]

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div>
        <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
          {tr(settings.language, 'Biyometeoroloji & Sağlık Hassasiyeti', 'Biometeorology & Health Sensitivity')}
        </h3>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {tr(settings.language, 'Atmosferik basınç değişimleri, nem ve sıcaklık farkına göre bilgilendirici skorlar (tıbbi tavsiye değildir).', 'Informational scores from pressure swings, humidity & AQI (not medical advice).')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {cards.map(({ title, score, meta, tip, Icon }) => (
          <div key={title} className="p-3.5 rounded-2xl flex flex-col gap-1.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} /> {title}
              </span>
              <span className="text-[10px] font-semibold" style={{ color: meta.color }}>{meta.label}</span>
            </div>
            <div className="font-mono-num font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>
              {score}
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
              <div className="h-full rounded-full" style={{ width: `${score}%`, background: meta.color }} />
            </div>
            <div className="text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>{tip}</div>
          </div>
        ))}
      </div>

      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={analysis.slice}>
            <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} minTickGap={20} />
            <YAxis domain={['dataMin - 1', 'dataMax + 1']} width={46} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line type="monotone" dataKey="pressure" name={tr(settings.language, 'Basınç (hPa)', 'Pressure (hPa)')} stroke="#a78bfa" strokeWidth={2.4} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
