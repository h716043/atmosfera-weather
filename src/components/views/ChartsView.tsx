import { useMemo, useRef, useState } from 'react'
import { Download, Image as ImageIcon } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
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
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { exportHourlyCsv, exportWeatherJson } from '../../utils/export'
import { t6, tr } from '../../utils/i18n'
import {
  convertPrecip,
  convertPressure,
  convertTemp,
  convertWind,
  findCurrentHourIndex,
  formatDayName,
  formatHourLabel,
  windUnitLabel,
} from '../../utils/units'
import { WindRoseChart } from '../widgets/WindRoseChart'

interface ChartsViewProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

type RangeHours = 24 | 48 | 120
type ChartTab = 'combined' | 'temp' | 'precip' | 'wind' | 'pressure' | 'solar' | 'daily'

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
  boxShadow: '0 8px 24px rgba(0,0,0,0.32)',
}

async function exportContainerSvgAsPng(container: HTMLElement | null, filename: string, isLight: boolean) {
  if (!container) return
  const svg = container.querySelector('.recharts-wrapper svg') as SVGSVGElement | null
  if (!svg) return

  const rect = svg.getBoundingClientRect()
  const scale = 2
  const w = Math.max(400, Math.round(rect.width))
  const h = Math.max(240, Math.round(rect.height))

  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(w))
  clone.setAttribute('height', String(h))

  // Resolve CSS variable fills/strokes so exported PNG looks identical
  const computed = getComputedStyle(document.documentElement)
  const resolveVar = (val: string) =>
    val.replace(/var\((--[^)]+)\)/g, (_, name: string) => computed.getPropertyValue(name).trim() || '#94a3b8')

  const rawXml = resolveVar(new XMLSerializer().serializeToString(clone))
  const blob = new Blob([rawXml], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('SVG render failed'))
    img.src = url
  })

  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.scale(scale, scale)
    ctx.fillStyle = isLight ? '#f8fafc' : '#0e1729'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    const link = document.createElement('a')
    link.download = filename
    link.href = canvas.toDataURL('image/png')
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
  URL.revokeObjectURL(url)
}

