import { useEffect, useState } from 'react'
import { BookOpen, Download, Plus, Trash2 } from 'lucide-react'
import { useLocalStorage } from '../../hooks/useLocalStorage'
import type { AppSettings, CityLocation, DiaryEntry, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { formatTemp } from '../../utils/units'
import { getWmoLabel } from '../../utils/wmo'
import { WeatherIcon } from '../WeatherIcon'

interface WeatherDiaryCardProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

export function WeatherDiaryCard({ city, bundle, settings }: WeatherDiaryCardProps) {
  const [entries, setEntries] = useLocalStorage<DiaryEntry[]>('atmosfera-diary-v1', [])
  const [note, setNote] = useState('')
  const todayStr = bundle.forecast.current.time.slice(0, 10)

  // Auto-log one snapshot per day per city
  useEffect(() => {
    setEntries((prev) => {
      if (prev.some((e) => e.date === todayStr && e.city === city.name)) return prev
      const snap: DiaryEntry = {
        id: `${todayStr}-${city.id}`,
        date: todayStr,
        city: city.name,
        tempC: bundle.forecast.current.temperature_2m,
        highC: bundle.forecast.daily.temperature_2m_max[0] ?? bundle.forecast.current.temperature_2m,
        lowC: bundle.forecast.daily.temperature_2m_min[0] ?? bundle.forecast.current.temperature_2m,
        weatherCode: bundle.forecast.current.weather_code,
        note: '',
        updatedAt: Date.now(),
      }
      return [snap, ...prev].slice(0, 90)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayStr, city.id, city.name])

  const saveNote = () => {
    const trimmed = note.trim()
    if (!trimmed) return
    setEntries((prev) =>
      prev.map((e) =>
        e.date === todayStr && e.city === city.name
          ? { ...e, note: trimmed, updatedAt: Date.now() }
          : e,
      ),
    )
    setNote('')
  }

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  const exportDiary = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'atmosfera-diary.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Kişisel Hava Durumu Günlüğü',
                en: 'Personal Weather Diary',
                de: 'Persönliches Wettertagebuch',
                fr: 'Journal météo personnel',
                es: 'Diario meteorológico personal',
                ar: 'مفكرة الطقس الشخصية',
              })}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Uygulamayı açtığınız günleri otomatik arşivler; kendi notlarınızı ekleyin.',
                en: 'Auto-logs daily snapshots on this device; attach your own notes.',
                de: 'Speichert tägliche Schnappschüsse lokal mit eigenen Notizen.',
                fr: 'Archive automatiquement vos journées avec vos notes.',
                es: 'Guarda resúmenes diarios locales con tus notas.',
                ar: 'يؤرشف ملخصات الأيام تلقائياً على جهازك مع ملاحظاتك.',
              })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={exportDiary}
          className="app-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> JSON
        </button>
      </div>

      {/* Add note for today */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          saveNote()
        }}
        className="flex items-center gap-2 mb-4"
      >
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t6(settings.language, {
            tr: `Bugün (${city.name}) için kısa not ekle (ör. kışlık lastik, piknik)...`,
            en: `Add a quick note for ${city.name} today...`,
            de: `Kurze Notiz für heute (${city.name})...`,
            fr: `Note pour aujourd’hui (${city.name})...`,
            es: `Nota para hoy (${city.name})...`,
            ar: `أضف ملاحظة لليوم (${city.name})...`,
          })}
          className="flex-1 rounded-full px-4 py-2 text-xs outline-none"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
          style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          {t6(settings.language, { tr: 'Kaydet', en: 'Save', de: 'Speichern', fr: 'Enreg.', es: 'Guardar', ar: 'حفظ' })}
        </button>
      </form>

      <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3"
            style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <WeatherIcon code={entry.weatherCode} isDay size={32} animated={false} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {entry.date} · {entry.city} — {getWmoLabel(entry.weatherCode, settings.language)}
                </div>
                {entry.note && (
                  <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--accent)' }}>
                    “{entry.note}”
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                {formatTemp(entry.tempC, settings.tempUnit)}{' '}
                <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                  ({formatTemp(entry.lowC, settings.tempUnit)}/{formatTemp(entry.highC, settings.tempUnit)})
                </span>
              </span>
              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                className="p-1 rounded-full hover:bg-red-500/20 cursor-pointer"
                aria-label="Delete diary entry"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
