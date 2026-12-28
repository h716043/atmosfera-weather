import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Bell,
  Check,
  Command,
  Download,
  Globe,
  Link2,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Share2,
  Star,
  Tv,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react'
import { reverseGeocode, searchCities } from '../services/weatherApi'
import type { AppSettings, CityLocation, Language, ViewId, WeatherAlert } from '../types/weather'
import { LANGUAGES, tr } from '../utils/i18n'
import { formatLocalClock } from '../utils/units'
import { ThemeSwitcher } from './ThemeSwitcher'

interface HeaderProps {
  activeCity: CityLocation
  savedCities: CityLocation[]
  timezone?: string
  settings: AppSettings
  alerts: WeatherAlert[]
  refreshing: boolean
  canInstallPwa: boolean
  isOnline: boolean
  onInstallPwa: () => void
  onSelectCity: (city: CityLocation) => void
  onToggleSaveCity: (city: CityLocation) => void
  onUpdateSettings: (patch: Partial<AppSettings>) => void
  onRefresh: () => void
  onNavigate: (view: ViewId) => void
  onOpenCommandPalette: () => void
  onOpenShareCard: () => void
  onOpenZenMode: () => void
  ambientEnabled: boolean
  onToggleAmbient: () => void
  onCopyDeepLink: () => void
}

