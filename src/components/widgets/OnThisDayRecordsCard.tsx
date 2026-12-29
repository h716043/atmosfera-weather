import { useEffect, useMemo, useState } from 'react'
import { Award, CloudRain, Flame, Loader2, Snowflake } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fetchOnThisDayRecords, type OnThisDayYearRow } from '../../services/weatherApi'
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { getLocale, tr } from '../../utils/i18n'
import { convertTemp, formatPrecip, formatTemp } from '../../utils/units'

interface OnThisDayRecordsCardProps {
  city: CityLocation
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

export function OnThisDayRecordsCard({ city, bundle, settings }: OnThisDayRecordsCardProps) {
  const [rows, setRows] = useState<OnThisDayYearRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const [fallbackDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const todayIso = bundle.forecast.daily.time[0] ?? fallbackDate
  const monthDay = todayIso.slice(5, 10)
  const todayMax = bundle.forecast.daily.temperature_2m_max[0] ?? null
  const todayMin = bundle.forecast.daily.temperature_2m_min[0] ?? null

  useEffect(() => {
    let alive = true
    const t = window.setTimeout(() => {
      if (alive) {
        setLoading(true)
        setError(false)
      }
    }, 0)
    fetchOnThisDayRecords(city.latitude, city.longitude, monthDay)
      .then((res) => { if (alive) setRows(res) })
      .catch(() => { if (alive) setError(true) })
      .finally(() => { if (alive) setLoading(false) })
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [city.latitude, city.longitude, monthDay])

  const stats = useMemo(() => {
    const validMax = rows.filter((r) => r.max != null)
    const validMin = rows.filter((r) => r.min != null)
    const validPrecip = rows.filter((r) => r.precip != null)
    if (validMax.length === 0) return null

    const hottest = validMax.reduce((a, b) => ((b.max ?? -999) > (a.max ?? -999) ? b : a))
    const coldest = validMin.reduce((a, b) => ((b.min ?? 999) < (a.min ?? 999) ? b : a))
    const wettest = validPrecip.length ? validPrecip.reduce((a, b) => ((b.precip ?? -1) > (a.precip ?? -1) ? b : a)) : null
    const avgMax = validMax.reduce((a, b) => a + (b.max ?? 0), 0) / validMax.length
    const avgMin = validMin.reduce((a, b) => a + (b.min ?? 0), 0) / validMin.length

    let rankLabel = ''
    if (todayMax != null) {
      const warmerCount = validMax.filter((r) => (r.max ?? -999) > todayMax).length
      const rank = warmerCount + 1
      if (rank <= 5) {
        rankLabel = tr(
          settings.language,
          `Bugün son ${validMax.length} yılın en ılık #${rank}. günü`,
          `Today ranks #${rank} warmest in ${validMax.length} years`,
        )
      } else if (validMax.length - rank < 5) {
        const coldRank = validMax.length - rank + 1
        rankLabel = tr(
          settings.language,
          `Bugün son ${validMax.length} yılın en soğuk #${coldRank}. günü`,
          `Today ranks #${coldRank} coolest in ${validMax.length} years`,
        )
      } else {
        const diff = todayMax - avgMax
        rankLabel = tr(
          settings.language,
          `20 yıl ortalamasına göre ${diff > 0 ? '+' : ''}${diff.toFixed(1)}°C`,
          `${diff > 0 ? '+' : ''}${diff.toFixed(1)}°C vs 20y average`,
        )
      }
    }

    return { hottest, coldest, wettest, avgMax, avgMin, rankLabel, years: validMax.length }
  }, [rows, todayMax, settings.language])

  const dayLabel = new Date(`${todayIso}T12:00:00`).toLocaleDateString(getLocale(settings.language), {
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, `Tarihte Bugün (${dayLabel}) — 20 Yıllık İklim Rekorları`, `On This Day (${dayLabel}) — 20-Year Records`)}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {city.name} · Open-Meteo ERA5 ({stats?.years ?? 20} {tr(settings.language, 'yıl', 'years')})
            </p>
          </div>
        </div>
        {stats?.rankLabel && (
          <span className="app-pill px-3 py-1 rounded-full text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            {stats.rankLabel}
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-44 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} />
          {tr(settings.language, '20 yıllık ERA5 verileri yükleniyor...', 'Loading 20y ERA5 records...')}
        </div>
      ) : error || !stats ? (
        <div className="p-4 rounded-2xl text-xs" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}>
          {tr(settings.language, 'Tarihte Bugün verisi şu an alınamadı.', 'On This Day archive temporarily unavailable.')}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-orange-400">
                <Flame className="w-3 h-3" /> {tr(settings.language, 'Rekor Yüksek', 'Record High')}
              </div>
              <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatTemp(stats.hottest.max, settings.tempUnit, 1)}
              </div>
              <div className="text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>{stats.hottest.year}</div>
            </div>

            <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-sky-400">
                <Snowflake className="w-3 h-3" /> {tr(settings.language, 'Rekor Düşük', 'Record Low')}
              </div>
              <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatTemp(stats.coldest.min, settings.tempUnit, 1)}
              </div>
              <div className="text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>{stats.coldest.year}</div>
            </div>

            <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, '20 Yıl Ortalama', '20y Average')}
              </div>
              <div className="font-mono-num font-bold text-lg mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatTemp(stats.avgMin, settings.tempUnit)} / {formatTemp(stats.avgMax, settings.tempUnit)}
              </div>
              <div className="text-[10px] font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                {tr(settings.language, 'Bugün:', 'Today:')} {formatTemp(todayMin, settings.tempUnit)} / {formatTemp(todayMax, settings.tempUnit)}
              </div>
            </div>

            <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-cyan-400">
                <CloudRain className="w-3 h-3" /> {tr(settings.language, 'En Yağışlı Yıl', 'Wettest Year')}
              </div>
              <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {stats.wettest ? formatPrecip(stats.wettest.precip, settings.precipUnit) : '--'}
              </div>
              <div className="text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>{stats.wettest?.year ?? ''}</div>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows.map((r) => ({
                  year: String(r.year),
                  max: Number(convertTemp(r.max ?? 0, settings.tempUnit).toFixed(1)),
                }))}
              >
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} minTickGap={12} />
                <YAxis width={38} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="max" name={tr(settings.language, `Maks (°${settings.tempUnit})`, `High (°${settings.tempUnit})`)} fill="#fb923c" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  )
}
