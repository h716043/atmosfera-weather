import { useEffect, useMemo, useState } from 'react'
import { Check, Flame, Globe2, MapPin, Plus, Search, Trash2, Trophy } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchGlobalExtremes, searchCities } from '../../services/weatherApi'
import type { AppSettings, CityLocation, CitySummary, ExtremesCityRow } from '../../types/weather'
import { tr } from '../../utils/i18n'
import {
  convertPrecip,
  convertTemp,
  formatDayName,
  formatPressure,
  formatTemp,
  formatWind,
  getAqiMeta,
  getTempColor,
} from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { WeatherIcon } from '../WeatherIcon'
import { WeatherQuizCard } from '../widgets/WeatherQuizCard'
import { WorldClockStrip } from '../widgets/WorldClockStrip'

const CITY_PACKS: Array<{ id: string; labelTr: string; labelEn: string; cities: CityLocation[] }> = [
  {
    id: 'tr7',
    labelTr: 'Türkiye 7 Bölge',
    labelEn: 'Turkey 7 Regions',
    cities: [
      { id: 'istanbul-tr', name: 'İstanbul', country: 'Türkiye', countryCode: 'TR', latitude: 41.0082, longitude: 28.9784 },
      { id: 'ankara-tr', name: 'Ankara', country: 'Türkiye', countryCode: 'TR', latitude: 39.9334, longitude: 32.8597 },
      { id: 'izmir-tr', name: 'İzmir', country: 'Türkiye', countryCode: 'TR', latitude: 38.4237, longitude: 27.1428 },
      { id: 'antalya-tr', name: 'Antalya', country: 'Türkiye', countryCode: 'TR', latitude: 36.8969, longitude: 30.7133 },
      { id: 'trabzon-tr', name: 'Trabzon', country: 'Türkiye', countryCode: 'TR', latitude: 41.0027, longitude: 39.7168 },
      { id: 'erzurum-tr', name: 'Erzurum', country: 'Türkiye', countryCode: 'TR', latitude: 39.9043, longitude: 41.2679 },
      { id: 'gaziantep-tr', name: 'Gaziantep', country: 'Türkiye', countryCode: 'TR', latitude: 37.0662, longitude: 37.3833 },
    ],
  },
  {
    id: 'eu',
    labelTr: 'Avrupa Başkentleri',
    labelEn: 'European Capitals',
    cities: [
      { id: 'london-gb', name: 'London', country: 'United Kingdom', countryCode: 'GB', latitude: 51.5074, longitude: -0.1278 },
      { id: 'paris-fr', name: 'Paris', country: 'France', countryCode: 'FR', latitude: 48.8566, longitude: 2.3522 },
      { id: 'berlin-de', name: 'Berlin', country: 'Germany', countryCode: 'DE', latitude: 52.52, longitude: 13.405 },
      { id: 'madrid-es', name: 'Madrid', country: 'Spain', countryCode: 'ES', latitude: 40.4168, longitude: -3.7038 },
      { id: 'rome-it', name: 'Rome', country: 'Italy', countryCode: 'IT', latitude: 41.9028, longitude: 12.4964 },
      { id: 'oslo-no', name: 'Oslo', country: 'Norway', countryCode: 'NO', latitude: 59.9139, longitude: 10.7522 },
    ],
  },
  {
    id: 'holiday',
    labelTr: 'Tatil Rotaları',
    labelEn: 'Holiday Escapes',
    cities: [
      { id: 'bodrum-tr', name: 'Bodrum', country: 'Türkiye', countryCode: 'TR', latitude: 37.0344, longitude: 27.4305 },
      { id: 'antalya-tr', name: 'Antalya', country: 'Türkiye', countryCode: 'TR', latitude: 36.8969, longitude: 30.7133 },
      { id: 'athens-gr', name: 'Athens', country: 'Greece', countryCode: 'GR', latitude: 37.9838, longitude: 23.7275 },
      { id: 'barcelona-es', name: 'Barcelona', country: 'Spain', countryCode: 'ES', latitude: 41.3874, longitude: 2.1686 },
      { id: 'dubai-ae', name: 'Dubai', country: 'UAE', countryCode: 'AE', latitude: 25.2048, longitude: 55.2708 },
      { id: 'bali-id', name: 'Bali', country: 'Indonesia', countryCode: 'ID', latitude: -8.65, longitude: 115.2167 },
    ],
  },
  {
    id: 'global',
    labelTr: 'Dünya Metropolleri',
    labelEn: 'World Metros',
    cities: [
      { id: 'istanbul-tr', name: 'İstanbul', country: 'Türkiye', countryCode: 'TR', latitude: 41.0082, longitude: 28.9784 },
      { id: 'nyc-us', name: 'New York', country: 'USA', countryCode: 'US', latitude: 40.7128, longitude: -74.006 },
      { id: 'tokyo-jp', name: 'Tokyo', country: 'Japan', countryCode: 'JP', latitude: 35.6762, longitude: 139.6503 },
      { id: 'sg-sg', name: 'Singapore', country: 'Singapore', countryCode: 'SG', latitude: 1.3521, longitude: 103.8198 },
      { id: 'sydney-au', name: 'Sydney', country: 'Australia', countryCode: 'AU', latitude: -33.8688, longitude: 151.2093 },
      { id: 'rio-br', name: 'Rio de Janeiro', country: 'Brazil', countryCode: 'BR', latitude: -22.9068, longitude: -43.1729 },
    ],
  },
]

