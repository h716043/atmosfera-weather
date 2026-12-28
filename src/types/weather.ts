export type ThemeStyle = 'dynamic' | 'pro' | 'minimal'
export type Language = 'tr' | 'en' | 'de' | 'fr' | 'es' | 'ar'
export type ViewId =
  | 'overview'
  | 'charts'
  | 'heatmap'
  | 'models'
  | 'radar'
  | 'trip'
  | 'air'
  | 'astro'
  | 'energy'
  | 'specialist'
  | 'cities'
  | 'settings'

export interface MultiModelResponse {
  hourly: {
    time: string[]
    temperature_2m_ecmwf_ifs025?: (number | null)[]
    precipitation_probability_ecmwf_ifs025?: (number | null)[]
    temperature_2m_gfs_seamless?: (number | null)[]
    precipitation_probability_gfs_seamless?: (number | null)[]
    temperature_2m_icon_seamless?: (number | null)[]
    precipitation_probability_icon_seamless?: (number | null)[]
    temperature_2m_gem_seamless?: (number | null)[]
    precipitation_probability_gem_seamless?: (number | null)[]
  }
}

export interface PastDayWeather {
  date: string
  maxTemp: number | null
  minTemp: number | null
  meanTemp: number | null
  precipSum: number | null
  windMax: number | null
  weatherCode: number | null
}

export interface MonthlyClimateNorm {
  month: number // 0..11
  avgMax: number
  avgMin: number
  avgMean: number
  avgPrecip: number
  rainyDays: number
  score: number
}

export interface HazardEvent {
  id: string
  kind: 'earthquake' | 'wildfire' | 'storm' | 'volcano' | 'ice' | 'other'
  title: string
  lat: number
  lon: number
  magnitude?: number
  depthKm?: number
  timestamp?: number
  url?: string
}

export interface SoundingLevel {
  pressureHpa: number
  heightM: number
  tempC: number
  windKmh: number
  humidityPct: number | null
}

export interface DiaryEntry {
  id: string
  date: string
  city: string
  tempC: number
  highC: number
  lowC: number
  weatherCode: number
  note: string
  updatedAt: number
}

export interface ExtremesCityRow {
  name: string
  region: string
  country: string
  lat: number
  lon: number
  tempC: number
  windKmh: number
  precipMm: number
  weatherCode: number
  aqi: number | null
}

export type OverviewWidgetId =
  | 'alerts'
  | 'assistant'
  | 'hourly'
  | 'daily'
  | 'advice'
  | 'wind'
  | 'metrics'
  | 'sun'
  | 'moon'
  | 'radarCta'

export interface OverviewLayoutConfig {
  order: OverviewWidgetId[]
  hidden: OverviewWidgetId[]
}

export interface TripWaypoint {
  index: number
  lat: number
  lon: number
  name: string
  distanceKm: number
  etaIso: string
  temp: number
  feelsLike: number
  windSpeed: number
  windDir: number
  precipProb: number
  precipMm: number
  visibilityM: number
  weatherCode: number
  hazard: 'clear' | 'caution' | 'warning'
}

export interface TripPlanResult {
  from: CityLocation
  to: CityLocation
  distanceKm: number
  durationMin: number
  routeCoords: [number, number][] // [lat, lon]
  waypoints: TripWaypoint[]
  source: 'osrm' | 'great-circle'
}

export type TempUnit = 'C' | 'F'
export type WindUnit = 'kmh' | 'ms' | 'mph' | 'kt'
export type PressureUnit = 'hPa' | 'mmHg' | 'inHg'
export type DistanceUnit = 'km' | 'mi'
export type PrecipUnit = 'mm' | 'in'
export type TimeFormat = '24h' | '12h'

export interface CityLocation {
  id: string
  name: string
  admin1?: string
  country: string
  countryCode?: string
  latitude: number
  longitude: number
  timezone?: string
  elevation?: number
  isFavorite?: boolean
  isCurrentLocation?: boolean
}

