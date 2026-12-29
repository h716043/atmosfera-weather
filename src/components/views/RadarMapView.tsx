import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import {
  Activity,
  CircleDot,
  CloudRain,
  Crosshair,
  Flame,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Thermometer,
  Waves,
  Wind,
} from 'lucide-react'
import {
  fetchMapWeatherGrid,
  fetchNasaEonetEvents,
  fetchQuickPointWeather,
  fetchRainViewer,
  fetchUsgsEarthquakes,
  reverseGeocode,
} from '../../services/weatherApi'
import type {
  AppSettings,
  CityLocation,
  GridWeatherPoint,
  HazardEvent,
  RainViewerData,
} from '../../types/weather'
import { getLocale, t6, tr } from '../../utils/i18n'
import {
  formatPressure,
  formatTemp,
  formatWind,
  getTempColor,
  getWindDirectionLabel,
} from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'

interface RadarMapViewProps {
  activeCity: CityLocation
  savedCities: CityLocation[]
  settings: AppSettings
  onSelectCity: (city: CityLocation) => void
}

type BaseMapStyle = 'dark' | 'light' | 'osm' | 'satellite'

interface InspectedPoint {
  city: CityLocation
  temp: number
  feelsLike: number
  humidity: number
  windSpeed: number
  windDir: number
  pressure: number
  precip: number
  weatherCode: number
}

const BASE_TILES: Record<BaseMapStyle, { url: string; refUrl?: string; attr: string }> = {
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    refUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
  },
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    refUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
  },
}

function buildNightTerminatorPolygon(date: Date): [number, number][] {
  // Approximate solar declination & subsolar longitude for UTC time
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = (date.getTime() - start) / 86400000
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (date.getUTCHours() - 12) / 24)
  const declRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)
  const eqTimeMin =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma))
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60
  const subSolarLon = (720 - utcMin - eqTimeMin) / 4

  const tanDecl = Math.tan(declRad)
  const pts: [number, number][] = []
  for (let lon = -180; lon <= 180; lon += 4) {
    const haRad = ((lon - subSolarLon) * Math.PI) / 180
    const latRad = Math.abs(tanDecl) < 1e-4 ? (Math.cos(haRad) > 0 ? 0 : 0) : Math.atan(-Math.cos(haRad) / tanDecl)
    const latDeg = Math.max(-85, Math.min(85, (latRad * 180) / Math.PI))
    pts.push([latDeg, lon])
  }
  const nightPole = declRad >= 0 ? -85 : 85
  pts.push([nightPole, 180], [nightPole, -180])
  return pts
}

function interpolateWind(
  lat: number,
  lon: number,
  pts: GridWeatherPoint[],
): { u: number; v: number; speed: number } {
  let wSum = 0
  let uSum = 0
  let vSum = 0
  for (const p of pts) {
    const dLat = lat - p.lat
    const dLon = lon - p.lon
    const distSq = dLat * dLat + dLon * dLon
    const w = 1 / (distSq + 0.35)
    // Meteorological windDir is direction FROM; particle travels TO (dir + 180)
    const rad = ((p.windDir + 180) * Math.PI) / 180
    // In screen space: +x is east (sin), -y is north (cos)
    uSum += Math.sin(rad) * p.windSpeed * w
    vSum += -Math.cos(rad) * p.windSpeed * w
    wSum += w
  }
  const u = wSum ? uSum / wSum : 0
  const v = wSum ? vSum / wSum : 0
  return { u, v, speed: Math.hypot(u, v) }
}

