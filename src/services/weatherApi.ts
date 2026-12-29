import type {
  AirQualityResponse,
  ArchiveDailyResponse,
  CityLocation,
  CitySummary,
  ExtremesCityRow,
  ForecastResponse,
  GridWeatherPoint,
  HazardEvent,
  HistoricalComparisonData,
  Language,
  MarineResponse,
  MonthlyClimateNorm,
  MultiModelResponse,
  PastDayWeather,
  RainViewerData,
  SoundingLevel,
  TripPlanResult,
  TripWaypoint,
  WeatherBundle,
} from '../types/weather'

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

const cache = new Map<string, CacheEntry<unknown>>()

async function fetchJson<T>(url: string, ttlMs = 5 * 60 * 1000): Promise<T> {
  const now = Date.now()
  const hit = cache.get(url)
  if (hit && hit.expiresAt > now) {
    return hit.data as T
  }
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${url.split('?')[0]})`)
  }
  const json = (await res.json()) as T
  cache.set(url, { data: json, expiresAt: now + ttlMs })
  return json
}

export function clearWeatherCache() {
  cache.clear()
}

export const DEFAULT_CITIES: CityLocation[] = [
  {
    id: 'istanbul-tr',
    name: 'İstanbul',
    admin1: 'Marmara',
    country: 'Türkiye',
    countryCode: 'TR',
    latitude: 41.0082,
    longitude: 28.9784,
    timezone: 'Europe/Istanbul',
    isFavorite: true,
  },
  {
    id: 'ankara-tr',
    name: 'Ankara',
    admin1: 'İç Anadolu',
    country: 'Türkiye',
    countryCode: 'TR',
    latitude: 39.9334,
    longitude: 32.8597,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'izmir-tr',
    name: 'İzmir',
    admin1: 'Ege',
    country: 'Türkiye',
    countryCode: 'TR',
    latitude: 38.4237,
    longitude: 27.1428,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'antalya-tr',
    name: 'Antalya',
    admin1: 'Akdeniz',
    country: 'Türkiye',
    countryCode: 'TR',
    latitude: 36.8969,
    longitude: 30.7133,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'trabzon-tr',
    name: 'Trabzon',
    admin1: 'Karadeniz',
    country: 'Türkiye',
    countryCode: 'TR',
    latitude: 41.0027,
    longitude: 39.7168,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'london-gb',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
  },
  {
    id: 'tokyo-jp',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
]

export const COASTAL_PRESETS: CityLocation[] = [
  { id: 'coast-istanbul', name: 'İstanbul Boğazı', country: 'Türkiye', countryCode: 'TR', latitude: 41.12, longitude: 29.08 },
  { id: 'coast-izmir', name: 'İzmir Körfezi', country: 'Türkiye', countryCode: 'TR', latitude: 38.45, longitude: 26.82 },
  { id: 'coast-bodrum', name: 'Bodrum', country: 'Türkiye', countryCode: 'TR', latitude: 37.0, longitude: 27.4 },
  { id: 'coast-antalya', name: 'Antalya Açıkları', country: 'Türkiye', countryCode: 'TR', latitude: 36.75, longitude: 30.75 },
  { id: 'coast-trabzon', name: 'Trabzon / Karadeniz', country: 'Türkiye', countryCode: 'TR', latitude: 41.15, longitude: 39.72 },
  { id: 'coast-samsun', name: 'Samsun Açıkları', country: 'Türkiye', countryCode: 'TR', latitude: 41.45, longitude: 36.45 },
]

export async function fetchForecast(lat: number, lon: number, bypassCache = false): Promise<ForecastResponse> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'rain',
      'showers',
      'snowfall',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(','),
    hourly: [
      'temperature_2m',
      'relative_humidity_2m',
      'dew_point_2m',
      'apparent_temperature',
      'precipitation_probability',
      'precipitation',
      'rain',
      'showers',
      'snowfall',
      'weather_code',
      'pressure_msl',
      'surface_pressure',
      'cloud_cover',
      'cloud_cover_low',
      'cloud_cover_mid',
      'cloud_cover_high',
      'visibility',
      'wind_speed_10m',
      'wind_speed_80m',
      'wind_speed_120m',
      'wind_direction_10m',
      'wind_direction_80m',
      'wind_direction_120m',
      'wind_gusts_10m',
      'uv_index',
      'is_day',
      'cape',
      'freezing_level_height',
      'shortwave_radiation',
      'direct_radiation',
      'diffuse_radiation',
      'vapour_pressure_deficit',
      'soil_temperature_0cm',
      'soil_temperature_6cm',
      'soil_temperature_18cm',
      'soil_moisture_0_to_1cm',
      'soil_moisture_1_to_3cm',
      'soil_moisture_3_to_9cm',
      'soil_moisture_9_to_27cm',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'apparent_temperature_min',
      'sunrise',
      'sunset',
      'daylight_duration',
      'sunshine_duration',
      'uv_index_max',
      'precipitation_sum',
      'rain_sum',
      'showers_sum',
      'snowfall_sum',
      'precipitation_hours',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
      'wind_direction_10m_dominant',
      'shortwave_radiation_sum',
      'et0_fao_evapotranspiration',
    ].join(','),
    forecast_days: '14',
    timezone: 'auto',
  })
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  if (bypassCache) cache.delete(url)
  return fetchJson<ForecastResponse>(url, 5 * 60 * 1000)
}

export async function fetchAirQuality(lat: number, lon: number, bypassCache = false): Promise<AirQualityResponse> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: [
      'european_aqi',
      'us_aqi',
      'pm10',
      'pm2_5',
      'carbon_monoxide',
      'nitrogen_dioxide',
      'sulphur_dioxide',
      'ozone',
      'aerosol_optical_depth',
      'dust',
      'uv_index',
    ].join(','),
    hourly: [
      'european_aqi',
      'us_aqi',
      'pm10',
      'pm2_5',
      'ozone',
      'nitrogen_dioxide',
      'sulphur_dioxide',
      'carbon_monoxide',
      'dust',
      'alder_pollen',
      'birch_pollen',
      'grass_pollen',
      'mugwort_pollen',
      'olive_pollen',
      'ragweed_pollen',
    ].join(','),
    forecast_days: '4',
    timezone: 'auto',
  })
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`
  if (bypassCache) cache.delete(url)
  return fetchJson<AirQualityResponse>(url, 10 * 60 * 1000)
}