export interface NotificationSchedule {
  enabled: boolean
  intervalMinutes: 15 | 30 | 60 | 180
  cooldownMinutes: 30 | 60 | 180 | 360
  quietHoursEnabled: boolean
  quietStartHour: number
  quietEndHour: number
}

export interface AlertLogEntry {
  id: string
  alertId: string
  city: string
  title: string
  value?: string
  severity: 'info' | 'warning' | 'danger'
  timestamp: number
}

export interface AlertThresholds {
  enabled: boolean
  highTempC: number
  lowTempC: number
  highWindKmh: number
  rainProbPct: number
  highUv: number
  highAqi: number
  browserNotifications: boolean
  schedule: NotificationSchedule
}

export interface AppSettings {
  theme: ThemeStyle
  language: Language
  tempUnit: TempUnit
  windUnit: WindUnit
  pressureUnit: PressureUnit
  distanceUnit: DistanceUnit
  precipUnit: PrecipUnit
  timeFormat: TimeFormat
  particlesEnabled: boolean
  reducedMotion: boolean
  skinType: 1 | 2 | 3 | 4 | 5 | 6
  alerts: AlertThresholds
}

export interface CurrentWeather {
  time: string
  temperature_2m: number
  relative_humidity_2m: number
  apparent_temperature: number
  is_day: number
  precipitation: number
  rain: number
  showers: number
  snowfall: number
  weather_code: number
  cloud_cover: number
  pressure_msl: number
  surface_pressure: number
  wind_speed_10m: number
  wind_direction_10m: number
  wind_gusts_10m: number
}

export interface HourlyWeather {
  time: string[]
  temperature_2m: (number | null)[]
  relative_humidity_2m: (number | null)[]
  dew_point_2m: (number | null)[]
  apparent_temperature: (number | null)[]
  precipitation_probability: (number | null)[]
  precipitation: (number | null)[]
  rain: (number | null)[]
  showers: (number | null)[]
  snowfall: (number | null)[]
  weather_code: (number | null)[]
  pressure_msl: (number | null)[]
  surface_pressure: (number | null)[]
  cloud_cover: (number | null)[]
  cloud_cover_low: (number | null)[]
  cloud_cover_mid: (number | null)[]
  cloud_cover_high: (number | null)[]
  visibility: (number | null)[]
  wind_speed_10m: (number | null)[]
  wind_speed_80m: (number | null)[]
  wind_speed_120m: (number | null)[]
  wind_direction_10m: (number | null)[]
  wind_direction_80m: (number | null)[]
  wind_direction_120m: (number | null)[]
  wind_gusts_10m: (number | null)[]
  uv_index: (number | null)[]
  is_day: (number | null)[]
  cape: (number | null)[]
  freezing_level_height: (number | null)[]
  shortwave_radiation: (number | null)[]
  direct_radiation: (number | null)[]
  diffuse_radiation: (number | null)[]
  vapour_pressure_deficit: (number | null)[]
  soil_temperature_0cm: (number | null)[]
  soil_temperature_6cm: (number | null)[]
  soil_temperature_18cm: (number | null)[]
  soil_moisture_0_to_1cm: (number | null)[]
  soil_moisture_1_to_3cm: (number | null)[]
  soil_moisture_3_to_9cm: (number | null)[]
  soil_moisture_9_to_27cm: (number | null)[]
}

export interface DailyWeather {
  time: string[]
  weather_code: (number | null)[]
  temperature_2m_max: (number | null)[]
  temperature_2m_min: (number | null)[]
  apparent_temperature_max: (number | null)[]
  apparent_temperature_min: (number | null)[]
  sunrise: (string | null)[]
  sunset: (string | null)[]
  daylight_duration: (number | null)[]
  sunshine_duration: (number | null)[]
  uv_index_max: (number | null)[]
  precipitation_sum: (number | null)[]
  rain_sum: (number | null)[]
  showers_sum: (number | null)[]
  snowfall_sum: (number | null)[]
  precipitation_hours: (number | null)[]
  precipitation_probability_max: (number | null)[]
  wind_speed_10m_max: (number | null)[]
  wind_gusts_10m_max: (number | null)[]
  wind_direction_10m_dominant: (number | null)[]
  shortwave_radiation_sum: (number | null)[]
  et0_fao_evapotranspiration: (number | null)[]
}

