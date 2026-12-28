import type {
  DistanceUnit,
  Language,
  PrecipUnit,
  PressureUnit,
  TempUnit,
  TimeFormat,
  WindUnit,
} from '../types/weather'
import { getLocale, t6 } from './i18n'

export function convertTemp(c: number | null | undefined, unit: TempUnit): number {
  if (c == null || Number.isNaN(c)) return 0
  return unit === 'F' ? c * 1.8 + 32 : c
}

export function formatTemp(c: number | null | undefined, unit: TempUnit, decimals = 0): string {
  if (c == null || Number.isNaN(c)) return '--'
  return `${convertTemp(c, unit).toFixed(decimals)}°`
}

export function formatTempWithUnit(c: number | null | undefined, unit: TempUnit, decimals = 0): string {
  if (c == null || Number.isNaN(c)) return '--'
  return `${convertTemp(c, unit).toFixed(decimals)}°${unit}`
}

export function convertWind(kmh: number | null | undefined, unit: WindUnit): number {
  if (kmh == null || Number.isNaN(kmh)) return 0
  switch (unit) {
    case 'ms': return kmh / 3.6
    case 'mph': return kmh * 0.621371
    case 'kt': return kmh * 0.539957
    default: return kmh
  }
}

export function windUnitLabel(unit: WindUnit): string {
  switch (unit) {
    case 'ms': return 'm/s'
    case 'mph': return 'mph'
    case 'kt': return 'kt'
    default: return 'km/h'
  }
}

export function formatWind(kmh: number | null | undefined, unit: WindUnit, decimals = 0): string {
  if (kmh == null || Number.isNaN(kmh)) return '--'
  return `${convertWind(kmh, unit).toFixed(decimals)} ${windUnitLabel(unit)}`
}

export function convertPressure(hpa: number | null | undefined, unit: PressureUnit): number {
  if (hpa == null || Number.isNaN(hpa)) return 0
  switch (unit) {
    case 'mmHg': return hpa * 0.750062
    case 'inHg': return hpa * 0.02953
    default: return hpa
  }
}

export function formatPressure(hpa: number | null | undefined, unit: PressureUnit): string {
  if (hpa == null || Number.isNaN(hpa)) return '--'
  const val = convertPressure(hpa, unit)
  if (unit === 'inHg') return `${val.toFixed(2)} inHg`
  if (unit === 'mmHg') return `${val.toFixed(0)} mmHg`
  return `${val.toFixed(0)} hPa`
}

export function formatDistance(meters: number | null | undefined, unit: DistanceUnit): string {
  if (meters == null || Number.isNaN(meters)) return '--'
  const km = meters / 1000
  if (unit === 'mi') return `${(km * 0.621371).toFixed(1)} mi`
  return `${km >= 10 ? km.toFixed(0) : km.toFixed(1)} km`
}

export function convertPrecip(mm: number | null | undefined, unit: PrecipUnit): number {
  if (mm == null || Number.isNaN(mm)) return 0
  return unit === 'in' ? mm / 25.4 : mm
}

export function formatPrecip(mm: number | null | undefined, unit: PrecipUnit): string {
  if (mm == null || Number.isNaN(mm)) return '--'
  const val = convertPrecip(mm, unit)
  return unit === 'in' ? `${val.toFixed(2)} in` : `${val.toFixed(val < 1 && val > 0 ? 1 : 1)} mm`
}

export function getWindDirectionLabel(deg: number | null | undefined, lang: Language): string {
  if (deg == null || Number.isNaN(deg)) return '--'
  const dirs: Record<Language, string[]> = {
    tr: ['K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD', 'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'],
    en: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
    de: ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
    fr: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
    es: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
    ar: ['ش', 'ش ش ق', 'ش ق', 'ق ش ق', 'ق', 'ق ج ق', 'ج ق', 'ج ج ق', 'ج', 'ج ج غ', 'ج غ', 'غ ج غ', 'غ', 'غ ش غ', 'ش غ', 'ش ش غ'],
  }
  const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16
  return dirs[lang][idx]
}