export async function fetchMarine(lat: number, lon: number, bypassCache = false): Promise<MarineResponse> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    current: [
      'wave_height',
      'wave_direction',
      'wave_period',
      'wind_wave_height',
      'swell_wave_height',
      'sea_surface_temperature',
    ].join(','),
    hourly: [
      'wave_height',
      'wave_direction',
      'wave_period',
      'wind_wave_height',
      'swell_wave_height',
      'swell_wave_direction',
      'swell_wave_period',
      'sea_surface_temperature',
    ].join(','),
    forecast_days: '7',
    timezone: 'auto',
  })
  const url = `https://marine-api.open-meteo.com/v1/marine?${params.toString()}`
  if (bypassCache) cache.delete(url)
  return fetchJson<MarineResponse>(url, 15 * 60 * 1000)
}

export async function fetchWeatherBundle(lat: number, lon: number, bypassCache = false): Promise<WeatherBundle> {
  const [forecast, aqRes, marineRes] = await Promise.allSettled([
    fetchForecast(lat, lon, bypassCache),
    fetchAirQuality(lat, lon, bypassCache),
    fetchMarine(lat, lon, bypassCache),
  ])

  if (forecast.status === 'rejected') {
    throw forecast.reason instanceof Error ? forecast.reason : new Error('Forecast request failed')
  }

  return {
    forecast: forecast.value,
    airQuality: aqRes.status === 'fulfilled' ? aqRes.value : null,
    marine: marineRes.status === 'fulfilled' ? marineRes.value : null,
    updatedAt: Date.now(),
  }
}

