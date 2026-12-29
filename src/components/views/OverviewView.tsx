import { useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Cloud,
  Droplets,
  Eye,
  EyeOff,
  Gauge,
  GripVertical,
  LayoutGrid,
  MapPin,
  RotateCcw,
  Share2,
  Shirt,
  Sparkles,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import type {
  AppSettings,
  CityLocation,
  OverviewLayoutConfig,
  OverviewWidgetId,
  ViewId,
  WeatherAlert,
  WeatherBundle,
} from '../../types/weather'
import { formatMoonDate, getMoonInfo } from '../../utils/astronomy'
import { t6, tr } from '../../utils/i18n'
import { computeActivityScores, getClothingAdvice } from '../../utils/recommendations'
import {
  convertWind,
  findCurrentHourIndex,
  formatDistance,
  formatPrecip,
  formatPressure,
  formatTemp,
  formatWind,
  getAqiMeta,
  getBeaufort,
  getUvMeta,
  getWindFullLabel,
  windUnitLabel,
} from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { WeatherIcon } from '../WeatherIcon'
import { AlertsBanner } from '../widgets/AlertsBanner'
import { DailyForecastCard } from '../widgets/DailyForecastCard'
import { HourlyStrip } from '../widgets/HourlyStrip'
import { MoonPhaseSvg } from '../widgets/MoonPhaseSvg'
import { SunArc } from '../widgets/SunArc'
import { WeatherAssistantCard } from '../widgets/WeatherAssistantCard'
import { WindCompass } from '../widgets/WindCompass'

interface OverviewViewProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
  alerts: WeatherAlert[]
  onNavigate: (view: ViewId) => void
  onOpenShareCard: () => void
}

const DEFAULT_LAYOUT: OverviewLayoutConfig = {
  order: ['alerts', 'assistant', 'hourly', 'daily', 'advice', 'wind', 'metrics', 'sun', 'moon', 'radarCta'],
  hidden: [],
}

const WIDGET_NAMES: Record<OverviewWidgetId, { tr: string; en: string }> = {
  alerts: { tr: 'Uyarılar', en: 'Alerts' },
  assistant: { tr: 'Günlük Brifing & Soru-Cevap', en: 'Briefing & Q&A' },
  hourly: { tr: '24 Saatlik Şerit', en: 'Hourly Strip' },
  daily: { tr: '14 Günlük Tahmin', en: '14-Day Forecast' },
  advice: { tr: 'Akıllı Öneriler', en: 'Smart Advice' },
  wind: { tr: 'Rüzgâr Pusulası', en: 'Wind Compass' },
  metrics: { tr: 'Atmosfer Metrikleri', en: 'Atmosphere Grid' },
  sun: { tr: 'Güneş Yörüngesi', en: 'Solar Path' },
  moon: { tr: 'Ay Evresi', en: 'Moon Phase' },
  radarCta: { tr: 'Radar Kısayolu', en: 'Radar Shortcut' },
}

