import { useEffect, useMemo, useState } from 'react'
import { GitCompareArrows, ShieldCheck } from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchMultiModelForecast } from '../../services/weatherApi'
import type { AppSettings, CityLocation, MultiModelResponse } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { convertTemp, formatTemp } from '../../utils/units'
import { GaugeRing } from '../widgets/GaugeRing'

interface ModelsViewProps {
  city: CityLocation
  settings: AppSettings
}

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  color: 'var(--text-primary)',
  fontSize: '12px',
}

const MODELS = [
  { key: 'ecmwf', name: 'ECMWF (EU)', color: '#38bdf8', tempKey: 'temperature_2m_ecmwf_ifs025' as const, rainKey: 'precipitation_probability_ecmwf_ifs025' as const },
  { key: 'gfs', name: 'GFS (USA)', color: '#fb923c', tempKey: 'temperature_2m_gfs_seamless' as const, rainKey: 'precipitation_probability_gfs_seamless' as const },
  { key: 'icon', name: 'ICON (DE)', color: '#34d399', tempKey: 'temperature_2m_icon_seamless' as const, rainKey: 'precipitation_probability_icon_seamless' as const },
  { key: 'gem', name: 'GEM (CA)', color: '#e879f9', tempKey: 'temperature_2m_gem_seamless' as const, rainKey: 'precipitation_probability_gem_seamless' as const },
]