export async function searchCities(query: string, lang: Language = 'tr'): Promise<CityLocation[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []
  const params = new URLSearchParams({
    name: trimmed,
    count: '8',
    language: lang,
    format: 'json',
  })
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`
  const data = await fetchJson<{
    results?: Array<{
      id: number
      name: string
      admin1?: string
      country?: string
      country_code?: string
      latitude: number
      longitude: number
      timezone?: string
      elevation?: number
    }>
  }>(url, 30 * 60 * 1000)

  return (data.results ?? []).map((r) => ({
    id: `${r.id}-${r.country_code ?? 'xx'}`,
    name: r.name,
    admin1: r.admin1,
    country: r.country ?? '',
    countryCode: r.country_code,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
    elevation: r.elevation,
  }))
}

export async function reverseGeocode(lat: number, lon: number, lang: Language = 'tr'): Promise<CityLocation> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&localityLanguage=${lang}`
    const data = await fetchJson<{
      city?: string
      locality?: string
      principalSubdivision?: string
      countryName?: string
      countryCode?: string
    }>(url, 30 * 60 * 1000)
    const name = data.city || data.locality || data.principalSubdivision || `${lat.toFixed(2)}, ${lon.toFixed(2)}`
    return {
      id: `coord-${lat.toFixed(2)}-${lon.toFixed(2)}`,
      name,
      admin1: data.principalSubdivision,
      country: data.countryName || '',
      countryCode: data.countryCode,
      latitude: lat,
      longitude: lon,
    }
  } catch {
    return {
      id: `coord-${lat.toFixed(2)}-${lon.toFixed(2)}`,
      name: `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`,
      country: lang === 'tr' ? 'Harita Noktası' : 'Map Point',
      latitude: lat,
      longitude: lon,
    }
  }
}

export async function fetchCitySummaries(cities: CityLocation[]): Promise<CitySummary[]> {
  if (cities.length === 0) return []
  const lats = cities.map((c) => c.latitude.toFixed(3)).join(',')
  const lons = cities.map((c) => c.longitude.toFixed(3)).join(',')
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,pressure_msl,wind_speed_10m,wind_direction_10m&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,wind_speed_10m_max&forecast_days=7&timezone=auto`
  const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=european_aqi&timezone=auto`

  const [wRes, aRes] = await Promise.allSettled([
    fetchJson<ForecastResponse | ForecastResponse[]>(weatherUrl, 5 * 60 * 1000),
    fetchJson<{ current?: { european_aqi: number | null } } | Array<{ current?: { european_aqi: number | null } }>>(aqiUrl, 10 * 60 * 1000),
  ])

  if (wRes.status === 'rejected') return []
  const weatherArr = Array.isArray(wRes.value) ? wRes.value : [wRes.value]
  const aqiArr =
    aRes.status === 'fulfilled'
      ? Array.isArray(aRes.value)
        ? aRes.value
        : [aRes.value]
      : []

  return cities.map((city, i) => {
    const w = weatherArr[i]
    const aq = aqiArr[i]
    return {
      city,
      temp: w.current.temperature_2m,
      feelsLike: w.current.apparent_temperature,
      high: w.daily.temperature_2m_max[0] ?? w.current.temperature_2m,
      low: w.daily.temperature_2m_min[0] ?? w.current.temperature_2m,
      weatherCode: w.current.weather_code,
      isDay: w.current.is_day,
      humidity: w.current.relative_humidity_2m,
      windSpeed: w.current.wind_speed_10m,
      windDir: w.current.wind_direction_10m,
      precipProb: w.daily.precipitation_probability_max[0] ?? 0,
      pressure: w.current.pressure_msl,
      uvMax: w.daily.uv_index_max[0] ?? 0,
      aqi: aq?.current?.european_aqi ?? null,
      timezone: w.timezone,
      utcOffsetSeconds: w.utc_offset_seconds,
      hourlyTemps: w.hourly.temperature_2m.slice(0, 24).map((v) => v ?? 0),
      dailyCodes: w.daily.weather_code.map((v) => v ?? 0),
      dailyHighs: w.daily.temperature_2m_max.map((v) => v ?? 0),
      dailyLows: w.daily.temperature_2m_min.map((v) => v ?? 0),
      dailyDates: w.daily.time,
      dailyPrecip: w.daily.precipitation_sum.map((v) => v ?? 0),
      dailyWind: w.daily.wind_speed_10m_max.map((v) => v ?? 0),
    }
  })
}

export async function fetchRainViewer(): Promise<RainViewerData> {
  return fetchJson<RainViewerData>('https://api.rainviewer.com/public/weather-maps.json', 3 * 60 * 1000)
}