export function getWindFullLabel(deg: number | null | undefined, lang: Language): string {
  if (deg == null || Number.isNaN(deg)) return '--'
  const full: Record<Language, string[]> = {
    tr: ['Kuzey', 'Kuzey-Kuzeydoğu', 'Kuzeydoğu', 'Doğu-Kuzeydoğu', 'Doğu', 'Doğu-Güneydoğu', 'Güneydoğu', 'Güney-Güneydoğu', 'Güney', 'Güney-Güneybatı', 'Güneybatı', 'Batı-Güneybatı', 'Batı', 'Batı-Kuzeybatı', 'Kuzeybatı', 'Kuzey-Kuzeybatı'],
    en: ['North', 'North-Northeast', 'Northeast', 'East-Northeast', 'East', 'East-Southeast', 'Southeast', 'South-Southeast', 'South', 'South-Southwest', 'Southwest', 'West-Southwest', 'West', 'West-Northwest', 'Northwest', 'North-Northwest'],
    de: ['Nord', 'Nord-Nordost', 'Nordost', 'Ost-Nordost', 'Ost', 'Ost-Südost', 'Südost', 'Süd-Südost', 'Süd', 'Süd-Südwest', 'Südwest', 'West-Südwest', 'West', 'West-Nordwest', 'Nordwest', 'Nord-Nordwest'],
    fr: ['Nord', 'Nord-Nord-Est', 'Nord-Est', 'Est-Nord-Est', 'Est', 'Est-Sud-Est', 'Sud-Est', 'Sud-Sud-Est', 'Sud', 'Sud-Sud-Ouest', 'Sud-Ouest', 'Ouest-Sud-Ouest', 'Ouest', 'Ouest-Nord-Ouest', 'Nord-Ouest', 'Nord-Nord-Ouest'],
    es: ['Norte', 'Nor-noreste', 'Noreste', 'Este-noreste', 'Este', 'Este-sureste', 'Sureste', 'Sur-sureste', 'Sur', 'Sur-suroeste', 'Suroeste', 'Oeste-suroeste', 'Oeste', 'Oeste-noroeste', 'Noroeste', 'Nor-noroeste'],
    ar: ['شمال', 'شمال شمال شرق', 'شمال شرق', 'شرق شمال شرق', 'شرق', 'شرق جنوب شرق', 'جنوب شرق', 'جنوب جنوب شرق', 'جنوب', 'جنوب جنوب غرب', 'جنوب غرب', 'غرب جنوب غرب', 'غرب', 'غرب شمال غرب', 'شمال غرب', 'شمال شمال غرب'],
  }
  const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16
  return full[lang][idx]
}

const BFT_LABELS: Array<{ tr: string; en: string; de: string; fr: string; es: string; ar: string; color: string }> = [
  { tr: 'Sakin', en: 'Calm', de: 'Windstill', fr: 'Calme', es: 'Calma', ar: 'هادئ', color: '#38bdf8' },
  { tr: 'Esinti', en: 'Light Air', de: 'Leiser Zug', fr: 'Très légère brise', es: 'Ventolina', ar: 'نسيم خفيف جداً', color: '#38bdf8' },
  { tr: 'Hafif Rüzgâr', en: 'Light Breeze', de: 'Leichte Brise', fr: 'Légère brise', es: 'Brisa muy débil', ar: 'نسيم خفيف', color: '#22d3ee' },
  { tr: 'Tatlı Rüzgâr', en: 'Gentle Breeze', de: 'Schwache Brise', fr: 'Petite brise', es: 'Brisa débil', ar: 'نسيم لطيف', color: '#34d399' },
  { tr: 'Orta Rüzgâr', en: 'Moderate Breeze', de: 'Mäßige Brise', fr: 'Jolie brise', es: 'Brisa moderada', ar: 'رياح معتدلة', color: '#a3e635' },
  { tr: 'Sertçe Rüzgâr', en: 'Fresh Breeze', de: 'Frische Brise', fr: 'Bonne brise', es: 'Brisa fresca', ar: 'رياح نشطة', color: '#facc15' },
  { tr: 'Kuvvetli Rüzgâr', en: 'Strong Breeze', de: 'Starker Wind', fr: 'Vent frais', es: 'Brisa fuerte', ar: 'رياح قوية', color: '#fb923c' },
  { tr: 'Fırtınamsı', en: 'Near Gale', de: 'Steifer Wind', fr: 'Grand frais', es: 'Viento fuerte', ar: 'شبه عاصف', color: '#f97316' },
  { tr: 'Fırtına', en: 'Gale', de: 'Stürmischer Wind', fr: 'Coup de vent', es: 'Temporal', ar: 'عاصفة', color: '#ef4444' },
  { tr: 'Kuvvetli Fırtına', en: 'Strong Gale', de: 'Sturm', fr: 'Fort coup de vent', es: 'Temporal fuerte', ar: 'عاصفة قوية', color: '#dc2626' },
  { tr: 'Tam Fırtına', en: 'Storm', de: 'Schwerer Sturm', fr: 'Tempête', es: 'Tempestad', ar: 'عاصفة شديدة', color: '#b91c1c' },
]

