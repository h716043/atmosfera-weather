import { useEffect, useMemo, useState } from 'react'
import { Eye, Sparkles, Stars } from 'lucide-react'
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { getMoonInfo } from '../../utils/astronomy'
import { tr } from '../../utils/i18n'

interface StargazingAuroraCardProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

interface KpSnapshot {
  kp: number
  observedAt: string
}

function getGeomagneticLabel(kp: number, lang: AppSettings['language']): { code: string; label: string; color: string } {
  if (kp >= 9) return { code: 'G5', label: tr(lang, 'Ekstrem Fırtına', 'Extreme Storm'), color: '#f43f5e' }
  if (kp >= 8) return { code: 'G4', label: tr(lang, 'Şiddetli Fırtına', 'Severe Storm'), color: '#fb7185' }
  if (kp >= 7) return { code: 'G3', label: tr(lang, 'Güçlü Fırtına', 'Strong Storm'), color: '#f97316' }
  if (kp >= 6) return { code: 'G2', label: tr(lang, 'Orta Fırtına', 'Moderate Storm'), color: '#fbbf24' }
  if (kp >= 5) return { code: 'G1', label: tr(lang, 'Küçük Fırtına', 'Minor Storm'), color: '#a3e635' }
  if (kp >= 4) return { code: 'G0+', label: tr(lang, 'Aktif', 'Active'), color: '#38bdf8' }
  return { code: 'G0', label: tr(lang, 'Sakin', 'Quiet'), color: '#10b981' }
}

