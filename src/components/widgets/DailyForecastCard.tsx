import { useState } from 'react'
import { ChevronDown, Droplets, Sun, Sunrise, Sunset, Wind } from 'lucide-react'
import type { AppSettings, DailyWeather } from '../../types/weather'
import { tr } from '../../utils/i18n'
import {
  formatDayName,
  formatDurationSeconds,
  formatPrecip,
  formatShortDate,
  formatTemp,
  formatTimeFromIso,
  formatWind,
  getTempColor,
  getWindDirectionLabel,
} from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { WeatherIcon } from '../WeatherIcon'

interface DailyForecastCardProps {
  daily: DailyWeather
  settings: AppSettings
}

export function DailyForecastCard({ daily, settings }: DailyForecastCardProps) {
  const [expanded, setExpanded] = useState<number | null>(0)

  const allMins = daily.temperature_2m_min.filter((v): v is number => v != null)
  const allMaxs = daily.temperature_2m_max.filter((v): v is number => v != null)
  const globalMin = Math.min(...allMins)
  const globalMax = Math.max(...allMaxs)
  const range = Math.max(1, globalMax - globalMin)

  return (
    <div className="app-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, '14 Günlük Detaylı Tahmin', '14-Day Extended Forecast')}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {tr(settings.language, 'Günlük ayrıntıları görmek için satıra tıklayın', 'Click any day to inspect full details')}
          </p>
        </div>
        <span className="app-pill px-2.5 py-1 rounded-full text-[11px] font-mono-num">
          {formatTemp(globalMin, settings.tempUnit)} / {formatTemp(globalMax, settings.tempUnit)}
        </span>
      </div>

      <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border-color)' }}>
        {daily.time.map((dateStr, i) => {
          const minT = daily.temperature_2m_min[i] ?? 0
          const maxT = daily.temperature_2m_max[i] ?? 0
          const leftPct = ((minT - globalMin) / range) * 100
          const widthPct = Math.max(6, ((maxT - minT) / range) * 100)
          const prob = daily.precipitation_probability_max[i] ?? 0
          const isOpen = expanded === i

          return (
            <div key={dateStr} style={{ borderColor: 'var(--border-color)' }}>
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : i)}
                className="w-full grid grid-cols-[78px_42px_46px_1fr_20px] sm:grid-cols-[105px_46px_54px_1fr_68px_22px] items-center gap-2 py-2.5 px-2 rounded-xl text-left transition-colors cursor-pointer"
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatDayName(dateStr, settings.language, i)}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatShortDate(dateStr, settings.language)}
                  </div>
                </div>

                <div className="flex justify-center">
                  <WeatherIcon code={daily.weather_code[i]} isDay size={30} animated={false} />
                </div>

                <div className="flex items-center gap-1 text-xs font-mono-num" style={{ color: prob >= 25 ? '#38bdf8' : 'var(--text-muted)' }}>
                  <Droplets className="w-3 h-3 shrink-0" />
                  <span>{prob}%</span>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num text-xs w-8 text-right shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {formatTemp(minT, settings.tempUnit)}
                  </span>
                  <div className="relative h-2 flex-1 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                    <div
                      className="absolute top-0 bottom-0 rounded-full"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        background: `linear-gradient(90deg, ${getTempColor(minT)}, ${getTempColor(maxT)})`,
                      }}
                    />
                  </div>
                  <span className="font-mono-num text-xs font-semibold w-8 shrink-0" style={{ color: 'var(--text-primary)' }}>
                    {formatTemp(maxT, settings.tempUnit)}
                  </span>
                </div>

                <div className="hidden sm:flex items-center justify-end gap-1 text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  <Wind className="w-3 h-3" />
                  {formatWind(daily.wind_speed_10m_max[i], settings.windUnit).split(' ')[0]}
                </div>

                <ChevronDown
                  className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  style={{ color: 'var(--text-muted)' }}
                />
              </button>

              {isOpen && (
                <div
                  className="mb-2.5 mx-1 p-3.5 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
                  style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
                >
                  <div className="col-span-2 sm:col-span-4 flex flex-wrap items-center justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                      {getWmoLabel(daily.weather_code[i], settings.language)}
                    </span>
                    <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                      {tr(settings.language, 'Hissedilen', 'Feels')}: {formatTemp(daily.apparent_temperature_min[i], settings.tempUnit)} / {formatTemp(daily.apparent_temperature_max[i], settings.tempUnit)}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                      <Droplets className="w-3.5 h-3.5 text-sky-400" />
                      {tr(settings.language, 'Toplam Yağış', 'Total Precip')}
                    </div>
                    <div className="font-mono-num font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                      {formatPrecip(daily.precipitation_sum[i], settings.precipUnit)} ({daily.precipitation_hours[i] ?? 0} {tr(settings.language, 'sa', 'h')})
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                      <Wind className="w-3.5 h-3.5 text-cyan-400" />
                      {tr(settings.language, 'Rüzgâr / Hamle', 'Wind / Gust')}
                    </div>
                    <div className="font-mono-num font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                      {formatWind(daily.wind_speed_10m_max[i], settings.windUnit)} / {formatWind(daily.wind_gusts_10m_max[i], settings.windUnit)} ({getWindDirectionLabel(daily.wind_direction_10m_dominant[i], settings.language)})
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      {tr(settings.language, 'UV / Gün Işığı', 'UV / Daylight')}
                    </div>
                    <div className="font-mono-num font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                      UV {(daily.uv_index_max[i] ?? 0).toFixed(1)} · {formatDurationSeconds(daily.daylight_duration[i], settings.language)}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                      <span className="flex items-center gap-0.5"><Sunrise className="w-3.5 h-3.5 text-orange-400" /> {formatTimeFromIso(daily.sunrise[i], settings.timeFormat)}</span>
                      <span className="flex items-center gap-0.5"><Sunset className="w-3.5 h-3.5 text-amber-500" /> {formatTimeFromIso(daily.sunset[i], settings.timeFormat)}</span>
                    </div>
                    <div className="font-mono-num text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                      ET₀: {(daily.et0_fao_evapotranspiration[i] ?? 0).toFixed(2)} mm
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
