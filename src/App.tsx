import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CloudOff, Loader2, RefreshCw } from 'lucide-react'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { SkyCanvas } from './components/SkyCanvas'
import { OverviewView } from './components/views/OverviewView'
import { useAlertScheduler } from './hooks/useAlertScheduler'
import { useAmbientSound } from './hooks/useAmbientSound'
import { useDynamicTab } from './hooks/useDynamicTab'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePwaInstall } from './hooks/usePwaInstall'
import { useWeatherData } from './hooks/useWeatherData'
import { DEFAULT_CITIES, clearWeatherCache } from './services/weatherApi'
import type { AppSettings, CityLocation, NotificationSchedule, ViewId } from './types/weather'
import { getLangMeta, tr } from './utils/i18n'
import { openMiniWeatherWindow } from './utils/pipWindow'
import { computeAlerts } from './utils/recommendations'

const EmbedWidget = lazy(() => import('./components/EmbedWidget').then((m) => ({ default: m.EmbedWidget })))

const ChartsView = lazy(() => import('./components/views/ChartsView').then((m) => ({ default: m.ChartsView })))
const HeatmapView = lazy(() => import('./components/views/HeatmapView').then((m) => ({ default: m.HeatmapView })))
const ModelsView = lazy(() => import('./components/views/ModelsView').then((m) => ({ default: m.ModelsView })))
const RadarMapView = lazy(() => import('./components/views/RadarMapView').then((m) => ({ default: m.RadarMapView })))
const TripPlannerView = lazy(() => import('./components/views/TripPlannerView').then((m) => ({ default: m.TripPlannerView })))
const AirQualityView = lazy(() => import('./components/views/AirQualityView').then((m) => ({ default: m.AirQualityView })))
const AstroHistoryView = lazy(() => import('./components/views/AstroHistoryView').then((m) => ({ default: m.AstroHistoryView })))
const EnergyView = lazy(() => import('./components/views/EnergyView').then((m) => ({ default: m.EnergyView })))
const SpecialistView = lazy(() => import('./components/views/SpecialistView').then((m) => ({ default: m.SpecialistView })))
const CitiesCompareView = lazy(() => import('./components/views/CitiesCompareView').then((m) => ({ default: m.CitiesCompareView })))
const SettingsView = lazy(() => import('./components/views/SettingsView').then((m) => ({ default: m.SettingsView })))
const CommandPalette = lazy(() => import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })))
const ShareCardModal = lazy(() => import('./components/ShareCardModal').then((m) => ({ default: m.ShareCardModal })))
const ZenModeOverlay = lazy(() => import('./components/ZenModeOverlay').then((m) => ({ default: m.ZenModeOverlay })))
const ShortcutsModal = lazy(() => import('./components/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal })))

const DEFAULT_SCHEDULE: NotificationSchedule = {
  enabled: true,
  intervalMinutes: 60,
  cooldownMinutes: 180,
  quietHoursEnabled: true,
  quietStartHour: 23,
  quietEndHour: 7,
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dynamic',
  language: 'tr',
  tempUnit: 'C',
  windUnit: 'kmh',
  pressureUnit: 'hPa',
  distanceUnit: 'km',
  precipUnit: 'mm',
  timeFormat: '24h',
  particlesEnabled: true,
  reducedMotion: false,
  skinType: 3,
  alerts: {
    enabled: true,
    highTempC: 32,
    lowTempC: 2,
    highWindKmh: 45,
    rainProbPct: 65,
    highUv: 6,
    highAqi: 55,
    browserNotifications: false,
    schedule: DEFAULT_SCHEDULE,
  },
}

function ViewFallback() {
  return (
    <div className="app-card p-16 mt-4 flex items-center justify-center">
      <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--accent)' }} />
    </div>
  )
}

function parseEmbedParams(): { lat: number; lon: number; name: string; style: 'dark' | 'light' | 'glass' } | null {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash) return null
  const p = new URLSearchParams(hash)
  if (p.get('embed') !== '1') return null
  const styleRaw = p.get('style')
  const style: 'dark' | 'light' | 'glass' =
    styleRaw === 'light' || styleRaw === 'glass' ? styleRaw : 'dark'
  return {
    lat: Number(p.get('lat')) || 41.01,
    lon: Number(p.get('lon')) || 28.98,
    name: p.get('name') || 'İstanbul',
    style,
  }
}

