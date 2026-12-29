import { useEffect, useMemo, useState } from 'react'
import { Anchor, ArrowUpFromLine, Loader2, Plane, Sprout, Waves, Zap } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { COASTAL_PRESETS, fetchMarine, fetchSoundingProfile } from '../../services/weatherApi'
import type { AppSettings, CityLocation, MarineResponse, SoundingLevel, WeatherBundle } from '../../types/weather'
import { tr } from '../../utils/i18n'
import {
  computeGdd,
  estimateCloudBaseMeters,
  generateMetarString,
} from '../../utils/recommendations'
import {
  convertTemp,
  convertWind,
  findCurrentHourIndex,
  formatDistance,
  formatHourLabel,
  formatPressure,
  formatTemp,
  formatWind,
  getBeaufort,
  getWindDirectionLabel,
  windUnitLabel,
} from '../../utils/units'
import { InfoTip } from '../widgets/InfoTip'
import { StormLightningCard } from '../widgets/StormLightningCard'

interface SpecialistViewProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

type SpecialistTab = 'marine' | 'agri' | 'aviation' | 'sounding' | 'storm'

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
}

export function SpecialistView({ city, bundle, settings }: SpecialistViewProps) {
  const [tab, setTab] = useState<SpecialistTab>('marine')
  const [coastalSelection, setCoastalSelection] = useState<{ cityId: string; station: CityLocation; data: MarineResponse | null } | null>(null)
  const [marineLoading, setMarineLoading] = useState(false)
  const [sounding, setSounding] = useState<SoundingLevel[]>([])
  const [soundingLoading, setSoundingLoading] = useState(false)

  useEffect(() => {
    if (tab !== 'sounding') return
    let alive = true
    const timer = window.setTimeout(() => { if (alive) setSoundingLoading(true) }, 0)
    fetchSoundingProfile(city.latitude, city.longitude)
      .then((res) => { if (alive) setSounding(res) })
      .catch(() => { if (alive) setSounding([]) })
      .finally(() => { if (alive) setSoundingLoading(false) })
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [tab, city.latitude, city.longitude])

  const { forecast } = bundle
  const h = forecast.hourly
  const d = forecast.daily
  const c = forecast.current
  const idx = findCurrentHourIndex(h.time, c.time)

  const coastalOverride = coastalSelection?.cityId === city.id ? coastalSelection.station : null
  const activeMarine = coastalOverride ? coastalSelection?.data ?? null : bundle.marine
  const hasWaveData = activeMarine?.current?.wave_height != null

  const loadCoastal = async (preset: CityLocation) => {
    setMarineLoading(true)
    try {
      const m = await fetchMarine(preset.latitude, preset.longitude)
      setCoastalSelection({ cityId: city.id, station: preset, data: m })
    } finally {
      setMarineLoading(false)
    }
  }

  const marineChart = useMemo(() => {
    const mh = activeMarine?.hourly
    if (!mh) return []
    const s = Math.max(0, mh.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13)))
    return mh.time.slice(s, s + 72).map((t, k) => ({
      label: formatHourLabel(t, settings.timeFormat),
      wave: mh.wave_height[s + k] ?? 0,
      windWave: mh.wind_wave_height[s + k] ?? 0,
      swell: mh.swell_wave_height[s + k] ?? 0,
      sst: mh.sea_surface_temperature[s + k] ?? null,
    }))
  }, [activeMarine, c.time, settings.timeFormat])

  const soilChart = useMemo(
    () =>
      h.time.slice(idx, idx + 48).map((t, k) => ({
        label: formatHourLabel(t, settings.timeFormat),
        t0: Number(convertTemp(h.soil_temperature_0cm[idx + k], settings.tempUnit).toFixed(1)),
        t6: Number(convertTemp(h.soil_temperature_6cm[idx + k], settings.tempUnit).toFixed(1)),
        t18: Number(convertTemp(h.soil_temperature_18cm[idx + k], settings.tempUnit).toFixed(1)),
        m0: Number(((h.soil_moisture_0_to_1cm[idx + k] ?? 0) * 100).toFixed(1)),
        m3: Number(((h.soil_moisture_3_to_9cm[idx + k] ?? 0) * 100).toFixed(1)),
        m9: Number(((h.soil_moisture_9_to_27cm[idx + k] ?? 0) * 100).toFixed(1)),
      })),
    [h, idx, settings.timeFormat, settings.tempUnit],
  )

  const aviationChart = useMemo(
    () =>
      h.time.slice(idx, idx + 36).map((t, k) => ({
        label: formatHourLabel(t, settings.timeFormat),
        w10: Number(convertWind(h.wind_speed_10m[idx + k], settings.windUnit).toFixed(1)),
        w80: Number(convertWind(h.wind_speed_80m[idx + k], settings.windUnit).toFixed(1)),
        w120: Number(convertWind(h.wind_speed_120m[idx + k], settings.windUnit).toFixed(1)),
        cape: Math.round(h.cape[idx + k] ?? 0),
        freezing: Math.round(h.freezing_level_height[idx + k] ?? 0),
      })),
    [h, idx, settings.timeFormat, settings.windUnit],
  )

  const beaufort = getBeaufort(c.wind_speed_10m)
  const dewPoint = h.dew_point_2m[idx] ?? c.temperature_2m - 4
  const cloudBase = estimateCloudBaseMeters(c.temperature_2m, dewPoint)
  const freezingLevel = h.freezing_level_height[idx] ?? null
  const capeNow = h.cape[idx] ?? 0
  const vpdNow = h.vapour_pressure_deficit[idx] ?? 0
  const et0Today = d.et0_fao_evapotranspiration[0] ?? 0
  const gddToday = computeGdd(d.temperature_2m_max[0] ?? 0, d.temperature_2m_min[0] ?? 0)
  const frostRisk = (d.temperature_2m_min[0] ?? 10) <= 2
  const metar = generateMetarString(forecast, city.name)

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Sub-navigation */}
      <div className="app-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Uzman Meteoroloji Modülleri', 'Specialist Meteorology Modules')}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {city.name} · {tr(settings.language, 'Denizcilik, tarım/toprak ve havacılık telemetrisi', 'Marine, agriculture/soil & aviation telemetry')}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-full" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
          {([
            { id: 'marine', tr: 'Deniz & Rüzgâr', en: 'Marine', Icon: Anchor },
            { id: 'agri', tr: 'Tarım & Toprak', en: 'Agriculture', Icon: Sprout },
            { id: 'aviation', tr: 'Havacılık', en: 'Aviation', Icon: Plane },
            { id: 'sounding', tr: 'Radyosonde', en: 'Sounding', Icon: ArrowUpFromLine },
            { id: 'storm', tr: 'Fırtına', en: 'Storm', Icon: Zap },
          ] as const).map(({ id, tr: tTr, en: tEn, Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
                style={{
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {tr(settings.language, tTr, tEn)}
              </button>
            )
          })}
        </div>
      </div>

      {/* MARINE */}
      {tab === 'marine' && (
        <div className="flex flex-col gap-4">
          <div className="app-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <Waves className="w-4 h-4 text-cyan-400" />
              <span>
                {coastalOverride
                  ? `${tr(settings.language, 'Seçili kıyı noktası', 'Selected coastal station')}: ${coastalOverride.name}`
                  : hasWaveData
                    ? `${tr(settings.language, 'Aktif kıyı verisi', 'Live marine station')}: ${city.name}`
                    : tr(settings.language, 'İç kesim konumundasınız — hızlı kıyı noktası seçin:', 'Inland location — select a quick coastal station:')}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COASTAL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => loadCoastal(p)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-all"
                  style={{
                    background: coastalOverride?.id === p.id ? 'var(--accent)' : 'var(--surface-subtle)',
                    color: coastalOverride?.id === p.id ? 'var(--btn-text)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {marineLoading ? (
            <div className="app-card p-14 flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} />
              {tr(settings.language, 'Deniz verileri yükleniyor...', 'Loading marine data...')}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="app-card p-4">
                  <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Dalga Yüksekliği', 'Wave Height')}</div>
                  <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
                    {activeMarine?.current?.wave_height != null ? `${activeMarine.current.wave_height.toFixed(2)} m` : '--'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {tr(settings.language, 'Yön', 'Dir')}: {getWindDirectionLabel(activeMarine?.current?.wave_direction, settings.language)}
                  </div>
                </div>

                <div className="app-card p-4">
                  <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Deniz Suyu Sıc.', 'Sea Surface Temp')}</div>
                  <div className="font-mono-num font-bold text-2xl mt-1 text-cyan-400">
                    {formatTemp(activeMarine?.current?.sea_surface_temperature, settings.tempUnit, 1)}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>SST</div>
                </div>

                <div className="app-card p-4">
                  <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Ölü Dalga (Swell)', 'Swell Height')}</div>
                  <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
                    {activeMarine?.current?.swell_wave_height != null ? `${activeMarine.current.swell_wave_height.toFixed(2)} m` : '--'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {tr(settings.language, 'Periyot', 'Period')}: {activeMarine?.current?.wave_period != null ? `${activeMarine.current.wave_period.toFixed(1)} s` : '--'}
                  </div>
                </div>

                <div className="app-card p-4">
                  <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Rüzgâr Dalgası', 'Wind Wave')}</div>
                  <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
                    {activeMarine?.current?.wind_wave_height != null ? `${activeMarine.current.wind_wave_height.toFixed(2)} m` : '--'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatWind(c.wind_speed_10m, settings.windUnit)}
                  </div>
                </div>

                <div className="app-card p-4 col-span-2 lg:col-span-1">
                  <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                    {tr(settings.language, 'Beaufort Ölçeği', 'Beaufort Scale')}
                    <InfoTip text={tr(settings.language, 'Rüzgârın deniz ve kara üzerindeki etkisini 0 (sakin) ile 12 (kasırga) arasında ölçer.', 'Measures wind force from 0 (calm) to 12 (hurricane).')} />
                  </div>
                  <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: beaufort.color }}>
                    Bft {beaufort.scale}
                  </div>
                  <div className="text-[11px]" style={{ color: beaufort.color }}>
                    {settings.language === 'tr' ? beaufort.labelTr : beaufort.labelEn}
                  </div>
                </div>
              </div>

              <div className="app-card p-5">
                <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                  {tr(settings.language, '72 Saatlik Dalga, Ölü Dalga & Rüzgâr Dalgası (m)', '72-Hour Wave, Swell & Wind Wave (m)')}
                </h3>
                {hasWaveData ? (
                  <div className="h-[310px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={marineChart}>
                        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                        <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="m" />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Area type="monotone" dataKey="wave" name={tr(settings.language, 'Toplam Dalga', 'Wave')} stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.25} />
                        <Area type="monotone" dataKey="swell" name={tr(settings.language, 'Ölü Dalga (Swell)', 'Swell')} stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.18} />
                        <Line type="monotone" dataKey="windWave" name={tr(settings.language, 'Rüzgâr Dalgası', 'Wind Wave')} stroke="#34d399" dot={false} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    {tr(settings.language, 'Bu kara noktası için dalga verisi yok. Yukarıdaki kıyı istasyonlarından birini seçin.', 'No wave data for this inland coordinate. Pick a coastal preset above.')}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* AGRICULTURE */}
      {tab === 'agri' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="app-card p-4">
              <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                ET₀ {tr(settings.language, 'Buharlaşma', 'Evapotranspiration')}
                <InfoTip text={tr(settings.language, 'Bir günde toprak ve bitkiden atmosfere buharlaşan referans su miktarıdır (mm). Yüksek değer sulama ihtiyacını artırır.', 'Reference daily water evaporation from soil and plants (mm). Higher values mean greater irrigation need.')} />
              </div>
              <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {et0Today.toFixed(2)} mm
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {et0Today > 4
                  ? tr(settings.language, 'Yüksek su ihtiyacı', 'High irrigation demand')
                  : tr(settings.language, 'Düşük/orta sulama ihtiyacı', 'Low/moderate demand')}
              </div>
            </div>

            <div className="app-card p-4">
              <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                VPD ({tr(settings.language, 'Buhar Basıncı Açığı', 'Vapor Deficit')})
                <InfoTip text={tr(settings.language, 'Havanın ne kadar nem çekebileceğini ölçer. Bitkiler için ideal büyüme aralığı 0.4–1.2 kPa’dır.', 'Measures air drying power. Optimal plant growth range is 0.4–1.2 kPa.')} />
              </div>
              <div className="font-mono-num font-bold text-2xl mt-1 text-emerald-400">
                {vpdNow.toFixed(2)} kPa
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {vpdNow >= 0.4 && vpdNow <= 1.2
                  ? tr(settings.language, 'İdeal büyüme aralığı', 'Optimal growth range')
                  : tr(settings.language, 'Bitki stres takibi önerilir', 'Monitor plant stress')}
              </div>
            </div>

            <div className="app-card p-4">
              <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                GDD ({tr(settings.language, 'Büyüme Derece Gün', 'Growing Degree Day')})
                <InfoTip text={tr(settings.language, '10°C üzerindeki biriken ısı enerjisini gösterir; tarımda ekin gelişim hızını takip etmek için kullanılır.', 'Accumulated heat units above 10°C used to track crop growth stages.')} />
              </div>
              <div className="font-mono-num font-bold text-2xl mt-1 text-amber-400">
                {gddToday.toFixed(1)}
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Baz 10°C bugün', 'Base 10°C today')}</div>
            </div>

            <div className="app-card p-4">
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Don Riski', 'Frost Risk')}</div>
              <div
                className="font-display font-bold text-xl mt-1"
                style={{ color: frostRisk ? '#f87171' : '#10b981' }}
              >
                {frostRisk ? tr(settings.language, 'Yüksek Risk!', 'High Risk!') : tr(settings.language, 'Güvenli', 'Safe')}
              </div>
              <div className="text-[11px] mt-0.5 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Gece en düşük', 'Overnight min')}: {formatTemp(d.temperature_2m_min[0], settings.tempUnit)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `Toprak Sıcaklığı (0 / 6 / 18 cm · °${settings.tempUnit})`, `Soil Temperature (0 / 6 / 18 cm · °${settings.tempUnit})`)}
              </h3>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={soilChart}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="t0" name={tr(settings.language, 'Yüzey 0cm', '0cm Surface')} stroke="#fb923c" dot={false} strokeWidth={2.2} />
                    <Line type="monotone" dataKey="t6" name="6cm" stroke="#facc15" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="t18" name="18cm" stroke="#34d399" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Toprak Nemi (%) — Derinlik Katmanları', 'Soil Moisture (%) — Depth Layers')}
              </h3>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={soilChart}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area type="monotone" dataKey="m0" name="0–1cm" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.22} />
                    <Area type="monotone" dataKey="m3" name="3–9cm" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="m9" name="9–27cm" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AVIATION */}
      {tab === 'aviation' && (
        <div className="flex flex-col gap-4">
          {/* Simulated METAR Briefing */}
          <div className="app-card p-5" style={{ borderLeft: '4px solid var(--accent)' }}>
            <div className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Otomatik METAR Özet Brifingi (Simüle)', 'Auto METAR Summary Briefing (Estimated)')}
            </div>
            <div className="font-mono-num text-sm sm:text-base font-bold mt-2 break-all" style={{ color: 'var(--accent)' }}>
              {metar}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="app-card p-4">
              <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Bulut Tabanı (LCL)', 'Cloud Base (LCL)')}
                <InfoTip text={tr(settings.language, 'Sıcaklık ve çiy noktasından hesaplanan yaklaşık bulut oluşum yüksekliği (Lifted Condensation Level).', 'Estimated height where rising air cools to condensation and forms cloud bases.')} />
              </div>
              <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {cloudBase} m
              </div>
              <div className="text-[11px] mt-0.5 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                ~{Math.round(cloudBase * 3.28084)} ft AGL
              </div>
            </div>

            <div className="app-card p-4">
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{tr(settings.language, 'Donma Seviyesi (0°C)', 'Freezing Level (0°C)')}</div>
              <div className="font-mono-num font-bold text-2xl mt-1 text-sky-400">
                {freezingLevel != null ? `${Math.round(freezingLevel)} m` : '--'}
              </div>
              <div className="text-[11px] mt-0.5 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                {freezingLevel != null ? `~${Math.round(freezingLevel * 3.28084)} ft MSL` : '--'}
              </div>
            </div>

            <div className="app-card p-4">
              <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                CAPE ({tr(settings.language, 'Kararsızlık', 'Instability')})
                <InfoTip text={tr(settings.language, 'Atmosferdeki yükselici konvektif enerji (J/kg). 800+ J/kg gök gürültülü fırtına ve türbülans riskini işaret eder.', 'Convective Available Potential Energy (J/kg). Values above 800 indicate thunderstorm risk.')} />
              </div>
              <div className="font-mono-num font-bold text-2xl mt-1" style={{ color: capeNow > 800 ? '#f87171' : capeNow > 300 ? '#fbbf24' : '#34d399' }}>
                {Math.round(capeNow)} J/kg
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {capeNow > 800 ? tr(settings.language, 'Konvektif fırtına riski', 'Convective risk') : tr(settings.language, 'Düşük konveksiyon', 'Low convection')}
              </div>
            </div>

            <div className="app-card p-4">
              <div className="flex items-center gap-1 text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                QNH / {tr(settings.language, 'Görüş', 'Visibility')}
                <InfoTip text={tr(settings.language, 'Uçak altimetresini deniz seviyesine göre kalibre etmek için kullanılan basınç değeridir (hPa).', 'Sea-level adjusted pressure (hPa) used to calibrate aircraft altimeters.')} />
              </div>
              <div className="font-mono-num font-bold text-xl mt-1" style={{ color: 'var(--text-primary)' }}>
                {formatPressure(c.pressure_msl, settings.pressureUnit)}
              </div>
              <div className="text-[11px] mt-0.5 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                {formatDistance(h.visibility[idx], settings.distanceUnit)} · Çiy: {formatTemp(dewPoint, settings.tempUnit)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `Rüzgâr Kesmesi (Wind Shear): 10m / 80m / 120m (${windUnitLabel(settings.windUnit)})`, `Wind Shear Profile: 10m / 80m / 120m (${windUnitLabel(settings.windUnit)})`)}
              </h3>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={aviationChart}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="w10" name="10m" stroke="#38bdf8" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="w80" name="80m" stroke="#fbbf24" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="w120" name="120m" stroke="#f472b6" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="app-card p-5">
              <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'CAPE Konvektif Enerji & 0°C Seviyesi', 'CAPE Instability & Freezing Level')}
              </h3>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={aviationChart}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={22} />
                    <YAxis yAxisId="c" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis yAxisId="f" orientation="right" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="m" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area yAxisId="c" type="monotone" dataKey="cape" name="CAPE (J/kg)" stroke="#f97316" fill="#f97316" fillOpacity={0.22} />
                    <Line yAxisId="f" type="monotone" dataKey="freezing" name="0°C (m)" stroke="#38bdf8" dot={false} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RADIOSONDE / VERTICAL ATMOSPHERE PROFILE */}
      {tab === 'sounding' && (
        <div className="flex flex-col gap-4">
          {soundingLoading ? (
            <div className="app-card p-14 flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} />
              1000 → 300 hPa...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {sounding.map((lv) => (
                  <div key={lv.pressureHpa} className="app-card p-3.5 text-center">
                    <div className="font-mono-num text-xs font-bold" style={{ color: 'var(--accent)' }}>
                      {lv.pressureHpa} hPa
                    </div>
                    <div className="text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                      ~{lv.heightM} m
                    </div>
                    <div className="font-mono-num font-bold text-xl mt-1" style={{ color: lv.tempC <= 0 ? '#38bdf8' : '#fb923c' }}>
                      {formatTemp(lv.tempC, settings.tempUnit, 1)}
                    </div>
                    <div className="text-[10px] font-mono-num mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {formatWind(lv.windKmh, settings.windUnit)}
                      {lv.humidityPct != null ? ` · %${lv.humidityPct}` : ''}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="app-card p-5">
                  <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                    {tr(settings.language, `Dikey Sıcaklık Profili (1000 → 300 hPa · °${settings.tempUnit})`, `Vertical Temperature Profile (°${settings.tempUnit})`)}
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={sounding.map((s) => ({
                          alt: `${(s.heightM / 1000).toFixed(1)} km`,
                          temp: Number(convertTemp(s.tempC, settings.tempUnit).toFixed(1)),
                        }))}
                      >
                        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                        <XAxis dataKey="alt" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                        <YAxis width={44} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Line type="monotone" dataKey="temp" name={tr(settings.language, 'Sıcaklık', 'Temperature')} stroke="#fb923c" strokeWidth={2.6} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="app-card p-5">
                  <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
                    {tr(settings.language, `İrtifaya Göre Rüzgâr & Jet Akımı (${windUnitLabel(settings.windUnit)})`, `Wind Speed by Altitude (${windUnitLabel(settings.windUnit)})`)}
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={sounding.map((s) => ({
                          alt: `${(s.heightM / 1000).toFixed(1)} km`,
                          wind: Number(convertWind(s.windKmh, settings.windUnit).toFixed(1)),
                        }))}
                      >
                        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                        <XAxis dataKey="alt" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                        <YAxis width={46} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Area type="monotone" dataKey="wind" name={tr(settings.language, 'Rüzgâr', 'Wind')} stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.22} strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* STORM & LIGHTNING */}
      {tab === 'storm' && (
        <StormLightningCard bundle={bundle} settings={settings} />
      )}
    </div>
  )
}
