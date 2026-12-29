import { useEffect, useMemo, useState } from 'react'
import { Calendar, Clock3, Compass, History, Loader2, Moon, Sun, Sunrise, Sunset } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  fetchHistoricalComparison,
  fetchMonthlyClimateNorms,
  fetchPastDayWeather,
} from '../../services/weatherApi'
import type {
  AppSettings,
  CityLocation,
  HistoricalComparisonData,
  MonthlyClimateNorm,
  PastDayWeather,
  WeatherBundle,
} from '../../types/weather'
import { formatMoonDate, getMoonInfo, getSolarWindows } from '../../utils/astronomy'
import { getLocale, t6, tr } from '../../utils/i18n'
import {
  convertPrecip,
  convertTemp,
  formatDurationSeconds,
  formatPrecip,
  formatTemp,
  formatTimeFromIso,
  formatWind,
} from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { WeatherIcon } from '../WeatherIcon'
import { MeteorShowersCard } from '../widgets/MeteorShowersCard'
import { MoonPhaseSvg } from '../widgets/MoonPhaseSvg'
import { OnThisDayRecordsCard } from '../widgets/OnThisDayRecordsCard'
import { StargazingAuroraCard } from '../widgets/StargazingAuroraCard'
import { SunArc } from '../widgets/SunArc'
import { WeatherDiaryCard } from '../widgets/WeatherDiaryCard'

interface AstroHistoryViewProps {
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

export function AstroHistoryView({ city, bundle, settings }: AstroHistoryViewProps) {
  const { forecast } = bundle
  const d = forecast.daily
  const moon = getMoonInfo()
  const solar = getSolarWindows(d.sunrise[0], d.sunset[0], forecast.current.time)
  const dayDeltaSec =
    d.daylight_duration[1] != null && d.daylight_duration[0] != null
      ? d.daylight_duration[1] - d.daylight_duration[0]
      : 0

  const [history, setHistory] = useState<HistoricalComparisonData | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const [maxArchiveDate] = useState<string>(() =>
    new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10),
  )
  const [tmDate, setTmDate] = useState<string>(() => {
    const dt = new Date()
    dt.setFullYear(dt.getFullYear() - 10)
    return dt.toISOString().slice(0, 10)
  })
  const [tmData, setTmData] = useState<PastDayWeather | null>(null)
  const [tmLoading, setTmLoading] = useState(false)
  const [climateNorms, setClimateNorms] = useState<MonthlyClimateNorm[]>([])
  const [climateLoading, setClimateLoading] = useState(true)

