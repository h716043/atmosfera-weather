import { useMemo, useState } from 'react'
import {
  Bell,
  Check,
  Clock,
  Code2,
  Copy,
  Database,
  Download,
  Keyboard,
  Moon,
  Palette,
  Printer,
  RotateCcw,
  Sliders,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react'
import type {
  AlertLogEntry,
  AppSettings,
  CityLocation,
  NotificationSchedule,
  ThemeStyle,
  WeatherAlert,
  WeatherBundle,
} from '../../types/weather'
import { exportHourlyCsv, exportWeatherJson } from '../../utils/export'
import { LANGUAGES, getLocale, t6, tr } from '../../utils/i18n'
import { AlertsBanner } from '../widgets/AlertsBanner'

interface SettingsViewProps {
  city: CityLocation
  bundle: WeatherBundle | null
  settings: AppSettings
  alerts: WeatherAlert[]
  alertLog: AlertLogEntry[]
  lastCheckAt: number | null
  nextCheckAt: number | null
  isQuietNow: boolean
  notificationPermission: NotificationPermission | 'unsupported'
  canInstallPwa: boolean
  pwaInstalled: boolean
  isIos: boolean
  onInstallPwa: () => void
  onRunCheckNow: (bypassCooldown: boolean) => Promise<number>
  onRequestPermission: () => Promise<NotificationPermission | 'unsupported'>
  onClearAlertLog: () => void
  onUpdateSettings: (patch: Partial<AppSettings>) => void
  onResetAll: () => void
}

export function SettingsView({
  city,
  bundle,
  settings,
  alerts,
  alertLog,
  lastCheckAt,
  nextCheckAt,
  isQuietNow,
  notificationPermission,
  canInstallPwa,
  pwaInstalled,
  isIos,
  onInstallPwa,
  onRunCheckNow,
  onRequestPermission,
  onClearAlertLog,
  onUpdateSettings,
  onResetAll,
}: SettingsViewProps) {
  const [checkingNow, setCheckingNow] = useState(false)
  const [lastCheckFeedback, setLastCheckFeedback] = useState<string | null>(null)
  const [embedStyle, setEmbedStyle] = useState<'dark' | 'light' | 'glass'>('dark')
  const [embedCopied, setEmbedCopied] = useState(false)
  const [cacheFeedback, setCacheFeedback] = useState<string | null>(null)
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string; reload?: boolean } | null>(null)

  const handleExportBackup = () => {
    const data: Record<string, string> = {}
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k && k.startsWith('atmosfera-')) {
        const v = window.localStorage.getItem(k)
        if (v != null) data[k] = v
      }
    }
    const payload = {
      app: 'Atmosfer',
      version: 1,
      exportedAt: new Date().toISOString(),
      data,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `atmosfera-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setBackupFeedback({
      ok: true,
      text: tr(settings.language, `${Object.keys(data).length} kayıt yedeklendi.`, `Exported ${Object.keys(data).length} keys.`),
    })
  }

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as { app?: string; data?: Record<string, unknown> }
      if (parsed?.app !== 'Atmosfer' || !parsed.data || typeof parsed.data !== 'object') {
        throw new Error('Invalid backup format')
      }
      let restored = 0
      for (const [k, v] of Object.entries(parsed.data)) {
        if (k.startsWith('atmosfera-') && typeof v === 'string' && v.length < 500_000) {
          window.localStorage.setItem(k, v)
          restored++
        }
      }
      setBackupFeedback({
        ok: true,
        reload: true,
        text: tr(settings.language, `${restored} kayıt geri yüklendi. Uygulamak için sayfayı yenileyin.`, `Restored ${restored} keys. Reload to apply.`),
      })
    } catch {
      setBackupFeedback({
        ok: false,
        text: tr(settings.language, 'Geçersiz yedek dosyası.', 'Invalid backup JSON file.'),
      })
    }
  }

  const storageKb = useMemo(() => {
    void alertLog.length
    void settings
    let bytes = 0
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i) ?? ''
      const v = window.localStorage.getItem(k) ?? ''
      bytes += k.length + v.length
    }
    return Number((bytes / 1024).toFixed(1))
  }, [alertLog.length, settings])

  const embedUrl = `https://hava.yildizhanpos.com/#embed=1&lat=${city.latitude.toFixed(2)}&lon=${city.longitude.toFixed(2)}&name=${encodeURIComponent(city.name)}&style=${embedStyle}`
  const iframeSnippet = `<iframe src="${embedUrl}" width="380" height="215" style="border:0;border-radius:16px;overflow:hidden;" loading="lazy" title="${city.name} Hava Durumu"></iframe>`

  const clearSwCaches = async () => {
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
    setCacheFeedback(tr(settings.language, 'Önbellek temizlendi.', 'Cache cleared.'))
    window.setTimeout(() => setCacheFeedback(null), 2500)
  }

  const themeCards: Array<{
    id: ThemeStyle
    titleTr: string
    titleEn: string
    descTr: string
    descEn: string
    previewBg: string
  }> = [
    {
      id: 'dynamic',
      titleTr: 'Dinamik Canlı (Glassmorphism)',
      titleEn: 'Dynamic Live (Glassmorphism)',
      descTr: 'Gerçek hava durumu ve gün saatine göre değişen canlı gökyüzü, yıldız, bulut, yağmur ve kar animasyonları.',
      descEn: 'Animated live canvas sky adapting to WMO weather codes & day/night with frosted glass cards.',
      previewBg: 'linear-gradient(135deg, #0c4a8a, #266da5 55%, #0f172a)',
    },
    {
      id: 'pro',
      titleTr: 'Pro Meteoroloji Paneli',
      titleEn: 'Pro Meteorology Dashboard',
      descTr: 'Yüksek veri yoğunluklu, keskin çizgili, koyu teknik meteoroloji komuta merkezi görünümü.',
      descEn: 'High-density dark tactical command center with crisp hairlines and monospace telemetry.',
      previewBg: 'linear-gradient(135deg, #070b12, #0e141f 60%, #083344)',
    },
    {
      id: 'minimal',
      titleTr: 'Minimal Ferah (Aydınlık)',
      titleEn: 'Minimal Airy (Light)',
      descTr: 'Temiz, yüksek okunabilirlikli, bol boşluklu ve yumuşak gölgeli modern aydınlık arayüz.',
      descEn: 'Bright, serene, generous whitespace inspired by clean modern weather design.',
      previewBg: 'linear-gradient(135deg, #e0f2fe, #f8fafc 55%, #ffedd5)',
    },
  ]

  const updateAlert = (patch: Partial<AppSettings['alerts']>) =>
    onUpdateSettings({ alerts: { ...settings.alerts, ...patch } })

  const updateSchedule = (patch: Partial<NotificationSchedule>) =>
    updateAlert({ schedule: { ...settings.alerts.schedule, ...patch } })

  const handleEnableNotifications = async () => {
    const perm = await onRequestPermission()
    if (perm === 'granted') {
      updateAlert({ browserNotifications: true })
      const count = await onRunCheckNow(true)
      setLastCheckFeedback(
        t6(settings.language, {
          tr: `Bildirimler açıldı (${count} uyarı kaydedildi).`,
          en: `Notifications enabled (${count} alert(s) logged).`,
          de: `Benachrichtigungen aktiv (${count}).`,
          fr: `Notifications activées (${count}).`,
          es: `Notificaciones activadas (${count}).`,
          ar: `تم تفعيل الإشعارات (${count}).`,
        }),
      )
    }
  }

  const handleManualCheck = async () => {
    setCheckingNow(true)
    try {
      const count = await onRunCheckNow(true)
      setLastCheckFeedback(
        t6(settings.language, {
          tr: `Kontrol tamamlandı — ${count} yeni bildirim kaydı oluşturuldu.`,
          en: `Check finished — ${count} alert(s) dispatched.`,
          de: `Prüfung abgeschlossen — ${count} Warnung(en).`,
          fr: `Vérification terminée — ${count} alerte(s).`,
          es: `Comprobación lista — ${count} alerta(s).`,
          ar: `تم الفحص — تم إرسال ${count} تنبيه(ات).`,
        }),
      )
    } finally {
      setCheckingNow(false)
    }
  }

  const fmtTime = (ts: number | null) =>
    ts
      ? new Date(ts).toLocaleTimeString(getLocale(settings.language), {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '--:--'

  const sched = settings.alerts.schedule

  return (
    <div className="flex flex-col gap-4 animate-view">
      {/* PWA Install Banner / Card */}
      <div className="app-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--accent-soft)' }}>
            <Smartphone className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h2 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Uygulama Olarak Kur (PWA & Çevrimdışı Mod)',
                en: 'Install as App (PWA & Offline Mode)',
                de: 'Als App installieren (PWA & Offline)',
                fr: 'Installer comme application (PWA)',
                es: 'Instalar como app (PWA y sin conexión)',
                ar: 'التثبيت كتطبيق (PWA ووضع عدم الاتصال)',
              })}
            </h2>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {pwaInstalled
                ? t6(settings.language, {
                    tr: 'Atmosfer cihazınızda uygulama modunda çalışıyor.',
                    en: 'Atmosfer is already running in standalone app mode.',
                    de: 'Atmosfer läuft bereits als App.',
                    fr: 'Atmosfer est déjà installé.',
                    es: 'Atmosfer ya está instalado.',
                    ar: 'التطبيق مثبت ويعمل في الوضع المستقل.',
                  })
                : isIos
                  ? t6(settings.language, {
                      tr: 'iPhone/iPad: Safari Paylaş düğmesine basıp "Ana Ekrana Ekle" seçeneğini seçin.',
                      en: 'iPhone/iPad: Tap Share in Safari and choose "Add to Home Screen".',
                      de: 'iOS: In Safari Teilen → „Zum Home-Bildschirm“.',
                      fr: 'iOS : Dans Safari Partager → « Sur l’écran d’accueil ».',
                      es: 'iOS: En Safari Compartir → "Añadir a pantalla de inicio".',
                      ar: 'iOS: اضغط مشاركة في Safari ثم "إضافة إلى الشاشة الرئيسية".',
                    })
                  : t6(settings.language, {
                      tr: 'Telefonunuza veya bilgisayarınıza kurup çevrimdışı önbellekle hızlıca açın.',
                      en: 'Install on mobile or desktop with offline Service Worker caching.',
                      de: 'Auf Handy oder PC installieren mit Offline-Cache.',
                      fr: 'Installez sur mobile ou bureau avec cache hors ligne.',
                      es: 'Instala en móvil o escritorio con caché sin conexión.',
                      ar: 'ثبّت التطبيق على الهاتف أو الكمبيوتر مع دعم العمل دون إنترنت.',
                    })}
            </p>
          </div>
        </div>

        {pwaInstalled ? (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold" style={{ background: 'rgba(16,185,129,0.18)', color: '#10b981' }}>
            <Check className="w-3.5 h-3.5" />
            {t6(settings.language, { tr: 'Kurulu', en: 'Installed', de: 'Installiert', fr: 'Installé', es: 'Instalado', ar: 'مثبت' })}
          </span>
        ) : canInstallPwa ? (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            <Download className="w-4 h-4" />
            {tr(settings.language, 'Cihazıma Kur', 'Install App')}
          </button>
        ) : (
          <span className="app-pill px-3 py-1.5 rounded-full text-[11px] font-medium">
            {t6(settings.language, { tr: 'Manifest & SW Hazır', en: 'Manifest & SW Ready', de: 'PWA bereit', fr: 'PWA prêt', es: 'PWA listo', ar: 'جاهز للتثبيت' })}
          </span>
        )}
      </div>

      {/* Theme Style Selector */}
      <div className="app-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Tasarım Stili & Görünüm', 'Design Theme & Appearance')}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'İstediğiniz anda üç tam tasarım dili arasında geçiş yapın.', 'Switch between all three complete interface styles instantly.')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {themeCards.map((card) => {
            const active = settings.theme === card.id
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: card.id })}
                className="text-left rounded-2xl p-3.5 transition-all cursor-pointer relative overflow-hidden"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                  border: active ? '2px solid var(--accent)' : '1px solid var(--border-color)',
                }}
              >
                <div className="h-20 rounded-xl mb-3 relative overflow-hidden border border-white/15" style={{ background: card.previewBg }}>
                  <div className="absolute bottom-2 left-2 right-2 h-6 rounded-lg bg-white/15 backdrop-blur-sm border border-white/20" />
                  {active && (
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center bg-sky-400 text-slate-950">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="font-display font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  {tr(settings.language, card.titleTr, card.titleEn)}
                </div>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {tr(settings.language, card.descTr, card.descEn)}
                </p>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-4 mt-4 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={settings.particlesEnabled}
              onChange={(e) => onUpdateSettings({ particlesEnabled: e.target.checked })}
              className="accent-sky-400"
            />
            {tr(settings.language, 'Canlı gökyüzü parçacıkları (yağmur / kar / bulut / yıldız)', 'Live canvas particles (rain / snow / clouds / stars)')}
          </label>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
              className="accent-sky-400"
            />
            {tr(settings.language, 'Hareketi azalt (performans modu)', 'Reduce motion (performance mode)')}
          </label>
        </div>
      </div>

      {/* Units & 6-Language Selector */}
      <div className="app-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
            {tr(settings.language, 'Ölçü Birimleri & Dil', 'Units & Language')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="sm:col-span-2 lg:col-span-3">
            <div className="font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {tr(settings.language, 'Dil (6 Dil · Arapça RTL destekli)', 'Language (6 Languages · Arabic RTL)')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGES.map((l) => {
                const active = settings.language === l.code
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => onUpdateSettings({ language: l.code })}
                    className="px-3.5 py-1.5 rounded-full font-semibold cursor-pointer transition-all"
                    style={{
                      background: active ? 'var(--accent)' : 'var(--surface-subtle)',
                      color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {l.label} · {l.native}
                  </button>
                )
              })}
            </div>
          </div>

          {([
            {
              label: tr(settings.language, 'Sıcaklık', 'Temperature Unit'),
              value: settings.tempUnit,
              options: [
                { v: 'C', l: 'Celsius (°C)' },
                { v: 'F', l: 'Fahrenheit (°F)' },
              ],
              onChange: (v: string) => onUpdateSettings({ tempUnit: v as AppSettings['tempUnit'] }),
            },
            {
              label: tr(settings.language, 'Rüzgâr Hızı', 'Wind Speed'),
              value: settings.windUnit,
              options: [
                { v: 'kmh', l: 'km/h' },
                { v: 'ms', l: 'm/s' },
                { v: 'mph', l: 'mph' },
                { v: 'kt', l: 'kt' },
              ],
              onChange: (v: string) => onUpdateSettings({ windUnit: v as AppSettings['windUnit'] }),
            },
            {
              label: tr(settings.language, 'Basınç', 'Pressure'),
              value: settings.pressureUnit,
              options: [
                { v: 'hPa', l: 'hPa' },
                { v: 'mmHg', l: 'mmHg' },
                { v: 'inHg', l: 'inHg' },
              ],
              onChange: (v: string) => onUpdateSettings({ pressureUnit: v as AppSettings['pressureUnit'] }),
            },
            {
              label: tr(settings.language, 'Mesafe & Yağış', 'Distance & Precip'),
              value: settings.distanceUnit,
              options: [
                { v: 'km', l: 'km / mm' },
                { v: 'mi', l: 'mi / in' },
              ],
              onChange: (v: string) =>
                onUpdateSettings({
                  distanceUnit: v === 'mi' ? 'mi' : 'km',
                  precipUnit: v === 'mi' ? 'in' : 'mm',
                }),
            },
            {
              label: tr(settings.language, 'Saat Formatı', 'Time Format'),
              value: settings.timeFormat,
              options: [
                { v: '24h', l: '24h' },
                { v: '12h', l: '12 AM/PM' },
              ],
              onChange: (v: string) => onUpdateSettings({ timeFormat: v as AppSettings['timeFormat'] }),
            },
          ]).map((grp) => (
            <div key={grp.label}>
              <div className="font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>{grp.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {grp.options.map((opt) => {
                  const active = grp.value === opt.v
                  return (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => grp.onChange(opt.v)}
                      className="px-3 py-1.5 rounded-full font-medium cursor-pointer transition-all"
                      style={{
                        background: active ? 'var(--accent)' : 'var(--surface-subtle)',
                        color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      {opt.l}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Notification Scheduler */}
      <div className="app-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {t6(settings.language, {
                  tr: 'Masaüstü Bildirim Zamanlayıcısı',
                  en: 'Desktop Notification Scheduler',
                  de: 'Benachrichtigungs-Zeitplan',
                  fr: 'Planificateur de notifications',
                  es: 'Programador de notificaciones',
                  ar: 'مجدول إشعارات سطح المكتب',
                })}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t6(settings.language, {
                  tr: 'Belirlediğiniz aralıkta hava koşullarını sessizce denetler; tekrar eden uyarıları engeller.',
                  en: 'Polls conditions on schedule with cooldown deduplication and quiet hours.',
                  de: 'Prüft regelmäßig mit Abklingzeit und Ruhezeiten.',
                  fr: 'Vérifie périodiquement avec délai anti-spam et heures calmes.',
                  es: 'Comprueba periódicamente con horas silenciosas.',
                  ar: 'يفحص الطقس تلقائياً مع منع التكرار وساعات الهدوء.',
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: 'var(--text-primary)' }}>
              <input
                type="checkbox"
                checked={sched.enabled}
                onChange={(e) => updateSchedule({ enabled: e.target.checked })}
                className="accent-sky-400"
              />
              {tr(settings.language, 'Zamanlayıcı Aktif', 'Enabled')}
            </label>
            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className="app-pill px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
            >
              {notificationPermission === 'granted'
                ? t6(settings.language, { tr: 'İzin Verildi ✓', en: 'Permitted ✓', de: 'Erlaubt ✓', fr: 'Autorisé ✓', es: 'Permitido ✓', ar: 'مسموح ✓' })
                : t6(settings.language, { tr: 'Bildirim İzni Al', en: 'Allow Notifications', de: 'Erlauben', fr: 'Autoriser', es: 'Permitir', ar: 'السماح بالإشعارات' })}
            </button>
            <button
              type="button"
              disabled={checkingNow}
              onClick={() => void handleManualCheck()}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
            >
              {checkingNow
                ? '...'
                : t6(settings.language, { tr: 'Şimdi Kontrol Et', en: 'Check Now', de: 'Jetzt prüfen', fr: 'Vérifier', es: 'Comprobar', ar: 'فحص الآن' })}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs mb-4">
          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
              {t6(settings.language, { tr: 'Kontrol Aralığı', en: 'Check Interval', de: 'Intervall', fr: 'Intervalle', es: 'Intervalo', ar: 'فترة الفحص' })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([15, 30, 60, 180] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateSchedule({ intervalMinutes: m })}
                  className="px-2.5 py-1 rounded-full font-mono-num font-semibold cursor-pointer"
                  style={{
                    background: sched.intervalMinutes === m ? 'var(--accent)' : 'var(--surface)',
                    color: sched.intervalMinutes === m ? 'var(--btn-text)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {m < 60 ? `${m}m` : `${m / 60}h`}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
              {t6(settings.language, { tr: 'Tekrar Engelleme (Cooldown)', en: 'Cooldown Dedupe', de: 'Abklingzeit', fr: 'Anti-répétition', es: 'Espera', ar: 'منع التكرار' })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([30, 60, 180, 360] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateSchedule({ cooldownMinutes: m })}
                  className="px-2.5 py-1 rounded-full font-mono-num font-semibold cursor-pointer"
                  style={{
                    background: sched.cooldownMinutes === m ? 'var(--accent)' : 'var(--surface)',
                    color: sched.cooldownMinutes === m ? 'var(--btn-text)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {m < 60 ? `${m}m` : `${m / 60}h`}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <label className="flex items-center justify-between font-semibold mb-2 cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <span className="flex items-center gap-1"><Moon className="w-3.5 h-3.5" /> {t6(settings.language, { tr: 'Sessiz Saatler', en: 'Quiet Hours', de: 'Ruhezeit', fr: 'Heures calmes', es: 'Silencio', ar: 'ساعات الهدوء' })}</span>
              <input
                type="checkbox"
                checked={sched.quietHoursEnabled}
                onChange={(e) => updateSchedule({ quietHoursEnabled: e.target.checked })}
                className="accent-sky-400"
              />
            </label>
            <div className="flex items-center gap-2 font-mono-num">
              <select
                value={sched.quietStartHour}
                onChange={(e) => updateSchedule({ quietStartHour: Number(e.target.value) })}
                className="rounded-lg px-2 py-1 bg-transparent border outline-none"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                {Array.from({ length: 24 }, (_, hr) => (
                  <option key={hr} value={hr} style={{ background: '#0f172a', color: '#f8fafc' }}>
                    {String(hr).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
              <span>→</span>
              <select
                value={sched.quietEndHour}
                onChange={(e) => updateSchedule({ quietEndHour: Number(e.target.value) })}
                className="rounded-lg px-2 py-1 bg-transparent border outline-none"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                {Array.from({ length: 24 }, (_, hr) => (
                  <option key={hr} value={hr} style={{ background: '#0f172a', color: '#f8fafc' }}>
                    {String(hr).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl flex flex-col justify-between" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>{t6(settings.language, { tr: 'Son kontrol', en: 'Last check', de: 'Zuletzt', fr: 'Dernier', es: 'Último', ar: 'آخر فحص' })}</span>
              <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>{fmtTime(lastCheckAt)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>{t6(settings.language, { tr: 'Sonraki', en: 'Next', de: 'Nächster', fr: 'Suivant', es: 'Próximo', ar: 'التالي' })}</span>
              <span className="font-mono-num font-semibold" style={{ color: 'var(--accent)' }}>{fmtTime(nextCheckAt)}</span>
            </div>
            <div className="text-[10px] font-semibold mt-1" style={{ color: isQuietNow ? '#fbbf24' : '#10b981' }}>
              {isQuietNow
                ? t6(settings.language, { tr: 'Sessiz saat modu aktif', en: 'Quiet hours active', de: 'Ruhezeit aktiv', fr: 'Mode silencieux actif', es: 'Modo silencio activo', ar: 'وضع الهدوء مفعّل' })
                : t6(settings.language, { tr: 'Bildirimler hazır', en: 'Ready to alert', de: 'Bereit', fr: 'Prêt', es: 'Listo', ar: 'جاهز للتنبيه' })}
            </div>
          </div>
        </div>

        {lastCheckFeedback && (
          <div className="text-xs px-3.5 py-2 rounded-xl mb-3" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            {lastCheckFeedback}
          </div>
        )}

        {/* Alert Log */}
        <div className="pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t6(settings.language, {
                tr: `Bildirim Geçmişi (${alertLog.length})`,
                en: `Notification History (${alertLog.length})`,
                de: `Verlauf (${alertLog.length})`,
                fr: `Historique (${alertLog.length})`,
                es: `Historial (${alertLog.length})`,
                ar: `سجل التنبيهات (${alertLog.length})`,
              })}
            </span>
            {alertLog.length > 0 && (
              <button
                type="button"
                onClick={onClearAlertLog}
                className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer text-red-400 hover:opacity-80"
              >
                <Trash2 className="w-3 h-3" />
                {t6(settings.language, { tr: 'Temizle', en: 'Clear', de: 'Löschen', fr: 'Effacer', es: 'Limpiar', ar: 'مسح' })}
              </button>
            )}
          </div>
          {alertLog.length === 0 ? (
            <div className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Henüz kaydedilmiş zamanlanmış bildirim yok.',
                en: 'No scheduled notifications logged yet.',
                de: 'Noch keine Benachrichtigungen protokolliert.',
                fr: 'Aucune notification enregistrée.',
                es: 'Aún no hay notificaciones registradas.',
                ar: 'لا توجد إشعارات مسجلة بعد.',
              })}
            </div>
          ) : (
            <div className="max-h-44 overflow-y-auto flex flex-col gap-1.5">
              {alertLog.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs"
                  style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
                >
                  <div className="min-w-0">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{entry.title}</span>
                    <span className="mx-1.5" style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{entry.city}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono-num">
                    {entry.value && <span style={{ color: 'var(--accent)' }}>{entry.value}</span>}
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{fmtTime(entry.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Alert Thresholds */}
      <div className="app-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Özel Hava Uyarı Eşikleri', 'Custom Weather Alert Thresholds')}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, 'Koşullar bu sınırları aştığında uygulama içi uyarı banner’ı ve bildirim oluşur.', 'Triggers alerts when live or 24h forecast crosses these thresholds.')}
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: 'var(--text-primary)' }}>
            <input
              type="checkbox"
              checked={settings.alerts.enabled}
              onChange={(e) => updateAlert({ enabled: e.target.checked })}
              className="accent-sky-400"
            />
            {tr(settings.language, 'Uyarılar Açık', 'Enabled')}
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs mb-5">
          {[
            { label: tr(settings.language, 'Yüksek Sıcaklık (°C)', 'High Temp (°C)'), val: settings.alerts.highTempC, min: 15, max: 48, key: 'highTempC' as const },
            { label: tr(settings.language, 'Düşük Sıcaklık (°C)', 'Low Temp (°C)'), val: settings.alerts.lowTempC, min: -25, max: 15, key: 'lowTempC' as const },
            { label: tr(settings.language, 'Kuvvetli Rüzgâr (km/h)', 'Strong Wind (km/h)'), val: settings.alerts.highWindKmh, min: 15, max: 120, key: 'highWindKmh' as const },
            { label: tr(settings.language, 'Yağış Olasılığı (%)', 'Rain Probability (%)'), val: settings.alerts.rainProbPct, min: 10, max: 100, key: 'rainProbPct' as const },
            { label: tr(settings.language, 'Yüksek UV Eşiği', 'High UV Threshold'), val: settings.alerts.highUv, min: 2, max: 12, key: 'highUv' as const },
            { label: tr(settings.language, 'Hava Kalitesi (EU AQI)', 'Air Quality (EU AQI)'), val: settings.alerts.highAqi, min: 20, max: 150, key: 'highAqi' as const },
          ].map((ctrl) => (
            <div key={ctrl.key} className="p-3.5 rounded-2xl" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
              <div className="flex justify-between font-medium mb-2">
                <span style={{ color: 'var(--text-secondary)' }}>{ctrl.label}</span>
                <span className="font-mono-num font-bold" style={{ color: 'var(--accent)' }}>{ctrl.val}</span>
              </div>
              <input
                type="range"
                className="app-range w-full"
                min={ctrl.min}
                max={ctrl.max}
                value={ctrl.val}
                onChange={(e) => updateAlert({ [ctrl.key]: Number(e.target.value) })}
              />
            </div>
          ))}
        </div>

        <h3 className="text-sm font-semibold mb-2.5" style={{ color: 'var(--text-primary)' }}>
          {tr(settings.language, `Aktif Uyarılar (${alerts.length})`, `Active Alerts (${alerts.length})`)}
        </h3>
        {alerts.length > 0 ? (
          <AlertsBanner alerts={alerts} />
        ) : (
          <div className="p-4 rounded-2xl text-xs" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}>
            {tr(settings.language, 'Şu anda eşiklerinizi aşan aktif bir hava uyarısı bulunmuyor.', 'No active weather alerts exceeding your thresholds right now.')}
          </div>
        )}
      </div>

      {/* Embed Widget Code Generator (iframe) */}
      <div className="app-card p-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                {tr(settings.language, 'Sitenize Ekleyin (iframe Widget)', 'Embed Weather Widget (iframe)')}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr(settings.language, `${city.name} canlı hava kartını yildizhanpos.com veya başka bir web sitesine gömün.`, `Embed ${city.name} live weather card into any site.`)}
              </p>
            </div>
          </div>
          <div className="inline-flex p-1 rounded-full gap-0.5 text-xs" style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}>
            {(['dark', 'light', 'glass'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setEmbedStyle(st)}
                className="px-3 py-1 rounded-full font-semibold cursor-pointer capitalize"
                style={{
                  background: embedStyle === st ? 'var(--accent)' : 'transparent',
                  color: embedStyle === st ? 'var(--btn-text)' : 'var(--text-secondary)',
                }}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <pre
          className="p-3.5 rounded-2xl text-[11px] font-mono-num overflow-x-auto"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}
        >
          {iframeSnippet}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Database className="w-4 h-4" />
            <span>{tr(settings.language, 'Yerel veri boyutu', 'Local storage')}: <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>{storageKb} KB</strong></span>
            <button
              type="button"
              onClick={() => void clearSwCaches()}
              className="underline cursor-pointer hover:opacity-80"
              style={{ color: 'var(--accent)' }}
            >
              {tr(settings.language, 'Önbelleği Temizle', 'Clear Cache')}
            </button>
            {cacheFeedback && (
              <span className="text-emerald-400 font-medium">{cacheFeedback}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(iframeSnippet).catch(() => {})
              setEmbedCopied(true)
              window.setTimeout(() => setEmbedCopied(false), 1800)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            {embedCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {embedCopied ? tr(settings.language, 'Kopyalandı', 'Copied') : tr(settings.language, 'Kodu Kopyala', 'Copy Snippet')}
          </button>
        </div>
      </div>

      {/* Full Backup / Restore (Settings, Cities, Diary) */}
      <div className="app-card p-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
              {tr(settings.language, 'Yedekleme & Geri Yükleme (Ayarlar + Günlük)', 'Backup & Restore (Settings + Diary)')}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr(settings.language, 'Kayıtlı şehirler, uyarı eşikleri, özel düzen ve Hava Günlüğü kayıtlarını tek .json dosyasıyla taşıyın.', 'Move saved cities, alert thresholds, layout & Weather Diary across devices via one .json file.')}
            </p>
          </div>
          <span className="app-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium">
            <Keyboard className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            {tr(settings.language, 'Kısayollar için', 'Press')} <kbd className="font-mono-num font-bold">?</kbd>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            <Download className="w-3.5 h-3.5" />
            {tr(settings.language, 'Tam Yedek İndir (.json)', 'Export Backup (.json)')}
          </button>

          <label className="app-pill inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            {tr(settings.language, 'Yedekten Geri Yükle', 'Restore Backup')}
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                void handleImportBackup(e.target.files?.[0])
                e.currentTarget.value = ''
              }}
            />
          </label>

          {backupFeedback && (
            <span className={`text-xs font-medium flex items-center gap-2 ${backupFeedback.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
              {backupFeedback.text}
              {backupFeedback.reload && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="underline cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  {tr(settings.language, 'Yenile', 'Reload')}
                </button>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Data Export & Reset */}
      <div className="app-card p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!bundle}
            onClick={() => bundle && exportHourlyCsv(city, bundle)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            <Download className="w-3.5 h-3.5" />
            {tr(settings.language, '7 Günlük CSV İndir', 'Export 7d CSV')}
          </button>
          <button
            type="button"
            disabled={!bundle}
            onClick={() => bundle && exportWeatherJson(city, bundle)}
            className="app-pill inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {tr(settings.language, 'Tam JSON Raporu İndir', 'Export Full JSON')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="app-pill inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {tr(settings.language, 'Rapor Yazdır / PDF', 'Print / Save PDF')}
          </button>
        </div>

        <button
          type="button"
          onClick={onResetAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer hover:bg-red-500/20"
          style={{ border: '1px solid rgba(239,68,68,0.4)', color: '#f87171' }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {tr(settings.language, 'Varsayılanlara Sıfırla', 'Reset Defaults')}
        </button>
      </div>
    </div>
  )
}