export function RadarMapView({ activeCity, savedCities, settings, onSelectCity }: RadarMapViewProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const windCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const baseLayerRef = useRef<L.LayerGroup | null>(null)
  const radarLayerRef = useRef<L.TileLayer | null>(null)
  const overlayGroupRef = useRef<L.LayerGroup | null>(null)
  const cityGroupRef = useRef<L.LayerGroup | null>(null)
  const hazardGroupRef = useRef<L.LayerGroup | null>(null)
  const extrasGroupRef = useRef<L.LayerGroup | null>(null)

  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>(
    settings.theme === 'minimal' ? 'light' : 'dark',
  )
  const [rainData, setRainData] = useState<RainViewerData | null>(null)
  const [frameIndex, setFrameIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [opacity, setOpacity] = useState(0.72)
  const [showRadar, setShowRadar] = useState(true)
  const [showTempGrid, setShowTempGrid] = useState(true)
  const [showWindGrid, setShowWindGrid] = useState(false)
  const [showWindFlow, setShowWindFlow] = useState(true)
  const [showQuakes, setShowQuakes] = useState(false)
  const [showEonet, setShowEonet] = useState(false)
  const [showTerminator, setShowTerminator] = useState(false)
  const [showRings, setShowRings] = useState(false)
  const [quakes, setQuakes] = useState<HazardEvent[]>([])
  const [eonetEvents, setEonetEvents] = useState<HazardEvent[]>([])
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [mapZoom, setMapZoom] = useState(6)
  const [gridPoints, setGridPoints] = useState<GridWeatherPoint[]>([])
  const [gridLoading, setGridLoading] = useState(false)
  const [inspected, setInspected] = useState<InspectedPoint | null>(null)
  const [inspectLoading, setInspectLoading] = useState(false)

  const frames = useMemo(
    () => (rainData ? [...rainData.radar.past, ...rainData.radar.nowcast] : []),
    [rainData],
  )

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return
    const map = L.map(mapContainerRef.current, {
      center: [activeCity.latitude, activeCity.longitude],
      zoom: 6,
      zoomControl: true,
    })

    const base = BASE_TILES[baseStyle]
    const baseGroup = L.layerGroup()
    L.tileLayer(base.url, { attribution: base.attr, maxZoom: 18, zIndex: 1 }).addTo(baseGroup)
    if (base.refUrl) {
      L.tileLayer(base.refUrl, { maxZoom: 18, opacity: 0.9, zIndex: 2 }).addTo(baseGroup)
    }
    baseLayerRef.current = baseGroup.addTo(map)

    overlayGroupRef.current = L.layerGroup().addTo(map)
    cityGroupRef.current = L.layerGroup().addTo(map)
    hazardGroupRef.current = L.layerGroup().addTo(map)
    extrasGroupRef.current = L.layerGroup().addTo(map)

    map.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng
      setInspectLoading(true)
      try {
        const [place, wx] = await Promise.all([
          reverseGeocode(lat, lng, settings.language === 'tr' ? 'tr' : 'en'),
          fetchQuickPointWeather(lat, lng),
        ])
        setInspected({
          city: place,
          temp: wx.current.temperature_2m,
          feelsLike: wx.current.apparent_temperature,
          humidity: wx.current.relative_humidity_2m,
          windSpeed: wx.current.wind_speed_10m,
          windDir: wx.current.wind_direction_10m,
          pressure: wx.current.pressure_msl,
          precip: wx.current.precipitation,
          weatherCode: wx.current.weather_code,
        })
      } finally {
        setInspectLoading(false)
      }
    })

    mapRef.current = map
    map.on('zoomend', () => setMapZoom(map.getZoom()))
    window.setTimeout(() => map.invalidateSize(), 150)

    return () => {
      map.remove()
      mapRef.current = null
      baseLayerRef.current = null
      radarLayerRef.current = null
      extrasGroupRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pan map when activeCity changes
  useEffect(() => {
    mapRef.current?.setView([activeCity.latitude, activeCity.longitude], 6, { animate: true })
  }, [activeCity.latitude, activeCity.longitude])

  // Switch base tiles
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current)
    const base = BASE_TILES[baseStyle]
    const baseGroup = L.layerGroup()
    L.tileLayer(base.url, { attribution: base.attr, maxZoom: 18, zIndex: 1 }).addTo(baseGroup)
    if (base.refUrl) {
      L.tileLayer(base.refUrl, { maxZoom: 18, opacity: 0.9, zIndex: 2 }).addTo(baseGroup)
    }
    baseLayerRef.current = baseGroup.addTo(map)
  }, [baseStyle])

  // Fetch RainViewer metadata
  useEffect(() => {
    fetchRainViewer()
      .then((data) => {
        setRainData(data)
        const total = data.radar.past.length + data.radar.nowcast.length
        if (total > 0) setFrameIndex(total - 1)
      })
      .catch(() => {})
  }, [])

  // Play/Pause radar timeline
  useEffect(() => {
    if (!playing || !showRadar || frames.length <= 1) return
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length)
    }, 850)
    return () => window.clearInterval(id)
  }, [playing, showRadar, frames.length])

  // Update active radar tile layer
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current)
      radarLayerRef.current = null
    }
    if (!showRadar || !rainData || frames.length === 0) return
    const frame = frames[frameIndex % frames.length]
    const tileUrl = `${rainData.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`
    radarLayerRef.current = L.tileLayer(tileUrl, {
      opacity,
      zIndex: 400,
      maxNativeZoom: 7,
      maxZoom: 14,
      className: baseStyle === 'dark' || baseStyle === 'satellite' ? 'radar-layer-blend' : '',
      attribution: '&copy; RainViewer',
    }).addTo(map)
  }, [showRadar, rainData, frameIndex, opacity, frames, baseStyle])

  // Fetch live 5x5 Open-Meteo grid around activeCity
  useEffect(() => {
    if (!showTempGrid && !showWindGrid && !showWindFlow) return
    let alive = true
    const timer = window.setTimeout(() => {
      if (alive) setGridLoading(true)
    }, 0)
    fetchMapWeatherGrid(activeCity.latitude, activeCity.longitude, 5.5)
      .then((pts) => {
        if (alive) setGridPoints(pts)
      })
      .catch(() => {
        if (alive) setGridPoints([])
      })
      .finally(() => {
        if (alive) setGridLoading(false)
      })
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [activeCity.latitude, activeCity.longitude, showTempGrid, showWindGrid, showWindFlow])

  // Animated Windy-style Wind Flow Particle Streamlines overlay
  useEffect(() => {
    const canvas = windCanvasRef.current
    const map = mapRef.current
    if (!canvas || !map || !showWindFlow || gridPoints.length === 0 || settings.reducedMotion) {
      if (canvas) {
        const ctx = canvas.getContext('2d')
        ctx?.clearRect(0, 0, canvas.width, canvas.height)
      }
      return
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = canvas.clientWidth)
    let height = (canvas.height = canvas.clientHeight)

    const particles = Array.from({ length: 220 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      age: Math.floor(Math.random() * 65),
      maxAge: 50 + Math.floor(Math.random() * 55),
    }))

    const onResize = () => {
      width = canvas.width = canvas.clientWidth
      height = canvas.height = canvas.clientHeight
      ctx.clearRect(0, 0, width, height)
    }
    const onMove = () => ctx.clearRect(0, 0, width, height)
    window.addEventListener('resize', onResize)
    map.on('movestart zoomstart', onMove)

    let rafId = 0
    const step = () => {
      // Fade trails gently
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = 'rgba(0, 0, 0, 0.91)'
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'

      ctx.lineWidth = 1.4
      ctx.lineCap = 'round'

      for (const p of particles) {
        const ll = map.containerPointToLatLng([p.x, p.y])
        // Clip streamlines strictly inside the valid map latitude band [-80, 80]
        if (Math.abs(ll.lat) > 80) {
          p.x = Math.random() * width
          p.y = Math.random() * height
          p.age = 0
          continue
        }
        const { u, v, speed } = interpolateWind(ll.lat, ll.lng, gridPoints)
        const scale = Math.max(0.18, Math.min(0.6, speed * 0.045 + 0.14))
        const norm = Math.max(0.1, speed)
        const dx = (u / norm) * scale * 7.5
        const dy = (v / norm) * scale * 7.5
        const nx = p.x + dx
        const ny = p.y + dy

        const color =
          speed > 32
            ? 'rgba(251, 146, 60, 0.85)'
            : speed > 18
              ? 'rgba(56, 189, 248, 0.82)'
              : 'rgba(186, 230, 253, 0.65)'

        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(nx, ny)
        ctx.strokeStyle = color
        ctx.stroke()

        p.x = nx
        p.y = ny
        p.age += 1

        if (p.age > p.maxAge || p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
          p.x = Math.random() * width
          p.y = Math.random() * height
          p.age = 0
        }
      }

      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      map.off('movestart zoomstart', onMove)
      ctx.clearRect(0, 0, width, height)
    }
  }, [showWindFlow, gridPoints, settings.reducedMotion, isFullscreen])

  // Render temp & wind grid overlays (hide regional temp grid when zoomed far out so badges don't stack!)
  useEffect(() => {
    const group = overlayGroupRef.current
    if (!group) return
    group.clearLayers()
    if (mapZoom <= 4) return

    for (const pt of gridPoints) {
      const nearSavedCity = savedCities.some(
        (c) => Math.abs(c.latitude - pt.lat) < 0.72 && Math.abs(c.longitude - pt.lon) < 0.92,
      )
      if (nearSavedCity) continue

      if (showTempGrid) {
        const bg = getTempColor(pt.temp)
        const icon = L.divIcon({
          className: 'temp-pin-icon',
          html: `<div style="background:${bg}dd;color:#0f172a;font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;padding:2px 6px;border-radius:999px;border:1px solid rgba(255,255,255,0.65);box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;">${formatTemp(pt.temp, settings.tempUnit)}</div>`,
          iconSize: [40, 22],
          iconAnchor: [20, 11],
        })
        L.marker([pt.lat, pt.lon], { icon, interactive: false }).addTo(group)
      }

      if (showWindGrid) {
        const icon = L.divIcon({
          className: 'wind-arrow-icon',
          html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(${showTempGrid ? '24px' : '0px'});">
            <svg width="22" height="22" viewBox="0 0 24 24" style="transform:rotate(${(pt.windDir + 180) % 360}deg);filter:drop-shadow(0 1px 3px rgba(0,0,0,0.65));">
              <path d="M12 2 L17 14 L12 11 L7 14 Z" fill="#22d3ee" stroke="#083344" stroke-width="1"/>
            </svg>
            <span style="font-size:9px;font-family:JetBrains Mono,monospace;color:#f8fafc;background:rgba(15,23,42,0.78);padding:0 4px;border-radius:4px;">${Math.round(pt.windSpeed)}</span>
          </div>`,
          iconSize: [28, 34],
          iconAnchor: [14, 17],
        })
        L.marker([pt.lat, pt.lon], { icon, interactive: false }).addTo(group)
      }
    }
  }, [gridPoints, showTempGrid, showWindGrid, settings.tempUnit, savedCities, mapZoom])

  // Render saved city markers (zoom-aware: compact dots when zoomed out to prevent overlap!)
  useEffect(() => {
    const group = cityGroupRef.current
    if (!group) return
    group.clearLayers()
    const compact = mapZoom <= 4
    for (const c of savedCities) {
      const isCurrent = Math.abs(c.latitude - activeCity.latitude) < 0.05 && Math.abs(c.longitude - activeCity.longitude) < 0.05
      const icon = compact && !isCurrent
        ? L.divIcon({
            className: 'city-marker-icon',
            html: `<div title="${c.name}" style="width:10px;height:10px;border-radius:999px;background:#38bdf8;border:2px solid rgba(15,23,42,0.9);box-shadow:0 0 8px rgba(56,189,248,0.8);"></div>`,
            iconSize: [10, 10],
            iconAnchor: [5, 5],
          })
        : L.divIcon({
            className: 'city-marker-icon',
            html: `<div style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:${isCurrent ? '#0284c7' : 'rgba(15,23,42,0.88)'};color:#fff;font-size:11px;font-weight:600;border:1.5px solid ${isCurrent ? '#fef08a' : 'rgba(255,255,255,0.4)'};box-shadow:0 3px 12px rgba(0,0,0,0.45);white-space:nowrap;">${c.name}</div>`,
            iconSize: [72, 24],
            iconAnchor: [36, 12],
          })
      const m = L.marker([c.latitude, c.longitude], {
        icon,
        zIndexOffset: isCurrent ? 600 : 0,
      }).addTo(group)
      if (compact && !isCurrent) m.bindTooltip(c.name, { direction: 'top', offset: [0, -6] })
      m.on('click', () => onSelectCity(c))
    }
  }, [savedCities, activeCity, onSelectCity, mapZoom])

  // Handle fullscreen resize sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
      window.setTimeout(() => mapRef.current?.invalidateSize(), 120)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // Fetch USGS Earthquakes when enabled
  useEffect(() => {
    if (!showQuakes || quakes.length > 0) return
    fetchUsgsEarthquakes().then(setQuakes).catch(() => {})
  }, [showQuakes, quakes.length])

  // Fetch NASA EONET Natural Events when enabled
  useEffect(() => {
    if (!showEonet || eonetEvents.length > 0) return
    fetchNasaEonetEvents().then(setEonetEvents).catch(() => {})
  }, [showEonet, eonetEvents.length])

  // Render Earthquake & NASA EONET Hazard Markers
  useEffect(() => {
    const group = hazardGroupRef.current
    if (!group) return
    group.clearLayers()

    if (showQuakes) {
      for (const q of quakes) {
        const mag = q.magnitude ?? 4.5
        const color = mag >= 6 ? '#ef4444' : mag >= 5.2 ? '#f97316' : '#eab308'
        const radius = Math.max(6, (mag - 3.5) * 5.5)
        L.circleMarker([q.lat, q.lon], {
          radius,
          color,
          fillColor: color,
          fillOpacity: 0.42,
          weight: 2,
        })
          .bindPopup(
            `<div style="font-size:12px;"><strong>M${mag.toFixed(1)}</strong> · ${q.title}<br/>${q.depthKm != null ? `Depth: ${q.depthKm.toFixed(0)} km` : ''}</div>`,
          )
          .addTo(group)
      }
    }

    if (showEonet) {
      for (const ev of eonetEvents) {
        const badge =
          ev.kind === 'wildfire'
            ? { emoji: '🔥', bg: '#ea580c' }
            : ev.kind === 'storm'
              ? { emoji: '🌀', bg: '#6366f1' }
              : ev.kind === 'volcano'
                ? { emoji: '🌋', bg: '#dc2626' }
                : ev.kind === 'ice'
                  ? { emoji: '🧊', bg: '#0ea5e9' }
                  : { emoji: '⚠️', bg: '#d97706' }
        const icon = L.divIcon({
          className: 'temp-pin-icon',
          html: `<div style="width:24px;height:24px;border-radius:999px;background:${badge.bg};border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,0.45);">${badge.emoji}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        })
        L.marker([ev.lat, ev.lon], { icon })
          .bindPopup(`<div style="font-size:12px;"><strong>NASA EONET</strong><br/>${ev.title}</div>`)
          .addTo(group)
      }
    }
  }, [showQuakes, showEonet, quakes, eonetEvents])

  // Render Day/Night Terminator & 10/50/100km Radar Range Rings
  useEffect(() => {
    const group = extrasGroupRef.current
    if (!group) return
    const draw = () => {
      group.clearLayers()
      if (showTerminator) {
        const poly = buildNightTerminatorPolygon(new Date())
        const curve = poly.slice(0, -2)
        L.polygon(poly, {
          stroke: false,
          fillColor: '#020617',
          fillOpacity: 0.36,
          interactive: false,
        }).addTo(group)
        L.polyline(curve, {
          color: 'rgba(251, 191, 36, 0.6)',
          weight: 1.5,
          interactive: false,
        }).addTo(group)
      }
      if (showRings) {
        for (const km of [10, 50, 100]) {
          L.circle([activeCity.latitude, activeCity.longitude], {
            radius: km * 1000,
            color: '#38bdf8',
            weight: 1.3,
            dashArray: '5 5',
            fill: false,
            opacity: 0.72,
            interactive: false,
          }).addTo(group)
          const showLabel = km === 100 || (km === 50 && mapZoom >= 7) || (km === 10 && mapZoom >= 9)
          if (showLabel) {
            const labelLat = activeCity.latitude + km / 111.32
            L.marker([labelLat, activeCity.longitude], {
              interactive: false,
              icon: L.divIcon({
                className: 'temp-pin-icon',
                html: `<div style="font-size:9px;font-weight:700;color:#38bdf8;background:rgba(7,11,18,0.82);padding:1px 5px;border-radius:999px;white-space:nowrap;">${km} km</div>`,
                iconSize: [42, 14],
                iconAnchor: [21, 10],
              }),
            }).addTo(group)
          }
        }
      }
    }
    draw()
    if (!showTerminator) return
    const id = window.setInterval(draw, 60000)
    return () => window.clearInterval(id)
  }, [showTerminator, showRings, mapZoom, activeCity.latitude, activeCity.longitude])

  const toggleFullscreen = async () => {
    if (!wrapperRef.current) return
    if (!document.fullscreenElement) {
      await wrapperRef.current.requestFullscreen?.()
    } else {
      await document.exitFullscreen?.()
    }
  }

  const activeFrame = frames[frameIndex % Math.max(1, frames.length)]
  const frameTimeStr = activeFrame
    ? new Date(activeFrame.time * 1000).toLocaleTimeString(getLocale(settings.language), {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--'

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Controls bar */}
      <div className="app-card p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Canlı Yağış Radarı & Meteoroloji Haritası', 'Live Precipitation Radar & Weather Map')}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Haritada herhangi bir noktaya tıklayarak anlık hava durumunu inceleyin.', 'Click anywhere on the map to inspect live point weather.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRadar((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showRadar ? 'var(--accent)' : 'var(--surface-subtle)',
                color: showRadar ? 'var(--btn-text)' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <CloudRain className="w-3.5 h-3.5" />
              {tr(settings.language, 'Radar', 'Radar')}
            </button>

            <button
              type="button"
              onClick={() => setShowWindFlow((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showWindFlow ? '#10b981' : 'var(--surface-subtle)',
                color: showWindFlow ? '#042f2e' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Waves className="w-3.5 h-3.5" />
              {tr(settings.language, 'Rüzgâr Akışı', 'Wind Flow')}
            </button>

            <button
              type="button"
              onClick={() => setShowTempGrid((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showTempGrid ? '#f59e0b' : 'var(--surface-subtle)',
                color: showTempGrid ? '#0f172a' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Thermometer className="w-3.5 h-3.5" />
              {tr(settings.language, 'Sıcaklık Alanı', 'Temp Grid')}
            </button>

            <button
              type="button"
              onClick={() => setShowWindGrid((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showWindGrid ? '#22d3ee' : 'var(--surface-subtle)',
                color: showWindGrid ? '#0f172a' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Wind className="w-3.5 h-3.5" />
              {tr(settings.language, 'Rüzgâr Okları', 'Wind Arrows')}
            </button>

            <button
              type="button"
              onClick={() => setShowQuakes((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showQuakes ? '#ef4444' : 'var(--surface-subtle)',
                color: showQuakes ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Activity className="w-3.5 h-3.5" />
              {t6(settings.language, { tr: 'Depremler', en: 'Quakes', de: 'Beben', fr: 'Séismes', es: 'Sismos', ar: 'زلازل' })}
            </button>

            <button
              type="button"
              onClick={() => setShowEonet((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showEonet ? '#f97316' : 'var(--surface-subtle)',
                color: showEonet ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Flame className="w-3.5 h-3.5" />
              NASA
            </button>

            <button
              type="button"
              onClick={() => setShowTerminator((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showTerminator ? '#312e81' : 'var(--surface-subtle)',
                color: showTerminator ? '#fde68a' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Moon className="w-3.5 h-3.5" />
              {tr(settings.language, 'Gece', 'Night')}
            </button>

            <button
              type="button"
              onClick={() => setShowRings((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: showRings ? '#0284c7' : 'var(--surface-subtle)',
                color: showRings ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <CircleDot className="w-3.5 h-3.5" />
              {tr(settings.language, 'Menzil', 'Rings')}
            </button>

            <div className="inline-flex items-center gap-1 p-1 rounded-full" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <Layers className="w-3.5 h-3.5 mx-1" style={{ color: 'var(--text-muted)' }} />
              {(['dark', 'light', 'osm', 'satellite'] as BaseMapStyle[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBaseStyle(b)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                  style={{
                    background: baseStyle === b ? 'var(--surface-strong)' : 'transparent',
                    color: baseStyle === b ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {b === 'dark'
                    ? tr(settings.language, 'Koyu', 'Dark')
                    : b === 'light'
                      ? tr(settings.language, 'Açık', 'Light')
                      : b === 'satellite'
                        ? tr(settings.language, 'Uydu', 'Sat')
                        : 'OSM'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Saved city quick-jump chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
          <div className="flex flex-wrap items-center gap-1.5">
            {savedCities.map((c) => {
              const active = Math.abs(c.latitude - activeCity.latitude) < 0.05 && Math.abs(c.longitude - activeCity.longitude) < 0.05
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectCity(c)
                    mapRef.current?.setView([c.latitude, c.longitude], 7, { animate: true })
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-all"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    border: active ? '1px solid var(--border-strong)' : '1px solid var(--border-color)',
                  }}
                >
                  {c.name}
                </button>
              )
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => mapRef.current?.setView([activeCity.latitude, activeCity.longitude], 6, { animate: true })}
              className="app-pill p-1.5 rounded-full cursor-pointer"
              title={t6(settings.language, { tr: 'Aktif şehre odaklan', en: 'Center on active city', de: 'Auf Stadt zentrieren', fr: 'Centrer sur la ville', es: 'Centrar en ciudad', ar: 'التمركز على المدينة' })}
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="app-pill p-1.5 rounded-full cursor-pointer"
              title={t6(settings.language, { tr: 'Tam ekran', en: 'Fullscreen', de: 'Vollbild', fr: 'Plein écran', es: 'Pantalla completa', ar: 'ملء الشاشة' })}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div
        ref={wrapperRef}
        className="app-card p-2 relative overflow-hidden isolate"
        style={{ background: isFullscreen ? '#070b12' : undefined }}
      >
        <div
          ref={mapContainerRef}
          className="w-full rounded-2xl z-0"
          style={{ height: isFullscreen ? '100vh' : '560px' }}
        />

        {/* Animated Wind Streamlines Canvas Overlay */}
        <canvas
          ref={windCanvasRef}
          className="absolute inset-2 rounded-2xl pointer-events-none z-[410]"
          style={{ width: 'calc(100% - 16px)', height: isFullscreen ? 'calc(100vh - 16px)' : '560px' }}
        />

        {gridLoading && (
          <div className="app-card-strong absolute top-5 right-5 px-3 py-1.5 rounded-full flex items-center gap-2 text-xs z-[450]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: 'var(--accent)' }} />
            {tr(settings.language, 'Saha verisi yükleniyor...', 'Loading grid...')}
          </div>
        )}

        {/* Precipitation & Temperature Legend */}
        <div className="app-card-strong absolute bottom-5 left-5 px-3.5 py-2.5 z-[450] flex flex-col gap-2 max-w-[240px]">
          {showRadar && (
            <div>
              <div className="flex justify-between gap-4 text-[10px] font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                <span>{t6(settings.language, { tr: 'Yağış Yoğunluğu', en: 'Radar Intensity', de: 'Regenintensität', fr: 'Intensité pluie', es: 'Intensidad', ar: 'شدة الهطول' })}</span>
                <span className="font-mono-num shrink-0" style={{ color: 'var(--text-muted)' }}>dBZ</span>
              </div>
              <div
                className="h-2 w-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #38bdf8, #0ea5e9, #10b981, #eab308, #f97316, #ef4444, #d946ef)' }}
              />
              <div className="flex justify-between text-[9px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                <span>{t6(settings.language, { tr: 'Hafif', en: 'Light', de: 'Leicht', fr: 'Léger', es: 'Ligera', ar: 'خفيف' })}</span>
                <span>{t6(settings.language, { tr: 'Orta', en: 'Mod.', de: 'Mäßig', fr: 'Mod.', es: 'Mod.', ar: 'معتدل' })}</span>
                <span>{t6(settings.language, { tr: 'Şiddetli', en: 'Heavy', de: 'Stark', fr: 'Fort', es: 'Fuerte', ar: 'غزير' })}</span>
              </div>
            </div>
          )}
          {showTempGrid && (
            <div>
              <div className="flex justify-between text-[10px] font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                <span>{tr(settings.language, 'Sıcaklık', 'Temperature')}</span>
                <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>°{settings.tempUnit}</span>
              </div>
              <div
                className="h-2 w-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #60a5fa, #22d3ee, #34d399, #facc15, #fb923c, #ef4444)' }}
              />
              <div className="flex justify-between text-[9px] font-mono-num mt-0.5" style={{ color: 'var(--text-muted)' }}>
                <span>{settings.tempUnit === 'F' ? '14°' : '-10°'}</span>
                <span>{settings.tempUnit === 'F' ? '59°' : '15°'}</span>
                <span>{settings.tempUnit === 'F' ? '104°' : '40°'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Clicked Point Inspector Popup Card */}
        {(inspected || inspectLoading) && (
          <div className="app-card-strong absolute bottom-5 right-5 w-72 p-4 z-[460]">
            {inspectLoading ? (
              <div className="flex items-center gap-2 text-xs py-2">
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} />
                {tr(settings.language, 'Konum analiz ediliyor...', 'Inspecting point...')}
              </div>
            ) : inspected ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1 font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                      <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                      {inspected.city.name}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {inspected.city.country} · {inspected.city.latitude.toFixed(2)}°, {inspected.city.longitude.toFixed(2)}°
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspected(null)}
                    className="text-xs px-1.5 py-0.5 rounded hover:opacity-70 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-baseline justify-between mt-1">
                  <span className="font-mono-num font-bold text-3xl" style={{ color: 'var(--text-primary)' }}>
                    {formatTemp(inspected.temp, settings.tempUnit)}
                  </span>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {getWmoLabel(inspected.weatherCode, settings.language)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono-num pt-2" style={{ borderTop: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <span>{tr(settings.language, 'Nem', 'Humidity')}: %{inspected.humidity}</span>
                  <span>{tr(settings.language, 'Rüzgâr', 'Wind')}: {formatWind(inspected.windSpeed, settings.windUnit)} {getWindDirectionLabel(inspected.windDir, settings.language)}</span>
                  <span>{tr(settings.language, 'Basınç', 'Pressure')}: {formatPressure(inspected.pressure, settings.pressureUnit)}</span>
                  <span>{tr(settings.language, 'Yağış', 'Precip')}: {inspected.precip} mm</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectCity(inspected.city)
                    setInspected(null)
                  }}
                  className="mt-1 w-full py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
                >
                  {tr(settings.language, 'Bu Konumu Aç & İncele', 'Open This Location')}
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Radar Playback Scrubber */}
      <div className="app-card p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              setFrameIndex((i) => (i - 1 + frames.length) % Math.max(1, frames.length))
            }}
            className="app-pill p-2 rounded-full cursor-pointer"
            aria-label="Previous frame"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="p-2.5 rounded-full cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
            aria-label={playing ? 'Pause radar' : 'Play radar'}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              setFrameIndex((i) => (i + 1) % Math.max(1, frames.length))
            }}
            className="app-pill p-2 rounded-full cursor-pointer"
            aria-label="Next frame"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 min-w-[180px] flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              RainViewer ({frames.length > 0 ? `${frameIndex + 1}/${frames.length}` : '0'})
            </span>
            <span className="font-mono-num font-bold" style={{ color: 'var(--accent)' }}>
              {frameTimeStr}
            </span>
          </div>
          <input
            type="range"
            className="app-range w-full"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={Math.min(frameIndex, Math.max(0, frames.length - 1))}
            onChange={(e) => {
              setPlaying(false)
              setFrameIndex(Number(e.target.value))
            }}
          />
        </div>

        <div className="flex items-center gap-2 min-w-[140px]">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {tr(settings.language, 'Opaklık', 'Opacity')}
          </span>
          <input
            type="range"
            className="app-range w-24"
            min={0.15}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            %{Math.round(opacity * 100)}
          </span>
        </div>
      </div>
    </div>
  )
}