export async function fetchMapWeatherGrid(
  centerLat: number,
  centerLon: number,
  spanDeg = 6,
): Promise<GridWeatherPoint[]> {
  const coords: Array<{ lat: number; lon: number }> = []
  const steps = 4 // 5x5 grid = 25 points in one single batch API call!
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps; j++) {
      const lat = Math.max(-75, Math.min(75, centerLat + ((i - steps / 2) / (steps / 2)) * (spanDeg * 0.65)))
      const lon = Math.max(-179, Math.min(179, centerLon + ((j - steps / 2) / (steps / 2)) * spanDeg))
      coords.push({ lat, lon })
    }
  }
  const lats = coords.map((p) => p.lat.toFixed(2)).join(',')
  const lons = coords.map((p) => p.lon.toFixed(2)).join(',')
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code&timezone=auto`
  const raw = await fetchJson<ForecastResponse | ForecastResponse[]>(url, 8 * 60 * 1000)
  const arr = Array.isArray(raw) ? raw : [raw]
  return arr.map((item, idx) => ({
    lat: coords[idx].lat,
    lon: coords[idx].lon,
    temp: item.current.temperature_2m,
    windSpeed: item.current.wind_speed_10m,
    windDir: item.current.wind_direction_10m,
    precip: item.current.precipitation,
    weatherCode: item.current.weather_code,
  }))
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export async function fetchHistoricalComparison(lat: number, lon: number): Promise<HistoricalComparisonData> {
  // Use a 21-day window ending 7 days ago so ERA5 archive data is guaranteed populated
  const end = new Date()
  end.setUTCDate(end.getUTCDate() - 7)
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - 20)

  const makeUrl = (yearOffset: number) => {
    const s = new Date(start)
    const e = new Date(end)
    s.setUTCFullYear(s.getUTCFullYear() - yearOffset)
    e.setUTCFullYear(e.getUTCFullYear() - yearOffset)
    return `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${toIsoDate(s)}&end_date=${toIsoDate(e)}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum,wind_speed_10m_max&timezone=auto`
  }

  const responses = await Promise.allSettled([
    fetchJson<ArchiveDailyResponse>(makeUrl(0), 60 * 60 * 1000),
    fetchJson<ArchiveDailyResponse>(makeUrl(1), 60 * 60 * 1000),
    fetchJson<ArchiveDailyResponse>(makeUrl(2), 60 * 60 * 1000),
    fetchJson<ArchiveDailyResponse>(makeUrl(3), 60 * 60 * 1000),
    fetchJson<ArchiveDailyResponse>(makeUrl(4), 60 * 60 * 1000),
  ])

  const currentPeriod = responses[0].status === 'fulfilled' ? responses[0].value : null
  const lastYear = responses[1].status === 'fulfilled' ? responses[1].value : null

  if (!currentPeriod || !lastYear) {
    throw new Error('Historical archive unavailable')
  }

  const baselineYears = responses
    .slice(1)
    .filter((r): r is PromiseFulfilledResult<ArchiveDailyResponse> => r.status === 'fulfilled')
    .map((r) => r.value)

  const len = currentPeriod.daily.time.length
  const avgField = (field: 'temperature_2m_mean' | 'temperature_2m_max' | 'temperature_2m_min' | 'precipitation_sum') =>
    Array.from({ length: len }, (_, i) => {
      const vals = baselineYears
        .map((yr) => yr.daily[field][i])
        .filter((v): v is number => v != null && !Number.isNaN(v))
      if (vals.length === 0) return null
      return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1))
    })

  return {
    currentPeriod,
    lastYear,
    fiveYearAvg: {
      dates: currentPeriod.daily.time,
      meanTemp: avgField('temperature_2m_mean'),
      maxTemp: avgField('temperature_2m_max'),
      minTemp: avgField('temperature_2m_min'),
      precip: avgField('precipitation_sum'),
    },
  }
}

export interface OnThisDayYearRow {
  year: number
  date: string
  max: number | null
  min: number | null
  precip: number | null
}

export async function fetchOnThisDayRecords(
  lat: number,
  lon: number,
  monthDay: string, // "MM-DD"
): Promise<OnThisDayYearRow[]> {
  const endYear = new Date().getFullYear() - 1
  const startYear = endYear - 19 // 20 years
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${startYear}-01-01&end_date=${endYear}-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`
  const data = await fetchJson<ArchiveDailyResponse>(url, 6 * 60 * 60 * 1000)
  const targetMmDd = monthDay === '02-29' ? '02-28' : monthDay
  const out: OnThisDayYearRow[] = []
  for (let i = 0; i < data.daily.time.length; i++) {
    const dt = data.daily.time[i]
    if (dt.slice(5, 10) === targetMmDd) {
      out.push({
        year: Number(dt.slice(0, 4)),
        date: dt,
        max: data.daily.temperature_2m_max[i] ?? null,
        min: data.daily.temperature_2m_min[i] ?? null,
        precip: data.daily.precipitation_sum[i] ?? null,
      })
    }
  }
  return out
}

