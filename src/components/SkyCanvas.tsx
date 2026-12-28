import { useEffect, useRef } from 'react'
import type { ThemeStyle } from '../types/weather'
import { getWmoMeta } from '../utils/wmo'

interface SkyCanvasProps {
  weatherCode: number
  isDay: boolean
  windSpeedKmh: number
  theme: ThemeStyle
  particlesEnabled: boolean
  reducedMotion: boolean
  sunriseIso?: string | null
  sunsetIso?: string | null
  currentIso?: string | null
}

function isGoldenHour(
  sunriseIso?: string | null,
  sunsetIso?: string | null,
  currentIso?: string | null,
): boolean {
  const toMin = (iso?: string | null) => {
    const m = iso?.match(/T(\d{2}):(\d{2})/)
    return m ? Number(m[1]) * 60 + Number(m[2]) : null
  }
  const sr = toMin(sunriseIso)
  const ss = toMin(sunsetIso)
  const now = toMin(currentIso)
  if (now == null) return false
  if (sr != null && Math.abs(now - sr) <= 45) return true
  if (ss != null && Math.abs(now - ss) <= 45) return true
  return false
}

function getSkyGradient(mood: string, isDay: boolean, golden: boolean): [string, string, string] {
  if (golden && mood !== 'thunder') {
    return ['#1e2952', '#7c3f58', '#d97742']
  }
  if (!isDay) {
    if (mood === 'thunder') return ['#050711', '#0f172a', '#1e1b4b']
    if (mood === 'rain') return ['#060d1c', '#101f36', '#1e293b']
    if (mood === 'snow') return ['#0f172a', '#1e293b', '#334155']
    if (mood === 'fog' || mood === 'overcast') return ['#0f172a', '#1b263b', '#2b3a4a']
    return ['#040814', '#0b1933', '#162d57']
  }

  switch (mood) {
    case 'clear':
      return ['#0c4a8a', '#1d6fb8', '#3896d4']
    case 'partly-cloudy':
      return ['#134e84', '#266da5', '#4b8ec2']
    case 'overcast':
      return ['#243447', '#3b4e63', '#5a6f82']
    case 'fog':
      return ['#2f3e4e', '#475569', '#64748b']
    case 'rain':
      return ['#16263b', '#243b55', '#3c5470']
    case 'snow':
      return ['#2c4257', '#4b6584', '#7189a3']
    case 'thunder':
      return ['#0f172a', '#1e293b', '#312e81']
    default:
      return ['#134e84', '#266da5', '#4b8ec2']
  }
}

