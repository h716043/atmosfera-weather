import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, RotateCcw, ShieldCheck, Zap } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AppSettings, WeatherBundle } from '../../types/weather'
import { tr } from '../../utils/i18n'
import { findCurrentHourIndex, formatDistance, formatHourLabel } from '../../utils/units'

interface StormLightningCardProps {
  bundle: WeatherBundle
  settings: AppSettings
}

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
}

export function StormLightningCard({ bundle, settings }: StormLightningCardProps) {
  const [flashStartMs, setFlashStartMs] = useState<number | null>(null)
  const [elapsedSec, setElapsedSec] = useState<number | null>(null)
  const [liveSec, setLiveSec] = useState(0)

  useEffect(() => {
    if (flashStartMs == null) return
    const id = window.setInterval(() => {
      setLiveSec((performance.now() - flashStartMs) / 1000)
    }, 100)
    return () => window.clearInterval(id)
  }, [flashStartMs])

  const startFlash = () => {
    setElapsedSec(null)
    setLiveSec(0)
    setFlashStartMs(performance.now())
  }

  const stopThunder = () => {
    if (flashStartMs == null) return
    const sec = (performance.now() - flashStartMs) / 1000
    setElapsedSec(sec)
    setFlashStartMs(null)
  }

  const applyPresetSec = (sec: number) => {
    setFlashStartMs(null)
    setLiveSec(sec)
    setElapsedSec(sec)
  }

  const shownSec = flashStartMs != null ? liveSec : elapsedSec
  const distKm = shownSec != null ? shownSec * 0.343 : null
  const safety =
    elapsedSec == null
      ? null
      : elapsedSec < 30
        ? {
            level: 'danger',
            color: '#f43f5e',
            text: tr(
              settings.language,
              '30-30 Kuralı: Yıldırım 10 km içinde! Kapalı alana girin, metal/ağaç/su kenarından uzaklaşın ve son gök gürültüsünden sonra 30 dk bekleyin.',
              '30-30 Rule: Lightning within 10 km! Seek shelter indoors and wait 30 min after the last thunder.',
            ),
          }
        : elapsedSec < 60
          ? {
              level: 'warn',
              color: '#f59e0b',
              text: tr(
                settings.language,
                'Dikkat: Fırtına yaklaşıyor olabilir. Açık alan planlarınızı ertelemeye hazır olun.',
                'Caution: Storm may be approaching. Prepare to pause outdoor activities.',
              ),
            }
          : {
              level: 'ok',
              color: '#10b981',
              text: tr(
                settings.language,
                'Uzak fırtına (>20 km). Yine de gök gürültüsü süresini izlemeye devam edin.',
                'Distant storm (>20 km). Continue monitoring thunder intervals.',
              ),
            }

  const h = bundle.forecast.hourly
  const c = bundle.forecast.current
  const stormData = useMemo(() => {
    const start = findCurrentHourIndex(h.time, c.time)
    return h.time.slice(start, start + 24).map((t, k) => {
      const i = start + k
      const code = h.weather_code[i] ?? 0
      const cape = Math.round(h.cape[i] ?? 0)
      const isThunder = code >= 95
      return {
        label: formatHourLabel(t, settings.timeFormat),
        cape,
        rainProb: h.precipitation_probability[i] ?? 0,
        isThunder,
      }
    })
  }, [h, c.time, settings.timeFormat])

  const maxCape = useMemo(() => Math.max(0, ...stormData.map((d) => d.cape)), [stormData])
  const thunderHours = useMemo(() => stormData.filter((d) => d.isThunder).length, [stormData])

  return (
    <div className="flex flex-col gap-4">
      {/* 30-30 Flash-to-Thunder Distance Estimator */}
      <div className="app-card p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Şimşek Mesafe Ölçer & 30-30 Güvenlik Kuralı', 'Lightning Distance Timer & 30-30 Rule')}
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Ses hızı (343 m/sn) kullanarak şimşek-gök gürültüsü arasından mesafe hesaplar.', 'Calculates approximate strike distance from flash-to-thunder delay (343 m/s).')}
              </p>
            </div>
          </div>
          {shownSec != null && distKm != null && (
            <div className="text-right font-mono-num">
              <div className="text-2xl font-bold" style={{ color: safety?.color ?? '#fbbf24' }}>
                ~{formatDistance(distKm * 1000, settings.distanceUnit)}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {shownSec.toFixed(1)} sn
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {flashStartMs == null ? (
            <button
              type="button"
              onClick={startFlash}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
              style={{ background: '#f59e0b', color: '#0f172a' }}
            >
              <Zap className="w-4 h-4" />
              {tr(settings.language, 'Şimşek Gördüm (Başlat)', 'Saw Flash (Start)')}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopThunder}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer animate-pulse"
              style={{ background: '#f43f5e', color: '#ffffff' }}
            >
              <Zap className="w-4 h-4" />
              {tr(settings.language, 'Gök Gürültüsü Duydum (Durdur)', 'Heard Thunder (Stop)')}
            </button>
          )}

          {(elapsedSec != null || flashStartMs != null) && (
            <button
              type="button"
              onClick={() => {
                setFlashStartMs(null)
                setElapsedSec(null)
                setLiveSec(0)
              }}
              className="app-pill inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tr(settings.language, 'Sıfırla', 'Reset')}
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1 text-[11px] ml-auto">
            <span style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Hızlı test:', 'Quick:')}</span>
            {[5, 15, 30, 60].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => applyPresetSec(s)}
                className="app-pill px-2.5 py-1 rounded-full font-mono-num cursor-pointer"
              >
                {s}s
              </button>
            ))}
          </div>
        </div>

        {safety && (
          <div
            className="p-3.5 rounded-2xl text-xs flex items-start gap-2"
            style={{ background: `${safety.color}1c`, border: `1px solid ${safety.color}55`, color: 'var(--text-primary)' }}
          >
            {safety.level === 'ok' ? (
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: safety.color }} />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: safety.color }} />
            )}
            <span>{safety.text}</span>
          </div>
        )}
      </div>

      {/* 24h CAPE & Storm Risk Chart */}
      <div className="app-card p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, '24 Saatlik CAPE & Fırtına Riski', '24-Hour CAPE & Storm Risk')}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'CAPE > 500 J/kg gök gürültülü sağanak potansiyelini artırır.', 'CAPE > 500 J/kg increases thunderstorm potential.')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono-num">
            <span className="px-2.5 py-1 rounded-full" style={{ background: 'rgba(249,115,22,0.16)', color: '#fb923c' }}>
              Max CAPE: {maxCape} J/kg
            </span>
            <span className="px-2.5 py-1 rounded-full" style={{ background: thunderHours > 0 ? 'rgba(244,63,94,0.18)' : 'rgba(16,185,129,0.16)', color: thunderHours > 0 ? '#fb7185' : '#34d399' }}>
              {tr(settings.language, `Fırtına: ${thunderHours} sa`, `Storm: ${thunderHours} h`)}
            </span>
          </div>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stormData}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={18} />
              <YAxis width={42} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="cape" name="CAPE (J/kg)" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