export function StargazingAuroraCard({ city, bundle, settings }: StargazingAuroraCardProps) {
  const [kpData, setKpData] = useState<KpSnapshot | null>(null)
  const [kpError, setKpError] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json')
      .then((res) => {
        if (!res.ok) throw new Error('kp http error')
        return res.json() as Promise<unknown>
      })
      .then((raw) => {
        if (!alive || !Array.isArray(raw) || raw.length === 0) return
        const last = raw[raw.length - 1]
        if (last && typeof last === 'object' && !Array.isArray(last)) {
          const obj = last as { Kp?: number | string; kp?: number | string; time_tag?: string }
          const val = Number(obj.Kp ?? obj.kp)
          if (!Number.isNaN(val)) {
            setKpData({ kp: val, observedAt: String(obj.time_tag ?? '') })
            return
          }
        }
        if (Array.isArray(last) && last.length >= 2) {
          const val = Number(last[1])
          if (!Number.isNaN(val)) {
            setKpData({ kp: val, observedAt: String(last[0] ?? '') })
            return
          }
        }
        setKpError(true)
      })
      .catch(() => {
        if (alive) setKpError(true)
      })
    return () => { alive = false }
  }, [])

  const seeing = useMemo(() => {
    const h = bundle.forecast.hourly
    const moon = getMoonInfo()
    // Sample tonight's dark hours (21:00..03:00 => indices 21..27)
    const idxs = [21, 22, 23, 24, 25, 26, 27].filter((i) => i < h.time.length)
    const avg = (arr: (number | null)[], fallback: number) => {
      const vals = idxs.map((i) => arr[i]).filter((v): v is number => v != null)
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : fallback
    }
    const cloudPct = avg(h.cloud_cover, 50)
    const visM = avg(h.visibility, 15000)
    const humPct = avg(h.relative_humidity_2m, 65)
    const moonPct = moon.illumination

    const cloudScore = Math.max(0, 100 - cloudPct * 1.15)
    const visScore = Math.min(100, (visM / 20000) * 100)
    const dryScore = Math.max(0, 100 - Math.max(0, humPct - 35) * 1.2)
    const darkScore = Math.max(0, 100 - moonPct * 0.7)

    const total = Math.round(cloudScore * 0.5 + visScore * 0.2 + dryScore * 0.15 + darkScore * 0.15)
    const label =
      total >= 80
        ? tr(settings.language, 'Mükemmel', 'Excellent')
        : total >= 62
          ? tr(settings.language, 'İyi', 'Good')
          : total >= 40
            ? tr(settings.language, 'Orta', 'Fair')
            : tr(settings.language, 'Zayıf', 'Poor')
    const color = total >= 80 ? '#10b981' : total >= 62 ? '#38bdf8' : total >= 40 ? '#f59e0b' : '#f43f5e'

    return {
      total,
      label,
      color,
      cloudPct: Math.round(cloudPct),
      visKm: Number((visM / 1000).toFixed(1)),
      humPct: Math.round(humPct),
      moonPct: Math.round(moonPct),
      factors: [
        { label: tr(settings.language, 'Bulut Açıklığı', 'Clear Sky'), value: Math.round(cloudScore), raw: `%${Math.round(100 - cloudPct)}` },
        { label: tr(settings.language, 'Görüş Mesafesi', 'Visibility'), value: Math.round(visScore), raw: `${(visM / 1000).toFixed(1)} km` },
        { label: tr(settings.language, 'Kuru Hava', 'Low Humidity'), value: Math.round(dryScore), raw: `%${Math.round(humPct)}` },
        { label: tr(settings.language, 'Ay Karanlığı', 'Dark Moon'), value: Math.round(darkScore), raw: `%${Math.round(100 - moonPct)}` },
      ],
    }
  }, [bundle.forecast.hourly, settings.language])

  const kpMeta = kpData ? getGeomagneticLabel(kpData.kp, settings.language) : null
  const absLat = Math.abs(city.latitude)
  const auroraHint = kpData
    ? kpData.kp >= 7 && absLat >= 40
      ? tr(settings.language, `${city.name} enleminde (~${Math.round(absLat)}°) ufukta zayıf aurora şansı olabilir!`, `Possible low-horizon aurora near ${Math.round(absLat)}°!`)
      : kpData.kp >= 5
        ? tr(settings.language, 'Jeomanyetik fırtına aktif (yüksek enlemlerde aurora güçlü).', 'Geomagnetic storm active (strong aurora at high latitudes).')
        : tr(settings.language, 'Aurora şansı bu enlemde düşük; kuzey enlemlerde (62°+) izlenebilir.', 'Low aurora odds at this latitude; best above 62°.')
    : ''

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Stargazing & Seeing Score */}
      <div className="app-card p-5 flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Stars className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Gök Gözlem & Teleskop Skoru', 'Stargazing & Seeing Score')}
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Bu gece (21:00–03:00) bulut, görüş, nem ve Ay ışığına göre.', 'Tonight (21:00–03:00) from clouds, visibility, humidity & moon.')}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono-num font-bold text-3xl leading-none" style={{ color: seeing.color }}>
              {seeing.total}
            </div>
            <div className="text-[11px] font-semibold mt-0.5" style={{ color: seeing.color }}>
              {seeing.label}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {seeing.factors.map((f) => (
            <div key={f.label} className="p-2.5 rounded-xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center justify-between gap-1">
                <span style={{ color: 'var(--text-muted)' }}>{f.label}</span>
                <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>{f.raw}</span>
              </div>
              <div className="h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: 'var(--border-color)' }}>
                <div className="h-full rounded-full" style={{ width: `${f.value}%`, background: seeing.color }} />
              </div>
            </div>
          ))}
        </div>

        <div className="text-[11px] flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>
            {tr(settings.language, `Bulut %${seeing.cloudPct} · Görüş ${seeing.visKm} km · Ay %${seeing.moonPct} aydınlık`, `Cloud ${seeing.cloudPct}% · Vis ${seeing.visKm} km · Moon ${seeing.moonPct}% lit`)}
          </span>
        </div>
      </div>

      {/* Aurora / Geomagnetic Kp Index */}
      <div className="app-card p-5 flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Aurora & Jeomanyetik Kp İndeksi', 'Aurora & Geomagnetic Kp Index')}
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Canlı NOAA SWPC verisi (0–9 ölçeği).', 'Live NOAA SWPC telemetry (0–9 scale).')}
              </p>
            </div>
          </div>
          {kpData && kpMeta && (
            <span
              className="px-2.5 py-1 rounded-full text-xs font-mono-num font-bold shrink-0"
              style={{ background: `${kpMeta.color}22`, color: kpMeta.color, border: `1px solid ${kpMeta.color}55` }}
            >
              {kpMeta.code} · {kpMeta.label}
            </span>
          )}
        </div>

        {kpData && kpMeta ? (
          <>
            <div className="flex items-baseline gap-3">
              <span className="font-mono-num font-bold text-4xl" style={{ color: kpMeta.color }}>
                Kp {kpData.kp.toFixed(1)}
              </span>
              <span className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                UTC {kpData.observedAt.replace('T', ' ').slice(5, 16)}
              </span>
            </div>

            <div className="grid grid-cols-9 gap-1">
              {Array.from({ length: 9 }, (_, i) => {
                const filled = i + 1 <= Math.round(kpData.kp)
                const segColor = i >= 6 ? '#f43f5e' : i >= 4 ? '#f59e0b' : '#10b981'
                return (
                  <div
                    key={i}
                    className="h-3 rounded-sm transition-all"
                    style={{ background: filled ? segColor : 'var(--border-color)' }}
                  />
                )
              })}
            </div>

            <div className="p-3 rounded-2xl text-xs" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              {auroraHint}
            </div>
          </>
        ) : kpError ? (
          <div className="p-4 rounded-2xl text-xs" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}>
            {tr(
              settings.language,
              'NOAA SWPC canlı Kp verisine şu an ulaşılamadı (ağ/CORS kısıtı). Gökyüzü skoru Open-Meteo verileriyle aktif çalışmaya devam ediyor.',
              'NOAA SWPC live Kp data is temporarily unavailable. Stargazing score continues working from Open-Meteo.',
            )}
          </div>
        ) : (
          <div className="skeleton-shimmer h-28 rounded-2xl" />
        )}
      </div>
    </div>
  )
}