export function SkyCanvas({
  weatherCode,
  isDay,
  windSpeedKmh,
  theme,
  particlesEnabled,
  reducedMotion,
  sunriseIso,
  sunsetIso,
  currentIso,
}: SkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const meta = getWmoMeta(weatherCode)
  const golden = isGoldenHour(sunriseIso, sunsetIso, currentIso)
  const [c0, c1, c2] = getSkyGradient(meta.mood, isDay, golden)

  useEffect(() => {
    if (theme !== 'dynamic' || !particlesEnabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const onResize = () => {
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    const windFactor = Math.min(2.5, windSpeedKmh / 20)

    const stars = Array.from({ length: 95 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.72,
      r: Math.random() * 1.4 + 0.35,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025,
    }))

    const clouds = Array.from({ length: meta.mood === 'overcast' || meta.mood === 'rain' ? 7 : 4 }, (_, i) => ({
      x: (i / 4) * width + Math.random() * 200,
      y: 60 + Math.random() * (height * 0.38),
      rx: 130 + Math.random() * 160,
      ry: 42 + Math.random() * 48,
      speed: 0.12 + Math.random() * 0.22 + windFactor * 0.12,
      alpha: meta.mood === 'overcast' ? 0.16 : 0.11,
    }))

    const rainCount = meta.mood === 'thunder' ? 140 : meta.mood === 'rain' ? 105 : 0
    const raindrops = Array.from({ length: rainCount }, () => ({
      x: Math.random() * (width + 200) - 100,
      y: Math.random() * height,
      len: 12 + Math.random() * 18,
      speed: 9 + Math.random() * 9,
      alpha: 0.18 + Math.random() * 0.34,
    }))

    const snowCount = meta.mood === 'snow' ? 85 : 0
    const snowflakes = Array.from({ length: snowCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 3.2,
      speedY: 0.7 + Math.random() * 1.5,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.55,
    }))

    let flashAlpha = 0
    let rafId = 0

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height)

      // Ambient celestial glow
      if (isDay && (meta.mood === 'clear' || meta.mood === 'partly-cloudy')) {
        const sunGrad = ctx.createRadialGradient(width * 0.78, height * 0.18, 8, width * 0.78, height * 0.18, 280)
        sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.42)')
        sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.14)')
        sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)')
        ctx.fillStyle = sunGrad
        ctx.fillRect(0, 0, width, height)
      }

      // Stars at night
      if (!isDay && (meta.mood === 'clear' || meta.mood === 'partly-cloudy')) {
        for (const s of stars) {
          if (!reducedMotion) s.twinkle += s.speed
          const op = 0.25 + ((Math.sin(s.twinkle) + 1) / 2) * 0.65
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(241, 245, 249, ${op})`
          ctx.fill()
        }
      }

      // Soft drifting atmospheric clouds
      if (meta.mood !== 'clear') {
        for (const cl of clouds) {
          if (!reducedMotion) {
            cl.x += cl.speed
            if (cl.x - cl.rx > width) cl.x = -cl.rx
          }
          const g = ctx.createRadialGradient(cl.x, cl.y, cl.rx * 0.12, cl.x, cl.y, cl.rx)
          const tint = isDay ? `rgba(241, 245, 249, ${cl.alpha})` : `rgba(148, 163, 184, ${cl.alpha * 0.55})`
          g.addColorStop(0, tint)
          g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.save()
          ctx.scale(1, cl.ry / cl.rx)
          ctx.beginPath()
          ctx.arc(cl.x, (cl.y * cl.rx) / cl.ry, cl.rx, 0, Math.PI * 2)
          ctx.fillStyle = g
          ctx.fill()
          ctx.restore()
        }
      }

      // Fog bands
      if (meta.mood === 'fog') {
        for (let i = 0; i < 3; i++) {
          const y = height * (0.35 + i * 0.24)
          const fg = ctx.createLinearGradient(0, y - 60, 0, y + 60)
          fg.addColorStop(0, 'rgba(226,232,240,0)')
          fg.addColorStop(0.5, isDay ? 'rgba(226,232,240,0.12)' : 'rgba(148,163,184,0.08)')
          fg.addColorStop(1, 'rgba(226,232,240,0)')
          ctx.fillStyle = fg
          ctx.fillRect(0, y - 60, width, 120)
        }
      }

      // Rain streaks
      if (raindrops.length > 0) {
        ctx.lineCap = 'round'
        for (const r of raindrops) {
          ctx.beginPath()
          ctx.moveTo(r.x, r.y)
          ctx.lineTo(r.x - windFactor * 4.2, r.y + r.len)
          ctx.strokeStyle = `rgba(186, 230, 253, ${r.alpha})`
          ctx.lineWidth = 1.2
          ctx.stroke()
          if (!reducedMotion) {
            r.y += r.speed
            r.x -= windFactor * 1.4
            if (r.y > height + 20) {
              r.y = -20
              r.x = Math.random() * (width + 200) - 50
            }
          }
        }
      }

      // Snow particles
      if (snowflakes.length > 0) {
        for (const f of snowflakes) {
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(248, 250, 252, ${f.alpha})`
          ctx.fill()
          if (!reducedMotion) {
            f.drift += 0.02
            f.y += f.speedY
            f.x += Math.sin(f.drift) * 0.65 + windFactor * 0.45
            if (f.y > height + 10) {
              f.y = -10
              f.x = Math.random() * width
            }
            if (f.x > width + 10) f.x = -10
          }
        }
      }

      // Thunderstorm occasional sheet lightning
      if (meta.mood === 'thunder' && !reducedMotion) {
        if (Math.random() < 0.0045) flashAlpha = 0.28
        if (flashAlpha > 0.005) {
          ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha})`
          ctx.fillRect(0, 0, width, height)
          flashAlpha *= 0.86
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame)
      }
    }

    drawFrame()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
    }
  }, [theme, particlesEnabled, reducedMotion, meta.mood, isDay, windSpeedKmh])

  if (theme === 'pro') {
    return <div className="fixed inset-0 -z-10 bg-[#070b12] pro-grid-bg pointer-events-none" />
  }

  if (theme === 'minimal') {
    return <div className="fixed inset-0 -z-10 minimal-bg pointer-events-none" />
  }

  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none transition-all duration-1000"
      style={{
        background: `linear-gradient(155deg, ${c0} 0%, ${c1} 52%, ${c2} 100%)`,
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, transparent 35%, rgba(2, 6, 23, 0.34) 100%)',
        }}
      />
    </div>
  )
}