export function getBeaufort(kmh: number, lang: Language = 'tr'): { scale: number; label: string; labelTr: string; labelEn: string; color: string } {
  const scale = kmh < 1 ? 0 : kmh < 6 ? 1 : kmh < 12 ? 2 : kmh < 20 ? 3 : kmh < 29 ? 4 : kmh < 39 ? 5 : kmh < 50 ? 6 : kmh < 62 ? 7 : kmh < 75 ? 8 : kmh < 89 ? 9 : 10
  const b = BFT_LABELS[scale]
  return { scale, label: b[lang], labelTr: b.tr, labelEn: b.en, color: b.color }
}

export function formatTimeFromIso(iso: string | null | undefined, format: TimeFormat): string {
  if (!iso) return '--:--'
  const match = iso.match(/T(\d{2}):(\d{2})/)
  if (!match) return iso.slice(11, 16) || '--:--'
  const h = Number(match[1])
  const m = match[2]
  if (format === '12h') {
    const period = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12}:${m} ${period}`
  }
  return `${String(h).padStart(2, '0')}:${m}`
}

export function formatHourLabel(iso: string, format: TimeFormat): string {
  const match = iso.match(/T(\d{2}):(\d{2})/)
  if (!match) return iso.slice(11, 16)
  const h = Number(match[1])
  if (format === '12h') {
    const period = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12} ${period}`
  }
  return `${String(h).padStart(2, '0')}:00`
}

export function formatDayName(dateStr: string, lang: Language, index?: number): string {
  if (index === 0) {
    const today: Record<Language, string> = { tr: 'Bugün', en: 'Today', de: 'Heute', fr: 'Auj.', es: 'Hoy', ar: 'اليوم' }
    return today[lang]
  }
  if (index === 1) {
    const tomorrow: Record<Language, string> = { tr: 'Yarın', en: 'Tomorrow', de: 'Morgen', fr: 'Demain', es: 'Mañana', ar: 'غداً' }
    return tomorrow[lang]
  }
  const d = new Date(`${dateStr}T12:00:00`)
  return d.toLocaleDateString(getLocale(lang), { weekday: 'short' })
}

export function formatShortDate(dateStr: string, lang: Language): string {
  const d = new Date(`${dateStr}T12:00:00`)
  return d.toLocaleDateString(getLocale(lang), { day: 'numeric', month: 'short' })
}

export function formatLocalClock(timezone: string | undefined, format: TimeFormat, lang: Language): string {
  try {
    return new Intl.DateTimeFormat(getLocale(lang), {
      timeZone: timezone || undefined,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: format === '12h',
    }).format(new Date())
  } catch {
    return new Date().toLocaleTimeString(getLocale(lang))
  }
}

export function findCurrentHourIndex(hourlyTimes: string[], currentIso: string): number {
  const targetPrefix = currentIso.slice(0, 13)
  const exact = hourlyTimes.findIndex((t) => t.slice(0, 13) === targetPrefix)
  return exact >= 0 ? exact : 0
}

export function formatDurationSeconds(sec: number | null | undefined, lang: Language): string {
  if (sec == null || Number.isNaN(sec)) return '--'
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  return lang === 'tr' ? `${h} sa ${m} dk` : `${h}h ${m}m`
}