export async function fetchQuickPointWeather(lat: number, lon: number) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&timezone=auto`
  return fetchJson<ForecastResponse>(url, 3 * 60 * 1000)
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export async function fetchTripRouteAndWeather(
  from: CityLocation,
  to: CityLocation,
  departureDate: Date,
  lang: Language,
): Promise<TripPlanResult> {
  let routeCoords: [number, number][] = []
  let distanceKm = haversineKm(from.latitude, from.longitude, to.latitude, to.longitude) * 1.2
  let durationMin = (distanceKm / 85) * 60
  let source: 'osrm' | 'great-circle' = 'great-circle'

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${from.longitude.toFixed(4)},${from.latitude.toFixed(4)};${to.longitude.toFixed(4)},${to.latitude.toFixed(4)}?overview=simplified&geometries=geojson`
    const data = await fetchJson<{
      routes?: Array<{
        distance: number
        duration: number
        geometry: { coordinates: [number, number][] }
      }>
    }>(osrmUrl, 20 * 60 * 1000)
    const route = data.routes?.[0]
    if (route && route.geometry.coordinates.length >= 2) {
      routeCoords = route.geometry.coordinates.map(([lon, lat]) => [lat, lon])
      distanceKm = route.distance / 1000
      durationMin = route.duration / 60
      source = 'osrm'
    }
  } catch {
    // Fallback to great-circle interpolation
  }

  if (routeCoords.length < 2) {
    routeCoords = Array.from({ length: 16 }, (_, i) => {
      const f = i / 15
      return [
        from.latitude + (to.latitude - from.latitude) * f,
        from.longitude + (to.longitude - from.longitude) * f,
      ]
    })
  }

  const wpCount = Math.min(7, Math.max(2, routeCoords.length))
  const sampled = Array.from({ length: wpCount }, (_, i) => {
    const f = i / (wpCount - 1)
    const rIdx = Math.min(routeCoords.length - 1, Math.round(f * (routeCoords.length - 1)))
    const [lat, lon] = routeCoords[rIdx]
    const eta = new Date(departureDate.getTime() + f * durationMin * 60 * 1000)
    return { index: i, lat, lon, f, eta }
  })

  const lats = sampled.map((s) => s.lat.toFixed(3)).join(',')
  const lons = sampled.map((s) => s.lon.toFixed(3)).join(',')
  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&hourly=temperature_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,precipitation_probability,precipitation,visibility,weather_code&forecast_days=7&timezone=auto`
  const [wxRaw, placeNames] = await Promise.all([
    fetchJson<ForecastResponse | ForecastResponse[]>(wxUrl, 5 * 60 * 1000),
    Promise.all(
      sampled.map((s, i) =>
        i === 0
          ? Promise.resolve(from.name)
          : i === sampled.length - 1
            ? Promise.resolve(to.name)
            : reverseGeocode(s.lat, s.lon, lang === 'tr' ? 'tr' : 'en').then((p) => p.name),
      ),
    ),
  ])

  const wxArr = Array.isArray(wxRaw) ? wxRaw : [wxRaw]
  const waypoints: TripWaypoint[] = sampled.map((s, i) => {
    const w = wxArr[i]
    const etaHourPrefix = s.eta.toISOString().slice(0, 13)
    const hIdx = Math.max(
      0,
      w.hourly.time.findIndex((t) => t.slice(0, 13) === etaHourPrefix),
    )
    const temp = w.hourly.temperature_2m[hIdx] ?? 0
    const feelsLike = w.hourly.apparent_temperature[hIdx] ?? temp
    const windSpeed = w.hourly.wind_speed_10m[hIdx] ?? 0
    const windDir = w.hourly.wind_direction_10m[hIdx] ?? 0
    const precipProb = w.hourly.precipitation_probability[hIdx] ?? 0
    const precipMm = w.hourly.precipitation[hIdx] ?? 0
    const visibilityM = w.hourly.visibility[hIdx] ?? 10000
    const weatherCode = w.hourly.weather_code[hIdx] ?? 0

    let hazard: TripWaypoint['hazard'] = 'clear'
    if (
      [65, 66, 67, 75, 82, 86, 95, 96, 99].includes(weatherCode) ||
      temp <= 0 ||
      visibilityM < 1500 ||
      windSpeed >= 50
    ) {
      hazard = 'warning'
    } else if (precipProb >= 45 || visibilityM < 5000 || windSpeed >= 30 || temp <= 3) {
      hazard = 'caution'
    }

    return {
      index: i,
      lat: s.lat,
      lon: s.lon,
      name: placeNames[i],
      distanceKm: Math.round(s.f * distanceKm),
      etaIso: s.eta.toISOString(),
      temp,
      feelsLike,
      windSpeed,
      windDir,
      precipProb,
      precipMm,
      visibilityM,
      weatherCode,
      hazard,
    }
  })

  return { from, to, distanceKm, durationMin, routeCoords, waypoints, source }
}

export async function fetchMultiModelForecast(lat: number, lon: number): Promise<MultiModelResponse> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=temperature_2m,precipitation_probability&models=ecmwf_ifs025,gfs_seamless,icon_seamless,gem_seamless&forecast_days=7&timezone=auto`
  return fetchJson<MultiModelResponse>(url, 15 * 60 * 1000)
}

