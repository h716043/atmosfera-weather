import type { CityLocation, WeatherBundle } from '../types/weather'

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function exportWeatherJson(city: CityLocation, bundle: WeatherBundle) {
  const slug = city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const payload = {
    city,
    exportedAt: new Date().toISOString(),
    forecast: bundle.forecast,
    airQuality: bundle.airQuality,
    marine: bundle.marine,
  }
  downloadBlob(JSON.stringify(payload, null, 2), `atmosfera-${slug}.json`, 'application/json')
}

export function exportHourlyCsv(city: CityLocation, bundle: WeatherBundle) {
  const h = bundle.forecast.hourly
  const slug = city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const header = [
    'time',
    'temperature_c',
    'feels_like_c',
    'dew_point_c',
    'humidity_pct',
    'precip_prob_pct',
    'precip_mm',
    'wind_kmh',
    'gust_kmh',
    'wind_dir_deg',
    'pressure_msl_hpa',
    'cloud_cover_pct',
    'uv_index',
    'visibility_m',
  ].join(',')

  const rows = h.time.slice(0, 168).map((t, i) =>
    [
      t,
      h.temperature_2m[i] ?? '',
      h.apparent_temperature[i] ?? '',
      h.dew_point_2m[i] ?? '',
      h.relative_humidity_2m[i] ?? '',
      h.precipitation_probability[i] ?? '',
      h.precipitation[i] ?? '',
      h.wind_speed_10m[i] ?? '',
      h.wind_gusts_10m[i] ?? '',
      h.wind_direction_10m[i] ?? '',
      h.pressure_msl[i] ?? '',
      h.cloud_cover[i] ?? '',
      h.uv_index[i] ?? '',
      h.visibility[i] ?? '',
    ].join(','),
  )

  downloadBlob([header, ...rows].join('\n'), `atmosfera-${slug}-7d.csv`, 'text/csv;charset=utf-8')
}
