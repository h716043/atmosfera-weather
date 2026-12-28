import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Globe2,
  MapPin,
  Palette,
  Printer,
  RefreshCw,
  Search,
  Share2,
  Thermometer,
  X,
} from 'lucide-react'
import { searchCities } from '../services/weatherApi'
import type { AppSettings, CityLocation, ThemeStyle, ViewId } from '../types/weather'
import { LANGUAGES, NAV_LABELS, t6, tr } from '../utils/i18n'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  savedCities: CityLocation[]
  settings: AppSettings
  onSelectCity: (city: CityLocation) => void
  onNavigate: (view: ViewId) => void
  onUpdateSettings: (patch: Partial<AppSettings>) => void
  onOpenShareCard: () => void
  onOpenZenMode: () => void
  onRefresh: () => void
}

interface PaletteItem {
  id: string
  group: string
  label: string
  sub?: string
  icon: typeof Search
  action: () => void
}

const VIEWS: ViewId[] = [
  'overview',
  'charts',
  'heatmap',
  'models',
  'radar',
  'trip',
  'air',
  'astro',
  'energy',
  'specialist',
  'cities',
  'settings',
]

export function CommandPalette({
  open,
  onClose,
  savedCities,
  settings,
  onSelectCity,
  onNavigate,
  onUpdateSettings,
  onOpenShareCard,
  onOpenZenMode,
  onRefresh,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [remoteCities, setRemoteCities] = useState<CityLocation[]>([])
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 20)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open || query.trim().length < 2) return
    let alive = true
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchCities(query, settings.language)
        if (alive) setRemoteCities(res.slice(0, 5))
      } catch {
        if (alive) setRemoteCities([])
      }
    }, 220)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [open, query, settings.language])

  const items = useMemo<PaletteItem[]>(() => {
    const lang = settings.language
    const list: PaletteItem[] = []

    const grpNav = t6(lang, { tr: 'Sayfalar', en: 'Views', de: 'Ansichten', fr: 'Vues', es: 'Vistas', ar: 'الصفحات' })
    const grpAct = t6(lang, { tr: 'Hızlı İşlemler', en: 'Quick Actions', de: 'Aktionen', fr: 'Actions', es: 'Acciones', ar: 'إجراءات' })
    const grpCity = t6(lang, { tr: 'Kayıtlı Şehirler', en: 'Saved Cities', de: 'Städte', fr: 'Villes', es: 'Ciudades', ar: 'المدن' })
    const grpTheme = t6(lang, { tr: 'Temalar', en: 'Themes', de: 'Designs', fr: 'Thèmes', es: 'Temas', ar: 'السمات' })
    const grpLang = t6(lang, { tr: 'Diller', en: 'Languages', de: 'Sprachen', fr: 'Langues', es: 'Idiomas', ar: 'اللغات' })

    for (const v of VIEWS) {
      list.push({
        id: `view-${v}`,
        group: grpNav,
        label: NAV_LABELS[v][lang],
        icon: Globe2,
        action: () => {
          onNavigate(v)
          onClose()
        },
      })
    }

    list.push({
      id: 'act-share',
      group: grpAct,
      label: t6(lang, { tr: 'Paylaşılabilir Hava Kartı Oluştur (PNG)', en: 'Create Shareable Weather Card (PNG)', de: 'Wetterkarte teilen (PNG)', fr: 'Créer carte météo (PNG)', es: 'Crear tarjeta compartible (PNG)', ar: 'إنشاء بطاقة طقس للمشاركة (PNG)' }),
      icon: Share2,
      action: () => {
        onOpenShareCard()
        onClose()
      },
    })

    list.push({
      id: 'act-zen',
      group: grpAct,
      label: t6(lang, { tr: 'Zen / Tam Ekran Saat Modu', en: 'Zen / Ambient Fullscreen Mode', de: 'Zen-Vollbildmodus', fr: 'Mode Zen plein écran', es: 'Modo Zen pantalla completa', ar: 'وضع زين بملء الشاشة' }),
      icon: Globe2,
      action: () => {
        onOpenZenMode()
        onClose()
      },
    })

    list.push({
      id: 'act-print',
      group: grpAct,
      label: tr(lang, 'Rapor Yazdır / PDF', 'Print / Save PDF'),
      icon: Printer,
      action: () => {
        onClose()
        window.setTimeout(() => window.print(), 120)
      },
    })

    list.push({
      id: 'act-refresh',
      group: grpAct,
      label: tr(lang, 'Verileri Yenile', 'Refresh Data'),
      icon: RefreshCw,
      action: () => {
        onRefresh()
        onClose()
      },
    })

    list.push({
      id: 'act-temp',
      group: grpAct,
      label: `${tr(lang, 'Sıcaklık Birimi', 'Temperature Unit')}: °${settings.tempUnit === 'C' ? 'F' : 'C'}`,
      icon: Thermometer,
      action: () => {
        onUpdateSettings({ tempUnit: settings.tempUnit === 'C' ? 'F' : 'C' })
        onClose()
      },
    })

    const themeNames: Record<ThemeStyle, string> = { dynamic: 'Canlı / Glassmorphism', pro: 'Pro Dashboard', minimal: 'Minimal Light' }
    for (const th of ['dynamic', 'pro', 'minimal'] as ThemeStyle[]) {
      list.push({
        id: `theme-${th}`,
        group: grpTheme,
        label: themeNames[th],
        icon: Palette,
        action: () => {
          onUpdateSettings({ theme: th })
          onClose()
        },
      })
    }

    for (const c of savedCities) {
      list.push({
        id: `city-${c.id}`,
        group: grpCity,
        label: c.name,
        sub: c.country,
        icon: MapPin,
        action: () => {
          onSelectCity(c)
          onClose()
        },
      })
    }

    for (const l of LANGUAGES) {
      list.push({
        id: `lang-${l.code}`,
        group: grpLang,
        label: `${l.label} · ${l.native}`,
        icon: Globe2,
        action: () => {
          onUpdateSettings({ language: l.code })
          onClose()
        },
      })
    }

    return list
  }, [settings.language, settings.tempUnit, savedCities, onNavigate, onClose, onOpenShareCard, onOpenZenMode, onRefresh, onUpdateSettings, onSelectCity])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items.slice(0, 14)
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || (i.sub?.toLowerCase().includes(q) ?? false),
    )
  }, [items, query])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] px-4 bg-slate-950/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="app-card-strong w-full max-w-xl overflow-hidden flex flex-col max-h-[72vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3.5" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              const v = e.target.value
              setQuery(v)
              if (v.trim().length < 2) setRemoteCities([])
            }}
            placeholder={tr(settings.language, 'Komut, sayfa veya dünya şehri ara...', 'Search commands or cities...')}
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:opacity-70 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-2 flex flex-col gap-0.5">
          {remoteCities.length > 0 && (
            <>
              <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--accent)' }}>
                {tr(settings.language, 'Arama Sonuçları', 'Search Results')}
              </div>
              {remoteCities.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectCity(c)
                    onClose()
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer text-left"
                  style={{ color: 'var(--text-primary)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    {c.name} {c.admin1 ? `(${c.admin1})` : ''}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>{c.country}</span>
                </button>
              ))}
            </>
          )}

          {filtered.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs cursor-pointer text-left transition-colors"
                style={{ color: 'var(--text-primary)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="font-medium truncate">{item.label}</span>
                  {item.sub && <span style={{ color: 'var(--text-muted)' }}>{item.sub}</span>}
                </span>
                <span className="text-[10px] shrink-0 px-2 py-0.5 rounded-full app-pill">{item.group}</span>
              </button>
            )
          })}

          {filtered.length === 0 && remoteCities.length === 0 && (
            <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Sonuç bulunamadı', 'No cities found')}
            </div>
          )}
        </div>

        <div className="px-4 py-2 text-[10px] flex justify-between" style={{ borderTop: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
          <span>Ctrl+K / ⌘K</span>
          <span>ESC</span>
        </div>
      </div>
    </div>
  )
}
