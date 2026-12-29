import { useMemo, useState } from 'react'
import { Moon, Sparkles } from 'lucide-react'
import type { AppSettings } from '../../types/weather'
import { getMoonInfo } from '../../utils/astronomy'
import { getLocale, tr } from '../../utils/i18n'

interface MeteorShowersCardProps {
  settings: AppSettings
}

const SHOWERS = [
  { name: 'Quadrantids', month: 0, day: 3, zhr: 120, parent: '2003 EH1' },
  { name: 'Lyrids', month: 3, day: 22, zhr: 18, parent: 'C/1861 G1 Thatcher' },
  { name: 'Eta Aquariids', month: 4, day: 6, zhr: 50, parent: '1P/Halley' },
  { name: 'Delta Aquariids', month: 6, day: 30, zhr: 25, parent: '96P/Machholz' },
  { name: 'Perseids', month: 7, day: 12, zhr: 100, parent: '109P/Swift-Tuttle' },
  { name: 'Draconids', month: 9, day: 8, zhr: 10, parent: '21P/Giacobini-Zinner' },
  { name: 'Orionids', month: 9, day: 21, zhr: 20, parent: '1P/Halley' },
  { name: 'Leonids', month: 10, day: 17, zhr: 15, parent: '55P/Tempel-Tuttle' },
  { name: 'Geminids', month: 11, day: 14, zhr: 150, parent: '3200 Phaethon' },
  { name: 'Ursids', month: 11, day: 22, zhr: 10, parent: '8P/Tuttle' },
]

export function MeteorShowersCard({ settings }: MeteorShowersCardProps) {
  const [todayMs] = useState<number>(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()
  })

  const upcoming = useMemo(() => {
    const base = new Date(todayMs)
    const yr = base.getFullYear()
    return SHOWERS.map((sh) => {
      let peak = new Date(yr, sh.month, sh.day)
      if (peak.getTime() < todayMs) peak = new Date(yr + 1, sh.month, sh.day)
      const daysAway = Math.round((peak.getTime() - todayMs) / 86400000)
      const moon = getMoonInfo(peak)
      const rating =
        moon.illumination <= 30
          ? { label: tr(settings.language, 'Mükemmel', 'Excellent'), color: '#10b981' }
          : moon.illumination <= 60
            ? { label: tr(settings.language, 'İyi', 'Good'), color: '#38bdf8' }
            : { label: tr(settings.language, 'Ay ışıklı', 'Moonlit'), color: '#f59e0b' }
      return { ...sh, peak, daysAway, moonPct: moon.illumination, rating }
    })
      .sort((a, b) => a.daysAway - b.daysAway)
      .slice(0, 6)
  }, [todayMs, settings.language])

  const next = upcoming[0]

  return (
    <div className="app-card p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Meteor Yağmuru Takvimi & Geri Sayım', 'Meteor Shower Calendar & Countdown')}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Zirve gecesi saatlik meteor sayısı (ZHR) ve Ay ışığı etkisi.', 'Peak night ZHR rate and lunar interference estimate.')}
            </p>
          </div>
        </div>
        {next && (
          <span className="px-3 py-1 rounded-full text-xs font-semibold font-mono-num" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            {next.name}: {next.daysAway === 0 ? tr(settings.language, 'Bu Gece!', 'Tonight!') : `${next.daysAway} ${tr(settings.language, 'gün', 'd')}`}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {upcoming.map((sh) => (
          <div
            key={sh.name}
            className="p-3.5 rounded-2xl flex flex-col gap-1.5"
            style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{sh.name}</span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                style={{ background: `${sh.rating.color}20`, color: sh.rating.color }}
              >
                {sh.rating.label}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs font-mono-num" style={{ color: 'var(--text-secondary)' }}>
              <span>
                {sh.peak.toLocaleDateString(getLocale(settings.language), { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <span className="font-bold" style={{ color: 'var(--accent)' }}>
                {sh.daysAway === 0 ? tr(settings.language, 'Bu Gece', 'Tonight') : `${sh.daysAway} ${tr(settings.language, 'gün', 'days')}`}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
              <span>ZHR ~{sh.zhr}/sa</span>
              <span className="inline-flex items-center gap-1">
                <Moon className="w-3 h-3" /> %{sh.moonPct}
              </span>
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{sh.parent}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