export function ModelsView({ city, settings }: ModelsViewProps) {
  const [data, setData] = useState<MultiModelResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    const t = window.setTimeout(() => {
      if (alive) {
        setLoading(true)
        setErr(null)
      }
    }, 0)
    fetchMultiModelForecast(city.latitude, city.longitude)
      .then((res) => { if (alive) setData(res) })
      .catch((e) => { if (alive) setErr(e instanceof Error ? e.message : 'Model fetch failed') })
      .finally(() => { if (alive) setLoading(false) })
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [city.latitude, city.longitude])

  const analysis = useMemo(() => {
    if (!data) return null
    const h = data.hourly
    const rows = h.time.slice(0, 120).map((t, i) => {
      const ecmwf = h.temperature_2m_ecmwf_ifs025?.[i] ?? null
      const gfs = h.temperature_2m_gfs_seamless?.[i] ?? null
      const icon = h.temperature_2m_icon_seamless?.[i] ?? null
      const gem = h.temperature_2m_gem_seamless?.[i] ?? null
      const valid = [ecmwf, gfs, icon, gem].filter((v): v is number => v != null)
      const spread = valid.length >= 2 ? Math.max(...valid) - Math.min(...valid) : 0
      return {
        label: `${t.slice(8, 10)}.${t.slice(5, 7)} ${t.slice(11, 13)}h`,
        ecmwf: ecmwf != null ? Number(convertTemp(ecmwf, settings.tempUnit).toFixed(1)) : null,
        gfs: gfs != null ? Number(convertTemp(gfs, settings.tempUnit).toFixed(1)) : null,
        icon: icon != null ? Number(convertTemp(icon, settings.tempUnit).toFixed(1)) : null,
        gem: gem != null ? Number(convertTemp(gem, settings.tempUnit).toFixed(1)) : null,
        rainEcmwf: h.precipitation_probability_ecmwf_ifs025?.[i] ?? null,
        rainGfs: h.precipitation_probability_gfs_seamless?.[i] ?? null,
        rainIcon: h.precipitation_probability_icon_seamless?.[i] ?? null,
        rainGem: h.precipitation_probability_gem_seamless?.[i] ?? null,
        spread,
      }
    })

    const avgSpread = rows.reduce((a, b) => a + b.spread, 0) / Math.max(1, rows.length)
    const confidence = Math.max(15, Math.min(99, Math.round(100 - avgSpread * 11)))

    const modelSummaries = MODELS.map((m) => {
      const vals = (h[m.tempKey] ?? []).slice(0, 120).filter((v): v is number => v != null)
      const rainVals = (h[m.rainKey] ?? []).slice(0, 120).filter((v): v is number => v != null)
      return {
        ...m,
        available: vals.length > 0,
        min: vals.length ? Math.min(...vals) : null,
        max: vals.length ? Math.max(...vals) : null,
        avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
        maxRain: rainVals.length ? Math.max(...rainVals) : null,
      }
    })

    return { rows, avgSpread, confidence, modelSummaries }
  }, [data, settings.tempUnit])

  const confColor = !analysis
    ? '#64748b'
    : analysis.confidence >= 80
      ? '#10b981'
      : analysis.confidence >= 60
        ? '#eab308'
        : '#f97316'

  return (
    <div className="flex flex-col gap-4 animate-view">
      <div className="app-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GitCompareArrows className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h2 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Çoklu Model Tahmin Kıyaslaması (ECMWF · GFS · ICON · GEM)',
                en: 'Multi-Model Forecast Comparison (ECMWF · GFS · ICON · GEM)',
                de: 'Multimodell-Vergleich (ECMWF · GFS · ICON · GEM)',
                fr: 'Comparaison Multi-Modèles (ECMWF · GFS · ICON · GEM)',
                es: 'Comparación Multimodelo (ECMWF · GFS · ICON · GEM)',
                ar: 'مقارنة النماذج العالمية (ECMWF · GFS · ICON · GEM)',
              })}
            </h2>
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            {city.name} · {t6(settings.language, {
              tr: 'Küresel meteoroloji modellerinin 5 günlük uyumunu ve tahmin güvenilirliğini ölçer.',
              en: 'Measures 5-day agreement across 4 global numerical weather prediction models.',
              de: 'Misst die Übereinstimmung von 4 globalen Wettermodellen über 5 Tage.',
              fr: 'Mesure la concordance de 4 modèles météo mondiaux sur 5 jours.',
              es: 'Mide el acuerdo entre 4 modelos meteorológicos globales.',
              ar: 'يقيس توافق 4 نماذج طقس عالمية خلال 5 أيام.',
            })}
          </p>
        </div>

        {analysis && (
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-center justify-end gap-1 text-[11px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>
                <ShieldCheck className="w-3.5 h-3.5" style={{ color: confColor }} />
                {t6(settings.language, { tr: 'Tahmin Güveni', en: 'Confidence', de: 'Sicherheit', fr: 'Confiance', es: 'Confianza', ar: 'دقة التوافق' })}
              </div>
              <div className="text-xs font-mono-num mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Δ {t6(settings.language, { tr: 'Ort. sapma', en: 'Avg spread', de: 'Abweich.', fr: 'Écart moy.', es: 'Dif. media', ar: 'متوسط الفرق' })}: ±{analysis.avgSpread.toFixed(1)}°C
              </div>
            </div>
            <GaugeRing value={analysis.confidence} max={100} label={`%${analysis.confidence}`} color={confColor} size={88} />
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((k) => <div key={k} className="skeleton-shimmer h-24" />)}
          </div>
          <div className="skeleton-shimmer h-[320px] w-full" />
        </div>
      ) : err || !analysis ? (
        <div className="app-card p-12 text-center text-sm text-red-400">{err ?? 'Unavailable'}</div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {analysis.modelSummaries.map((m) => (
              <div key={m.key} className="app-card p-4" style={{ borderTop: `3px solid ${m.color}` }}>
                <div className="text-xs font-bold" style={{ color: m.color }}>{m.name}</div>
                <div className="font-mono-num font-bold text-2xl mt-1.5" style={{ color: 'var(--text-primary)' }}>
                  {m.avg != null ? formatTemp(m.avg, settings.tempUnit, 1) : '--'}
                </div>
                <div className="text-[11px] font-mono-num mt-1" style={{ color: 'var(--text-muted)' }}>
                  {m.min != null && m.max != null
                    ? `${formatTemp(m.min, settings.tempUnit)} — ${formatTemp(m.max, settings.tempUnit)}`
                    : '--'}
                  {m.maxRain != null ? ` · ☔ %${Math.round(m.maxRain)}` : ''}
                </div>
              </div>
            ))}
          </div>

          {/* Spaghetti Temp Chart */}
          <div className="app-card p-5">
            <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: `5 Günlük Sıcaklık Model Uyum Grafiği (°${settings.tempUnit})`,
                en: `5-Day Temperature Model Spaghetti (°${settings.tempUnit})`,
                de: `5-Tage-Temperaturvergleich (°${settings.tempUnit})`,
                fr: `Comparaison température 5j (°${settings.tempUnit})`,
                es: `Comparación temperatura 5d (°${settings.tempUnit})`,
                ar: `توافق نماذج الحرارة لمدة 5 أيام (°${settings.tempUnit})`,
              })}
            </h3>
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analysis.rows}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={28} />
                  <YAxis width={42} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="°" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="ecmwf" name="ECMWF (EU)" stroke="#38bdf8" strokeWidth={2.5} dot={false} connectNulls />
                  <Line type="monotone" dataKey="gfs" name="GFS (USA)" stroke="#fb923c" strokeWidth={2.2} dot={false} connectNulls />
                  <Line type="monotone" dataKey="icon" name="ICON (DE)" stroke="#34d399" strokeWidth={2.2} dot={false} connectNulls />
                  <Line type="monotone" dataKey="gem" name="GEM (CA)" stroke="#e879f9" strokeWidth={2} dot={false} strokeDasharray="5 3" connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Precipitation Consensus Chart */}
          <div className="app-card p-5">
            <h3 className="font-display font-semibold text-base mb-3" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: '5 Günlük Yağış Olasılığı Model Karşılaştırması (%)',
                en: '5-Day Precipitation Probability Consensus (%)',
                de: '5-Tage-Regenwahrscheinlichkeit (%)',
                fr: 'Consensus précipitations 5j (%)',
                es: 'Consenso de lluvia 5d (%)',
                ar: 'توافق احتمال الأمطار لمدة 5 أيام (%)',
              })}
            </h3>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analysis.rows}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} minTickGap={28} />
                  <YAxis width={42} domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="rainEcmwf" name="ECMWF %" stroke="#38bdf8" strokeWidth={2.2} dot={false} connectNulls />
                  <Line type="monotone" dataKey="rainGfs" name="GFS %" stroke="#fb923c" strokeWidth={2} dot={false} connectNulls />
                  <Line type="monotone" dataKey="rainIcon" name="ICON %" stroke="#34d399" strokeWidth={2} dot={false} connectNulls />
                  <Line type="monotone" dataKey="rainGem" name="GEM %" stroke="#e879f9" strokeWidth={1.8} dot={false} strokeDasharray="4 4" connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