export function Header({
  activeCity,
  savedCities,
  timezone,
  settings,
  alerts,
  refreshing,
  canInstallPwa,
  isOnline,
  onInstallPwa,
  onSelectCity,
  onToggleSaveCity,
  onUpdateSettings,
  onRefresh,
  onNavigate,
  onOpenCommandPalette,
  onOpenShareCard,
  onOpenZenMode,
  ambientEnabled,
  onToggleAmbient,
  onCopyDeepLink,
}: HeaderProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CityLocation[]>([])
  const [searching, setSearching] = useState(false)
  const [open, setOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const [clock, setClock] = useState(() => formatLocalClock(timezone, settings.timeFormat, settings.language))
  const searchBoxRef = useRef<HTMLDivElement | null>(null)

  const isSaved = savedCities.some(
    (c) => Math.abs(c.latitude - activeCity.latitude) < 0.05 && Math.abs(c.longitude - activeCity.longitude) < 0.05,
  )

  useEffect(() => {
    const tick = () => setClock(formatLocalClock(timezone, settings.timeFormat, settings.language))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [timezone, settings.timeFormat, settings.language])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    if (query.trim().length < 2) {
      return
    }
    const timer = window.setTimeout(async () => {
      try {
        setSearching(true)
        const list = await searchCities(query, settings.language === 'ar' ? 'en' : settings.language)
        setResults(list)
        setOpen(true)
      } catch {
        setResults([])
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => window.clearTimeout(timer)
  }, [query, settings.language])

  const handleGeolocate = () => {
    if (!navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const city = await reverseGeocode(pos.coords.latitude, pos.coords.longitude, settings.language === 'tr' ? 'tr' : 'en')
          onSelectCity({ ...city, isCurrentLocation: true })
        } finally {
          setLocating(false)
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  return (
    <header
      className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6 mb-3 transition-none"
      style={{
        background: 'var(--header-bg)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderBottom: '1px solid var(--border-color)',
      }}
    >
      {/* Left: Search */}
      <div className="relative flex-1 min-w-[210px] max-w-md" ref={searchBoxRef}>
        <div
          className="app-card flex items-center gap-2 px-3.5 py-2"
          style={{ borderRadius: '999px' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              const v = e.target.value
              setQuery(v)
              if (v.trim().length < 2) setResults([])
            }}
            placeholder={tr(settings.language, 'Dünya genelinde şehir veya konum ara...', 'Search any city worldwide...')}
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-65"
            style={{ color: 'var(--text-primary)' }}
          />
          {searching ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" style={{ color: 'var(--accent)' }} />
          ) : query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setResults([])
              }}
              className="p-0.5 rounded-full hover:opacity-80 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
            </button>
          ) : null}
        </div>

        {open && (query.trim().length >= 2 || savedCities.length > 0) && (
          <div className="app-card-strong absolute left-0 right-0 mt-2 p-2 max-h-80 overflow-y-auto z-50">
            {query.trim().length >= 2 ? (
              results.length > 0 ? (
                <div className="flex flex-col gap-0.5">
                  <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {tr(settings.language, 'Arama Sonuçları', 'Search Results')}
                  </div>
                  {results.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        onSelectCity(city)
                        setQuery('')
                        setOpen(false)
                      }}
                      className="flex items-center justify-between gap-2 w-full text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer"
                      style={{ color: 'var(--text-primary)' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                        <span className="font-medium truncate">{city.name}</span>
                        {city.admin1 && (
                          <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                            {city.admin1}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono-num shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {city.countryCode || city.country}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                !searching && (
                  <div className="px-3 py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    {tr(settings.language, 'Sonuç bulunamadı', 'No cities found')}
                  </div>
                )
              )
            ) : (
              <div className="flex flex-col gap-0.5">
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, 'Kayıtlı Şehirler', 'Saved Cities')}
                </div>
                {savedCities.slice(0, 6).map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => {
                      onSelectCity(city)
                      setOpen(false)
                    }}
                    className="flex items-center justify-between gap-2 w-full text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-subtle)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span className="font-medium truncate">{city.name}</span>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {city.country}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {!isOnline && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold"
            style={{ background: 'rgba(245,158,11,0.2)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.4)' }}
          >
            <WifiOff className="w-3.5 h-3.5" />
            {tr(settings.language, 'Çevrimdışı', 'Offline Mode')}
          </div>
        )}

        {canInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer hover:opacity-90"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{tr(settings.language, 'Uygulamayı Kur', 'Install App')}</span>
          </button>
        )}

        <div
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono-num"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}
          title={timezone}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {clock}
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Ctrl+K / ⌘K"
          className="app-card hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono-num font-semibold cursor-pointer"
          style={{ borderRadius: '999px', color: 'var(--text-secondary)' }}
        >
          <Command className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          Ctrl+K
        </button>

        <button
          type="button"
          onClick={onOpenShareCard}
          title={tr(settings.language, 'Paylaş (PNG)', 'Share Card')}
          className="app-card p-2 rounded-full cursor-pointer hover:opacity-90"
          style={{ borderRadius: '999px' }}
        >
          <Share2 className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
        </button>

        <button
          type="button"
          onClick={onToggleAmbient}
          title={tr(settings.language, 'Ortam Sesi (Web Audio)', 'Ambient Weather Audio')}
          aria-pressed={ambientEnabled}
          className="app-card p-2 rounded-full cursor-pointer hover:opacity-90"
          style={{
            borderRadius: '999px',
            background: ambientEnabled ? 'var(--accent-soft)' : undefined,
            borderColor: ambientEnabled ? 'var(--accent)' : undefined,
          }}
        >
          {ambientEnabled ? (
            <AudioLines className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          ) : (
            <VolumeX className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onCopyDeepLink()
            setLinkCopied(true)
            window.setTimeout(() => setLinkCopied(false), 1800)
          }}
          title={tr(settings.language, 'Derin Linki Kopyala', 'Copy Deep Link')}
          className="app-card p-2 rounded-full cursor-pointer hover:opacity-90"
          style={{ borderRadius: '999px' }}
        >
          {linkCopied ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <Link2 className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenZenMode}
          title="Zen / Ambient Mode"
          className="app-card p-2 rounded-full cursor-pointer hover:opacity-90"
          style={{ borderRadius: '999px' }}
        >
          <Tv className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
        </button>

        <button
          type="button"
          onClick={handleGeolocate}
          title={tr(settings.language, 'Konumumu Bul (GPS)', 'Use My Location')}
          className="app-card p-2 rounded-full cursor-pointer hover:opacity-90"
          style={{ borderRadius: '999px' }}
        >
          {locating ? (
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent)' }} />
          ) : (
            <Navigation className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleSaveCity(activeCity)}
          title={isSaved ? tr(settings.language, 'Favorilerden Çıkar', 'Remove City') : tr(settings.language, 'Şehri Kaydet', 'Save City')}
          className="app-card p-2 rounded-full cursor-pointer hover:opacity-90"
          style={{ borderRadius: '999px' }}
        >
          <Star
            className="w-4 h-4"
            style={{ color: isSaved ? '#fbbf24' : 'var(--text-muted)' }}
            fill={isSaved ? '#fbbf24' : 'none'}
          />
        </button>

        <button
          type="button"
          onClick={() =>
            onUpdateSettings({ tempUnit: settings.tempUnit === 'C' ? 'F' : 'C' })
          }
          title={tr(settings.language, 'Sıcaklık Birimi', 'Temperature Unit')}
          className="app-card px-2.5 py-1.5 text-xs font-semibold font-mono-num cursor-pointer"
          style={{ borderRadius: '999px', color: 'var(--text-primary)' }}
        >
          °{settings.tempUnit}
        </button>

        <label
          className="app-card inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
          style={{ borderRadius: '999px', color: 'var(--text-primary)' }}
          title={tr(settings.language, 'Dil', 'Language')}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <select
            value={settings.language}
            onChange={(e) => onUpdateSettings({ language: e.target.value as Language })}
            aria-label={tr(settings.language, 'Dil', 'Language')}
            className="bg-transparent outline-none cursor-pointer font-semibold uppercase"
            style={{ color: 'var(--text-primary)' }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} style={{ background: '#0f172a', color: '#f8fafc' }}>
                {l.label} · {l.native}
              </option>
            ))}
          </select>
        </label>

        <div className="hidden md:block">
          <ThemeSwitcher
            theme={settings.theme}
            onChange={(t) => onUpdateSettings({ theme: t })}
            lang={settings.language}
            compact
          />
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          title={tr(settings.language, 'Aktif Uyarılar & Ayarlar', 'Alerts & Settings')}
          className="app-card relative p-2 rounded-full cursor-pointer"
          style={{ borderRadius: '999px' }}
        >
          <Bell className="w-4 h-4" style={{ color: alerts.length > 0 ? '#fbbf24' : 'var(--text-secondary)' }} />
          {alerts.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-[10px] font-bold text-slate-950 flex items-center justify-center">
              {alerts.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          title={tr(settings.language, 'Verileri Yenile', 'Refresh Data')}
          className="app-card p-2 rounded-full cursor-pointer disabled:opacity-60"
          style={{ borderRadius: '999px' }}
        >
          <RefreshCw
            className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
            style={{ color: 'var(--text-secondary)' }}
          />
        </button>
      </div>
    </header>
  )
}