export interface ForecastResponse {
  latitude: number
  longitude: number
  elevation: number
  timezone: string
  timezone_abbreviation: string
  utc_offset_seconds: number
  current: CurrentWeather
  hourly: HourlyWeather
  daily: DailyWeather
}

export interface AirQualityResponse {
  timezone: string
  current: {
    time: string
    european_aqi: number | null
    us_aqi: number | null
    pm10: number | null
    pm2_5: number | null
    carbon_monoxide: number | null
    nitrogen_dioxide: number | null
    sulphur_dioxide: number | null
    ozone: number | null
    aerosol_optical_depth: number | null
    dust: number | null
    uv_index: number | null
  }
  hourly: {
    time: string[]
    european_aqi: (number | null)[]
    us_aqi: (number | null)[]
    pm10: (number | null)[]
    pm2_5: (number | null)[]
    ozone: (number | null)[]
    nitrogen_dioxide: (number | null)[]
    sulphur_dioxide: (number | null)[]
    carbon_monoxide: (number | null)[]
    dust: (number | null)[]
    alder_pollen: (number | null)[]
    birch_pollen: (number | null)[]
    grass_pollen: (number | null)[]
    mugwort_pollen: (number | null)[]
    olive_pollen: (number | null)[]
    ragweed_pollen: (number | null)[]
  }
}

export interface MarineResponse {
  latitude: number
  longitude: number
  timezone: string
  current?: {
    time: string
    wave_height: number | null
    wave_direction: number | null
    wave_period: number | null
    wind_wave_height: number | null
    swell_wave_height: number | null
    sea_surface_temperature: number | null
  }
  hourly?: {
    time: string[]
    wave_height: (number | null)[]
    wave_direction: (number | null)[]
    wave_period: (number | null)[]
    wind_wave_height: (number | null)[]
    swell_wave_height: (number | null)[]
    swell_wave_direction: (number | null)[]
    swell_wave_period: (number | null)[]
    sea_surface_temperature: (number | null)[]
  }
}

export interface ArchiveDailyResponse {
  daily: {
    time: string[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
    temperature_2m_mean: (number | null)[]
    precipitation_sum: (number | null)[]
    wind_speed_10m_max: (number | null)[]
  }
}

export interface HistoricalComparisonData {
  currentPeriod: ArchiveDailyResponse
  lastYear: ArchiveDailyResponse
  fiveYearAvg: {
    dates: string[]
    meanTemp: (number | null)[]
    maxTemp: (number | null)[]
    minTemp: (number | null)[]
    precip: (number | null)[]
  }
}

export interface RainViewerFrame {
  time: number
  path: string
}

export interface RainViewerData {
  host: string
  generated: number
  radar: {
    past: RainViewerFrame[]
    nowcast: RainViewerFrame[]
  }
}

export interface GridWeatherPoint {
  lat: number
  lon: number
  temp: number
  windSpeed: number
  windDir: number
  precip: number
  weatherCode: number
}

export interface CitySummary {
  city: CityLocation
  temp: number
  feelsLike: number
  high: number
  low: number
  weatherCode: number
  isDay: number
  humidity: number
  windSpeed: number
  windDir: number
  precipProb: number
  pressure: number
  uvMax: number
  aqi: number | null
  timezone: string
  utcOffsetSeconds: number
  hourlyTemps: number[]
  dailyCodes: number[]
  dailyHighs: number[]
  dailyLows: number[]
  dailyDates: string[]
  dailyPrecip: number[]
  dailyWind: number[]
}

export interface WeatherAlert {
  id: string
  severity: 'info' | 'warning' | 'danger'
  category: string
  title: string
  description: string
  value?: string
}

export interface ActivityScore {
  id: string
  label: string
  score: number
  level: string
  tip: string
  color: string
}

export interface WeatherBundle {
  forecast: ForecastResponse
  airQuality: AirQualityResponse | null
  marine: MarineResponse | null
  updatedAt: number
}