export function OverviewView({
  city,
  bundle,
  settings,
  alerts,
  onNavigate,
  onOpenShareCard,
}: OverviewViewProps) {
  const [layout, setLayout] = useLocalStorage<OverviewLayoutConfig>('atmosfera-overview-layout-v1', DEFAULT_LAYOUT)
  const [editing, setEditing] = useState(false)
  const [dragId, setDragId] = useState<OverviewWidgetId | null>(null)

  const normalizedOrder = [
    ...layout.order.filter((id) => DEFAULT_LAYOUT.order.includes(id)),
    ...DEFAULT_LAYOUT.order.filter((id) => !layout.order.includes(id)),
  ]

  const toggleHide = (id: OverviewWidgetId) => {
    setLayout((prev) => ({
      ...prev,
      hidden: prev.hidden.includes(id) ? prev.hidden.filter((x) => x !== id) : [...prev.hidden, id],
    }))
  }

  const moveItem = (id: OverviewWidgetId, dir: -1 | 1) => {
    const arr = [...normalizedOrder]
    const i = arr.indexOf(id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    setLayout((prev) => ({ ...prev, order: arr }))
  }

  const handleDrop = (targetId: OverviewWidgetId) => {
    if (!dragId || dragId === targetId) return
    const arr = [...normalizedOrder]
    const fromIdx = arr.indexOf(dragId)
    const toIdx = arr.indexOf(targetId)
    if (fromIdx < 0 || toIdx < 0) return
    const [moved] = arr.splice(fromIdx, 1)
    arr.splice(toIdx, 0, moved)
    setLayout((prev) => ({ ...prev, order: arr }))
    setDragId(null)
  }

  const { forecast, airQuality } = bundle
  const c = forecast.current
  const d = forecast.daily
  const h = forecast.hourly
  const idx = findCurrentHourIndex(h.time, c.time)

  const dewPoint = h.dew_point_2m[idx] ?? null
  const visibility = h.visibility[idx] ?? null
  const uvNow = h.uv_index[idx] ?? airQuality?.current?.uv_index ?? 0
  const uvMax = d.uv_index_max[0] ?? uvNow
  const precipProbNow = h.precipitation_probability[idx] ?? 0
  const pressurePrev = h.pressure_msl[Math.max(0, idx - 3)] ?? c.pressure_msl
  const pressureTrend = c.pressure_msl - pressurePrev
  const pressureTrendLabel =
    pressureTrend > 0.8
      ? tr(settings.language, 'Yükseliyor ↑', 'Rising ↑')
      : pressureTrend < -0.8
        ? tr(settings.language, 'Düşüyor ↓', 'Falling ↓')
        : tr(settings.language, 'Stabil →', 'Steady →')

  const aqiVal = airQuality?.current?.european_aqi ?? null
  const aqiMeta = getAqiMeta(aqiVal, settings.language)
  const uvMeta = getUvMeta(uvNow, settings.language)
  const beaufort = getBeaufort(c.wind_speed_10m, settings.language)
  const moon = getMoonInfo()
  const clothing = getClothingAdvice(c.temperature_2m, c.wind_speed_10m, precipProbNow, uvMax, settings.language)
  const scores = computeActivityScores(forecast, airQuality, settings.language).slice(0, 4)

  const isDay = c.is_day === 1

  const renderWidget = (id: OverviewWidgetId) => {
    switch (id) {
      case 'alerts':
        return alerts.length > 0 ? <AlertsBanner alerts={alerts} /> : null
      case 'assistant':
        return <WeatherAssistantCard city={city} bundle={bundle} settings={settings} />
      case 'hourly':
        return <HourlyStrip hourly={h} currentIso={c.time} settings={settings} />
      case 'daily':
        return <DailyForecastCard daily={d} settings={settings} />
      case 'advice':
        return (
          <div className="app-card p-5">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h2 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                  {tr(settings.language, 'Akıllı Öneriler & Aktivite Skorları', 'Smart Advice & Activity Scores')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('air')}
                className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer hover:opacity-80"
                style={{ color: 'var(--accent)' }}
              >
                {tr(settings.language, 'Tümü', 'See all')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl mb-3.5" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-start gap-2.5">
                <Shirt className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {clothing.summary}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {clothing.items.map((item) => (
                      <span
                        key={item}
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {scores.map((sc) => (
                <div
                  key={sc.id}
                  className="p-3 rounded-2xl"
                  style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
                >
                  <div className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                    {sc.label}
                  </div>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="font-mono-num font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
                      {sc.score}
                    </span>
                    <span className="text-[10px] font-semibold" style={{ color: sc.color }}>
                      {sc.level}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full mt-2 overflow-hidden" style={{ background: 'var(--border-color)' }}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${sc.score}%`, background: sc.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'wind':
        return (
          <div className="app-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Wind className="w-3.5 h-3.5" />
                {tr(settings.language, 'Rüzgâr & Hamle', 'Wind & Gusts')}
              </div>
              <div className="font-mono-num font-bold text-2xl mt-1.5" style={{ color: 'var(--text-primary)' }}>
                {formatWind(c.wind_speed_10m, settings.windUnit)}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {getWindFullLabel(c.wind_direction_10m, settings.language)} ({Math.round(c.wind_direction_10m)}°)
              </div>
              <div className="mt-3 flex flex-col gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                <div className="flex justify-between">
                  <span>{tr(settings.language, 'Hamle (Gust)', 'Gusts')}</span>
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--accent-secondary)' }}>
                    {formatWind(c.wind_gusts_10m, settings.windUnit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{tr(settings.language, '80m Rüzgâr', '80m Wind')}</span>
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatWind(h.wind_speed_80m[idx], settings.windUnit)}
                  </span>
                </div>
              </div>
            </div>
            <WindCompass
              speedKmh={c.wind_speed_10m}
              gustKmh={c.wind_gusts_10m}
              directionDeg={c.wind_direction_10m}
              unit={settings.windUnit}
              lang={settings.language}
            />
          </div>
        )
      case 'metrics':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="app-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                {tr(settings.language, 'Nem & Çiy', 'Humidity')}
              </div>
              <div className="font-mono-num font-bold text-2xl mt-2" style={{ color: 'var(--text-primary)' }}>
                %{c.relative_humidity_2m}
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Çiy noktası', 'Dew point')}: {formatTemp(dewPoint, settings.tempUnit)}
              </div>
            </div>
            <div className="app-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                {tr(settings.language, 'Görüş Mesafesi', 'Visibility')}
              </div>
              <div className="font-mono-num font-bold text-2xl mt-2" style={{ color: 'var(--text-primary)' }}>
                {formatDistance(visibility, settings.distanceUnit)}
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {(visibility ?? 10000) >= 10000
                  ? tr(settings.language, 'Berrak görüş', 'Clear view')
                  : tr(settings.language, 'Sınırlı görüş', 'Reduced view')}
              </div>
            </div>
            <div className="app-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Cloud className="w-3.5 h-3.5 text-slate-300" />
                {tr(settings.language, 'Bulutluluk', 'Cloud Cover')}
              </div>
              <div className="font-mono-num font-bold text-2xl mt-2" style={{ color: 'var(--text-primary)' }}>
                %{c.cloud_cover}
              </div>
              <div className="text-[11px] mt-1 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                L/M/H: {h.cloud_cover_low[idx] ?? 0}/{h.cloud_cover_mid[idx] ?? 0}/{h.cloud_cover_high[idx] ?? 0}%
              </div>
            </div>
            <div className="app-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                {tr(settings.language, 'Güncel Yağış', 'Precipitation')}
              </div>
              <div className="font-mono-num font-bold text-xl sm:text-2xl mt-2 whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                {formatPrecip(c.precipitation, settings.precipUnit)}
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, '24s toplam', 'Today total')}: {formatPrecip(d.precipitation_sum[0], settings.precipUnit)}
              </div>
            </div>
          </div>
        )
      case 'sun':
        return (
          <div className="app-card p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                {tr(settings.language, 'Güneş Yörüngesi', 'Solar Path')}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('astro')}
                className="text-xs font-medium cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                {tr(settings.language, 'Astronomi →', 'Astronomy →')}
              </button>
            </div>
            <SunArc
              sunriseIso={d.sunrise[0]}
              sunsetIso={d.sunset[0]}
              currentIso={c.time}
              timeFormat={settings.timeFormat}
              lang={settings.language}
            />
          </div>
        )
      case 'moon':
        return (
          <div className="app-card p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Ay Evresi', 'Moon Phase')}
              </div>
              <div className="font-display font-semibold text-lg mt-1" style={{ color: 'var(--text-primary)' }}>
                {settings.language === 'tr' ? moon.nameTr : moon.nameEn}
              </div>
              <div className="text-xs mt-1 font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                {tr(settings.language, 'Aydınlanma', 'Illumination')}: %{moon.illumination} · {moon.ageDays.toFixed(1)} d
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Sonraki Dolunay', 'Next Full Moon')}: {formatMoonDate(moon.nextFullMoon, settings.language)}
              </div>
            </div>
            <MoonPhaseSvg phase={moon.phase} size={74} />
          </div>
        )
      case 'radarCta':
        return (
          <button
            type="button"
            onClick={() => onNavigate('radar')}
            className="app-card app-card-interactive p-4 flex items-center justify-between gap-3 text-left cursor-pointer w-full"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-soft)' }}>
                <Gauge className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              </div>
              <div>
                <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {tr(settings.language, 'Canlı Yağış Radarı & Rüzgâr Haritası', 'Open Live Radar & Wind Map')}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'RainViewer animasyonlu radar ve canlı sıcaklık katmanları', 'Animated RainViewer frames & live Open-Meteo grid')}
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          </button>
        )
      default:
        return null
    }
  }

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* HERO CARD */}
      <section className="app-card p-6 sm:p-7 relative overflow-hidden">
        <div
          className="absolute -right-12 -top-12 w-64 h-64 rounded-full pointer-events-none opacity-20 blur-3xl"
          style={{ background: isDay ? '#38bdf8' : '#6366f1' }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
                <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                {city.name}
                {city.admin1 ? `, ${city.admin1}` : ''}
                {city.country ? ` · ${city.country}` : ''}
              </span>
              <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                {city.latitude.toFixed(2)}°N, {city.longitude.toFixed(2)}°E · {Math.round(forecast.elevation)} m
              </span>

              <button
                type="button"
                onClick={onOpenShareCard}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full cursor-pointer transition-opacity hover:opacity-85"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <Share2 className="w-3 h-3" />
                {tr(settings.language, 'Paylaş (PNG)', 'Share Card')}
              </button>

              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full cursor-pointer transition-opacity hover:opacity-85"
                style={{
                  background: editing ? 'var(--accent)' : 'var(--surface-subtle)',
                  color: editing ? 'var(--btn-text)' : 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <LayoutGrid className="w-3 h-3" />
                {editing ? tr(settings.language, 'Düzenlemeyi Bitir', 'Done Editing') : tr(settings.language, 'Düzeni Özelleştir', 'Customize Layout')}
              </button>
            </div>

            <div className="flex items-center gap-4 sm:gap-6 mt-1">
              <WeatherIcon
                code={c.weather_code}
                isDay={isDay}
                size={88}
                animated={!settings.reducedMotion}
                className="shrink-0 drop-shadow-lg"
              />
              <div>
                <div className="font-display font-bold text-6xl sm:text-7xl tracking-tight leading-none font-mono-num" style={{ color: 'var(--text-primary)' }}>
                  {formatTemp(c.temperature_2m, settings.tempUnit)}
                </div>
                <div className="text-base sm:text-lg font-medium mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {getWmoLabel(c.weather_code, settings.language)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
              <span className="font-mono-num">
                {tr(settings.language, 'Hissedilen', 'Feels like')}:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {formatTemp(c.apparent_temperature, settings.tempUnit)}
                </strong>
              </span>
              <span className="font-mono-num">
                {tr(settings.language, 'En Yüksek', 'High')}:{' '}
                <strong className="text-amber-400">{formatTemp(d.temperature_2m_max[0], settings.tempUnit)}</strong>
                {' / '}
                {tr(settings.language, 'En Düşük', 'Low')}:{' '}
                <strong className="text-sky-400">{formatTemp(d.temperature_2m_min[0], settings.tempUnit)}</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num">
                <Umbrella className="w-3.5 h-3.5 text-sky-400" />
                %{d.precipitation_probability_max[0] ?? 0}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 lg:min-w-[300px]">
            <button
              type="button"
              onClick={() => onNavigate('air')}
              className="p-3.5 rounded-2xl text-left transition-all cursor-pointer"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
            >
              <div className="text-[11px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Hava Kalitesi', 'Air Quality')}
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono-num font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
                  {aqiVal != null ? Math.round(aqiVal) : '--'}
                </span>
                <span className="text-xs font-semibold" style={{ color: aqiMeta.color }}>
                  {aqiMeta.label}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('charts')}
              className="p-3.5 rounded-2xl text-left transition-all cursor-pointer"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
            >
              <div className="text-[11px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>
                UV {tr(settings.language, 'İndeksi', 'Index')}
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono-num font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
                  {uvNow.toFixed(1)}
                </span>
                <span className="text-xs font-semibold" style={{ color: uvMeta.color }}>
                  {uvMeta.label}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('radar')}
              className="p-3.5 rounded-2xl text-left transition-all cursor-pointer"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
            >
              <div className="text-[11px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Rüzgâr', 'Wind')}
              </div>
              <div className="font-mono-num font-bold text-lg mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatWind(c.wind_speed_10m, settings.windUnit)}
              </div>
              <div className="text-[10px]" style={{ color: beaufort.color }}>
                Bft {beaufort.scale} · {beaufort.label}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('specialist')}
              className="p-3.5 rounded-2xl text-left transition-all cursor-pointer"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
            >
              <div className="text-[11px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Basınç', 'Pressure')}
              </div>
              <div className="font-mono-num font-bold text-lg mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatPressure(c.pressure_msl, settings.pressureUnit)}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {pressureTrendLabel}
              </div>
            </button>
          </div>
        </div>

        {/* Tomorrow vs Today Delta Strip */}
        {d.time.length >= 2 && (
          <div
            className="mt-4 pt-3.5 flex flex-wrap items-center gap-2 text-[11px] font-mono-num"
            style={{ borderTop: '1px solid var(--border-color)' }}
          >
            <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Yarın vs Bugün:', 'Tomorrow vs Today:')}
            </span>
            {(() => {
              const highDelta = (d.temperature_2m_max[1] ?? 0) - (d.temperature_2m_max[0] ?? 0)
              const highDiffDisp = settings.tempUnit === 'F' ? highDelta * 1.8 : highDelta
              const probDelta = (d.precipitation_probability_max[1] ?? 0) - (d.precipitation_probability_max[0] ?? 0)
              const windDeltaKmh = (d.wind_speed_10m_max[1] ?? 0) - (d.wind_speed_10m_max[0] ?? 0)
              const windDeltaDisp = convertWind(Math.abs(windDeltaKmh), settings.windUnit) * (windDeltaKmh < 0 ? -1 : 1)
              const sign = (v: number) => (v > 0 ? '+' : '')
              return (
                <>
                  <span
                    className="px-2.5 py-0.5 rounded-full font-semibold"
                    style={{
                      background: highDelta > 0.5 ? 'rgba(251,146,60,0.16)' : highDelta < -0.5 ? 'rgba(56,189,248,0.16)' : 'var(--surface-subtle)',
                      color: highDelta > 0.5 ? '#fb923c' : highDelta < -0.5 ? '#38bdf8' : 'var(--text-secondary)',
                    }}
                  >
                    {tr(settings.language, 'Maks', 'High')} {sign(highDiffDisp)}{highDiffDisp.toFixed(1)}°
                    {Math.abs(highDelta) >= 1
                      ? highDelta > 0
                        ? ` ${tr(settings.language, 'daha sıcak', 'warmer')}`
                        : ` ${tr(settings.language, 'daha serin', 'cooler')}`
                      : ''}
                  </span>
                  <span
                    className="px-2.5 py-0.5 rounded-full font-semibold"
                    style={{
                      background: probDelta >= 15 ? 'rgba(56,189,248,0.16)' : probDelta <= -15 ? 'rgba(16,185,129,0.16)' : 'var(--surface-subtle)',
                      color: probDelta >= 15 ? '#38bdf8' : probDelta <= -15 ? '#34d399' : 'var(--text-secondary)',
                    }}
                  >
                    {tr(settings.language, 'Yağış', 'Rain')} {sign(probDelta)}{Math.round(probDelta)}%
                  </span>
                  <span
                    className="px-2.5 py-0.5 rounded-full font-semibold"
                    style={{
                      background: windDeltaKmh >= 8 ? 'rgba(245,158,11,0.16)' : 'var(--surface-subtle)',
                      color: windDeltaKmh >= 8 ? '#fbbf24' : 'var(--text-secondary)',
                    }}
                  >
                    {tr(settings.language, 'Rüzgâr', 'Wind')} {sign(windDeltaDisp)}{Math.round(windDeltaDisp)} {windUnitLabel(settings.windUnit)}
                  </span>
                </>
              )
            })()}
          </div>
        )}
      </section>

      {/* Edit Mode Toolbar */}
      {editing && (
        <div className="app-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t6(settings.language, {
              tr: 'Kartları sürükleyip bırakın veya ↑/↓ oklarıyla sıralayın, göz simgesiyle gizleyin.',
              en: 'Drag cards or use ↑/↓ arrows to reorder; click eye icon to show/hide.',
              de: 'Karten ziehen oder mit ↑/↓ sortieren; Auge zum Ein-/Ausblenden.',
              fr: 'Glissez les cartes ou utilisez ↑/↓ ; œil pour masquer.',
              es: 'Arrastra o usa ↑/↓ para ordenar; ojo para ocultar.',
              ar: 'اسحب البطاقات أو استخدم ↑/↓ للترتيب، وأيقونة العين للإخفاء.',
            })}
          </span>
          <button
            type="button"
            onClick={() => setLayout(DEFAULT_LAYOUT)}
            className="app-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {tr(settings.language, 'Varsayılana Sıfırla', 'Reset Defaults')}
          </button>
        </div>
      )}

      {/* Customizable Widgets Stream (2-column Bento pairing in view mode!) */}
      {editing ? (
        <div className="flex flex-col gap-4">
          {normalizedOrder.map((id, i) => {
            const isHidden = layout.hidden.includes(id)
            const content = renderWidget(id)
            return (
              <div
                key={id}
                draggable
                onDragStart={() => setDragId(id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(id)}
                className="rounded-3xl p-2 transition-all"
                style={{
                  border: '1.5px dashed var(--border-strong)',
                  background: dragId === id ? 'var(--accent-soft)' : 'rgba(15,23,42,0.12)',
                  opacity: isHidden ? 0.55 : 1,
                }}
              >
                <div className="flex items-center justify-between px-2 pb-2 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold cursor-grab" style={{ color: 'var(--text-primary)' }}>
                    <GripVertical className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    {tr(settings.language, WIDGET_NAMES[id].tr, WIDGET_NAMES[id].en)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => moveItem(id, -1)}
                      className="app-pill p-1 rounded-lg cursor-pointer disabled:opacity-35"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={i === normalizedOrder.length - 1}
                      onClick={() => moveItem(id, 1)}
                      className="app-pill p-1 rounded-lg cursor-pointer disabled:opacity-35"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHide(id)}
                      className="app-pill p-1 rounded-lg cursor-pointer"
                      aria-label={isHidden ? 'Show widget' : 'Hide widget'}
                    >
                      {isHidden ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                    </button>
                  </div>
                </div>
                {content && <div className="pointer-events-none">{content}</div>}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {normalizedOrder.map((id) => {
            if (layout.hidden.includes(id)) return null
            const content = renderWidget(id)
            if (!content) return null
            const spanClass =
              id === 'wind' || id === 'metrics' || id === 'sun' || id === 'moon'
                ? 'xl:col-span-6'
                : 'xl:col-span-12'
            return (
              <div key={id} className={spanClass}>
                {content}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
