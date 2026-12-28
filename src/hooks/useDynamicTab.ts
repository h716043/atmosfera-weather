import { useEffect } from 'react'
import type { TempUnit } from '../types/weather'
import { convertTemp, getTempColor } from '../utils/units'

export function useDynamicTab(
  cityName: string | undefined,
  tempC: number | null | undefined,
  unit: TempUnit,
  alertCount: number,
) {
  useEffect(() => {
    if (!cityName || tempC == null) {
      document.title = 'Atmosfer — Kapsamlı Hava Durumu & Meteoroloji İstasyonu'
      return
    }
    const rounded = Math.round(convertTemp(tempC, unit))
    document.title = `${rounded}° ${cityName} · Atmosfer`

    // Dynamically render temperature badge favicon
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const accent = getTempColor(tempC)
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.roundRect(0, 0, 64, 64, 16)
    ctx.fill()

    ctx.strokeStyle = accent
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(2, 2, 60, 60, 14)
    ctx.stroke()

    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const label = `${rounded}°`
    ctx.fillText(label, 33, 34)

    if (alertCount > 0) {
      ctx.fillStyle = '#f59e0b'
      ctx.beginPath()
      ctx.arc(52, 12, 8, 0, Math.PI * 2)
      ctx.fill()
    }

    const dataUrl = canvas.toDataURL('image/png')
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/png'
    link.href = dataUrl
  }, [cityName, tempC, unit, alertCount])
}
