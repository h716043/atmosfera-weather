import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Share2, X } from 'lucide-react'
import type { AppSettings, CityLocation, WeatherBundle } from '../types/weather'
import { t6 } from '../utils/i18n'
import {
  findCurrentHourIndex,
  formatTemp,
  formatTimeFromIso,
  formatWind,
  getAqiMeta,
} from '../utils/units'
import { getWmoLabel } from '../utils/wmo'

interface ShareCardModalProps {
  open: boolean
  onClose: () => void
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

type CardFormat = 'story' | 'landscape'

export function ShareCardModal({ open, onClose, city, bundle, settings }: ShareCardModalProps) {
  const [format, setFormat] = useState<CardFormat>('story')
  const [copied, setCopied] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!open) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = format === 'story' ? 1080 : 1200
    const H = format === 'story' ? 1920 : 630
    canvas.width = W
    canvas.height = H

    const { forecast, airQuality } = bundle
    const c = forecast.current
    const d = forecast.daily
    const h = forecast.hourly
    const idx = findCurrentHourIndex(h.time, c.time)
    const isLight = settings.theme === 'minimal'

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H)
    if (settings.theme === 'pro') {
      bg.addColorStop(0, '#070b12')
      bg.addColorStop(0.55, '#0e1726')
      bg.addColorStop(1, '#083344')
    } else if (isLight) {
      bg.addColorStop(0, '#e0f2fe')
      bg.addColorStop(0.55, '#f8fafc')
      bg.addColorStop(1, '#ffedd5')
    } else {
      bg.addColorStop(0, c.is_day ? '#0c4a8a' : '#050918')
      bg.addColorStop(0.55, c.is_day ? '#1d6fb8' : '#0f2547')
      bg.addColorStop(1, '#0b1628')
    }
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Soft atmospheric glow orb
    const orb = ctx.createRadialGradient(W * 0.78, H * 0.2, 20, W * 0.78, H * 0.2, W * 0.48)
    orb.addColorStop(0, isLight ? 'rgba(14,165,233,0.22)' : 'rgba(56,189,248,0.28)')
    orb.addColorStop(1, 'rgba(56,189,248,0)')
    ctx.fillStyle = orb
    ctx.fillRect(0, 0, W, H)

    const textPrimary = isLight ? '#0f172a' : '#f8fafc'
    const textSecondary = isLight ? '#334155' : 'rgba(226,232,240,0.85)'
    const textMuted = isLight ? '#64748b' : 'rgba(148,163,184,0.85)'
    const cardBg = isLight ? 'rgba(255,255,255,0.78)' : 'rgba(15,23,42,0.45)'
    const borderCol = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.16)'
    const accent = settings.theme === 'pro' ? '#22d3ee' : isLight ? '#0284c7' : '#38bdf8'

    const pad = format === 'story' ? 86 : 64
    ctx.textBaseline = 'top'

    // Brand badge
    ctx.fillStyle = accent
    ctx.font = `700 ${format === 'story' ? 38 : 26}px "Space Grotesk", Inter, sans-serif`
    ctx.fillText('ATMOSFER', pad, pad)
    ctx.fillStyle = textMuted
    ctx.font = `500 ${format === 'story' ? 28 : 20}px Inter, sans-serif`
    ctx.fillText(new Date().toLocaleDateString(settings.language === 'tr' ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }), pad, pad + (format === 'story' ? 50 : 34))

    // City & Main Temp
    const heroY = format === 'story' ? 280 : 165
    ctx.fillStyle = textPrimary
    ctx.font = `700 ${format === 'story' ? 84 : 58}px "Space Grotesk", Inter, sans-serif`
    ctx.fillText(city.name, pad, heroY)

    ctx.fillStyle = textMuted
    ctx.font = `500 ${format === 'story' ? 36 : 24}px Inter, sans-serif`
    ctx.fillText(city.country, pad, heroY + (format === 'story' ? 98 : 66))

    const tempStr = formatTemp(c.temperature_2m, settings.tempUnit)
    ctx.fillStyle = textPrimary
    ctx.font = `700 ${format === 'story' ? 240 : 148}px "JetBrains Mono", monospace`
    ctx.fillText(tempStr, pad, heroY + (format === 'story' ? 185 : 108))

    ctx.fillStyle = textSecondary
    ctx.font = `600 ${format === 'story' ? 54 : 32}px Inter, sans-serif`
    ctx.fillText(getWmoLabel(c.weather_code, settings.language), pad, heroY + (format === 'story' ? 445 : 275))

    ctx.fillStyle = textMuted
    ctx.font = `500 ${format === 'story' ? 38 : 22}px "JetBrains Mono", monospace`
    ctx.fillText(
      `H: ${formatTemp(d.temperature_2m_max[0], settings.tempUnit)}   L: ${formatTemp(d.temperature_2m_min[0], settings.tempUnit)}   Feels: ${formatTemp(c.apparent_temperature, settings.tempUnit)}`,
      pad,
      heroY + (format === 'story' ? 525 : 325),
    )

    // 24h Sparkline inside frosted box
    const temps = h.temperature_2m.slice(idx, idx + 24).map((v) => v ?? c.temperature_2m)
    const minT = Math.min(...temps)
    const maxT = Math.max(...temps)
    const span = Math.max(1, maxT - minT)

    const chartX = format === 'story' ? pad : 640
    const chartY = format === 'story' ? 960 : 110
    const chartW = format === 'story' ? W - pad * 2 : 495
    const chartH = format === 'story' ? 280 : 210

    ctx.fillStyle = cardBg
    ctx.strokeStyle = borderCol
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(chartX, chartY, chartW, chartH, 28)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = textMuted
    ctx.font = `600 ${format === 'story' ? 26 : 18}px Inter, sans-serif`
    ctx.fillText('24H TREND', chartX + 28, chartY + 24)

    ctx.beginPath()
    temps.forEach((t, i) => {
      const x = chartX + 32 + (i / Math.max(1, temps.length - 1)) * (chartW - 64)
      const y = chartY + chartH - 42 - ((t - minT) / span) * (chartH - 115)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.strokeStyle = accent
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()

    // KPI tiles
    const aqi = airQuality?.current?.european_aqi ?? null
    const aqiMeta = getAqiMeta(aqi, settings.language)
    const kpis = [
      { label: 'AQI', val: aqi != null ? `${Math.round(aqi)} ${aqiMeta.label}` : '--' },
      { label: 'WIND', val: formatWind(c.wind_speed_10m, settings.windUnit) },
      { label: 'HUMIDITY', val: `%${c.relative_humidity_2m}` },
      { label: 'SUN', val: `${formatTimeFromIso(d.sunrise[0], settings.timeFormat)} – ${formatTimeFromIso(d.sunset[0], settings.timeFormat)}` },
    ]

    const gridX = format === 'story' ? pad : 640
    const gridY = format === 'story' ? 1310 : 350
    const gridW = format === 'story' ? W - pad * 2 : 495
    const cols = 2
    const gap = 22
    const tileW = (gridW - gap) / cols
    const tileH = format === 'story' ? 165 : 98

    kpis.forEach((k, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const tx = gridX + col * (tileW + gap)
      const ty = gridY + row * (tileH + gap)
      ctx.fillStyle = cardBg
      ctx.strokeStyle = borderCol
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(tx, ty, tileW, tileH, 24)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = textMuted
      ctx.font = `600 ${format === 'story' ? 24 : 16}px Inter, sans-serif`
      ctx.fillText(k.label, tx + 26, ty + (format === 'story' ? 28 : 18))

      ctx.fillStyle = textPrimary
      ctx.font = `700 ${format === 'story' ? 40 : 24}px "JetBrains Mono", monospace`
      ctx.fillText(k.val, tx + 26, ty + (format === 'story' ? 76 : 48))
    })

    // Footer
    ctx.fillStyle = textMuted
    ctx.font = `500 ${format === 'story' ? 26 : 18}px Inter, sans-serif`
    ctx.fillText('Open-Meteo · Copernicus · RainViewer', pad, H - (format === 'story' ? 110 : 52))
  }, [open, format, city, bundle, settings])

  const downloadPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const slug = city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const link = document.createElement('a')
    link.download = `atmosfera-${slug}-${format}.png`
    link.href = canvas.toDataURL('image/png')
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const copyPng = async () => {
    const canvas = canvasRef.current
    if (!canvas || !('ClipboardItem' in window)) return
    canvas.toBlob(async (blob) => {
      if (!blob) return
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
      } catch {
        // Clipboard permission denied
      }
    }, 'image/png')
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shareable Weather Card"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="app-card-strong w-full max-w-3xl p-5 flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Paylaşılabilir Hava Durumu Kartı',
                en: 'Shareable Weather Poster',
                de: 'Teilbare Wetterkarte',
                fr: 'Carte météo partageable',
                es: 'Tarjeta del clima para compartir',
                ar: 'بطاقة طقس للمشاركة',
              })}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:opacity-75 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-full gap-1" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <button
              type="button"
              onClick={() => setFormat('story')}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{
                background: format === 'story' ? 'var(--accent)' : 'transparent',
                color: format === 'story' ? 'var(--btn-text)' : 'var(--text-secondary)',
              }}
            >
              Story (1080×1920)
            </button>
            <button
              type="button"
              onClick={() => setFormat('landscape')}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{
                background: format === 'landscape' ? 'var(--accent)' : 'transparent',
                color: format === 'landscape' ? 'var(--btn-text)' : 'var(--text-secondary)',
              }}
            >
              Post / OG (1200×630)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void copyPng()}
              className="app-pill inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? t6(settings.language, { tr: 'Kopyalandı', en: 'Copied', de: 'Kopiert', fr: 'Copié', es: 'Copiado', ar: 'تم النسخ' }) : t6(settings.language, { tr: 'Panoya Kopyala', en: 'Copy Image', de: 'Kopieren', fr: 'Copier', es: 'Copiar', ar: 'نسخ الصورة' })}
            </button>
            <button
              type="button"
              onClick={downloadPng}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center rounded-2xl p-3" style={{ background: 'var(--surface-subtle)' }}>
          <canvas
            ref={canvasRef}
            className="rounded-xl shadow-2xl max-w-full"
            style={{
              maxHeight: format === 'story' ? '520px' : '380px',
              width: 'auto',
              height: 'auto',
            }}
          />
        </div>
      </div>
    </div>
  )
}