interface CitiesCompareViewProps {
  activeCity: CityLocation
  savedCities: CityLocation[]
  summaries: CitySummary[]
  settings: AppSettings
  onSelectCity: (city: CityLocation) => void
  onAddCity: (city: CityLocation) => void
  onRemoveCity: (id: string) => void
  onApplyCityPack: (cities: CityLocation[]) => void
}

const LINE_COLORS = ['#38bdf8', '#fb923c', '#34d399', '#e879f9']
const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
}

export function CitiesCompareView({
  activeCity,
  savedCities,
  summaries,
  settings,
  onSelectCity,
  onAddCity,
  onRemoveCity,
  onApplyCityPack,
}: CitiesCompareViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    savedCities.slice(0, 3).map((c) => c.id),
  )
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<CityLocation[]>([])
  const [extremes, setExtremes] = useState<ExtremesCityRow[]>([])
  const [extremesScope, setExtremesScope] = useState<'ALL' | 'TR' | 'Global'>('ALL')

  useEffect(() => {
    let alive = true
    fetchGlobalExtremes().then((rows) => { if (alive) setExtremes(rows) }).catch(() => {})
    return () => { alive = false }
  }, [])

  const filteredExtremes = useMemo(
    () => (extremesScope === 'ALL' ? extremes : extremes.filter((r) => r.region === extremesScope)),
    [extremes, extremesScope],
  )

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 4) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  const handleSearch = async (val: string) => {
    setQ(val)
    if (val.trim().length < 2) {
      setHits([])
      return
    }
    const list = await searchCities(val, settings.language)
    setHits(list.slice(0, 5))
  }

  const compared = useMemo(
    () => summaries.filter((s) => selectedIds.includes(s.city.id)),
    [summaries, selectedIds],
  )

  const tempChartData = useMemo(() => {
    if (compared.length === 0) return []
    const dates = compared[0].dailyDates
    return dates.map((d, i) => {
      const row: Record<string, string | number> = {
        day: formatDayName(d, settings.language, i),
      }
      compared.forEach((s) => {
        row[s.city.name] = Number(convertTemp(s.dailyHighs[i] ?? 0, settings.tempUnit).toFixed(1))
      })
      return row
    })
  }, [compared, settings.language, settings.tempUnit])

  const precipChartData = useMemo(() => {
    if (compared.length === 0) return []
    const dates = compared[0].dailyDates
    return dates.map((d, i) => {
      const row: Record<string, string | number> = {
        day: formatDayName(d, settings.language, i),
      }
      compared.forEach((s) => {
        row[s.city.name] = Number(convertPrecip(s.dailyPrecip[i] ?? 0, settings.precipUnit).toFixed(1))
      })
      return row
    })
  }, [compared, settings.language, settings.precipUnit])

  const warmest = summaries.length ? [...summaries].sort((a, b) => b.temp - a.temp)[0] : null
  const coolest = summaries.length ? [...summaries].sort((a, b) => a.temp - b.temp)[0] : null
  const windiest = summaries.length ? [...summaries].sort((a, b) => b.windSpeed - a.windSpeed)[0] : null
  const cleanest = summaries.filter((s) => s.aqi != null).sort((a, b) => (a.aqi ?? 999) - (b.aqi ?? 999))[0] ?? null

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Header + Inline Add City */}
      <div className="app-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Kayıtlı Şehirler & Yan Yana Karşılaştırma', 'Saved Cities & Side-by-Side Comparison')}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {tr(settings.language, 'Karşılaştırmak için şehir kartlarındaki "Kıyas" düğmesiyle en fazla 4 şehir seçin.', 'Toggle up to 4 cities to compare forecasts side by side.')}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <div className="flex items-center gap-2 px-3 py-2 rounded-full" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={q}
              onChange={(e) => void handleSearch(e.target.value)}
              placeholder={tr(settings.language, 'Yeni şehir ekle...', 'Add new city...')}
              className="bg-transparent text-xs outline-none w-full"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
          {hits.length > 0 && (
            <div className="app-card-strong absolute right-0 left-0 mt-1.5 p-1.5 z-40">
              {hits.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    onAddCity(city)
                    setQ('')
                    setHits([])
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer text-left"
                  style={{ color: 'var(--text-primary)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span className="truncate font-medium">{city.name} {city.admin1 ? `(${city.admin1})` : ''}</span>
                  <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--accent)' }}>
                    <Plus className="w-3.5 h-3.5" /> {city.countryCode}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ready City Preset Packs */}
      <div className="app-card px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          {tr(settings.language, 'Hazır Şehir Paketleri:', 'Quick City Packs:')}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {CITY_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => onApplyCityPack(pack.cities)}
              className="app-pill px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer hover:opacity-85"
            >
              {settings.language === 'tr' ? pack.labelTr : pack.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* World Clocks & Business Hours */}
      <WorldClockStrip
        summaries={summaries}
        activeCity={activeCity}
        settings={settings}
        onSelectCity={onSelectCity}
      />

      {/* Highlights Badges */}
      {summaries.length >= 2 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: tr(settings.language, 'En Sıcak', 'Warmest'), item: warmest, val: warmest ? formatTemp(warmest.temp, settings.tempUnit) : '--', color: '#fb923c' },
            { label: tr(settings.language, 'En Serin', 'Coolest'), item: coolest, val: coolest ? formatTemp(coolest.temp, settings.tempUnit) : '--', color: '#38bdf8' },
            { label: tr(settings.language, 'En Rüzgârlı', 'Windiest'), item: windiest, val: windiest ? formatWind(windiest.windSpeed, settings.windUnit) : '--', color: '#a78bfa' },
            { label: tr(settings.language, 'En Temiz Hava', 'Cleanest Air'), item: cleanest, val: cleanest?.aqi != null ? `AQI ${Math.round(cleanest.aqi)}` : '--', color: '#10b981' },
          ].map((badge) => (
            <div key={badge.label} className="app-card p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                  <Trophy className="w-3 h-3" style={{ color: badge.color }} />
                  {badge.label}
                </div>
                <div className="font-semibold text-sm truncate mt-1" style={{ color: 'var(--text-primary)' }}>
                  {badge.item?.city.name ?? '--'}
                </div>
              </div>
              <span className="font-mono-num font-bold text-base shrink-0" style={{ color: badge.color }}>
                {badge.val}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Saved Cities Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {summaries.map((s) => {
          const isActive = activeCity.id === s.city.id
          const isCompared = selectedIds.includes(s.city.id)
          const minH = Math.min(...s.hourlyTemps)
          const maxH = Math.max(...s.hourlyTemps)
          const span = Math.max(1, maxH - minH)
          const sparkPts = s.hourlyTemps
            .map((t, i) => `${(i / Math.max(1, s.hourlyTemps.length - 1)) * 120},${26 - ((t - minH) / span) * 20}`)
            .join(' ')
          const aqiMeta = getAqiMeta(s.aqi, settings.language)

          return (
            <div
              key={s.city.id}
              className="app-card p-4 flex flex-col gap-3 transition-all"
              style={{
                borderColor: isActive ? 'var(--accent)' : undefined,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCity(s.city)}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }} />
                    <span className="font-display font-bold text-base truncate" style={{ color: 'var(--text-primary)' }}>
                      {s.city.name}
                    </span>
                  </div>
                  <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {s.city.country} · {getWmoLabel(s.weatherCode, settings.language)}
                  </div>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleCompare(s.city.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer"
                    style={{
                      background: isCompared ? 'var(--accent)' : 'var(--surface-subtle)',
                      color: isCompared ? 'var(--btn-text)' : 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {isCompared && <Check className="w-3 h-3" />}
                    {tr(settings.language, 'Kıyas', 'Compare')}
                  </button>
                  {savedCities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveCity(s.city.id)}
                      className="p-1.5 rounded-full hover:bg-red-500/20 cursor-pointer"
                      aria-label={`Remove ${s.city.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <WeatherIcon code={s.weatherCode} isDay={s.isDay === 1} size={46} animated={false} />
                  <div>
                    <div className="font-mono-num font-bold text-3xl leading-none" style={{ color: 'var(--text-primary)' }}>
                      {formatTemp(s.temp, settings.tempUnit)}
                    </div>
                    <div className="text-[11px] font-mono-num mt-1" style={{ color: 'var(--text-muted)' }}>
                      <span className="text-amber-400">{formatTemp(s.high, settings.tempUnit)}</span> / <span className="text-sky-400">{formatTemp(s.low, settings.tempUnit)}</span>
                    </div>
                  </div>
                </div>

                <svg width="120" height="30" className="opacity-85 shrink-0">
                  <polyline fill="none" stroke={getTempColor(s.temp)} strokeWidth="2.2" strokeLinecap="round" points={sparkPts} />
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 text-[11px] font-mono-num" style={{ borderTop: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                <span>{tr(settings.language, 'Nem', 'Hum')}: %{s.humidity}</span>
                <span className="text-center">{formatWind(s.windSpeed, settings.windUnit)}</span>
                <span className="text-right font-semibold" style={{ color: aqiMeta.color }}>
                  AQI {s.aqi != null ? Math.round(s.aqi) : '--'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Side-by-Side Comparison Studio */}
      {compared.length >= 2 && (
        <div className="flex flex-col gap-4">
          <div className="app-card p-5 overflow-x-auto">
            <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Karşılaştırmalı Metrik Tablosu', 'Side-by-Side Metric Matrix')}
            </h3>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th className="py-2 text-left font-semibold">{tr(settings.language, 'Metrik', 'Metric')}</th>
                  {compared.map((s, idx) => (
                    <th key={s.city.id} className="py-2 text-right font-semibold" style={{ color: LINE_COLORS[idx % LINE_COLORS.length] }}>
                      {s.city.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono-num">
                {[
                  { label: tr(settings.language, 'Güncel Sıcaklık', 'Current Temp'), fn: (s: CitySummary) => formatTemp(s.temp, settings.tempUnit, 1) },
                  { label: tr(settings.language, 'Hissedilen', 'Feels Like'), fn: (s: CitySummary) => formatTemp(s.feelsLike, settings.tempUnit, 1) },
                  { label: tr(settings.language, 'Bugün Maks / Min', 'Today H / L'), fn: (s: CitySummary) => `${formatTemp(s.high, settings.tempUnit)} / ${formatTemp(s.low, settings.tempUnit)}` },
                  { label: tr(settings.language, 'Bağıl Nem', 'Humidity'), fn: (s: CitySummary) => `%${s.humidity}` },
                  { label: tr(settings.language, 'Rüzgâr Hızı', 'Wind Speed'), fn: (s: CitySummary) => formatWind(s.windSpeed, settings.windUnit) },
                  { label: tr(settings.language, 'Basınç (MSL)', 'Pressure (MSL)'), fn: (s: CitySummary) => formatPressure(s.pressure, settings.pressureUnit) },
                  { label: tr(settings.language, 'Yağış İhtimali', 'Precip Prob.'), fn: (s: CitySummary) => `%${s.precipProb}` },
                  { label: tr(settings.language, 'UV Zirvesi', 'UV Max'), fn: (s: CitySummary) => s.uvMax.toFixed(1) },
                  { label: 'EU AQI', fn: (s: CitySummary) => (s.aqi != null ? String(Math.round(s.aqi)) : '--') },
                ].map((row) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td className="py-2.5 font-sans font-medium" style={{ color: 'var(--text-secondary)' }}>{row.label}</td>
                    {compared.map((s) => (
                      <td key={s.city.id} className="py-2.5 text-right font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {row.fn(s)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `7 Günlük Maks Sıcaklık Kıyaslaması (°${settings.tempUnit})`, `7-Day High Temperature Comparison (°${settings.tempUnit})`)}
              </h3>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tempChartData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {compared.map((s, idx) => (
                      <Line
                        key={s.city.id}
                        type="monotone"
                        dataKey={s.city.name}
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={2.4}
                        dot={{ r: 3 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `7 Günlük Yağış Kıyaslaması (${settings.precipUnit})`, `7-Day Precipitation Comparison (${settings.precipUnit})`)}
              </h3>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={precipChartData}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {compared.map((s, idx) => (
                      <Bar
                        key={s.city.id}
                        dataKey={s.city.name}
                        fill={LINE_COLORS[idx % LINE_COLORS.length]}
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global & Türkiye Weather Extremes Leaderboard */}
      {extremes.length > 0 && (
        <div className="app-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                  {tr(settings.language, 'Canlı Ekstrem Liderlik Tablosu (22 Şehir)', 'Live Extremes Leaderboard (22 Cities)')}
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Türkiye ve dünya genelinde anlık en sıcak, en soğuk, en rüzgârlı ve en temiz/kirli şehirler.', 'Real-time hottest, coldest, windiest & cleanest cities.')}
                </p>
              </div>
            </div>
            <div className="inline-flex p-1 rounded-full gap-0.5 text-xs" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              {(['ALL', 'TR', 'Global'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setExtremesScope(sc)}
                  className="px-3 py-1 rounded-full font-semibold cursor-pointer"
                  style={{
                    background: extremesScope === sc ? 'var(--accent)' : 'transparent',
                    color: extremesScope === sc ? 'var(--btn-text)' : 'var(--text-secondary)',
                  }}
                >
                  {sc === 'ALL' ? tr(settings.language, 'Tümü', 'All') : sc}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { title: tr(settings.language, 'En Sıcak 3', 'Hottest 3'), color: '#fb923c', rows: [...filteredExtremes].sort((a, b) => b.tempC - a.tempC).slice(0, 3), fmt: (r: ExtremesCityRow) => formatTemp(r.tempC, settings.tempUnit, 1) },
              { title: tr(settings.language, 'En Soğuk 3', 'Coldest 3'), color: '#38bdf8', rows: [...filteredExtremes].sort((a, b) => a.tempC - b.tempC).slice(0, 3), fmt: (r: ExtremesCityRow) => formatTemp(r.tempC, settings.tempUnit, 1) },
              { title: tr(settings.language, 'En Rüzgârlı 3', 'Windiest 3'), color: '#a78bfa', rows: [...filteredExtremes].sort((a, b) => b.windKmh - a.windKmh).slice(0, 3), fmt: (r: ExtremesCityRow) => formatWind(r.windKmh, settings.windUnit) },
              { title: tr(settings.language, 'En Temiz Hava 3', 'Cleanest Air 3'), color: '#10b981', rows: filteredExtremes.filter((r) => r.aqi != null).sort((a, b) => (a.aqi ?? 999) - (b.aqi ?? 999)).slice(0, 3), fmt: (r: ExtremesCityRow) => `AQI ${Math.round(r.aqi ?? 0)}` },
            ].map((grp) => (
              <div key={grp.title} className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
                <div className="flex items-center gap-1 font-bold mb-2" style={{ color: grp.color }}>
                  <Globe2 className="w-3.5 h-3.5" /> {grp.title}
                </div>
                <div className="flex flex-col gap-1.5">
                  {grp.rows.map((r, idx) => (
                    <button
                      key={r.name}
                      type="button"
                      onClick={() =>
                        onSelectCity({
                          id: `ext-${r.name.toLowerCase()}`,
                          name: r.name,
                          country: r.country,
                          latitude: r.lat,
                          longitude: r.lon,
                        })
                      }
                      className="flex items-center justify-between gap-2 text-left py-1 px-1.5 rounded-lg cursor-pointer hover:bg-white/5"
                    >
                      <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                        <span className="font-mono-num mr-1.5" style={{ color: 'var(--text-muted)' }}>#{idx + 1}</span>
                        {r.name}
                      </span>
                      <span className="font-mono-num font-bold shrink-0" style={{ color: grp.color }}>
                        {grp.fmt(r)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Weather Trivia Quiz */}
      {extremes.length >= 4 && (
        <WeatherQuizCard extremes={extremes} settings={settings} />
      )}
    </div>
  )
}
