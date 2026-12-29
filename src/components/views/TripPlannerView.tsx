import { useCallback, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Navigation,
  Route,
  ShieldAlert,
  Umbrella,
  Wind,
} from 'lucide-react'
import { fetchTripRouteAndWeather, searchCities } from '../../services/weatherApi'
import type { AppSettings, CityLocation, TripPlanResult } from '../../types/weather'
import { getLocale, t6 } from '../../utils/i18n'
import { formatDistance, formatTemp, formatWind, getWindDirectionLabel } from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { WeatherIcon } from '../WeatherIcon'
import { PackingListCard } from '../widgets/PackingListCard'

interface TripPlannerViewProps {
  activeCity: CityLocation
  savedCities: CityLocation[]
  settings: AppSettings
}

function defaultDepartureInput(): string {
  const d = new Date(Date.now() + 30 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`
}

export function TripPlannerView({ activeCity, savedCities, settings }: TripPlannerViewProps) {
  const fallbackDest = savedCities.find((c) => c.id !== activeCity.id) ?? savedCities[0]
  const [fromCity, setFromCity] = useState<CityLocation>(activeCity)
  const [toCity, setToCity] = useState<CityLocation>(fallbackDest)
  const [departureStr, setDepartureStr] = useState<string>(defaultDepartureInput)
  const [plan, setPlan] = useState<TripPlanResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [destQuery, setDestQuery] = useState('')
  const [destHits, setDestHits] = useState<CityLocation[]>([])

  const mapBoxRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const routeGroupRef = useRef<L.LayerGroup | null>(null)

  const calculateRoute = useCallback(async (src: CityLocation, dst: CityLocation, depStr: string) => {
    setLoading(true)
    setError(null)
    try {
      const depDate = new Date(depStr)
      const validDate = Number.isNaN(depDate.getTime()) ? new Date() : depDate
      const result = await fetchTripRouteAndWeather(src, dst, validDate, settings.language)
      setPlan(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Route calculation failed')
    } finally {
      setLoading(false)
    }
  }, [settings.language])

  useEffect(() => {
    let active = true
    const run = async () => {
      try {
        const result = await fetchTripRouteAndWeather(activeCity, fallbackDest, new Date(defaultDepartureInput()), settings.language)
        if (active) setPlan(result)
      } catch {
        // Silent initial failure; user can click Calculate
      }
    }
    void run()
    return () => { active = false }
    // Run once on mount for an instant preview route
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Init Leaflet map once
  useEffect(() => {
    if (!mapBoxRef.current || mapRef.current) return
    const map = L.map(mapBoxRef.current, { center: [39.5, 31], zoom: 6 })
    const isLight = settings.theme === 'minimal'
    L.tileLayer(
      isLight
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles &copy; Esri', maxZoom: 18 },
    ).addTo(map)
    L.tileLayer(
      isLight
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 18, opacity: 0.9 },
    ).addTo(map)
    routeGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    const resizeTimer = window.setTimeout(() => {
      if (mapRef.current === map) map.invalidateSize()
    }, 150)

    return () => {
      window.clearTimeout(resizeTimer)
      map.stop()
      map.remove()
      mapRef.current = null
      routeGroupRef.current = null
    }
  }, [settings.theme])

  // Draw route & hazard markers whenever plan updates
  useEffect(() => {
    const map = mapRef.current
    const group = routeGroupRef.current
    if (!map || !group || !plan) return
    group.clearLayers()

    const line = L.polyline(plan.routeCoords, {
      color: '#38bdf8',
      weight: 4,
      opacity: 0.9,
      dashArray: plan.source === 'great-circle' ? '8 8' : undefined,
    }).addTo(group)

    for (const wp of plan.waypoints) {
      const color = wp.hazard === 'warning' ? '#ef4444' : wp.hazard === 'caution' ? '#f59e0b' : '#10b981'
      const icon = L.divIcon({
        className: 'temp-pin-icon',
        html: `<div style="background:${color};color:#fff;font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;padding:3px 7px;border-radius:999px;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.45);white-space:nowrap;">${formatTemp(wp.temp, settings.tempUnit)}</div>`,
        iconSize: [44, 24],
        iconAnchor: [22, 12],
      })
      const etaTime = new Date(wp.etaIso).toLocaleTimeString(getLocale(settings.language), { hour: '2-digit', minute: '2-digit' })
      L.marker([wp.lat, wp.lon], { icon })
        .bindPopup(
          `<div style="font-size:12px;line-height:1.45;"><strong>${wp.name}</strong><br/>ETA: ${etaTime} · ${wp.distanceKm} km<br/>${getWmoLabel(wp.weatherCode, settings.language)} · %${wp.precipProb}</div>`,
        )
        .addTo(group)
    }

    map.fitBounds(line.getBounds(), { padding: [36, 36], animate: false })
  }, [plan, settings.tempUnit, settings.language])

  const handleDestSearch = async (val: string) => {
    setDestQuery(val)
    if (val.trim().length < 2) {
      setDestHits([])
      return
    }
    const list = await searchCities(val, settings.language)
    setDestHits(list.slice(0, 5))
  }

  const swapCities = () => {
    const f = fromCity
    setFromCity(toCity)
    setToCity(f)
    void calculateRoute(toCity, f, departureStr)
  }

  const warningsCount = plan ? plan.waypoints.filter((w) => w.hazard === 'warning').length : 0
  const cautionsCount = plan ? plan.waypoints.filter((w) => w.hazard === 'caution').length : 0

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Controls Card */}
      <div className="app-card p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Route className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
                {t6(settings.language, {
                  tr: 'Rota Boyunca Hava Durumu & Seyahat Planlayıcı',
                  en: 'Trip Weather Planner & Route Hazards',
                  de: 'Routenwetter & Reiseplaner',
                  fr: 'Météo sur l’itinéraire',
                  es: 'Planificador Meteorológico de Ruta',
                  ar: 'مخطط طقس الرحلة والمسار',
                })}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t6(settings.language, {
                  tr: 'OSRM gerçek sürüş rotası üzerinde her durağın varış saatindeki (ETA) hava koşullarını kontrol edin.',
                  en: 'Checks live Open-Meteo conditions at each waypoint’s exact ETA along the OSRM driving route.',
                  de: 'Prüft Wetterdaten exakt zur Ankunftszeit entlang der Route.',
                  fr: 'Vérifie la météo à l’heure exacte d’arrivée à chaque étape.',
                  es: 'Verifica el clima en la hora exacta de llegada de cada tramo.',
                  ar: 'يفحص الطقس في وقت الوصول الفعلي لكل نقطة على المسار.',
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_auto] items-end gap-2.5">
          <div>
            <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'Başlangıç', en: 'From', de: 'Start', fr: 'Départ', es: 'Origen', ar: 'من' })}
            </label>
            <select
              value={fromCity.id}
              onChange={(e) => {
                const hit = savedCities.find((c) => c.id === e.target.value)
                if (hit) setFromCity(hit)
              }}
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            >
              {savedCities.map((c) => (
                <option key={c.id} value={c.id} style={{ background: '#0f172a', color: '#f8fafc' }}>
                  {c.name} ({c.countryCode})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={swapCities}
            className="app-pill p-2.5 rounded-xl cursor-pointer self-end"
            title="Swap"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>

          <div className="relative">
            <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'Varış (seçin veya arayın)', en: 'Destination (select or search)', de: 'Ziel', fr: 'Destination', es: 'Destino', ar: 'إلى' })}
            </label>
            <div className="flex gap-1.5">
              <select
                value={savedCities.some((c) => c.id === toCity.id) ? toCity.id : ''}
                onChange={(e) => {
                  const hit = savedCities.find((c) => c.id === e.target.value)
                  if (hit) setToCity(hit)
                }}
                className="flex-1 rounded-xl px-3 py-2 text-sm outline-none min-w-0"
                style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              >
                {!savedCities.some((c) => c.id === toCity.id) && (
                  <option value="" style={{ background: '#0f172a', color: '#f8fafc' }}>{toCity.name}</option>
                )}
                {savedCities.map((c) => (
                  <option key={c.id} value={c.id} style={{ background: '#0f172a', color: '#f8fafc' }}>
                    {c.name} ({c.countryCode})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={destQuery}
                onChange={(e) => void handleDestSearch(e.target.value)}
                placeholder={t6(settings.language, { tr: 'Ara...', en: 'Search...', de: 'Suche...', fr: 'Chercher...', es: 'Buscar...', ar: 'بحث...' })}
                className="w-28 rounded-xl px-2.5 py-2 text-xs outline-none"
                style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              />
            </div>
            {destHits.length > 0 && (
              <div className="app-card-strong absolute right-0 left-0 mt-1 p-1.5 z-50">
                {destHits.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setToCity(c)
                      setDestQuery('')
                      setDestHits([])
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {c.name} {c.admin1 ? `· ${c.admin1}` : ''} ({c.countryCode})
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'Çıkış Saati', en: 'Departure', de: 'Abfahrt', fr: 'Départ', es: 'Salida', ar: 'المغادرة' })}
            </label>
            <input
              type="datetime-local"
              value={departureStr}
              onChange={(e) => setDepartureStr(e.target.value)}
              className="rounded-xl px-3 py-2 text-xs font-mono-num outline-none"
              style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void calculateRoute(fromCity, toCity, departureStr)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            {t6(settings.language, { tr: 'Rotayı Analiz Et', en: 'Analyze Route', de: 'Route prüfen', fr: 'Analyser', es: 'Analizar', ar: 'تحليل المسار' })}
          </button>
        </div>
      </div>

      {error && (
        <div className="app-card p-4 text-xs text-red-400">{error}</div>
      )}

      {/* Route Summary KPIs */}
      {plan && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="app-card p-4">
            <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'Toplam Mesafe', en: 'Distance', de: 'Distanz', fr: 'Distance', es: 'Distancia', ar: 'المسافة' })}
            </div>
            <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
              {settings.distanceUnit === 'mi' ? `${(plan.distanceKm * 0.621371).toFixed(0)} mi` : `${Math.round(plan.distanceKm)} km`}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {plan.source === 'osrm' ? 'OSRM Driving Route' : 'Great-circle est.'}
            </div>
          </div>

          <div className="app-card p-4">
            <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'Tahmini Süre', en: 'Duration', de: 'Dauer', fr: 'Durée', es: 'Duración', ar: 'المدة' })}
            </div>
            <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
              {Math.floor(plan.durationMin / 60)}h {Math.round(plan.durationMin % 60)}m
            </div>
            <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
              ETA: {plan.waypoints[plan.waypoints.length - 1]?.etaIso ? new Date(plan.waypoints[plan.waypoints.length - 1].etaIso).toLocaleTimeString(getLocale(settings.language), { hour: '2-digit', minute: '2-digit' }) : '--:--'}
            </div>
          </div>

          <div className="app-card p-4">
            <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'Rota Riski', en: 'Route Status', de: 'Streckenstatus', fr: 'Risques', es: 'Estado', ar: 'حالة المسار' })}
            </div>
            <div
              className="font-display font-bold text-lg mt-1.5 flex items-center gap-1.5"
              style={{ color: warningsCount > 0 ? '#f87171' : cautionsCount > 0 ? '#fbbf24' : '#10b981' }}
            >
              {warningsCount > 0 ? (
                <><ShieldAlert className="w-5 h-5" /> {warningsCount} {t6(settings.language, { tr: 'Uyarı', en: 'Alert(s)', de: 'Warn.', fr: 'Alerte(s)', es: 'Alerta(s)', ar: 'تحذير' })}</>
              ) : cautionsCount > 0 ? (
                <><AlertTriangle className="w-5 h-5" /> {cautionsCount} {t6(settings.language, { tr: 'Dikkat', en: 'Caution', de: 'Achtung', fr: 'Prudence', es: 'Precaución', ar: 'انتباه' })}</>
              ) : (
                <><CheckCircle2 className="w-5 h-5" /> {t6(settings.language, { tr: 'Açık & Güvenli', en: 'All Clear', de: 'Frei', fr: 'Dégagé', es: 'Despejado', ar: 'آمن' })}</>
              )}
            </div>
          </div>

          <div className="app-card p-4">
            <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, { tr: 'En Yüksek Yağış %', en: 'Peak Rain %', de: 'Max. Regen %', fr: 'Pluie max %', es: 'Lluvia máx %', ar: 'أعلى هطول %' })}
            </div>
            <div className="font-mono-num font-bold text-2xl mt-1 text-sky-400">
              %{Math.max(...plan.waypoints.map((w) => w.precipProb))}
            </div>
            <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
              {formatTemp(Math.min(...plan.waypoints.map((w) => w.temp)), settings.tempUnit)} — {formatTemp(Math.max(...plan.waypoints.map((w) => w.temp)), settings.tempUnit)}
            </div>
          </div>
        </div>
      )}

      {/* Map + Waypoint Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="app-card p-2 xl:col-span-7 isolate overflow-hidden">
          <div ref={mapBoxRef} className="w-full h-[460px] rounded-2xl z-0" />
        </div>

        <div className="app-card p-5 xl:col-span-5 flex flex-col gap-2 max-h-[476px] overflow-y-auto">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
              {fromCity.name} <ArrowRight className="w-3.5 h-3.5 inline mx-1" /> {toCity.name}
            </h3>
            <span className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
              {plan?.waypoints.length ?? 0} {t6(settings.language, { tr: 'nokta', en: 'stops', de: 'Punkte', fr: 'étapes', es: 'puntos', ar: 'نقاط' })}
            </span>
          </div>

          {plan?.waypoints.map((wp) => {
            const borderColor =
              wp.hazard === 'warning'
                ? 'rgba(239,68,68,0.45)'
                : wp.hazard === 'caution'
                  ? 'rgba(245,158,11,0.4)'
                  : 'var(--border-color)'
            const eta = new Date(wp.etaIso).toLocaleTimeString(getLocale(settings.language), {
              hour: '2-digit',
              minute: '2-digit',
            })
            return (
              <div
                key={wp.index}
                className="p-3 rounded-2xl flex items-center justify-between gap-3"
                style={{ background: 'var(--surface-subtle)', border: `1px solid ${borderColor}` }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <WeatherIcon code={wp.weatherCode} isDay size={34} animated={false} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {wp.name}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                      <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" /> {eta}</span>
                      <span>· {wp.distanceKm} km</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono-num mt-1" style={{ color: 'var(--text-secondary)' }}>
                      <span className="flex items-center gap-0.5"><Umbrella className="w-3 h-3 text-sky-400" /> %{wp.precipProb}</span>
                      <span className="flex items-center gap-0.5"><Wind className="w-3 h-3 text-cyan-400" /> {formatWind(wp.windSpeed, settings.windUnit)} {getWindDirectionLabel(wp.windDir, settings.language)}</span>
                      <span className="flex items-center gap-0.5"><Eye className="w-3 h-3 text-emerald-400" /> {formatDistance(wp.visibilityM, settings.distanceUnit)}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-num font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
                    {formatTemp(wp.temp, settings.tempUnit)}
                  </div>
                  <div
                    className="text-[10px] font-bold uppercase"
                    style={{
                      color: wp.hazard === 'warning' ? '#f87171' : wp.hazard === 'caution' ? '#fbbf24' : '#10b981',
                    }}
                  >
                    {wp.hazard === 'warning'
                      ? t6(settings.language, { tr: 'Riskli', en: 'Risk', de: 'Risiko', fr: 'Risque', es: 'Riesgo', ar: 'خطر' })
                      : wp.hazard === 'caution'
                        ? t6(settings.language, { tr: 'Dikkat', en: 'Caution', de: 'Achtung', fr: 'Prudence', es: 'Prec.', ar: 'حذر' })
                        : t6(settings.language, { tr: 'Uygun', en: 'Clear', de: 'Frei', fr: 'Clair', es: 'Libre', ar: 'آمن' })}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Smart Packing List */}
      <PackingListCard destination={toCity} settings={settings} />
    </div>
  )
}