  const loadTimeMachine = async (dateStr: string) => {
    setTmDate(dateStr)
    setTmLoading(true)
    try {
      const res = await fetchPastDayWeather(city.latitude, city.longitude, dateStr)
      setTmData(res)
    } catch {
      setTmData(null)
    } finally {
      setTmLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (active) setClimateLoading(true)
    }, 0)
    Promise.allSettled([
      fetchMonthlyClimateNorms(city.latitude, city.longitude),
      fetchPastDayWeather(city.latitude, city.longitude, tmDate),
    ]).then(([cRes, pRes]) => {
      if (!active) return
      if (cRes.status === 'fulfilled') setClimateNorms(cRes.value)
      if (pRes.status === 'fulfilled') setTmData(pRes.value)
      setClimateLoading(false)
    })
    return () => {
      active = false
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city.latitude, city.longitude])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (active) {
        setLoading(true)
        setErr(null)
      }
    }, 0)
    fetchHistoricalComparison(city.latitude, city.longitude)
      .then((res) => {
        if (active) setHistory(res)
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : 'Archive unavailable')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [city.latitude, city.longitude])

  const comparison = useMemo(() => {
    if (!history) return null
    const cur = history.currentPeriod.daily
    const ly = history.lastYear.daily
    const base = history.fiveYearAvg

    const chartData = cur.time.map((dateStr, i) => ({
      day: `${dateStr.slice(8, 10)}.${dateStr.slice(5, 7)}`,
      currentMean: cur.temperature_2m_mean[i] != null ? Number(convertTemp(cur.temperature_2m_mean[i], settings.tempUnit).toFixed(1)) : null,
      lastYearMean: ly.temperature_2m_mean[i] != null ? Number(convertTemp(ly.temperature_2m_mean[i], settings.tempUnit).toFixed(1)) : null,
      avgMean: base.meanTemp[i] != null ? Number(convertTemp(base.meanTemp[i], settings.tempUnit).toFixed(1)) : null,
      currentPrecip: Number(convertPrecip(cur.precipitation_sum[i], settings.precipUnit).toFixed(1)),
      lastYearPrecip: Number(convertPrecip(ly.precipitation_sum[i], settings.precipUnit).toFixed(1)),
    }))

    const validCur = cur.temperature_2m_mean.filter((v): v is number => v != null)
    const validBase = base.meanTemp.filter((v): v is number => v != null)
    const curAvg = validCur.length ? validCur.reduce((a, b) => a + b, 0) / validCur.length : 0
    const baseAvg = validBase.length ? validBase.reduce((a, b) => a + b, 0) / validBase.length : 0
    const anomalyC = curAvg - baseAvg

    const curPrecipTotal = cur.precipitation_sum.reduce<number>((a, b) => a + (b ?? 0), 0)
    const lyPrecipTotal = ly.precipitation_sum.reduce<number>((a, b) => a + (b ?? 0), 0)
    const periodMax = Math.max(...cur.temperature_2m_max.filter((v): v is number => v != null))
    const periodMin = Math.min(...cur.temperature_2m_min.filter((v): v is number => v != null))

    return { chartData, curAvg, baseAvg, anomalyC, curPrecipTotal, lyPrecipTotal, periodMax, periodMin }
  }, [history, settings.tempUnit, settings.precipUnit])

  const twilightRows = [
    { label: tr(settings.language, 'Astronomik Şafak / Alacakaranlık', 'Astronomical Twilight'), morning: solar.astronomicalDawn, evening: solar.astronomicalDusk },
    { label: tr(settings.language, 'Denizci Şafak / Alacakaranlık', 'Nautical Twilight'), morning: solar.nauticalDawn, evening: solar.nauticalDusk },
    { label: tr(settings.language, 'Sivil Şafak / Alacakaranlık', 'Civil Twilight'), morning: solar.civilDawn, evening: solar.civilDusk },
    { label: tr(settings.language, 'Mavi Saat (Fotoğraf)', 'Blue Hour'), morning: solar.blueMorning, evening: solar.blueEvening },
    { label: tr(settings.language, 'Altın Saat (Fotoğraf)', 'Golden Hour'), morning: solar.goldenMorning, evening: solar.goldenEvening },
  ]

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Sun & Moon Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="app-card p-6 lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-400" />
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Güneş Yörüngesi & Işık Pencereleri', 'Solar Path & Light Windows')}
              </h2>
            </div>
            <span className="app-pill px-3 py-1 rounded-full text-xs font-mono-num">
              {tr(settings.language, 'Gün uzunluğu', 'Daylight')}: {formatDurationSeconds(d.daylight_duration[0], settings.language)}{' '}
              <span style={{ color: dayDeltaSec >= 0 ? '#34d399' : '#f87171' }}>
                ({dayDeltaSec >= 0 ? '+' : ''}{Math.round(dayDeltaSec)}s)
              </span>
            </span>
          </div>

          <SunArc
            sunriseIso={d.sunrise[0]}
            sunsetIso={d.sunset[0]}
            currentIso={forecast.current.time}
            timeFormat={settings.timeFormat}
            lang={settings.language}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                  <th className="py-2 text-left font-semibold">{tr(settings.language, 'Zaman Penceresi', 'Window')}</th>
                  <th className="py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-1"><Sunrise className="w-3.5 h-3.5 text-orange-400" /> {tr(settings.language, 'Sabah', 'Morning')}</span>
                  </th>
                  <th className="py-2 text-right font-semibold">
                    <span className="inline-flex items-center gap-1"><Sunset className="w-3.5 h-3.5 text-amber-500" /> {tr(settings.language, 'Akşam', 'Evening')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {twilightRows.map((row) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td className="py-2 font-medium" style={{ color: 'var(--text-secondary)' }}>{row.label}</td>
                    <td className="py-2 text-center font-mono-num" style={{ color: 'var(--text-primary)' }}>{row.morning}</td>
                    <td className="py-2 text-right font-mono-num" style={{ color: 'var(--text-primary)' }}>{row.evening}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Moon Card */}
        <div className="app-card p-6 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-slate-300" />
            <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Ay Evreleri & Takvimi', 'Moon Phase & Calendar')}
            </h2>
          </div>

          <div className="flex items-center gap-5 my-1">
            <MoonPhaseSvg phase={moon.phase} size={112} />
            <div>
              <div className="font-display font-bold text-2xl" style={{ color: 'var(--text-primary)' }}>
                {settings.language === 'tr' ? moon.nameTr : moon.nameEn}
              </div>
              <div className="text-sm mt-1 font-mono-num" style={{ color: 'var(--accent)' }}>
                %{moon.illumination} {tr(settings.language, 'Aydınlanma', 'Illuminated')}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                {moon.isWaxing
                  ? tr(settings.language, 'Büyüyen faz (Waxing)', 'Waxing phase')
                  : tr(settings.language, 'Küçülen faz (Waning)', 'Waning phase')}
                {' · '}
                {moon.ageDays.toFixed(1)} / 29.5 {tr(settings.language, 'gün', 'days')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {tr(settings.language, 'Sonraki Yeni Ay', 'Next New Moon')}
              </div>
              <div className="font-semibold text-sm mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatMoonDate(moon.nextNewMoon, settings.language)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                {tr(settings.language, 'Sonraki Dolunay', 'Next Full Moon')}
              </div>
              <div className="font-semibold text-sm mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatMoonDate(moon.nextFullMoon, settings.language)}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl flex items-center justify-between text-xs" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Güneşlenme Süresi (Bugün)', 'Sunshine Duration')}
            </span>
            <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
              {formatDurationSeconds(d.sunshine_duration[0], settings.language)} · {formatTimeFromIso(d.sunrise[0], settings.timeFormat)}–{formatTimeFromIso(d.sunset[0], settings.timeFormat)}
            </span>
          </div>
        </div>
      </div>

      {/* Historical Archive Comparison */}
      <div className="app-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Geçmiş Yıllar Karşılaştırması (ERA5 Arşiv)', 'Historical Year-over-Year Comparison (ERA5)')}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {city.name} · {tr(settings.language, 'Son 21 günlük gözlem penceresi vs. geçen yıl ve 4 yıllık ortalama', 'Recent 21-day window vs. last year & 4-year baseline')}
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col gap-4 py-2">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((k) => <div key={k} className="skeleton-shimmer h-20" />)}
            </div>
            <div className="skeleton-shimmer h-[260px] w-full" />
          </div>
        ) : err || !comparison ? (
          <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {err || tr(settings.language, 'Arşiv verisi yüklenemedi.', 'Archive data unavailable.')}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'İklim Anomalisi (Δ)', 'Temp Anomaly (Δ)')}
                </div>
                <div
                  className="font-mono-num font-bold text-2xl mt-1"
                  style={{ color: comparison.anomalyC >= 0 ? '#fb923c' : '#38bdf8' }}
                >
                  {comparison.anomalyC >= 0 ? '+' : ''}
                  {(settings.tempUnit === 'F' ? comparison.anomalyC * 1.8 : comparison.anomalyC).toFixed(1)}°{settings.tempUnit}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, '4 yıl ortalamasına göre', 'vs. 4-year baseline')}
                </div>
              </div>

              <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Dönem Ortalaması', 'Period Mean')}
                </div>
                <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
                  {formatTemp(comparison.curAvg, settings.tempUnit, 1)}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Normal', 'Baseline')}: {formatTemp(comparison.baseAvg, settings.tempUnit, 1)}
                </div>
              </div>

              <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Dönem Yağış Toplamı', 'Total Precipitation')}
                </div>
                <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: '#38bdf8' }}>
                  {formatPrecip(comparison.curPrecipTotal, settings.precipUnit)}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Geçen yıl', 'Last year')}: {formatPrecip(comparison.lyPrecipTotal, settings.precipUnit)}
                </div>
              </div>

              <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Dönem Uç Değerleri', 'Period Extremes')}
                </div>
                <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                  <span className="text-amber-400">{formatTemp(comparison.periodMax, settings.tempUnit)}</span>
                  {' / '}
                  <span className="text-sky-400">{formatTemp(comparison.periodMin, settings.tempUnit)}</span>
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Maks / Min', 'High / Low')}
                </div>
              </div>
            </div>

            {/* Temp & Precip Comparison Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                  {tr(settings.language, `Ortalama Sıcaklık Karşılaştırması (°${settings.tempUnit})`, `Mean Temperature Comparison (°${settings.tempUnit})`)}
                </h3>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={comparison.chartData}>
                      <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                      <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={16} />
                      <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="currentMean" name={tr(settings.language, 'Bu Yıl', 'This Year')} stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 2.5 }} />
                      <Line type="monotone" dataKey="lastYearMean" name={tr(settings.language, 'Geçen Yıl', 'Last Year')} stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 3" dot={false} />
                      <Line type="monotone" dataKey="avgMean" name={tr(settings.language, '4 Yıl Ort.', '4-Yr Avg')} stroke="#a78bfa" strokeWidth={1.8} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                  {tr(settings.language, `Günlük Yağış Karşılaştırması (${settings.precipUnit})`, `Daily Precipitation Comparison (${settings.precipUnit})`)}
                </h3>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparison.chartData}>
                      <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                      <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={16} />
                      <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="currentPrecip" name={tr(settings.language, 'Bu Yıl', 'This Year')} fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="lastYearPrecip" name={tr(settings.language, 'Geçen Yıl', 'Last Year')} fill="#64748b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Time Machine (1940–Present) */}
      <div className="app-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Clock3 className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {t6(settings.language, {
                  tr: 'Tarihte Bugün / Zaman Makinesi (1940–Günümüz)',
                  en: 'Weather Time Machine (Back to 1940)',
                  de: 'Wetter-Zeitmaschine (ab 1940)',
                  fr: 'Machine à remonter le temps météo',
                  es: 'Máquina del Tiempo Meteorológica',
                  ar: 'آلة الزمن للطقس (منذ 1940)',
                })}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {city.name} · ERA5 {t6(settings.language, { tr: 'gerçek tarihsel kayıtları', en: 'historical archive lookup', de: 'Archivabfrage', fr: 'archives réelles', es: 'archivo real', ar: 'أرشيف حقيقي' })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[1, 10, 25, 50].map((yrs) => {
              const dt = new Date()
              dt.setFullYear(dt.getFullYear() - yrs)
              const iso = dt.toISOString().slice(0, 10)
              return (
                <button
                  key={yrs}
                  type="button"
                  onClick={() => void loadTimeMachine(iso)}
                  className="app-pill px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                >
                  -{yrs} {t6(settings.language, { tr: 'yıl', en: 'y', de: 'J', fr: 'a', es: 'a', ar: 'س' })}
                </button>
              )
            })}
            <input
              type="date"
              min="1940-01-01"
              max={maxArchiveDate}
              value={tmDate}
              onChange={(e) => void loadTimeMachine(e.target.value)}
              className="rounded-full px-3 py-1 text-xs font-mono-num outline-none"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {tmLoading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} /> {tmDate}
          </div>
        ) : tmData ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 items-center">
            <div className="p-4 rounded-2xl col-span-2 lg:col-span-2 flex items-center gap-3.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <WeatherIcon code={tmData.weatherCode} isDay size={48} animated={false} />
              <div>
                <div className="font-mono-num text-xs" style={{ color: 'var(--accent)' }}>{tmData.date}</div>
                <div className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                  {getWmoLabel(tmData.weatherCode, settings.language)}
                </div>
              </div>
            </div>
            <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Ortalama', 'Mean')}</div>
              <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>{formatTemp(tmData.meanTemp, settings.tempUnit, 1)}</div>
              <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>{formatTemp(tmData.minTemp, settings.tempUnit)} / {formatTemp(tmData.maxTemp, settings.tempUnit)}</div>
            </div>
            <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Yağış', 'Precipitation')}</div>
              <div className="font-mono-num font-bold text-2xl mt-1 text-sky-400">{formatPrecip(tmData.precipSum, settings.precipUnit)}</div>
            </div>
            <div className="p-4 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Maks Rüzgâr', 'Max Wind')}</div>
              <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>{formatWind(tmData.windMax, settings.windUnit)}</div>
            </div>
          </div>
        ) : null}
      </div>

      {/* 12-Month Climate Profile & Best Travel Months */}
      <div className="app-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {t6(settings.language, {
                  tr: '12 Aylık İklim Profili & En İyi Seyahat Ayları',
                  en: '12-Month Climate Profile & Best Travel Months',
                  de: '12-Monats-Klimaprofil & Beste Reisezeit',
                  fr: 'Profil climatique 12 mois & Meilleurs mois',
                  es: 'Perfil climático anual y mejores meses',
                  ar: 'المناخ الشهري وأفضل أشهر السفر',
                })}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t6(settings.language, { tr: 'Son 3 yılın aylık ortalama sıcaklık ve yağışlı gün analizi', en: '3-year monthly normals for travel & seasonal planning', de: '3-Jahres-Monatsmittelwerte', fr: 'Moyennes mensuelles sur 3 ans', es: 'Promedios mensuales de 3 años', ar: 'متوسطات 3 سنوات شهرية' })}
              </p>
            </div>
          </div>
          {climateNorms.length === 12 && (
            <div className="flex flex-wrap gap-1.5">
              {[...climateNorms]
                .sort((a, b) => b.score - a.score)
                .slice(0, 3)
                .map((m) => (
                  <span
                    key={m.month}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                    style={{ background: 'rgba(16,185,129,0.18)', color: '#10b981' }}
                  >
                    ★ {new Date(2026, m.month, 15).toLocaleDateString(getLocale(settings.language), { month: 'short' })} ({m.score})
                  </span>
                ))}
            </div>
          )}
        </div>

        {climateLoading ? (
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              {[0, 1, 2].map((k) => <div key={k} className="skeleton-shimmer h-6 w-20 rounded-full" />)}
            </div>
            <div className="skeleton-shimmer h-[260px] w-full" />
          </div>
        ) : (
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={climateNorms.map((m) => ({
                  month: new Date(2026, m.month, 15).toLocaleDateString(getLocale(settings.language), { month: 'short' }),
                  avgMax: Number(convertTemp(m.avgMax, settings.tempUnit).toFixed(1)),
                  avgMin: Number(convertTemp(m.avgMin, settings.tempUnit).toFixed(1)),
                  rainyDays: m.rainyDays,
                }))}
              >
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis yAxisId="t" width={42} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                <YAxis yAxisId="r" width={42} orientation="right" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar yAxisId="r" dataKey="rainyDays" name={t6(settings.language, { tr: 'Yağışlı gün', en: 'Rainy days', de: 'Regentage', fr: 'Jours pluie', es: 'Días lluvia', ar: 'أيام مطر' })} fill="#38bdf8" fillOpacity={0.45} radius={[4, 4, 0, 0]} />
                <Line yAxisId="t" type="monotone" dataKey="avgMax" name={tr(settings.language, 'Ort. Maks', 'Avg High')} stroke="#fb923c" strokeWidth={2.4} dot={{ r: 3 }} />
                <Line yAxisId="t" type="monotone" dataKey="avgMin" name={tr(settings.language, 'Ort. Min', 'Avg Low')} stroke="#60a5fa" strokeWidth={2.2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* On This Day 20-Year Records */}
      <OnThisDayRecordsCard city={city} bundle={bundle} settings={settings} />

      {/* Stargazing & Aurora Kp Index */}
      <StargazingAuroraCard city={city} bundle={bundle} settings={settings} />

      {/* Meteor Showers Calendar */}
      <MeteorShowersCard settings={settings} />

      {/* Personal Weather Diary */}
      <WeatherDiaryCard city={city} bundle={bundle} settings={settings} />
    </div>
  )
}
