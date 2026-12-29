import { useMemo } from 'react'
import { Flower2, ShieldCheck, Sun, Wind } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { tr } from '../../utils/i18n'
import { computeActivityScores } from '../../utils/recommendations'
import { findCurrentHourIndex, formatHourLabel, getAqiMeta, getUvMeta } from '../../utils/units'
import { BiometeorologyCard } from '../widgets/BiometeorologyCard'
import { GaugeRing } from '../widgets/GaugeRing'
import { InfoTip } from '../widgets/InfoTip'

interface AirQualityViewProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
  onUpdateSettings: (patch: Partial<AppSettings>) => void
}

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
}

const SKIN_FACTOR: Record<1 | 2 | 3 | 4 | 5 | 6, { labelTr: string; labelEn: string; mult: number }> = {
  1: { labelTr: 'Tip I (Çok Açık)', labelEn: 'Type I (Very Fair)', mult: 67 },
  2: { labelTr: 'Tip II (Açık)', labelEn: 'Type II (Fair)', mult: 100 },
  3: { labelTr: 'Tip III (Buğday)', labelEn: 'Type III (Medium)', mult: 200 },
  4: { labelTr: 'Tip IV (Zeytin)', labelEn: 'Type IV (Olive)', mult: 300 },
  5: { labelTr: 'Tip V (Esmer)', labelEn: 'Type V (Brown)', mult: 400 },
  6: { labelTr: 'Tip VI (Koyu)', labelEn: 'Type VI (Dark)', mult: 500 },
}

