import type { Language, ViewId } from '../types/weather'

export interface LanguageMeta {
  code: Language
  label: string
  native: string
  dir: 'ltr' | 'rtl'
  locale: string
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'tr', label: 'TR', native: 'Türkçe', dir: 'ltr', locale: 'tr-TR' },
  { code: 'en', label: 'EN', native: 'English', dir: 'ltr', locale: 'en-US' },
  { code: 'de', label: 'DE', native: 'Deutsch', dir: 'ltr', locale: 'de-DE' },
  { code: 'fr', label: 'FR', native: 'Français', dir: 'ltr', locale: 'fr-FR' },
  { code: 'es', label: 'ES', native: 'Español', dir: 'ltr', locale: 'es-ES' },
  { code: 'ar', label: 'AR', native: 'العربية', dir: 'rtl', locale: 'ar-EG' },
]

export function getLangMeta(lang: Language): LanguageMeta {
  return LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0]
}

export function getLocale(lang: Language): string {
  return getLangMeta(lang).locale
}

export type MultiText = {
  tr: string
  en: string
  de?: string
  fr?: string
  es?: string
  ar?: string
}

export function t6(lang: Language, map: MultiText): string {
  return map[lang] ?? map.en ?? map.tr
}

// Compact translation table for UI phrases so existing tr(lang, trText, enText) calls automatically localize into DE/FR/ES/AR!
const PHRASE_I18N: Record<string, { de?: string; fr?: string; es?: string; ar?: string }> = {
  // Common & Header
  'Search any city worldwide...': { de: 'Stadt weltweit suchen...', fr: 'Rechercher une ville...', es: 'Buscar ciudad en todo el mundo...', ar: 'ابحث عن أي مدينة في العالم...' },
  'Search Results': { de: 'Suchergebnisse', fr: 'Résultats de recherche', es: 'Resultados de búsqueda', ar: 'نتائج البحث' },
  'Saved Cities': { de: 'Gespeicherte Städte', fr: 'Villes enregistrées', es: 'Ciudades guardadas', ar: 'المدن المحفوظة' },
  'No cities found': { de: 'Keine Städte gefunden', fr: 'Aucune ville trouvée', es: 'No se encontraron ciudades', ar: 'لم يتم العثور على مدن' },
  'Use My Location': { de: 'Meinen Standort nutzen', fr: 'Ma position (GPS)', es: 'Usar mi ubicación', ar: 'استخدام موقعي (GPS)' },
  'Refresh Data': { de: 'Daten aktualisieren', fr: 'Actualiser les données', es: 'Actualizar datos', ar: 'تحديث البيانات' },
  'Interface Style': { de: 'Designstil', fr: 'Style d’interface', es: 'Estilo de interfaz', ar: 'نمط الواجهة' },
  'Weather Intelligence': { de: 'Wetterzentrale', fr: 'Station Météo', es: 'Estación Meteorológica', ar: 'محطة الأرصاد' },
  'Offline Mode': { de: 'Offline-Modus', fr: 'Mode hors ligne', es: 'Modo sin conexión', ar: 'وضع عدم الاتصال' },
  'Install App': { de: 'App installieren', fr: 'Installer l’app', es: 'Instalar app', ar: 'تثبيت التطبيق' },
  'Alerts & Settings': { de: 'Warnungen & Einstellungen', fr: 'Alertes & Réglages', es: 'Alertas y ajustes', ar: 'التنبيهات والإعدادات' },

  // Overview
  'Feels like': { de: 'Gefühlt', fr: 'Ressenti', es: 'Sensación', ar: 'المحسوسة' },
  'Air Quality': { de: 'Luftqualität', fr: 'Qualité de l’air', es: 'Calidad del aire', ar: 'جودة الهواء' },
  'Index': { de: 'Index', fr: 'Indice', es: 'Índice', ar: 'مؤشر' },
  'Wind': { de: 'Wind', fr: 'Vent', es: 'Viento', ar: 'الرياح' },
  'Wind & Gusts': { de: 'Wind & Böen', fr: 'Vent & Rafales', es: 'Viento y ráfagas', ar: 'الرياح والهبات' },
  'Pressure': { de: 'Luftdruck', fr: 'Pression', es: 'Presión', ar: 'الضغط الجوي' },
  // New modules: Heatmap, Trip, Command Palette, Assistant, Share Card, Layout
  'Trip Planner': { de: 'Routenwetter', fr: 'Météo Trajet', es: 'Ruta Meteorológica', ar: 'طقس الرحلة' },
  'Heatmap': { de: 'Heatmap', fr: 'Carte Thermique', es: 'Mapa de Calor', ar: 'خريطة حرارية' },
  'Customize Layout': { de: 'Layout anpassen', fr: 'Personnaliser', es: 'Personalizar', ar: 'تخصيص الواجهة' },
  'Done Editing': { de: 'Fertig', fr: 'Terminé', es: 'Listo', ar: 'تم' },
  'Share Card': { de: 'Teilen-Karte', fr: 'Carte partage', es: 'Tarjeta', ar: 'بطاقة مشاركة' },
  'Daily Briefing': { de: 'Tagesbriefing', fr: 'Briefing du jour', es: 'Resumen diario', ar: 'ملخص اليوم' },
  'Command Palette': { de: 'Befehlspalette', fr: 'Palette de commandes', es: 'Paleta de comandos', ar: 'لوحة الأوامر' },
  'Search commands or cities...': { de: 'Befehle oder Städte suchen...', fr: 'Chercher commande ou ville...', es: 'Buscar comando o ciudad...', ar: 'ابحث عن أمر أو مدينة...' },
  'Open': { de: 'Öffnen', fr: 'Ouvrir', es: 'Abrir', ar: 'فتح' },
  'Low': { de: 'Niedrig', fr: 'Faible', es: 'Bajo', ar: 'منخفض' },
  'Moderate': { de: 'Mäßig', fr: 'Modéré', es: 'Moderado', ar: 'معتدل' },
  'High': { de: 'Hoch', fr: 'Élevé', es: 'Alto', ar: 'مرتفع' },
  'Very High': { de: 'Sehr hoch', fr: 'Très élevé', es: 'Muy alto', ar: 'مرتفع جداً' },
  'Extreme': { de: 'Extrem', fr: 'Extrême', es: 'Extremo', ar: 'شديد' },
  'Calm': { de: 'Windstill', fr: 'Calme', es: 'Calma', ar: 'هادئ' },
  'Gusts': { de: 'Böen', fr: 'Rafales', es: 'Ráfagas', ar: 'هبات' },
  '80m Wind': { de: '80m Wind', fr: 'Vent 80m', es: 'Viento 80m', ar: 'رياح 80م' },
  'Clear view': { de: 'Klare Sicht', fr: 'Vue dégagée', es: 'Buena visibilidad', ar: 'رؤية واضحة' },
  'Reduced view': { de: 'Eingeschränkte Sicht', fr: 'Visibilité réduite', es: 'Visibilidad reducida', ar: 'رؤية محدودة' },
  'No data': { de: 'Keine Daten', fr: 'Aucune donnée', es: 'Sin datos', ar: 'لا توجد بيانات' },
  'Astronomy →': { de: 'Astronomie →', fr: 'Astronomie →', es: 'Astronomía →', ar: 'الفلك ←' },
  'Humidity': { de: 'Luftfeuchtigkeit', fr: 'Humidité', es: 'Humedad', ar: 'الرطوبة' },
  'Dew point': { de: 'Taupunkt', fr: 'Point de rosée', es: 'Punto de rocío', ar: 'نقطة الندى' },
  'Visibility': { de: 'Sichtweite', fr: 'Visibilité', es: 'Visibilidad', ar: 'مدى الرؤية' },
  'Cloud Cover': { de: 'Bewölkung', fr: 'Nuages', es: 'Nubosidad', ar: 'الغيوم' },
  'Precipitation': { de: 'Niederschlag', fr: 'Précipitations', es: 'Precipitación', ar: 'الهطول' },
  'Today total': { de: 'Heute gesamt', fr: 'Total 24h', es: 'Total hoy', ar: 'مجموع اليوم' },
  'Solar Path': { de: 'Sonnenbahn', fr: 'Course solaire', es: 'Trayectoria solar', ar: 'مسار الشمس' },
  'Moon Phase': { de: 'Mondphase', fr: 'Phase lunaire', es: 'Fase lunar', ar: 'طور القمر' },
  'Illumination': { de: 'Beleuchtung', fr: 'Illumination', es: 'Iluminación', ar: 'الإضاءة' },
  'Next Full Moon': { de: 'Nächster Vollmond', fr: 'Prochaine pleine lune', es: 'Próxima luna llena', ar: 'البدر القادم' },
  'Hourly Forecast (24 Hours)': { de: 'Stündliche Vorhersage (24 Std.)', fr: 'Prévisions horaires (24h)', es: 'Pronóstico por horas (24h)', ar: 'التوقعات الساعية (24 ساعة)' },
  '14-Day Extended Forecast': { de: '14-Tage-Vorhersage', fr: 'Prévisions à 14 jours', es: 'Pronóstico a 14 días', ar: 'توقعات 14 يوماً' },
  'Click any day to inspect full details': { de: 'Tag anklicken für Details', fr: 'Cliquez sur un jour pour les détails', es: 'Haz clic en un día para ver detalles', ar: 'انقر على أي يوم لعرض التفاصيل' },
  'Smart Advice & Activity Scores': { de: 'Empfehlungen & Aktivitätswerte', fr: 'Conseils & Scores d’activité', es: 'Consejos y puntuaciones', ar: 'نصائح ذكية وتقييم الأنشطة' },
  'See all': { de: 'Alle', fr: 'Tout voir', es: 'Ver todo', ar: 'عرض الكل' },
  'Now': { de: 'Jetzt', fr: 'Maint.', es: 'Ahora', ar: 'الآن' },
  'Rising ↑': { de: 'Steigend ↑', fr: 'En hausse ↑', es: 'Subiendo ↑', ar: 'يرتفع ↑' },
  'Falling ↓': { de: 'Fallend ↓', fr: 'En baisse ↓', es: 'Bajando ↓', ar: 'ينخفض ↓' },
  'Steady →': { de: 'Stabil →', fr: 'Stable →', es: 'Estable →', ar: 'مستقر →' },
  'Open Live Radar & Wind Map': { de: 'Live-Radar & Windkarte öffnen', fr: 'Ouvrir le radar & vent en direct', es: 'Abrir radar y mapa de viento', ar: 'فتح الرادار المباشر وخريطة الرياح' },
  'Animated RainViewer frames & live Open-Meteo grid': { de: 'RainViewer-Animation & Live-Open-Meteo-Raster', fr: 'Radar RainViewer & grille Open-Meteo', es: 'Radar RainViewer y malla Open-Meteo', ar: 'إطارات RainViewer وشبكة Open-Meteo المباشرة' },

  // Charts
  'Advanced Meteorology Charts': { de: 'Erweiterte Wetterdiagramme', fr: 'Graphiques météo avancés', es: 'Gráficos meteorológicos avanzados', ar: 'رسوم بيانية متقدمة للأرصاد' },
  'Interactive hourly & 14-day time series': { de: 'Interaktive Stunden- & 14-Tage-Reihen', fr: 'Séries horaires & 14 jours interactives', es: 'Series horarias y de 14 días interactivas', ar: 'سلاسل زمنية تفاعلية للساعات و14 يوماً' },
  'Temp & Dew': { de: 'Temp & Taupunkt', fr: 'Temp & Rosée', es: 'Temp y rocío', ar: 'الحرارة والندى' },
  'Wind & Rose': { de: 'Wind & Windrose', fr: 'Vent & Rose', es: 'Viento y rosa', ar: 'الرياح والوردة' },
  'Pressure & Cloud': { de: 'Druck & Wolken', fr: 'Pression & Nuages', es: 'Presión y nubes', ar: 'الضغط والغيوم' },
  'Solar & UV': { de: 'Sonne & UV', fr: 'Soleil & UV', es: 'Solar y UV', ar: 'الشمس والأشعة' },
  '14-Day Summary': { de: '14-Tage-Übersicht', fr: 'Résumé 14 jours', es: 'Resumen 14 días', ar: 'ملخص 14 يوماً' },
  'Combined': { de: 'Kombiniert', fr: 'Combiné', es: 'Combinado', ar: 'مدمج' },
  'Temperature': { de: 'Temperatur', fr: 'Température', es: 'Temperatura', ar: 'الحرارة' },
  'Feels Like': { de: 'Gefühlt', fr: 'Ressenti', es: 'Sensación', ar: 'المحسوسة' },
  'Dew Point': { de: 'Taupunkt', fr: 'Point de rosée', es: 'Punto de rocío', ar: 'نقطة الندى' },
  'Rain': { de: 'Regen', fr: 'Pluie', es: 'Lluvia', ar: 'مطر' },
  'Showers': { de: 'Schauer', fr: 'Averses', es: 'Chubascos', ar: 'زخات' },
  'Wind Rose Distribution': { de: 'Windrosen-Verteilung', fr: 'Distribution de la rose des vents', es: 'Rosa de los vientos', ar: 'توزيع وردة الرياح' },

  // Radar
  'Live Precipitation Radar & Weather Map': { de: 'Live-Niederschlagsradar & Wetterkarte', fr: 'Radar de pluie & Carte météo', es: 'Radar en vivo y mapa meteorológico', ar: 'رادار الأمطار المباشر وخريطة الطقس' },
  'Click anywhere on the map to inspect live point weather.': { de: 'Auf einen Punkt klicken für Live-Wetterdaten.', fr: 'Cliquez sur la carte pour inspecter la météo locale.', es: 'Haz clic en el mapa para ver el tiempo exacto.', ar: 'انقر في أي مكان على الخريطة لفحص الطقس المباشر.' },
  'Radar': { de: 'Radar', fr: 'Radar', es: 'Radar', ar: 'الرادار' },
  'Temp Grid': { de: 'Temp-Raster', fr: 'Grille temp.', es: 'Mapa temp.', ar: 'شبكة الحرارة' },
  'Wind Arrows': { de: 'Windpfeile', fr: 'Flèches vent', es: 'Flechas viento', ar: 'أسهم الرياح' },
  'Wind Flow': { de: 'Windströmung', fr: 'Flux de vent', es: 'Flujo de viento', ar: 'تدفق الرياح' },
  'Dark': { de: 'Dunkel', fr: 'Sombre', es: 'Oscuro', ar: 'داكن' },
  'Light': { de: 'Hell', fr: 'Clair', es: 'Claro', ar: 'فاتح' },
  'Sat': { de: 'Sat', fr: 'Sat', es: 'Sat', ar: 'قمر صناعي' },
  'Opacity': { de: 'Deckkraft', fr: 'Opacité', es: 'Opacidad', ar: 'الشفافية' },
  'Open This Location': { de: 'Diesen Ort öffnen', fr: 'Ouvrir ce lieu', es: 'Abrir esta ubicación', ar: 'فتح هذا الموقع' },

  // Air & Health / Astro / Specialist / Cities / Settings
  'Copernicus Air Quality Index': { de: 'Copernicus-Luftqualitätsindex', fr: 'Indice de qualité de l’air Copernicus', es: 'Índice de calidad del aire Copernicus', ar: 'مؤشر جودة الهواء كوبرنيكوس' },
  'Solar Path & Light Windows': { de: 'Sonnenbahn & Lichtfenster', fr: 'Course solaire & Fenêtres lumineuses', es: 'Trayectoria solar y luz', ar: 'مسار الشمس ونوافذ الإضاءة' },
  'Moon Phase & Calendar': { de: 'Mondphase & Kalender', fr: 'Phases lunaires & Calendrier', es: 'Fase lunar y calendario', ar: 'أطوار القمر والتقويم' },
  'Specialist Meteorology Modules': { de: 'Spezial-Meteorologiemodule', fr: 'Modules météo spécialisés', es: 'Módulos meteorológicos avanzados', ar: 'وحدات الأرصاد المتخصصة' },
  'Marine': { de: 'Marine', fr: 'Marine', es: 'Marítimo', ar: 'البحري' },
  'Agriculture': { de: 'Landwirtschaft', fr: 'Agriculture', es: 'Agricultura', ar: 'الزراعة' },
  'Aviation': { de: 'Luftfahrt', fr: 'Aviation', es: 'Aviación', ar: 'الطيران' },
  'Saved Cities & Side-by-Side Comparison': { de: 'Gespeicherte Städte & Vergleich', fr: 'Villes enregistrées & Comparaison', es: 'Ciudades guardadas y comparación', ar: 'المدن المحفوظة والمقارنة' },
  'Compare': { de: 'Vergl.', fr: 'Comp.', es: 'Comp.', ar: 'مقارنة' },
  'Warmest': { de: 'Wärmste', fr: 'Plus chaude', es: 'Más cálida', ar: 'الأكثر دفئاً' },
  'Coolest': { de: 'Kühlste', fr: 'Plus fraîche', es: 'Más fría', ar: 'الأبرد' },
  'Windiest': { de: 'Windigste', fr: 'Plus venteuse', es: 'Más ventosa', ar: 'الأكثر رياحاً' },
  'Cleanest Air': { de: 'Sauberste Luft', fr: 'Air le plus pur', es: 'Aire más limpio', ar: 'أنقى هواء' },
  'Design Theme & Appearance': { de: 'Designstil & Erscheinungsbild', fr: 'Thème & Apparence', es: 'Tema y apariencia', ar: 'المظهر والسمات' },
  'Units & Language': { de: 'Einheiten & Sprache', fr: 'Unités & Langue', es: 'Unidades e idioma', ar: 'الوحدات واللغة' },
  'Language': { de: 'Sprache', fr: 'Langue', es: 'Idioma', ar: 'اللغة' },
  'Temperature Unit': { de: 'Temperatureinheit', fr: 'Unité de température', es: 'Unidad de temperatura', ar: 'وحدة الحرارة' },
  'Wind Speed': { de: 'Windgeschwindigkeit', fr: 'Vitesse du vent', es: 'Velocidad del viento', ar: 'سرعة الرياح' },
  'Time Format': { de: 'Zeitformat', fr: 'Format horaire', es: 'Formato de hora', ar: 'تنسيق الوقت' },
  'Custom Weather Alert Thresholds': { de: 'Benutzerdefinierte Warnschwellen', fr: 'Seuils d’alerte personnalisés', es: 'Umbrales de alerta personalizados', ar: 'حدود التنبيه المخصصة' },
  'Enabled': { de: 'Aktiv', fr: 'Activé', es: 'Activado', ar: 'مفعّل' },
  'Reset Defaults': { de: 'Zurücksetzen', fr: 'Réinitialiser', es: 'Restablecer', ar: 'إعادة ضبط' },
  'Export 7d CSV': { de: '7-Tage-CSV exportieren', fr: 'Exporter CSV 7j', es: 'Exportar CSV 7d', ar: 'تصدير CSV (7 أيام)' },
  'Export Full JSON': { de: 'Vollständiges JSON', fr: 'Exporter JSON complet', es: 'Exportar JSON completo', ar: 'تصدير JSON كامل' },
  'Could not load weather data': { de: 'Wetterdaten konnten nicht geladen werden', fr: 'Impossible de charger les données météo', es: 'No se pudieron cargar los datos', ar: 'تعذر تحميل بيانات الطقس' },
  'Try Again': { de: 'Erneut versuchen', fr: 'Réessayer', es: 'Reintentar', ar: 'إعادة المحاولة' },
}