export function getTempColor(tempC: number): string {
  if (tempC <= -5) return '#60a5fa'
  if (tempC <= 2) return '#38bdf8'
  if (tempC <= 10) return '#22d3ee'
  if (tempC <= 18) return '#34d399'
  if (tempC <= 24) return '#a3e635'
  if (tempC <= 30) return '#facc15'
  if (tempC <= 36) return '#fb923c'
  return '#ef4444'
}

export function getAqiMeta(aqi: number | null | undefined, lang: Language): { label: string; color: string; desc: string } {
  if (aqi == null) {
    return {
      label: '--',
      color: '#64748b',
      desc: t6(lang, { tr: 'Veri yok', en: 'No data', de: 'Keine Daten', fr: 'Aucune donnée', es: 'Sin datos', ar: 'لا توجد بيانات' }),
    }
  }
  if (aqi <= 20) {
    return {
      label: t6(lang, { tr: 'Çok İyi', en: 'Good', de: 'Sehr gut', fr: 'Très bon', es: 'Muy bueno', ar: 'ممتاز' }),
      color: '#10b981',
      desc: t6(lang, {
        tr: 'Hava kalitesi mükemmel, dış aktiviteler için ideal.',
        en: 'Air quality is excellent for outdoor activity.',
        de: 'Ausgezeichnete Luftqualität für Aktivitäten im Freien.',
        fr: 'Qualité de l’air excellente pour sortir.',
        es: 'Calidad del aire excelente para actividades exteriores.',
        ar: 'جودة الهواء ممتازة ومثالية للأنشطة الخارجية.',
      }),
    }
  }
  if (aqi <= 40) {
    return {
      label: t6(lang, { tr: 'İyi', en: 'Fair', de: 'Gut', fr: 'Bon', es: 'Bueno', ar: 'جيد' }),
      color: '#84cc16',
      desc: t6(lang, {
        tr: 'Temiz ve güvenli hava kalitesi.',
        en: 'Clean and acceptable air quality.',
        de: 'Saubere und sichere Luftqualität.',
        fr: 'Air propre et acceptable.',
        es: 'Calidad del aire limpia y aceptable.',
        ar: 'جودة هواء نظيفة ومقبولة.',
      }),
    }
  }
  if (aqi <= 60) {
    return {
      label: t6(lang, { tr: 'Orta', en: 'Moderate', de: 'Mäßig', fr: 'Modéré', es: 'Moderado', ar: 'معتدل' }),
      color: '#eab308',
      desc: t6(lang, {
        tr: 'Hassas gruplar yoğun eforu sınırlamalı.',
        en: 'Sensitive groups should moderate heavy exertion.',
        de: 'Empfindliche Gruppen sollten starke Belastung reduzieren.',
        fr: 'Groupes sensibles : limitez les efforts intenses.',
        es: 'Grupos sensibles deben moderar esfuerzos.',
        ar: 'يجب على الفئات الحساسة تقليل المجهود الشاق.',
      }),
    }
  }
  if (aqi <= 80) {
    return {
      label: t6(lang, { tr: 'Kötü', en: 'Poor', de: 'Schlecht', fr: 'Mauvais', es: 'Deficiente', ar: 'سيئ' }),
      color: '#f97316',
      desc: t6(lang, {
        tr: 'Dışarıda uzun süre kalmaktan kaçının.',
        en: 'Reduce prolonged outdoor exertion.',
        de: 'Längeren Aufenthalt im Freien einschränken.',
        fr: 'Réduisez les efforts prolongés à l’extérieur.',
        es: 'Reduce la actividad prolongada al aire libre.',
        ar: 'قلل الأنشطة الخارجية الطويلة.',
      }),
    }
  }
  if (aqi <= 100) {
    return {
      label: t6(lang, { tr: 'Çok Kötü', en: 'Very Poor', de: 'Sehr schlecht', fr: 'Très mauvais', es: 'Muy deficiente', ar: 'سيئ جداً' }),
      color: '#ef4444',
      desc: t6(lang, {
        tr: 'Hassas bireyler kapalı ortamda kalmalı.',
        en: 'Sensitive individuals should stay indoors.',
        de: 'Empfindliche Personen sollten drinnen bleiben.',
        fr: 'Les personnes sensibles doivent rester à l’intérieur.',
        es: 'Personas sensibles deben permanecer en interiores.',
        ar: 'يفضل بقاء الأشخاص الحساسين في الداخل.',
      }),
    }
  }
  return {
    label: t6(lang, { tr: 'Tehlikeli', en: 'Hazardous', de: 'Gefährlich', fr: 'Dangereux', es: 'Peligroso', ar: 'خطر' }),
    color: '#f43f5e',
    desc: t6(lang, {
      tr: 'Tüm açık hava aktivitelerini erteleyin.',
      en: 'Avoid all outdoor activities.',
      de: 'Alle Aktivitäten im Freien vermeiden.',
      fr: 'Évitez toute activité extérieure.',
      es: 'Evita toda actividad al aire libre.',
      ar: 'تجنب جميع الأنشطة الخارجية.',
    }),
  }
}

