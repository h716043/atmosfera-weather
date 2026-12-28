import { useMemo, useState } from 'react'
import { Leaf, Sun, Wind, Zap } from 'lucide-react'
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { formatDayName } from '../../utils/units'
import { ComfortHddCard } from '../widgets/ComfortHddCard'

interface EnergyViewProps {
  city: CityLocation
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

/** Simple cubic wind turbine power curve normalized by rated capacity */
function windTurbineFactor(windMs: number): number {
  const cutIn = 3
  const rated = 12
  const cutOut = 25
  if (windMs < cutIn || windMs >= cutOut) return 0
  if (windMs >= rated) return 1
  return Math.pow((windMs - cutIn) / (rated - cutIn), 3)
}

export function EnergyView({ city, bundle, settings }: EnergyViewProps) {
  const [solarKw, setSolarKw] = useState(5)
  const [efficiencyPct, setEfficiencyPct] = useState(82)
  const [turbineKw, setTurbineKw] = useState(3)
  const [tariff, setTariff] = useState(2.8) // TRY or local currency per kWh

  const { forecast } = bundle
  const h = forecast.hourly
  const d = forecast.daily

  const { dailyRows, hourlyToday, totalSolarKwh, totalWindKwh } = useMemo(() => {
    const eff = efficiencyPct / 100
    const days = Math.min(7, d.time.length)
    const rows = []
    let sumSolar = 0
    let sumWind = 0

    for (let dayIdx = 0; dayIdx < days; dayIdx++) {
      let sKwh = 0
      let wKwh = 0
      for (let hr = 0; hr < 24; hr++) {
        const i = dayIdx * 24 + hr
        const rad = h.shortwave_radiation[i] ?? 0
        const w80Ms = (h.wind_speed_80m[i] ?? h.wind_speed_10m[i] ?? 0) / 3.6
        sKwh += (rad / 1000) * solarKw * eff
        wKwh += windTurbineFactor(w80Ms) * turbineKw
      }
      sumSolar += sKwh
      sumWind += wKwh
      rows.push({
        day: formatDayName(d.time[dayIdx], settings.language, dayIdx),
        solar: Number(sKwh.toFixed(1)),
        wind: Number(wKwh.toFixed(1)),
        total: Number((sKwh + wKwh).toFixed(1)),
      })
    }

    const today = Array.from({ length: 24 }, (_, hr) => {
      const rad = h.shortwave_radiation[hr] ?? 0
      const w80Ms = (h.wind_speed_80m[hr] ?? h.wind_speed_10m[hr] ?? 0) / 3.6
      return {
        hour: `${String(hr).padStart(2, '0')}:00`,
        solar: Number(((rad / 1000) * solarKw * eff).toFixed(2)),
        wind: Number((windTurbineFactor(w80Ms) * turbineKw).toFixed(2)),
        rad: Math.round(rad),
      }
    })

    return { dailyRows: rows, hourlyToday: today, totalSolarKwh: sumSolar, totalWindKwh: sumWind }
  }, [d.time, h, solarKw, efficiencyPct, turbineKw, settings.language])

  const grandTotal = totalSolarKwh + totalWindKwh
  const co2SavedKg = grandTotal * 0.42
  const savings = grandTotal * tariff

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* Header & Inputs */}
      <div className="app-card p-6 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Güneş Enerjisi (PV) & Rüzgâr Üretim Hesaplayıcısı',
                en: 'Solar PV & Wind Energy Production Estimator',
                de: 'Solar-PV & Windkraft Ertragsrechner',
                fr: 'Estimateur Solaire PV & Éolien',
                es: 'Calculadora Solar PV y Eólica',
                ar: 'حاسبة إنتاج الطاقة الشمسية والرياح',
              })}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {city.name} · {t6(settings.language, {
                tr: 'Gerçek Open-Meteo kısa dalga ışınım (W/m²) ve 80m rüzgâr hızıyla 7 günlük kWh tahmini.',
                en: 'Uses live shortwave irradiance (W/m²) and 80m wind speed to model 7-day kWh output.',
                de: 'Basierend auf realer Einstrahlung (W/m²) und 80m-Winddaten.',
                fr: 'Basé sur le rayonnement solaire réel (W/m²) et le vent à 80m.',
                es: 'Basado en irradiación solar real (W/m²) y viento a 80m.',
                ar: 'يعتمد على الإشعاع الشمسي الحقيقي وسرعة الرياح عند 80م.',
              })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="flex justify-between font-medium mb-2">
              <span style={{ color: 'var(--text-secondary)' }}>{t6(settings.language, { tr: 'Güneş Paneli Gücü', en: 'Solar Array', de: 'Solaranlage', fr: 'Panneaux PV', es: 'Capacidad PV', ar: 'قدرة الألواح' })}</span>
              <span className="font-mono-num font-bold text-amber-400">{solarKw} kWp</span>
            </div>
            <input type="range" className="app-range w-full" min={1} max={30} step={0.5} value={solarKw} onChange={(e) => setSolarKw(Number(e.target.value))} />
          </div>

          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="flex justify-between font-medium mb-2">
              <span style={{ color: 'var(--text-secondary)' }}>{t6(settings.language, { tr: 'Sistem Verimi', en: 'System Efficiency', de: 'Wirkungsgrad', fr: 'Rendement', es: 'Eficiencia', ar: 'كفاءة النظام' })}</span>
              <span className="font-mono-num font-bold" style={{ color: 'var(--accent)' }}>%{efficiencyPct}</span>
            </div>
            <input type="range" className="app-range w-full" min={60} max={95} step={1} value={efficiencyPct} onChange={(e) => setEfficiencyPct(Number(e.target.value))} />
          </div>

          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="flex justify-between font-medium mb-2">
              <span style={{ color: 'var(--text-secondary)' }}>{t6(settings.language, { tr: 'Rüzgâr Türbini (80m)', en: 'Wind Turbine', de: 'Windturbine', fr: 'Éolienne', es: 'Turbina eólica', ar: 'توربين الرياح' })}</span>
              <span className="font-mono-num font-bold text-cyan-400">{turbineKw} kW</span>
            </div>
            <input type="range" className="app-range w-full" min={0} max={20} step={0.5} value={turbineKw} onChange={(e) => setTurbineKw(Number(e.target.value))} />
          </div>

          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="flex justify-between font-medium mb-2">
              <span style={{ color: 'var(--text-secondary)' }}>{t6(settings.language, { tr: 'Birim Elektrik Fiyatı', en: 'Tariff / kWh', de: 'Strompreis / kWh', fr: 'Tarif / kWh', es: 'Tarifa / kWh', ar: 'سعر الكيلوواط' })}</span>
              <span className="font-mono-num font-bold text-emerald-400">{tariff.toFixed(1)}</span>
            </div>
            <input type="range" className="app-range w-full" min={0.1} max={10} step={0.1} value={tariff} onChange={(e) => setTariff(Number(e.target.value))} />
          </div>
        </div>
      </div>

      {/* KPI Output */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="app-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            {t6(settings.language, { tr: '7g Güneş Üretimi', en: '7d Solar Output', de: '7T Solar', fr: '7j Solaire', es: '7d Solar', ar: 'إنتاج شمسي 7 أيام' })}
          </div>
          <div className="font-mono-num font-bold text-2xl mt-1.5 text-amber-400">{totalSolarKwh.toFixed(1)} kWh</div>
        </div>

        <div className="app-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>
            <Wind className="w-3.5 h-3.5 text-cyan-400" />
            {t6(settings.language, { tr: '7g Rüzgâr Üretimi', en: '7d Wind Output', de: '7T Wind', fr: '7j Éolien', es: '7d Eólica', ar: 'إنتاج رياح 7 أيام' })}
          </div>
          <div className="font-mono-num font-bold text-2xl mt-1.5 text-cyan-400">{totalWindKwh.toFixed(1)} kWh</div>
        </div>

        <div className="app-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>
            <Zap className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            {t6(settings.language, { tr: 'Tahmini Tasarruf', en: 'Est. Savings', de: 'Ersparnis', fr: 'Économies', es: 'Ahorro est.', ar: 'التوفير المقدر' })}
          </div>
          <div className="font-mono-num font-bold text-2xl mt-1.5" style={{ color: 'var(--text-primary)' }}>
            {savings.toFixed(0)} <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>birim</span>
          </div>
        </div>

        <div className="app-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>
            <Leaf className="w-3.5 h-3.5 text-emerald-400" />
            {t6(settings.language, { tr: 'Önlenen CO₂', en: 'CO₂ Avoided', de: 'CO₂ gespart', fr: 'CO₂ évité', es: 'CO₂ evitado', ar: 'CO₂ المتجنب' })}
          </div>
          <div className="font-mono-num font-bold text-2xl mt-1.5 text-emerald-400">{co2SavedKg.toFixed(1)} kg</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="app-card p-5">
          <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            {t6(settings.language, { tr: '7 Günlük Tahmini Enerji Üretimi (kWh)', en: '7-Day Estimated Output (kWh)', de: '7-Tage Ertragsprognose (kWh)', fr: 'Production estimée 7j (kWh)', es: 'Producción estimada 7d (kWh)', ar: 'الإنتاج المقدر لـ 7 أيام (kWh)' })}
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dailyRows}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis width={46} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit=" k" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="solar" stackId="e" name="PV (kWh)" fill="#facc15" radius={[0, 0, 0, 0]} />
                <Bar dataKey="wind" stackId="e" name="Wind (kWh)" fill="#22d3ee" radius={[5, 5, 0, 0]} />
                <Line type="monotone" dataKey="total" name="Total" stroke="#10b981" strokeWidth={2.2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="app-card p-5">
          <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
            {t6(settings.language, { tr: 'Bugünkü Saatlik Güç Profili (kW)', en: 'Today’s Hourly Power Profile (kW)', de: 'Stündliches Leistungsprofil (kW)', fr: 'Profil horaire du jour (kW)', es: 'Perfil horario de hoy (kW)', ar: 'ملف الطاقة الساعي اليوم (kW)' })}
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={hourlyToday}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                <XAxis dataKey="hour" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={18} />
                <YAxis width={44} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit=" kW" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="solar" name="PV kW" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.25} />
                <Area type="monotone" dataKey="wind" name="Wind kW" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* HDD / CDD Heating & Cooling Comfort Card */}
      <ComfortHddCard bundle={bundle} settings={settings} />
    </div>
  )
}