export function App() {
  const [embedParams] = useState(parseEmbedParams)

  if (embedParams) {
    return <EmbedShell {...embedParams} />
  }

  return <MainApp />
}

function EmbedShell({
  lat,
  lon,
  name,
  style,
}: {
  lat: number
  lon: number
  name: string
  style: 'dark' | 'light' | 'glass'
}) {
  const [rawSettings] = useLocalStorage<AppSettings>('atmosfera-settings-v1', DEFAULT_SETTINGS)
  const unit = rawSettings?.tempUnit ?? DEFAULT_SETTINGS.tempUnit
  const lang = rawSettings?.language ?? DEFAULT_SETTINGS.language
  return (
    <Suspense fallback={<ViewFallback />}>
      <EmbedWidget lat={lat} lon={lon} name={name} styleMode={style} unit={unit} lang={lang} />
    </Suspense>
  )
}

function MainApp() {
  const [rawSettings, setSettings] = useLocalStorage<AppSettings>('atmosfera-settings-v1', DEFAULT_SETTINGS)
  const settings = useMemo<AppSettings>(
    () => ({
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      alerts: {
        ...DEFAULT_SETTINGS.alerts,
        ...rawSettings?.alerts,
        schedule: {
          ...DEFAULT_SCHEDULE,
          ...rawSettings?.alerts?.schedule,
        },
      },
    }),
    [rawSettings],
  )
  const [savedCities, setSavedCities] = useLocalStorage<CityLocation[]>('atmosfera-cities-v1', DEFAULT_CITIES)
  const [activeCityId, setActiveCityId] = useLocalStorage<string>('atmosfera-active-city-v1', DEFAULT_CITIES[0].id)
  const [tempCity, setTempCity] = useState<CityLocation | null>(null)
  const [activeView, setActiveView] = useState<ViewId>('overview')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [zenOpen, setZenOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  const activeCity = useMemo(() => {
    if (tempCity && tempCity.id === activeCityId) return tempCity
    return savedCities.find((c) => c.id === activeCityId) ?? savedCities[0] ?? DEFAULT_CITIES[0]
  }, [tempCity, savedCities, activeCityId])

  const { bundle, summaries, loading, refreshing, error, refreshAll } = useWeatherData(activeCity, savedCities)

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('theme-switching')
    root.setAttribute('data-theme', settings.theme)
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove('theme-switching'))
    })
    return () => {
      cancelAnimationFrame(raf1)
      root.classList.remove('theme-switching')
    }
  }, [settings.theme])

  useEffect(() => {
    const meta = getLangMeta(settings.language)
    document.documentElement.lang = meta.code
    document.documentElement.dir = meta.dir
  }, [settings.language])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [activeView])

  useEffect(() => {
    const viewOrder: ViewId[] = [
      'overview', 'charts', 'heatmap', 'models', 'radar',
      'trip', 'air', 'astro', 'energy', 'specialist',
    ]
    const themes: AppSettings['theme'][] = ['dynamic', 'pro', 'minimal']
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
        return
      }
      if (e.key === 'Escape') {
        setShortcutsOpen(false)
        return
      }
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen((v) => !v)
        return
      }
      const lower = e.key.toLowerCase()
      if (lower === 't') {
        setSettings((prev) => {
          const next = themes[(themes.indexOf(prev.theme) + 1) % themes.length]
          return { ...prev, theme: next }
        })
        return
      }
      if (lower === 'z' && bundle) {
        setZenOpen((v) => !v)
        return
      }
      if (lower === 's' && bundle) {
        setShareOpen((v) => !v)
        return
      }
      if (e.key >= '1' && e.key <= '9') {
        setActiveView(viewOrder[Number(e.key) - 1])
      } else if (e.key === '0') {
        setActiveView('specialist')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [bundle, setSettings])

  const alerts = useMemo(() => {
    if (!bundle) return []
    return computeAlerts(bundle.forecast, bundle.airQuality, settings.alerts, settings.language)
  }, [bundle, settings.alerts, settings.language])

  const scheduler = useAlertScheduler(activeCity, settings, alerts)
  const pwa = usePwaInstall()
  const ambient = useAmbientSound(
    bundle?.forecast.current.weather_code ?? 1,
    bundle?.forecast.current.wind_speed_10m ?? 10,
  )
  useDynamicTab(
    activeCity.name,
    bundle?.forecast.current.temperature_2m ?? null,
    settings.tempUnit,
    alerts.length,
  )

  // Read deep link params once on mount (#lat=...&lon=...&name=...&view=...&theme=...)
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash) return
    const p = new URLSearchParams(hash)
    const viewParam = p.get('view') as ViewId | null
    const themeParam = p.get('theme') as AppSettings['theme'] | null
    const lat = Number(p.get('lat'))
    const lon = Number(p.get('lon'))
    const name = p.get('name')
    const raf = requestAnimationFrame(() => {
      if (viewParam && ['overview','charts','heatmap','models','radar','trip','air','astro','energy','specialist','cities','settings'].includes(viewParam)) {
        setActiveView(viewParam)
      }
      if (themeParam && ['dynamic','pro','minimal'].includes(themeParam)) {
        setSettings((prev) => ({ ...prev, theme: themeParam }))
      }
      if (!Number.isNaN(lat) && !Number.isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && p.has('lat')) {
        const linked: CityLocation = {
          id: `link-${lat.toFixed(2)}-${lon.toFixed(2)}`,
          name: name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
          country: '',
          latitude: lat,
          longitude: lon,
        }
        setTempCity(linked)
        setActiveCityId(linked.id)
      }
    })
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep URL hash synchronized cleanly
  useEffect(() => {
    const p = new URLSearchParams({
      lat: activeCity.latitude.toFixed(2),
      lon: activeCity.longitude.toFixed(2),
      name: activeCity.name,
      view: activeView,
      theme: settings.theme,
    })
    window.history.replaceState(null, '', `#${p.toString()}`)
  }, [activeCity.latitude, activeCity.longitude, activeCity.name, activeView, settings.theme])

  const handleCopyDeepLink = () => {
    void navigator.clipboard?.writeText(window.location.href).catch(() => {})
  }

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const handleSelectCity = (city: CityLocation) => {
    const existing = savedCities.find(
      (c) => Math.abs(c.latitude - city.latitude) < 0.05 && Math.abs(c.longitude - city.longitude) < 0.05,
    )
    if (existing) {
      setTempCity(null)
      setActiveCityId(existing.id)
    } else {
      setTempCity(city)
      setActiveCityId(city.id)
    }
    if (activeView === 'cities') setActiveView('overview')
  }

  const handleAddCity = (city: CityLocation) => {
    const exists = savedCities.some(
      (c) => Math.abs(c.latitude - city.latitude) < 0.05 && Math.abs(c.longitude - city.longitude) < 0.05,
    )
    if (!exists) setSavedCities((prev) => [...prev, city])
    setTempCity(null)
    setActiveCityId(city.id)
  }

  const handleToggleSaveCity = (city: CityLocation) => {
    const exists = savedCities.some(
      (c) => Math.abs(c.latitude - city.latitude) < 0.05 && Math.abs(c.longitude - city.longitude) < 0.05,
    )
    if (exists) {
      if (savedCities.length > 1) {
        const next = savedCities.filter(
          (c) => !(Math.abs(c.latitude - city.latitude) < 0.05 && Math.abs(c.longitude - city.longitude) < 0.05),
        )
        setSavedCities(next)
        if (activeCity.id === city.id) setActiveCityId(next[0].id)
      }
    } else {
      setSavedCities((prev) => [...prev, city])
      setTempCity(null)
    }
  }

  const handleRemoveCity = (id: string) => {
    if (savedCities.length <= 1) return
    const next = savedCities.filter((c) => c.id !== id)
    setSavedCities(next)
    if (activeCityId === id) setActiveCityId(next[0].id)
  }

  const handleApplyCityPack = (cities: CityLocation[]) => {
    if (cities.length === 0) return
    setSavedCities(cities)
    setTempCity(null)
    setActiveCityId(cities[0].id)
  }

  const handleResetAll = () => {
    clearWeatherCache()
    setSettings(DEFAULT_SETTINGS)
    setSavedCities(DEFAULT_CITIES)
    setTempCity(null)
    setActiveCityId(DEFAULT_CITIES[0].id)
  }

  return (
    <div className="min-h-screen flex relative">
      <SkyCanvas
        weatherCode={bundle?.forecast.current.weather_code ?? 1}
        isDay={(bundle?.forecast.current.is_day ?? 1) === 1}
        windSpeedKmh={bundle?.forecast.current.wind_speed_10m ?? 10}
        theme={settings.theme}
        particlesEnabled={settings.particlesEnabled}
        reducedMotion={settings.reducedMotion}
        sunriseIso={bundle?.forecast.daily.sunrise[0]}
        sunsetIso={bundle?.forecast.daily.sunset[0]}
        currentIso={bundle?.forecast.current.time}
      />

      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        lang={settings.language}
        theme={settings.theme}
        onThemeChange={(theme) => updateSettings({ theme })}
        alertCount={alerts.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          activeCity={activeCity}
          savedCities={savedCities}
          timezone={bundle?.forecast.timezone ?? activeCity.timezone}
          currentTempC={bundle?.forecast.current.temperature_2m ?? null}
          settings={settings}
          alerts={alerts}
          refreshing={refreshing}
          canInstallPwa={pwa.canInstall}
          isOnline={pwa.isOnline}
          onInstallPwa={() => void pwa.promptInstall()}
          onSelectCity={handleSelectCity}
          onToggleSaveCity={handleToggleSaveCity}
          onUpdateSettings={updateSettings}
          onRefresh={() => void refreshAll()}
          onNavigate={setActiveView}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          onOpenShareCard={() => bundle && setShareOpen(true)}
          onOpenZenMode={() => bundle && setZenOpen(true)}
          onOpenMiniWindow={() => bundle && void openMiniWeatherWindow(activeCity, bundle, settings)}
          ambientEnabled={ambient.enabled}
          onToggleAmbient={ambient.toggle}
          onCopyDeepLink={handleCopyDeepLink}
        />

        <main className="relative z-10 flex-1 px-4 lg:px-6 pb-8 main-scroll-pad max-w-[1440px] w-full mx-auto">
          {loading && !bundle ? (
            <div className="app-card p-16 mt-6 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--accent)' }} />
              <div className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, `${activeCity.name} verileri yükleniyor...`, `Loading telemetry for ${activeCity.name}...`)}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Open-Meteo · Copernicus Air Quality · Marine API
              </div>
            </div>
          ) : error && !bundle ? (
            <div className="app-card p-12 mt-6 flex flex-col items-center justify-center text-center gap-3">
              <CloudOff className="w-10 h-10 text-red-400" />
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Hava durumu verilerine ulaşılamadı', 'Could not load weather data')}
              </h2>
              <p className="text-xs max-w-md flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </p>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold cursor-pointer mt-2"
                style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {tr(settings.language, 'Tekrar Dene', 'Try Again')}
              </button>
            </div>
          ) : (
            <Suspense fallback={<ViewFallback />}>
              {activeView === 'overview' && bundle && (
                <OverviewView
                  city={activeCity}
                  bundle={bundle}
                  settings={settings}
                  alerts={alerts}
                  onNavigate={setActiveView}
                  onOpenShareCard={() => setShareOpen(true)}
                />
              )}

              {activeView === 'charts' && bundle && (
                <ChartsView city={activeCity} bundle={bundle} settings={settings} />
              )}

              {activeView === 'heatmap' && bundle && (
                <HeatmapView city={activeCity} bundle={bundle} settings={settings} />
              )}

              {activeView === 'models' && (
                <ModelsView city={activeCity} settings={settings} />
              )}

              {activeView === 'radar' && (
                <RadarMapView
                  activeCity={activeCity}
                  savedCities={savedCities}
                  settings={settings}
                  onSelectCity={handleSelectCity}
                />
              )}

              {activeView === 'trip' && (
                <TripPlannerView
                  activeCity={activeCity}
                  savedCities={savedCities}
                  settings={settings}
                />
              )}

              {activeView === 'air' && bundle && (
                <AirQualityView
                  city={activeCity}
                  bundle={bundle}
                  settings={settings}
                  onUpdateSettings={updateSettings}
                />
              )}

              {activeView === 'astro' && bundle && (
                <AstroHistoryView city={activeCity} bundle={bundle} settings={settings} />
              )}

              {activeView === 'energy' && bundle && (
                <EnergyView city={activeCity} bundle={bundle} settings={settings} />
              )}

              {activeView === 'specialist' && bundle && (
                <SpecialistView city={activeCity} bundle={bundle} settings={settings} />
              )}

              {activeView === 'cities' && (
                <CitiesCompareView
                  activeCity={activeCity}
                  savedCities={savedCities}
                  summaries={summaries}
                  settings={settings}
                  onSelectCity={handleSelectCity}
                  onAddCity={handleAddCity}
                  onRemoveCity={handleRemoveCity}
                  onApplyCityPack={handleApplyCityPack}
                />
              )}

              {activeView === 'settings' && (
                <SettingsView
                  city={activeCity}
                  bundle={bundle}
                  settings={settings}
                  alerts={alerts}
                  alertLog={scheduler.alertLog}
                  lastCheckAt={scheduler.lastCheckAt}
                  nextCheckAt={scheduler.nextCheckAt}
                  isQuietNow={scheduler.isQuietNow}
                  notificationPermission={scheduler.permission}
                  canInstallPwa={pwa.canInstall}
                  pwaInstalled={pwa.installed}
                  isIos={pwa.isIos}
                  onInstallPwa={() => void pwa.promptInstall()}
                  onRunCheckNow={scheduler.runCheckNow}
                  onRequestPermission={scheduler.requestPermission}
                  onClearAlertLog={scheduler.clearLog}
                  onUpdateSettings={updateSettings}
                  onResetAll={handleResetAll}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      <Suspense fallback={null}>
        {paletteOpen && (
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            savedCities={savedCities}
            settings={settings}
            onSelectCity={handleSelectCity}
            onNavigate={setActiveView}
            onUpdateSettings={updateSettings}
            onOpenShareCard={() => bundle && setShareOpen(true)}
            onOpenZenMode={() => bundle && setZenOpen(true)}
            onRefresh={() => void refreshAll()}
          />
        )}
        {shareOpen && bundle && (
          <ShareCardModal
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            city={activeCity}
            bundle={bundle}
            settings={settings}
          />
        )}
        {zenOpen && bundle && (
          <ZenModeOverlay
            open={zenOpen}
            onClose={() => setZenOpen(false)}
            city={activeCity}
            bundle={bundle}
            settings={settings}
            ambientEnabled={ambient.enabled}
            onToggleAmbient={ambient.toggle}
          />
        )}
        {shortcutsOpen && (
          <ShortcutsModal
            open={shortcutsOpen}
            lang={settings.language}
            onClose={() => setShortcutsOpen(false)}
          />
        )}
      </Suspense>
    </div>
  )
}

export default App