export function getUvMeta(uv: number | null | undefined, lang: Language): { label: string; color: string; advice: string } {
  if (uv == null) return { label: '--', color: '#64748b', advice: '--' }
  if (uv < 3) {
    return {
      label: t6(lang, { tr: 'Düşük', en: 'Low', de: 'Niedrig', fr: 'Faible', es: 'Bajo', ar: 'منخفض' }),
      color: '#10b981',
      advice: t6(lang, { tr: 'Koruma gerekmez.', en: 'No protection required.', de: 'Kein Schutz nötig.', fr: 'Aucune protection requise.', es: 'No requiere protección.', ar: 'لا حاجة للحماية.' }),
    }
  }
  if (uv < 6) {
    return {
      label: t6(lang, { tr: 'Orta', en: 'Moderate', de: 'Mäßig', fr: 'Modéré', es: 'Moderado', ar: 'معتدل' }),
      color: '#eab308',
      advice: t6(lang, { tr: 'Güneş gözlüğü ve SPF 30 önerilir.', en: 'Sunglasses and SPF 30 recommended.', de: 'Sonnenbrille und LSF 30 empfohlen.', fr: 'Lunettes et SPF 30 conseillés.', es: 'Gafas y SPF 30 recomendados.', ar: 'يوصى بنظارات شمسية وواقي SPF 30.' }),
    }
  }
  if (uv < 8) {
    return {
      label: t6(lang, { tr: 'Yüksek', en: 'High', de: 'Hoch', fr: 'Élevé', es: 'Alto', ar: 'مرتفع' }),
      color: '#f97316',
      advice: t6(lang, { tr: 'Gölgeyi tercih edin, SPF 50 kullanın.', en: 'Seek shade and use SPF 50.', de: 'Schatten suchen und LSF 50 nutzen.', fr: 'Cherchez l’ombre et utilisez SPF 50.', es: 'Busca sombra y usa SPF 50.', ar: 'ابحث عن الظل واستخدم SPF 50.' }),
    }
  }
  if (uv < 11) {
    return {
      label: t6(lang, { tr: 'Çok Yüksek', en: 'Very High', de: 'Sehr hoch', fr: 'Très élevé', es: 'Muy alto', ar: 'مرتفع جداً' }),
      color: '#ef4444',
      advice: t6(lang, { tr: '11–16 arası doğrudan güneşten kaçının.', en: 'Avoid direct sun between 11:00–16:00.', de: '11–16 Uhr direkte Sonne meiden.', fr: 'Évitez le soleil entre 11h et 16h.', es: 'Evita el sol directo de 11 a 16 h.', ar: 'تجنب الشمس المباشرة من 11 إلى 16.' }),
    }
  }
  return {
    label: t6(lang, { tr: 'Ekstrem', en: 'Extreme', de: 'Extrem', fr: 'Extrême', es: 'Extremo', ar: 'شديد الخطورة' }),
    color: '#a855f7',
    advice: t6(lang, { tr: 'Mümkünse dışarı çıkmayın, tam koruma sağlayın.', en: 'Stay indoors if possible; full protection needed.', de: 'Möglichst drinnen bleiben, Vollschutz nötig.', fr: 'Restez à l’intérieur si possible.', es: 'Permanece en interiores si es posible.', ar: 'يفضل البقاء بالداخل مع حماية كاملة.' }),
  }
}