export async function fetchPastDayWeather(lat: number, lon: number, dateStr: string): Promise<PastDayWeather> {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${dateStr}&end_date=${dateStr}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum,wind_speed_10m_max,weather_code&timezone=auto`
  const res = await fetchJson<{
    daily: {
      time: string[]
      temperature_2m_max: (number | null)[]
      temperature_2m_min: (number | null)[]
      temperature_2m_mean: (number | null)[]
      precipitation_sum: (number | null)[]
      wind_speed_10m_max: (number | null)[]
      weather_code: (number | null)[]
    }
  }>(url, 60 * 60 * 1000)
  return {
    date: dateStr,
    maxTemp: res.daily.temperature_2m_max[0] ?? null,
    minTemp: res.daily.temperature_2m_min[0] ?? null,
    meanTemp: res.daily.temperature_2m_mean[0] ?? null,
    precipSum: res.daily.precipitation_sum[0] ?? null,
    windMax: res.daily.wind_speed_10m_max[0] ?? null,
    weatherCode: res.daily.weather_code[0] ?? null,
  }
}

export async function fetchMonthlyClimateNorms(lat: number, lon: number): Promise<MonthlyClimateNorm[]> {
  const end = new Date()
  end.setUTCDate(end.getUTCDate() - 10)
  const start = new Date(end)
  start.setUTCFullYear(start.getUTCFullYear() - 3)
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&start_date=${toIsoDate(start)}&end_date=${toIsoDate(end)}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum&timezone=auto`
  const res = await fetchJson<ArchiveDailyResponse>(url, 24 * 60 * 60 * 1000)

  const buckets = Array.from({ length: 12 }, () => ({
    maxSum: 0, minSum: 0, meanSum: 0, precipSum: 0, rainyDays: 0, count: 0,
  }))

  res.daily.time.forEach((dt, i) => {
    const m = Number(dt.slice(5, 7)) - 1
    if (m < 0 || m > 11) return
    const mx = res.daily.temperature_2m_max[i]
    const mn = res.daily.temperature_2m_min[i]
    const me = res.daily.temperature_2m_mean[i]
    const pr = res.daily.precipitation_sum[i] ?? 0
    if (mx == null || mn == null || me == null) return
    buckets[m].maxSum += mx
    buckets[m].minSum += mn
    buckets[m].meanSum += me
    buckets[m].precipSum += pr
    if (pr >= 1.0) buckets[m].rainyDays += 1
    buckets[m].count += 1
  })

  return buckets.map((b, month) => {
    const days = Math.max(1, b.count)
    const years = Math.max(1, b.count / 30.4)
    const avgMax = Number((b.maxSum / days).toFixed(1))
    const avgMin = Number((b.minSum / days).toFixed(1))
    const avgMean = Number((b.meanSum / days).toFixed(1))
    const avgPrecip = Number((b.precipSum / years).toFixed(1))
    const rainyDays = Number((b.rainyDays / years).toFixed(1))
    // Travel comfort score peaking around 20-25°C mean with low rainy days
    const score = Math.max(
      10,
      Math.min(100, Math.round(100 - Math.abs(avgMean - 21) * 3.5 - rainyDays * 2.5 - Math.max(0, avgMax - 33) * 4)),
    )
    return { month, avgMax, avgMin, avgMean, avgPrecip, rainyDays, score }
  })
}