export function ChartsView({ city, bundle, settings }: ChartsViewProps) {
  const [range, setRange] = useState<RangeHours>(48)
  const [tab, setTab] = useState<ChartTab>('combined')
  const [exportingPng, setExportingPng] = useState(false)
  const chartBoxRef = useRef<HTMLDivElement | null>(null)

  const { forecast } = bundle
  const h = forecast.hourly
  const d = forecast.daily
  const startIdx = findCurrentHourIndex(h.time, forecast.current.time)

  const hourlyData = useMemo(() => {
    const endIdx = Math.min(h.time.length, startIdx + range)
    return h.time.slice(startIdx, endIdx).map((t, k) => {
      const i = startIdx + k
      const label =
        range > 48
          ? `${t.slice(8, 10)}.${t.slice(5, 7)} ${t.slice(11, 13)}h`
          : formatHourLabel(t, settings.timeFormat)
      return {
        label,
        temp: Number(convertTemp(h.temperature_2m[i], settings.tempUnit).toFixed(1)),
        feels: Number(convertTemp(h.apparent_temperature[i], settings.tempUnit).toFixed(1)),
        dew: Number(convertTemp(h.dew_point_2m[i], settings.tempUnit).toFixed(1)),
        precipProb: h.precipitation_probability[i] ?? 0,
        precip: Number(convertPrecip(h.precipitation[i], settings.precipUnit).toFixed(2)),
        rain: Number(convertPrecip(h.rain[i], settings.precipUnit).toFixed(2)),
        showers: Number(convertPrecip(h.showers[i], settings.precipUnit).toFixed(2)),
        snow: Number((h.snowfall[i] ?? 0).toFixed(2)),
        wind: Number(convertWind(h.wind_speed_10m[i], settings.windUnit).toFixed(1)),
        gust: Number(convertWind(h.wind_gusts_10m[i], settings.windUnit).toFixed(1)),
        wind80: Number(convertWind(h.wind_speed_80m[i], settings.windUnit).toFixed(1)),
        pressure: Number(convertPressure(h.pressure_msl[i], settings.pressureUnit).toFixed(1)),
        humidity: h.relative_humidity_2m[i] ?? 0,
        cloudLow: h.cloud_cover_low[i] ?? 0,
        cloudMid: h.cloud_cover_mid[i] ?? 0,
        cloudHigh: h.cloud_cover_high[i] ?? 0,
        uv: Number((h.uv_index[i] ?? 0).toFixed(1)),
        shortwave: Math.round(h.shortwave_radiation[i] ?? 0),
        direct: Math.round(h.direct_radiation[i] ?? 0),
        diffuse: Math.round(h.diffuse_radiation[i] ?? 0),
      }
    })
  }, [h, startIdx, range, settings])

  const dailyData = useMemo(
    () =>
      d.time.map((dateStr, i) => ({
        day: formatDayName(dateStr, settings.language, i),
        max: Number(convertTemp(d.temperature_2m_max[i], settings.tempUnit).toFixed(1)),
        min: Number(convertTemp(d.temperature_2m_min[i], settings.tempUnit).toFixed(1)),
        precip: Number(convertPrecip(d.precipitation_sum[i], settings.precipUnit).toFixed(1)),
        prob: d.precipitation_probability_max[i] ?? 0,
        uvMax: Number((d.uv_index_max[i] ?? 0).toFixed(1)),
      })),
    [d, settings],
  )

  const summaryStats = useMemo(() => {
    const temps = hourlyData.map((x) => x.temp)
    const minT = temps.length ? Math.min(...temps) : 0
    const maxT = temps.length ? Math.max(...temps) : 0
    const avgT = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : 0
    const totalPrecip = hourlyData.reduce((a, b) => a + b.precip, 0)
    const maxGust = hourlyData.length ? Math.max(...hourlyData.map((x) => x.gust)) : 0
    const maxUv = hourlyData.length ? Math.max(...hourlyData.map((x) => x.uv)) : 0
    return { minT, maxT, avgT, totalPrecip, maxGust, maxUv }
  }, [hourlyData])

  const tabs: Array<{ id: ChartTab; tr: string; en: string }> = [
    { id: 'combined', tr: 'Kombine Özet', en: 'Combined' },
    { id: 'temp', tr: 'Sıcaklık & Çiy', en: 'Temp & Dew' },
    { id: 'precip', tr: 'Yağış Kırılımı', en: 'Precipitation' },
    { id: 'wind', tr: 'Rüzgâr & Gül', en: 'Wind & Rose' },
    { id: 'pressure', tr: 'Basınç & Bulut', en: 'Pressure & Cloud' },
    { id: 'solar', tr: 'Güneş & UV', en: 'Solar & UV' },
    { id: 'daily', tr: '14 Günlük Özet', en: '14-Day Summary' },
  ]

  const wUnit = windUnitLabel(settings.windUnit)

  const handlePngDownload = async () => {
    try {
      setExportingPng(true)
      const slug = city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      await exportContainerSvgAsPng(
        chartBoxRef.current,
        `atmosfera-${slug}-${tab}-${range}h.png`,
        settings.theme === 'minimal',
      )
    } finally {
      setExportingPng(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Header Controls */}
      <div className="app-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Gelişmiş Meteoroloji Grafikleri', 'Advanced Meteorology Charts')}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {city.name} · {tr(settings.language, 'Etkileşimli saatlik ve 14 günlük zaman serileri', 'Interactive hourly & 14-day time series')} ·{' '}
            {t6(settings.language, {
              tr: 'Alt çubukla yakınlaştırın',
              en: 'Drag bottom brush to zoom',
              de: 'Mit dem unteren Regler zoomen',
              fr: 'Zoomez avec le curseur inférieur',
              es: 'Arrastra la barra inferior para hacer zoom',
              ar: 'اسحب الشريط السفلي للتكبير',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab !== 'daily' && (
            <div className="inline-flex p-1 rounded-full gap-0.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              {([24, 48, 120] as RangeHours[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className="px-3 py-1 rounded-full text-xs font-mono-num font-semibold cursor-pointer transition-all"
                  style={{
                    background: range === r ? 'var(--accent)' : 'transparent',
                    color: range === r ? 'var(--btn-text)' : 'var(--text-secondary)',
                  }}
                >
                  {r === 120 ? tr(settings.language, '5 Gün', '5d') : `${r}h`}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={exportingPng}
            onClick={() => void handlePngDownload()}
            className="app-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-85 disabled:opacity-50"
            title={t6(settings.language, { tr: 'Grafiği PNG indir', en: 'Save Chart PNG', de: 'Diagramm als PNG', fr: 'Enregistrer PNG', es: 'Guardar PNG', ar: 'حفظ الرسم PNG' })}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportHourlyCsv(city, bundle)}
            className="app-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-85"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => exportWeatherJson(city, bundle)}
            className="app-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-85"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
        </div>
      </div>

      {/* Period Summary Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {[
          {
            label: t6(settings.language, { tr: 'Min / Maks', en: 'Min / Max', de: 'Min / Max', fr: 'Min / Max', es: 'Mín / Máx', ar: 'الأدنى / الأعلى' }),
            val: `${summaryStats.minT.toFixed(1)}° / ${summaryStats.maxT.toFixed(1)}°`,
            color: '#38bdf8',
          },
          {
            label: t6(settings.language, { tr: 'Ortalama', en: 'Average', de: 'Schnitt', fr: 'Moyenne', es: 'Media', ar: 'المتوسط' }),
            val: `${summaryStats.avgT.toFixed(1)}°${settings.tempUnit}`,
            color: 'var(--text-primary)',
          },
          {
            label: t6(settings.language, { tr: 'Toplam Yağış', en: 'Total Precip', de: 'Gesamt Regen', fr: 'Total pluie', es: 'Lluvia total', ar: 'إجمالي الهطول' }),
            val: `${summaryStats.totalPrecip.toFixed(1)} ${settings.precipUnit}`,
            color: '#0ea5e9',
          },
          {
            label: t6(settings.language, { tr: 'Zirve Hamle', en: 'Peak Gust', de: 'Max. Böe', fr: 'Rafale max', es: 'Ráfaga máx', ar: 'أعلى هبة' }),
            val: `${summaryStats.maxGust.toFixed(1)} ${wUnit}`,
            color: '#fb923c',
          },
          {
            label: t6(settings.language, { tr: 'Zirve UV', en: 'Peak UV', de: 'Max. UV', fr: 'UV Max', es: 'UV Máx', ar: 'أعلى UV' }),
            val: summaryStats.maxUv.toFixed(1),
            color: '#eab308',
          },
        ].map((st) => (
          <div key={st.label} className="app-card px-4 py-3">
            <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              {st.label}
            </div>
            <div className="font-mono-num font-bold text-base sm:text-lg mt-0.5" style={{ color: st.color }}>
              {st.val}
            </div>
          </div>
        ))}
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {tabs.map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="px-4 py-2 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-all"
              style={{
                background: active ? 'var(--accent)' : 'var(--surface)',
                color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
                border: active ? '1px solid transparent' : '1px solid var(--border-color)',
              }}
            >
              {tr(settings.language, item.tr, item.en)}
            </button>
          )
        })}
      </div>

      {/* Active Chart Box */}
      <div ref={chartBoxRef}>
        {tab === 'combined' && (
          <div className="app-card p-5">
            <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: `Kombine Tahmin: Sıcaklık (°${settings.tempUnit}), Yağış (%) & Rüzgâr (${wUnit})`,
                en: `Combined Forecast: Temp (°${settings.tempUnit}), Rain (%) & Wind (${wUnit})`,
                de: `Kombi-Vorhersage: Temp (°${settings.tempUnit}), Regen (%) & Wind (${wUnit})`,
                fr: `Prévision combinée : Temp (°${settings.tempUnit}), Pluie (%) & Vent (${wUnit})`,
                es: `Combinado: Temp (°${settings.tempUnit}), Lluvia (%) y Viento (${wUnit})`,
                ar: `نظرة مدمجة: الحرارة (°${settings.tempUnit})، الهطول (%) والرياح (${wUnit})`,
              })}
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Üç ana meteorolojik değişkeni tek grafikte karşılaştırın.',
                en: 'Compare temperature, precipitation risk and wind side by side in one view.',
                de: 'Temperatur, Regenrisiko und Wind auf einen Blick vergleichen.',
                fr: 'Comparez température, risque de pluie et vent sur un seul graphique.',
                es: 'Compara temperatura, probabilidad de lluvia y viento en una vista.',
                ar: 'قارن الحرارة واحتمال الهطول والرياح في رسم بياني واحد.',
              })}
            </p>
            <div className="h-[370px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={hourlyData}>
                  <defs>
                    <linearGradient id="combTemp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb923c" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#fb923c" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                  <YAxis yAxisId="t" width={42} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                  <YAxis yAxisId="p" width={42} orientation="right" domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar yAxisId="p" dataKey="precipProb" name={tr(settings.language, 'Yağış (%)', 'Rain (%)')} fill="#38bdf8" fillOpacity={0.45} radius={[3, 3, 0, 0]} />
                  <Area yAxisId="t" type="monotone" dataKey="temp" name={tr(settings.language, 'Sıcaklık', 'Temperature')} stroke="#fb923c" strokeWidth={2.5} fill="url(#combTemp)" />
                  <Line yAxisId="p" type="monotone" dataKey="wind" name={`${tr(settings.language, 'Rüzgâr', 'Wind')} (${wUnit})`} stroke="#a78bfa" strokeWidth={2} dot={false} />
                  <Brush dataKey="label" height={24} stroke="#38bdf8" fill="transparent" travellerWidth={10} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === 'temp' && (
          <div className="app-card p-5">
            <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, `Sıcaklık, Hissedilen & Çiy Noktası (°${settings.tempUnit})`, `Temperature, Feels Like & Dew Point (°${settings.tempUnit})`)}
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Çiy noktası sıcaklığa yaklaştığında sis ve yoğuşma ihtimali artar.', 'When dew point nears air temperature, fog and condensation risk rises.')}
            </p>
            <div className="h-[360px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={hourlyData}>
                  <defs>
                    <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                  <YAxis width={42} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="temp" name={tr(settings.language, 'Sıcaklık', 'Temperature')} stroke="#38bdf8" strokeWidth={2.5} fill="url(#tempFill)" />
                  <Line type="monotone" dataKey="feels" name={tr(settings.language, 'Hissedilen', 'Feels Like')} stroke="#fbbf24" strokeWidth={2} dot={false} strokeDasharray="5 3" />
                  <Line type="monotone" dataKey="dew" name={tr(settings.language, 'Çiy Noktası', 'Dew Point')} stroke="#34d399" strokeWidth={1.8} dot={false} />
                  <Brush dataKey="label" height={24} stroke="#38bdf8" fill="transparent" travellerWidth={10} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === 'precip' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Yağış Miktarı & Olasılığı', 'Precipitation Amount & Probability')}
              </h3>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={hourlyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={24} />
                    <YAxis yAxisId="left" width={54} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis yAxisId="right" width={42} orientation="right" domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar yAxisId="left" dataKey="precip" name={tr(settings.language, `Yağış (${settings.precipUnit})`, `Precip (${settings.precipUnit})`)} fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="precipProb" name={tr(settings.language, 'Olasılık (%)', 'Probability (%)')} stroke="#f472b6" strokeWidth={2} dot={false} />
                    <Brush dataKey="label" height={22} stroke="#0ea5e9" fill="transparent" travellerWidth={9} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Yağmur / Sağanak / Kar Kırılımı', 'Rain / Showers / Snow Breakdown')}
              </h3>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={24} />
                    <YAxis width={48} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="rain" stackId="p" name={tr(settings.language, 'Yağmur', 'Rain')} fill="#38bdf8" />
                    <Bar dataKey="showers" stackId="p" name={tr(settings.language, 'Sağanak', 'Showers')} fill="#6366f1" />
                    <Bar dataKey="snow" stackId="p" name={tr(settings.language, 'Kar (cm)', 'Snow (cm)')} fill="#e2e8f0" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {tab === 'wind' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="app-card p-5 lg:col-span-8">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `Rüzgâr Hızı, Hamlesi & 80m Seviyesi (${wUnit})`, `Wind Speed, Gusts & 80m Aloft (${wUnit})`)}
              </h3>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                    <YAxis width={44} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area type="monotone" dataKey="gust" name={tr(settings.language, 'Hamle', 'Gusts')} stroke="#fb923c" fill="#fb923c" fillOpacity={0.18} strokeWidth={2} />
                    <Area type="monotone" dataKey="wind" name={tr(settings.language, '10m Rüzgâr', '10m Wind')} stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.25} strokeWidth={2.5} />
                    <Line type="monotone" dataKey="wind80" name={tr(settings.language, '80m Rüzgâr', '80m Wind')} stroke="#a78bfa" dot={false} strokeDasharray="4 4" strokeWidth={1.8} />
                    <Brush dataKey="label" height={22} stroke="#22d3ee" fill="transparent" travellerWidth={9} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5 lg:col-span-4 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                  {tr(settings.language, 'Rüzgâr Gülü (Wind Rose)', 'Wind Rose Distribution')}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, `Önümüzdeki ${range} saat yön frekansı`, `Direction frequency over next ${range}h`)}
                </p>
              </div>
              <WindRoseChart
                directions={h.wind_direction_10m.slice(startIdx, startIdx + range)}
                speeds={h.wind_speed_10m.slice(startIdx, startIdx + range)}
                lang={settings.language}
              />
              <div className="flex items-center justify-center gap-3 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> &lt;10</span>
                <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> 10-20</span>
                <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block" /> 20-32</span>
                <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block" /> 32+</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'pressure' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `Deniz Seviyesi Basıncı (${settings.pressureUnit}) & Nem`, `MSL Pressure (${settings.pressureUnit}) & Humidity`)}
              </h3>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={hourlyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={24} />
                    <YAxis yAxisId="p" width={54} domain={['dataMin - 2', 'dataMax + 2']} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis yAxisId="h" width={42} orientation="right" domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line yAxisId="p" type="monotone" dataKey="pressure" name={tr(settings.language, 'Basınç', 'Pressure')} stroke="#a78bfa" strokeWidth={2.4} dot={false} />
                    <Area yAxisId="h" type="monotone" dataKey="humidity" name={tr(settings.language, 'Nem (%)', 'Humidity (%)')} stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.16} />
                    <Brush dataKey="label" height={22} stroke="#a78bfa" fill="transparent" travellerWidth={9} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Bulut Katmanları (Alçak / Orta / Yüksek %)', 'Cloud Layers (Low / Mid / High %)')}
              </h3>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={24} />
                    <YAxis width={42} domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area type="monotone" dataKey="cloudLow" name={tr(settings.language, 'Alçak', 'Low')} stroke="#64748b" fill="#64748b" fillOpacity={0.35} />
                    <Area type="monotone" dataKey="cloudMid" name={tr(settings.language, 'Orta', 'Mid')} stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.28} />
                    <Area type="monotone" dataKey="cloudHigh" name={tr(settings.language, 'Yüksek', 'High')} stroke="#cbd5e1" fill="#e2e8f0" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {tab === 'solar' && (
          <div className="app-card p-5">
            <h3 className="font-display font-semibold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Güneş Radyasyonu (W/m²) & UV İndeksi', 'Solar Radiation (W/m²) & UV Index')}
            </h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Güneş enerjisi verimi ve açık hava UV planlaması için kısa dalga / doğrudan / dağınık ışınım.', 'Shortwave, direct and diffuse irradiance for solar planning and UV safety.')}
            </p>
            <div className="h-[360px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={hourlyData}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                  <YAxis yAxisId="rad" width={54} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit=" W" />
                  <YAxis yAxisId="uv" width={36} orientation="right" domain={[0, 12]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area yAxisId="rad" type="monotone" dataKey="shortwave" name={tr(settings.language, 'Toplam (W/m²)', 'Shortwave')} fill="#facc15" fillOpacity={0.22} stroke="#facc15" strokeWidth={2} />
                  <Line yAxisId="rad" type="monotone" dataKey="direct" name={tr(settings.language, 'Doğrudan', 'Direct')} stroke="#fb923c" dot={false} strokeWidth={1.8} />
                  <Line yAxisId="rad" type="monotone" dataKey="diffuse" name={tr(settings.language, 'Dağınık', 'Diffuse')} stroke="#38bdf8" dot={false} strokeWidth={1.6} />
                  <Line yAxisId="uv" type="monotone" dataKey="uv" name="UV" stroke="#e879f9" dot={false} strokeWidth={2.2} />
                  <Brush dataKey="label" height={24} stroke="#facc15" fill="transparent" travellerWidth={10} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === 'daily' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `14 Günlük Maks / Min Sıcaklık (°${settings.tempUnit})`, `14-Day High / Low Temperature (°${settings.tempUnit})`)}
              </h3>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis width={42} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="max" name={tr(settings.language, 'Maks', 'High')} stroke="#fb923c" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="min" name={tr(settings.language, 'Min', 'Low')} stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `14 Günlük Yağış (${settings.precipUnit}) & Olasılık`, `14-Day Precipitation (${settings.precipUnit}) & Chance`)}
              </h3>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={dailyData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis yAxisId="l" width={46} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis yAxisId="r" width={42} orientation="right" domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar yAxisId="l" dataKey="precip" name={tr(settings.language, 'Yağış', 'Precip')} fill="#0ea5e9" radius={[5, 5, 0, 0]} />
                    <Line yAxisId="r" type="monotone" dataKey="prob" name="%" stroke="#f472b6" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