export function AirQualityView({ city, bundle, settings, onUpdateSettings }: AirQualityViewProps) {
  const { forecast, airQuality } = bundle
  const aq = airQuality?.current
  const aqH = airQuality?.hourly
  const euAqi = aq?.european_aqi ?? null
  const usAqi = aq?.us_aqi ?? null
  const euMeta = getAqiMeta(euAqi, settings.language)

  const hIdx = findCurrentHourIndex(forecast.hourly.time, forecast.current.time)
  const uvNow = forecast.hourly.uv_index[hIdx] ?? aq?.uv_index ?? 0
  const uvMeta = getUvMeta(uvNow, settings.language)
  const safeMinutes = uvNow >= 0.5 ? Math.round((SKIN_FACTOR[settings.skinType].mult * 0.25) / uvNow) : null

  const scores = useMemo(
    () => computeActivityScores(forecast, airQuality, settings.language),
    [forecast, airQuality, settings.language],
  )

  const currentTime = forecast.current.time
  const aqiTimeline = useMemo(() => {
    if (!aqH) return []
    const start = aqH.time.findIndex((t) => t.slice(0, 13) === currentTime.slice(0, 13))
    const s = start >= 0 ? start : 0
    return aqH.time.slice(s, s + 48).map((t, k) => ({
      label: formatHourLabel(t, settings.timeFormat),
      pm25: aqH.pm2_5[s + k] ?? 0,
      pm10: aqH.pm10[s + k] ?? 0,
      o3: aqH.ozone[s + k] ?? 0,
      aqi: aqH.european_aqi[s + k] ?? 0,
    }))
  }, [aqH, currentTime, settings.timeFormat])

  const uvCurve = useMemo(
    () =>
      forecast.hourly.time.slice(hIdx, hIdx + 24).map((t, k) => ({
        label: formatHourLabel(t, settings.timeFormat),
        uv: Number((forecast.hourly.uv_index[hIdx + k] ?? 0).toFixed(1)),
      })),
    [forecast.hourly, hIdx, settings.timeFormat],
  )

  const pollens = [
    { key: 'alder_pollen', tr: 'Kızılağaç', en: 'Alder' },
    { key: 'birch_pollen', tr: 'Huş Ağacı', en: 'Birch' },
    { key: 'grass_pollen', tr: 'Çayır / Çim', en: 'Grass' },
    { key: 'mugwort_pollen', tr: 'Pelin Otu', en: 'Mugwort' },
    { key: 'olive_pollen', tr: 'Zeytin', en: 'Olive' },
    { key: 'ragweed_pollen', tr: 'Kanarya Otu', en: 'Ragweed' },
  ] as const

  const pollenSummary = pollens.map((p) => {
    const arr = aqH?.[p.key] ?? []
    const peak = Math.max(0, ...arr.slice(0, 24).map((v) => v ?? 0))
    const hasData = arr.some((v) => v != null)
    return { ...p, peak, hasData }
  })
  const anyPollenAvailable = pollenSummary.some((p) => p.hasData)

  const pollutants = [
    { label: 'PM2.5', val: aq?.pm2_5, unit: 'µg/m³', limit: 25 },
    { label: 'PM10', val: aq?.pm10, unit: 'µg/m³', limit: 50 },
    { label: 'O₃ (Ozon)', val: aq?.ozone, unit: 'µg/m³', limit: 120 },
    { label: 'NO₂', val: aq?.nitrogen_dioxide, unit: 'µg/m³', limit: 40 },
    { label: 'SO₂', val: aq?.sulphur_dioxide, unit: 'µg/m³', limit: 40 },
    { label: 'CO', val: aq?.carbon_monoxide, unit: 'µg/m³', limit: 4000 },
    { label: tr(settings.language, 'Toz (Dust)', 'Dust'), val: aq?.dust, unit: 'µg/m³', limit: 50 },
    { label: 'AOD (550nm)', val: aq?.aerosol_optical_depth, unit: '', limit: 0.4 },
  ]

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Dual AQI Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="app-card p-6 lg:col-span-7 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Wind className="w-3.5 h-3.5" />
              {tr(settings.language, 'Copernicus Hava Kalitesi Endeksi', 'Copernicus Air Quality Index')} · {city.name}
            </div>
            <h2 className="font-display font-bold text-2xl mt-2" style={{ color: euMeta.color }}>
              {euMeta.label}
            </h2>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {euMeta.desc}
            </p>
            <div className="flex flex-wrap gap-3 mt-4 text-xs font-mono-num">
              <span className="app-pill px-3 py-1 rounded-full">
                US AQI: <strong style={{ color: 'var(--text-primary)' }}>{usAqi != null ? Math.round(usAqi) : '--'}</strong>
              </span>
              <span className="app-pill px-3 py-1 rounded-full">
                EU AQI: <strong style={{ color: euMeta.color }}>{euAqi != null ? Math.round(euAqi) : '--'}</strong>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <GaugeRing
              value={euAqi ?? 0}
              max={120}
              label={euAqi != null ? String(Math.round(euAqi)) : '--'}
              sublabel="EU AQI"
              color={euMeta.color}
              size={118}
            />
            <GaugeRing
              value={usAqi ?? 0}
              max={200}
              label={usAqi != null ? String(Math.round(usAqi)) : '--'}
              sublabel="US AQI"
              color="#38bdf8"
              size={100}
            />
          </div>
        </div>

        {/* UV & SPF Calculator */}
        <div className="app-card p-6 lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                {tr(settings.language, 'UV & Güvenli Güneşlenme Süresi', 'UV & Safe Sun Exposure')}
              </div>
              <div className="font-mono-num font-bold text-3xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {uvNow.toFixed(1)}{' '}
                <span className="text-sm font-semibold" style={{ color: uvMeta.color }}>
                  {uvMeta.label}
                </span>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {uvMeta.advice}
              </p>
            </div>
            <GaugeRing value={uvNow} max={12} label={uvNow.toFixed(1)} sublabel="UV" color={uvMeta.color} size={86} />
          </div>

          <div className="p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Cilt Tipi (Fitzpatrick)', 'Skin Type (Fitzpatrick)')}
              </div>
              <select
                value={settings.skinType}
                onChange={(e) => onUpdateSettings({ skinType: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 })}
                className="bg-transparent text-xs font-semibold outline-none mt-0.5 cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                {([1, 2, 3, 4, 5, 6] as const).map((t) => (
                  <option key={t} value={t} style={{ background: '#0f172a', color: '#f8fafc' }}>
                    {settings.language === 'tr' ? SKIN_FACTOR[t].labelTr : SKIN_FACTOR[t].labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-right">
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Korumasız tahmini süre', 'Est. unshaded safe time')}
              </div>
              <div className="font-mono-num text-sm font-bold" style={{ color: 'var(--accent)' }}>
                {safeMinutes != null ? `~${safeMinutes} ${tr(settings.language, 'dk', 'min')}` : tr(settings.language, 'Güvenli (Düşük UV)', 'Safe (Low UV)')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pollutants Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {pollutants.map((p) => {
          const val = p.val ?? null
          const pct = val != null ? Math.min(100, (val / p.limit) * 100) : 0
          const barColor = pct < 50 ? '#10b981' : pct < 85 ? '#eab308' : '#ef4444'
          return (
            <div key={p.label} className="app-card p-4">
              <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {p.label}
                {p.label.startsWith('AOD') && (
                  <InfoTip text={tr(settings.language, 'Aerosol Optik Derinliği: Atmosferdeki toz, duman ve pus yoğunluğunu ölçer. 0.4 üzeri puslu gökyüzü demektir.', 'Aerosol Optical Depth measures haze, dust & smoke thickness. Above 0.4 looks noticeably hazy.')} />
                )}
              </div>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="font-mono-num font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>
                  {val != null ? (val < 1 ? val.toFixed(2) : val.toFixed(1)) : '--'}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{p.unit}</span>
              </div>
              <div className="h-1.5 w-full rounded-full mt-2.5 overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: barColor }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts: Pollutants 48h & UV 24h */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="app-card p-5 lg:col-span-7">
          <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, '48 Saatlik Partikül & Ozon Trendi (µg/m³)', '48-Hour Particulate & Ozone Trend (µg/m³)')}
          </h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={aqiTimeline}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="pm25" name="PM2.5" stroke="#ef4444" fill="#ef4444" fillOpacity={0.18} />
                <Area type="monotone" dataKey="pm10" name="PM10" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.16} />
                <Area type="monotone" dataKey="o3" name="O₃" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="app-card p-5 lg:col-span-5">
          <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, '24 Saatlik UV Eğrisi', '24-Hour UV Curve')}
          </h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={uvCurve}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={18} />
                <YAxis domain={[0, 'auto']} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="uv" name="UV" fill="#f59e0b" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pollen Forecast */}
      <div className="app-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Flower2 className="w-4 h-4 text-emerald-400" />
            <h3 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Polen Tahmini (24 Saat Zirve · tane/m³)', 'Pollen Forecast (24h Peak · grains/m³)')}
            </h3>
          </div>
          {!anyPollenAvailable && (
            <span className="text-[11px] px-2.5 py-1 rounded-full app-pill">
              {tr(settings.language, 'Sezon dışı / bölge verisi yok', 'Off-season / region unavailable')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {pollenSummary.map((p) => {
            const levelColor =
              !p.hasData ? '#64748b' : p.peak < 10 ? '#10b981' : p.peak < 50 ? '#eab308' : '#ef4444'
            const levelText = !p.hasData
              ? tr(settings.language, 'Sezon dışı', 'N/A')
              : p.peak < 10
                ? tr(settings.language, 'Düşük', 'Low')
                : p.peak < 50
                  ? tr(settings.language, 'Orta', 'Moderate')
                  : tr(settings.language, 'Yüksek', 'High')
            return (
              <div
                key={p.key}
                className="p-3 rounded-2xl"
                style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
              >
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {settings.language === 'tr' ? p.tr : p.en}
                </div>
                <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                  {p.hasData ? p.peak.toFixed(0) : '0'}
                </div>
                <div className="text-[10px] font-semibold mt-0.5" style={{ color: levelColor }}>
                  {levelText}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* All Lifestyle & Health Scores */}
      <div className="app-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h3 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Sağlık & Yaşam Tarzı Uygunluk Skorları', 'Health & Lifestyle Suitability Scores')}
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {scores.map((s) => (
            <div
              key={s.id}
              className="p-4 rounded-2xl flex items-center gap-4"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
            >
              <GaugeRing value={s.score} max={100} label={String(s.score)} sublabel={s.level} color={s.color} size={76} />
              <div className="min-w-0">
                <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{s.label}</div>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{s.tip}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Biometeorology & Health Sensitivity */}
      <BiometeorologyCard bundle={bundle} settings={settings} />
    </div>
  )
}