export async function fetchUsgsEarthquakes(): Promise<HazardEvent[]> {
  const res = await fetchJson<{
    features: Array<{
      id: string
      properties: { mag: number; place: string; time: number; url?: string }
      geometry: { coordinates: [number, number, number] }
    }>
  }>('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson', 5 * 60 * 1000)
  return res.features.slice(0, 60).map((f) => ({
    id: `eq-${f.id}`,
    kind: 'earthquake' as const,
    title: f.properties.place || 'Earthquake',
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
    depthKm: f.geometry.coordinates[2],
    magnitude: f.properties.mag,
    timestamp: f.properties.time,
    url: f.properties.url,
  }))
}

export async function fetchNasaEonetEvents(): Promise<HazardEvent[]> {
  const res = await fetchJson<{
    events: Array<{
      id: string
      title: string
      link?: string
      categories: Array<{ id: string }>
      geometry: Array<{ type: string; coordinates: number[]; date: string }>
    }>
  }>('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=35', 10 * 60 * 1000)

  const out: HazardEvent[] = []
  for (const ev of res.events) {
    const geom = ev.geometry.find((g) => g.type === 'Point' && Array.isArray(g.coordinates) && g.coordinates.length >= 2)
    if (!geom) continue
    const cat = ev.categories[0]?.id ?? 'other'
    const kind: HazardEvent['kind'] =
      cat === 'wildfires'
        ? 'wildfire'
        : cat === 'severeStorms'
          ? 'storm'
          : cat === 'volcanoes'
            ? 'volcano'
            : cat === 'seaLakeIce'
              ? 'ice'
              : 'other'
    out.push({
      id: `eonet-${ev.id}`,
      kind,
      title: ev.title,
      lon: geom.coordinates[0],
      lat: geom.coordinates[1],
      timestamp: Date.parse(geom.date) || undefined,
      url: ev.link,
    })
  }
  return out
}

const SOUNDING_LEVELS = [1000, 925, 850, 700, 500, 300] as const

