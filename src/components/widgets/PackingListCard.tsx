import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Luggage } from 'lucide-react'
import { fetchForecast } from '../../services/weatherApi'
import type { AppSettings, CityLocation, ForecastResponse } from '../../types/weather'
import { tr } from '../../utils/i18n'

interface PackingListCardProps {
  destination: CityLocation
  settings: AppSettings
}

interface PackItem {
  id: string
  cat: string
  label: string
}

export function PackingListCard({ destination, settings }: PackingListCardProps) {
  const [days, setDays] = useState<3 | 5 | 7 | 14>(5)
  const [forecast, setForecast] = useState<ForecastResponse | null>(null)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    fetchForecast(destination.latitude, destination.longitude)
      .then((res) => { if (alive) setForecast(res) })
      .catch(() => {})
    return () => { alive = false }
  }, [destination.latitude, destination.longitude])

  const items = useMemo<PackItem[]>(() => {
    if (!forecast) return []
    const d = forecast.daily
    const sliceLen = Math.min(days, d.time.length)
    const minT = Math.min(...d.temperature_2m_min.slice(0, sliceLen).map((v) => v ?? 10))
    const maxT = Math.max(...d.temperature_2m_max.slice(0, sliceLen).map((v) => v ?? 20))
    const maxProb = Math.max(...d.precipitation_probability_max.slice(0, sliceLen).map((v) => v ?? 0))
    const maxWind = Math.max(...d.wind_speed_10m_max.slice(0, sliceLen).map((v) => v ?? 10))
    const maxUv = Math.max(...d.uv_index_max.slice(0, sliceLen).map((v) => v ?? 0))
    const hasSnow = d.snowfall_sum.slice(0, sliceLen).some((v) => (v ?? 0) > 0.2)

    const out: PackItem[] = []
    const catCloth = tr(settings.language, 'Giyim', 'Clothing')
    const catWeather = tr(settings.language, 'Hava Koruması', 'Weather Gear')
    const catCare = tr(settings.language, 'Güneş & Bakım', 'Sun & Care')

    if (minT <= 5) {
      out.push({ id: 'coat', cat: catCloth, label: tr(settings.language, 'Kalın kışlık mont & termal katman', 'Heavy winter coat & thermal layer') })
      out.push({ id: 'scarf', cat: catCloth, label: tr(settings.language, 'Bere, atkı ve eldiven', 'Beanie, scarf & gloves') })
    } else if (minT <= 14) {
      out.push({ id: 'jacket', cat: catCloth, label: tr(settings.language, 'Mevsimlik ceket / hırka (katmanlı)', 'Light jacket / sweater layers') })
    }
    if (maxT >= 22) {
      out.push({ id: 'tees', cat: catCloth, label: tr(settings.language, `${days}× nefes alan tişört`, `${days}× breathable T-shirts`) })
      out.push({ id: 'shorts', cat: catCloth, label: tr(settings.language, 'Şort / ince pantolon', 'Shorts / light trousers') })
    } else {
      out.push({ id: 'pants', cat: catCloth, label: tr(settings.language, 'Uzun kollu üst & rahat pantolon', 'Long-sleeve tops & trousers') })
    }
    if (hasSnow) {
      out.push({ id: 'boots', cat: catWeather, label: tr(settings.language, 'Su geçirmez kar botu', 'Waterproof snow boots') })
    }
    if (maxProb >= 35) {
      out.push({ id: 'umbrella', cat: catWeather, label: tr(settings.language, 'Katlanabilir şemsiye', 'Compact umbrella') })
      out.push({ id: 'raincoat', cat: catWeather, label: tr(settings.language, 'Yağmurluk & suya dayanıklı ayakkabı', 'Rain jacket & waterproof shoes') })
    }
    if (maxWind >= 28) {
      out.push({ id: 'windbreaker', cat: catWeather, label: tr(settings.language, 'Rüzgârlık (hamle riski var)', 'Windbreaker jacket') })
    }
    if (maxUv >= 4) {
      out.push({ id: 'sunscreen', cat: catCare, label: maxUv >= 7 ? 'SPF 50+ güneş kremi' : 'SPF 30+ güneş kremi' })
      out.push({ id: 'sunglasses', cat: catCare, label: tr(settings.language, 'UV korumalı güneş gözlüğü & şapka', 'UV sunglasses & cap') })
    }
    if (minT <= 8) {
      out.push({ id: 'lipbalm', cat: catCare, label: tr(settings.language, 'Nemlendirici & dudak koruyucu', 'Moisturizer & lip balm') })
    }
    out.push({ id: 'bottle', cat: catCare, label: tr(settings.language, 'Matara / su şişesi', 'Reusable water bottle') })
    return out
  }, [forecast, days, settings.language])

  const doneCount = items.filter((it) => checked[it.id]).length

  const copyList = () => {
    const text = [
      `${destination.name} — ${days} ${tr(settings.language, 'günlük valiz listesi', 'day packing list')}`,
      ...items.map((it) => `${checked[it.id] ? '[x]' : '[ ]'} ${it.label}`),
    ].join('\n')
    void navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Luggage className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, `Akıllı Valiz Listesi — ${destination.name}`, `Smart Packing List — ${destination.name}`)}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, `${doneCount} / ${items.length} hazır · Hedef hava tahminine göre otomatik oluşturuldu.`, `${doneCount} / ${items.length} packed · Generated from destination forecast.`)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-full gap-0.5 text-xs" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            {([3, 5, 7, 14] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDays(n)}
                className="px-2.5 py-1 rounded-full font-mono-num font-semibold cursor-pointer"
                style={{
                  background: days === n ? 'var(--accent)' : 'transparent',
                  color: days === n ? 'var(--btn-text)' : 'var(--text-secondary)',
                }}
              >
                {n}{tr(settings.language, 'g', 'd')}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={copyList}
            className="app-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tr(settings.language, 'Kopyalandı', 'Copied') : tr(settings.language, 'Kopyala', 'Copy')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {items.map((it) => {
          const isDone = !!checked[it.id]
          return (
            <label
              key={it.id}
              className="flex items-center gap-2.5 p-3 rounded-2xl text-xs cursor-pointer transition-all"
              style={{
                background: 'var(--surface-subtle)',
                border: isDone ? '1px solid rgba(16,185,129,0.45)' : '1px solid var(--border-color)',
                opacity: isDone ? 0.7 : 1,
              }}
            >
              <input
                type="checkbox"
                checked={isDone}
                onChange={() => setChecked((prev) => ({ ...prev, [it.id]: !prev[it.id] }))}
                className="accent-emerald-400 w-4 h-4 shrink-0 cursor-pointer"
              />
              <div className="min-w-0">
                <div className={isDone ? 'line-through font-medium' : 'font-medium'} style={{ color: 'var(--text-primary)' }}>
                  {it.label}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{it.cat}</div>
              </div>
            </label>
          )
        })}
      </div>
    </div>
  )
}
