import type { AppSettings, CityLocation, WeatherBundle } from '../types/weather'
import { formatTemp, formatWind, getTempColor } from './units'
import { getWmoLabel } from './wmo'

interface DocPipApi {
  requestWindow: (opts: { width: number; height: number }) => Promise<Window>
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function openMiniWeatherWindow(
  city: CityLocation,
  bundle: WeatherBundle,
  settings: AppSettings,
) {
  const c = bundle.forecast.current
  const d = bundle.forecast.daily
  const accent = getTempColor(c.temperature_2m)
  const temp = escapeHtml(formatTemp(c.temperature_2m, settings.tempUnit))
  const hiLo = escapeHtml(`${formatTemp(d.temperature_2m_min[0], settings.tempUnit)} / ${formatTemp(d.temperature_2m_max[0], settings.tempUnit)}`)
  const desc = escapeHtml(getWmoLabel(c.weather_code, settings.language))
  const wind = escapeHtml(formatWind(c.wind_speed_10m, settings.windUnit))
  const safeName = escapeHtml(city.name)

  const html = `
    <div style="box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;height:100vh;margin:0;padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(135deg,#070b12,#0f2547);color:#f8fafc;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <div>
          <div style="font-size:17px;font-weight:700;line-height:1.2;">${safeName}</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${desc}</div>
        </div>
        <span style="font-size:10px;font-weight:700;color:#38bdf8;background:rgba(56,189,248,.18);padding:2px 8px;border-radius:999px;">Atmosfer</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;">
        <div style="display:flex;align-items:baseline;gap:8px;">
          <span style="font-size:42px;font-weight:800;line-height:1;color:${accent};font-variant-numeric:tabular-nums;">${temp}</span>
          <span style="font-size:12px;color:#94a3b8;font-variant-numeric:tabular-nums;">${hiLo}</span>
        </div>
        <div style="text-align:right;font-size:11px;color:#cbd5e1;font-variant-numeric:tabular-nums;">
          <div>💧 %${c.relative_humidity_2m}</div>
          <div>💨 ${wind}</div>
        </div>
      </div>
    </div>
  `

  const pip = (window as unknown as { documentPictureInPicture?: DocPipApi }).documentPictureInPicture
  if (pip) {
    try {
      const pipWin = await pip.requestWindow({ width: 320, height: 170 })
      pipWin.document.body.style.margin = '0'
      pipWin.document.body.innerHTML = html
      pipWin.document.title = `${temp} ${city.name} · Atmosfer`
      return
    } catch {
      // Fall through to popup window fallback
    }
  }

  const popup = window.open(
    '',
    'atmosfera-mini-pip',
    'width=340,height=195,menubar=no,toolbar=no,location=no,status=no,resizable=yes',
  )
  if (popup) {
    popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${temp} ${city.name} · Atmosfer</title></head><body style="margin:0;">${html}</body></html>`)
    popup.document.close()
  }
}
