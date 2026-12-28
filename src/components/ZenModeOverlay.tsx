import { useEffect, useState } from 'react'
import { AudioLines, Volume2, VolumeX, X } from 'lucide-react'
import { useSpeechBriefing } from '../hooks/useSpeechBriefing'
import type { AppSettings, CityLocation, WeatherBundle } from '../types/weather'
import { t6 } from '../utils/i18n'
import { generateDailyBriefing } from '../utils/recommendations'
import {
  formatLocalClock,
  formatTemp,
  formatWind,
  getAqiMeta,
} from '../utils/units'
import { getWmoLabel } from '../utils/wmo'
import { SkyCanvas } from './SkyCanvas'
import { WeatherIcon } from './WeatherIcon'

interface ZenModeOverlayProps {
  open: boolean
  onClose: () => void
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
  ambientEnabled: boolean
  onToggleAmbient: () => void
}

export function ZenModeOverlay({
  open,
  onClose,
  city,
  bundle,
  settings,
  ambientEnabled,
  onToggleAmbient,
}: ZenModeOverlayProps) {
  const [clock, setClock] = useState(() =>
    formatLocalClock(bundle.forecast.timezone, settings.timeFormat, settings.language),
  )
  const speech = useSpeechBriefing(settings.language)

  useEffect(() => {
    if (!open) return
    const id = window.setInterval(() => {
      setClock(formatLocalClock(bundle.forecast.timezone, settings.timeFormat, settings.language))
    }, 1000)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('keydown', onKey)
      speech.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bundle.forecast.timezone, settings.timeFormat, settings.language, onClose])

  if (!open) return null

  const c = bundle.forecast.current
  const d = bundle.forecast.daily
  const aqi = bundle.airQuality?.current?.european_aqi ?? null
  const aqiMeta = getAqiMeta(aqi, settings.language)
  const briefing = generateDailyBriefing(city.name, bundle.forecast, bundle.airQuality, settings.language, settings.tempUnit)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zen Ambient Weather Display"
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden"
    >
      <SkyCanvas
        weatherCode={c.weather_code}
        isDay={c.is_day === 1}
        windSpeedKmh={c.wind_speed_10m}
        theme="dynamic"
        particlesEnabled={settings.particlesEnabled}
        reducedMotion={settings.reducedMotion}
      />

      <div className="fixed top-5 right-5 flex items-center gap-2 z-10">
        <button
          type="button"
          onClick={onToggleAmbient}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer bg-slate-950/45 text-white border border-white/20 backdrop-blur-md hover:bg-slate-950/65"
        >
          {ambientEnabled ? <AudioLines className="w-4 h-4 text-sky-300" /> : <VolumeX className="w-4 h-4" />}
          {ambientEnabled ? 'ON' : 'Sound'}
        </button>
        {speech.supported && (
          <button
            type="button"
            onClick={() => (speech.speaking ? speech.stop() : speech.speak(briefing))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer bg-slate-950/45 text-white border border-white/20 backdrop-blur-md hover:bg-slate-950/65"
          >
            {speech.speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {speech.speaking
              ? t6(settings.language, { tr: 'Durdur', en: 'Stop', de: 'Stopp', fr: 'Arrêt', es: 'Parar', ar: 'إيقاف' })
              : t6(settings.language, { tr: 'Sesli Özet', en: 'Read Aloud', de: 'Vorlesen', fr: 'Écouter', es: 'Escuchar', ar: 'استماع' })}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 rounded-full cursor-pointer bg-slate-950/45 text-white border border-white/20 backdrop-blur-md hover:bg-slate-950/65"
          aria-label="Exit Zen mode"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-4 text-white max-w-3xl">
        <div className="font-mono-num text-5xl sm:text-7xl font-light tracking-widest opacity-90 drop-shadow-lg">
          {clock}
        </div>
        <div className="text-lg sm:text-2xl font-display font-medium tracking-wide opacity-85">
          {city.name} · {city.country}
        </div>

        <div className="flex items-center gap-6 my-2">
          <WeatherIcon code={c.weather_code} isDay={c.is_day === 1} size={116} animated={!settings.reducedMotion} />
          <span className="font-display font-bold text-8xl sm:text-[136px] leading-none font-mono-num drop-shadow-2xl">
            {formatTemp(c.temperature_2m, settings.tempUnit)}
          </span>
        </div>

        <div className="text-xl sm:text-2xl font-medium opacity-95">
          {getWmoLabel(c.weather_code, settings.language)}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-4 px-6 py-3 rounded-full bg-slate-950/35 border border-white/15 backdrop-blur-md text-sm font-mono-num">
          <span>{formatTemp(d.temperature_2m_min[0], settings.tempUnit)} / {formatTemp(d.temperature_2m_max[0], settings.tempUnit)}</span>
          <span>·</span>
          <span>%{c.relative_humidity_2m}</span>
          <span>·</span>
          <span>{formatWind(c.wind_speed_10m, settings.windUnit)}</span>
          {aqi != null && (
            <>
              <span>·</span>
              <span style={{ color: aqiMeta.color }}>AQI {Math.round(aqi)} ({aqiMeta.label})</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