export async function fetchSoundingProfile(lat: number, lon: number): Promise<SoundingLevel[]> {
  const vars = [
    ...SOUNDING_LEVELS.map((p) => `temperature_${p}hPa`),
    ...SOUNDING_LEVELS.map((p) => `geopotential_height_${p}hPa`),
    ...SOUNDING_LEVELS.map((p) => `wind_speed_${p}hPa`),
    'relative_humidity_850hPa',
    'relative_humidity_700hPa',
    'relative_humidity_500hPa',
  ].join(',')
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=${vars}&forecast_days=1&timezone=auto`
  const res = await fetchJson<{ hourly: Record<string, (number | null)[] | string[]> }>(url, 15 * 60 * 1000)
  const h = res.hourly
  return SOUNDING_LEVELS.map((p) => ({
    pressureHpa: p,
    heightM: Number(((h[`geopotential_height_${p}hPa`]?.[0] as number | null) ?? 0).toFixed(0)),
    tempC: Number(((h[`temperature_${p}hPa`]?.[0] as number | null) ?? 0).toFixed(1)),
    windKmh: Number(((h[`wind_speed_${p}hPa`]?.[0] as number | null) ?? 0).toFixed(1)),
    humidityPct: (h[`relative_humidity_${p}hPa`]?.[0] as number | null) ?? null,
  }))
}

const EXTREMES_CITIES: Array<{ name: string; region: string; country: string; lat: number; lon: number }> = [
  { name: 'İstanbul', region: 'TR', country: 'Türkiye', lat: 41.01, lon: 28.98 },
  { name: 'Ankara', region: 'TR', country: 'Türkiye', lat: 39.93, lon: 32.86 },
  { name: 'İzmir', region: 'TR', country: 'Türkiye', lat: 38.42, lon: 27.14 },
  { name: 'Antalya', region: 'TR', country: 'Türkiye', lat: 36.9, lon: 30.71 },
  { name: 'Erzurum', region: 'TR', country: 'Türkiye', lat: 39.9, lon: 41.27 },
  { name: 'Trabzon', region: 'TR', country: 'Türkiye', lat: 41.0, lon: 39.72 },
  { name: 'Van', region: 'TR', country: 'Türkiye', lat: 38.5, lon: 43.38 },
  { name: 'Adana', region: 'TR', country: 'Türkiye', lat: 37.0, lon: 35.32 },
  { name: 'Dubai', region: 'Global', country: 'UAE', lat: 25.2, lon: 55.27 },
  { name: 'Cairo', region: 'Global', country: 'Egypt', lat: 30.04, lon: 31.24 },
  { name: 'Singapore', region: 'Global', country: 'SG', lat: 1.35, lon: 103.82 },
  { name: 'Tokyo', region: 'Global', country: 'Japan', lat: 35.68, lon: 139.65 },
  { name: 'Sydney', region: 'Global', country: 'Australia', lat: -33.87, lon: 151.21 },
  { name: 'New York', region: 'Global', country: 'USA', lat: 40.71, lon: -74.01 },
  { name: 'Rio de Janeiro', region: 'Global', country: 'Brazil', lat: -22.91, lon: -43.17 },
  { name: 'London', region: 'Global', country: 'UK', lat: 51.51, lon: -0.13 },
  { name: 'Paris', region: 'Global', country: 'France', lat: 48.86, lon: 2.35 },
  { name: 'Oslo', region: 'Global', country: 'Norway', lat: 59.91, lon: 10.75 },
  { name: 'Reykjavik', region: 'Global', country: 'Iceland', lat: 64.15, lon: -21.94 },
  { name: 'Yakutsk', region: 'Global', country: 'Russia', lat: 62.03, lon: 129.73 },
  { name: 'Mumbai', region: 'Global', country: 'India', lat: 19.08, lon: 72.88 },
  { name: 'Cape Town', region: 'Global', country: 'South Africa', lat: -33.92, lon: 18.42 },
]

export async function fetchGlobalExtremes(): Promise<ExtremesCityRow[]> {
  const lats = EXTREMES_CITIES.map((c) => c.lat).join(',')
  const lons = EXTREMES_CITIES.map((c) => c.lon).join(',')
  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,wind_speed_10m,precipitation,weather_code&timezone=auto`
  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=european_aqi&timezone=auto`
  const [wxRes, aqRes] = await Promise.allSettled([
    fetchJson<ForecastResponse[]>(wxUrl, 10 * 60 * 1000),
    fetchJson<Array<{ current?: { european_aqi: number | null } }>>(aqUrl, 15 * 60 * 1000),
  ])
  if (wxRes.status === 'rejected') return []
  const aqArr = aqRes.status === 'fulfilled' ? aqRes.value : []
  return EXTREMES_CITIES.map((c, i) => {
    const w = wxRes.value[i]
    const a = aqArr[i]
    return {
      ...c,
      tempC: w?.current?.temperature_2m ?? 0,
      windKmh: w?.current?.wind_speed_10m ?? 0,
      precipMm: w?.current?.precipitation ?? 0,
      weatherCode: w?.current?.weather_code ?? 0,
      aqi: a?.current?.european_aqi ?? null,
    }
  })
}