export function tr(lang: Language, trText: string, enText: string): string {
  if (lang === 'tr') return trText
  if (lang === 'en') return enText
  const hit = PHRASE_I18N[enText]?.[lang]
  return hit ?? enText
}

export const NAV_LABELS: Record<
  ViewId,
  Record<Language, string> & { short: Record<Language, string> }
> = {
  overview: {
    tr: 'Genel Bakış',
    en: 'Overview',
    de: 'Übersicht',
    fr: 'Aperçu',
    es: 'Resumen',
    ar: 'نظرة عامة',
    short: { tr: 'Özet', en: 'Home', de: 'Start', fr: 'Accueil', es: 'Inicio', ar: 'الرئيسية' },
  },
  charts: {
    tr: 'Grafik Stüdyosu',
    en: 'Charts Studio',
    de: 'Diagramme',
    fr: 'Graphiques',
    es: 'Gráficos',
    ar: 'الرسوم البيانية',
    short: { tr: 'Grafik', en: 'Charts', de: 'Kurven', fr: 'Graphes', es: 'Gráf.', ar: 'رسوم' },
  },
  heatmap: {
    tr: 'Isı Haritası',
    en: 'Heatmap',
    de: 'Heatmap',
    fr: 'Thermique',
    es: 'Calor',
    ar: 'خريطة حرارية',
    short: { tr: 'Matris', en: 'Matrix', de: 'Matrix', fr: 'Matrice', es: 'Matriz', ar: 'مصفوفة' },
  },
  models: {
    tr: 'Model Kıyas',
    en: 'Models',
    de: 'Modelle',
    fr: 'Modèles',
    es: 'Modelos',
    ar: 'النماذج',
    short: { tr: 'Model', en: 'Models', de: 'Modell', fr: 'Modèle', es: 'Modelos', ar: 'نماذج' },
  },
  radar: {
    tr: 'Canlı Radar',
    en: 'Live Radar',
    de: 'Live-Radar',
    fr: 'Radar en direct',
    es: 'Radar en vivo',
    ar: 'الرادار المباشر',
    short: { tr: 'Radar', en: 'Radar', de: 'Radar', fr: 'Radar', es: 'Radar', ar: 'رادار' },
  },
  trip: {
    tr: 'Rota Planlayıcı',
    en: 'Trip Planner',
    de: 'Routenwetter',
    fr: 'Météo Trajet',
    es: 'Ruta Clima',
    ar: 'طقس الرحلة',
    short: { tr: 'Rota', en: 'Trip', de: 'Route', fr: 'Trajet', es: 'Ruta', ar: 'رحلة' },
  },
  air: {
    tr: 'Hava & Sağlık',
    en: 'Air & Health',
    de: 'Luft & Gesundheit',
    fr: 'Air & Santé',
    es: 'Aire y Salud',
    ar: 'الهواء والصحة',
    short: { tr: 'Hava', en: 'Air', de: 'Luft', fr: 'Air', es: 'Aire', ar: 'الهواء' },
  },
  astro: {
    tr: 'Astronomi & Tarihçe',
    en: 'Astro & History',
    de: 'Astro & Historie',
    fr: 'Astro & Historique',
    es: 'Astro e Historia',
    ar: 'الفلك والتاريخ',
    short: { tr: 'Astro', en: 'Astro', de: 'Astro', fr: 'Astro', es: 'Astro', ar: 'الفلك' },
  },
  energy: {
    tr: 'Enerji (PV & Rüzgâr)',
    en: 'Solar & Wind PV',
    de: 'Energie (PV/Wind)',
    fr: 'Énergie (PV/Vent)',
    es: 'Energía (PV/Viento)',
    ar: 'الطاقة الشمسية',
    short: { tr: 'Enerji', en: 'Energy', de: 'Strom', fr: 'Énergie', es: 'Energía', ar: 'طاقة' },
  },
  specialist: {
    tr: 'Deniz · Tarım · Uçuş',
    en: 'Marine · Agri · Flight',
    de: 'See · Agrar · Flug',
    fr: 'Mer · Agri · Vol',
    es: 'Mar · Agro · Vuelo',
    ar: 'البحر · الزراعة · الطيران',
    short: { tr: 'Uzman', en: 'Pro', de: 'Spez.', fr: 'Pro', es: 'Pro', ar: 'متخصص' },
  },
  cities: {
    tr: 'Şehirler & Kıyas',
    en: 'Cities & Compare',
    de: 'Städte & Vergleich',
    fr: 'Villes & Comparer',
    es: 'Ciudades',
    ar: 'المدن والمقارنة',
    short: { tr: 'Şehir', en: 'Cities', de: 'Städte', fr: 'Villes', es: 'Ciudad', ar: 'المدن' },
  },
  settings: {
    tr: 'Ayarlar & Uyarılar',
    en: 'Settings & Alerts',
    de: 'Einstellungen',
    fr: 'Réglages & Alertes',
    es: 'Ajustes y Alertas',
    ar: 'الإعدادات والتنبيهات',
    short: { tr: 'Ayar', en: 'Prefs', de: 'Setup', fr: 'Régl.', es: 'Ajuste', ar: 'إعداد' },
  },
}
