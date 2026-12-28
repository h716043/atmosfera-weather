import type { Language } from '../types/weather'

export type WeatherIconKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy-rain'
  | 'freezing-rain'
  | 'snow'
  | 'heavy-snow'
  | 'sleet'
  | 'thunder'
  | 'thunder-hail'

export type SkyMood =
  | 'clear'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'thunder'

export interface WmoMeta {
  tr: string
  en: string
  de: string
  fr: string
  es: string
  ar: string
  icon: WeatherIconKind
  mood: SkyMood
  severity: 0 | 1 | 2 | 3
}

const WMO_MAP: Record<number, WmoMeta> = {
  0: { tr: 'Açık Gökyüzü', en: 'Clear Sky', de: 'Klarer Himmel', fr: 'Ciel dégagé', es: 'Cielo despejado', ar: 'سماء صافية', icon: 'clear', mood: 'clear', severity: 0 },
  1: { tr: 'Çoğunlukla Açık', en: 'Mainly Clear', de: 'Überwiegend klar', fr: 'Plutôt dégagé', es: 'Mayormente despejado', ar: 'صافي غالباً', icon: 'partly-cloudy', mood: 'clear', severity: 0 },
  2: { tr: 'Parçalı Bulutlu', en: 'Partly Cloudy', de: 'Teilweise bewölkt', fr: 'Partiellement nuageux', es: 'Parcialmente nublado', ar: 'غائم جزئياً', icon: 'partly-cloudy', mood: 'partly-cloudy', severity: 0 },
  3: { tr: 'Çok Bulutlu / Kapalı', en: 'Overcast', de: 'Bedeckt', fr: 'Couvert', es: 'Nublado', ar: 'غائم كلياً', icon: 'cloudy', mood: 'overcast', severity: 0 },
  45: { tr: 'Sisli', en: 'Foggy', de: 'Neblig', fr: 'Brouillard', es: 'Niebla', ar: 'ضباب', icon: 'fog', mood: 'fog', severity: 1 },
  48: { tr: 'Kırağılı Sis', en: 'Rime Fog', de: 'Reifnebel', fr: 'Brouillard givrant', es: 'Niebla helada', ar: 'ضباب متجمد', icon: 'fog', mood: 'fog', severity: 2 },
  51: { tr: 'Hafif Çisenti', en: 'Light Drizzle', de: 'Leichter Nieselregen', fr: 'Bruine légère', es: 'Llovizna ligera', ar: 'رذاذ خفيف', icon: 'drizzle', mood: 'rain', severity: 0 },
  53: { tr: 'Orta Çisenti', en: 'Moderate Drizzle', de: 'Mäßiger Nieselregen', fr: 'Bruine modérée', es: 'Llovizna moderada', ar: 'رذاذ معتدل', icon: 'drizzle', mood: 'rain', severity: 1 },
  55: { tr: 'Yoğun Çisenti', en: 'Dense Drizzle', de: 'Starker Nieselregen', fr: 'Bruine dense', es: 'Llovizna densa', ar: 'رذاذ كثيف', icon: 'rain', mood: 'rain', severity: 1 },
  56: { tr: 'Hafif Dondurucu Çisenti', en: 'Light Freezing Drizzle', de: 'Gefrierender Nieselregen', fr: 'Bruine verglaçante légère', es: 'Llovizna helada ligera', ar: 'رذاذ متجمد خفيف', icon: 'freezing-rain', mood: 'rain', severity: 2 },
  57: { tr: 'Yoğun Dondurucu Çisenti', en: 'Dense Freezing Drizzle', de: 'Starker gefrierender Niesel', fr: 'Bruine verglaçante dense', es: 'Llovizna helada densa', ar: 'رذاذ متجمد كثيف', icon: 'freezing-rain', mood: 'rain', severity: 2 },
  61: { tr: 'Hafif Yağmur', en: 'Slight Rain', de: 'Leichter Regen', fr: 'Pluie légère', es: 'Lluvia ligera', ar: 'مطر خفيف', icon: 'rain', mood: 'rain', severity: 0 },
  63: { tr: 'Orta Şiddetli Yağmur', en: 'Moderate Rain', de: 'Mäßiger Regen', fr: 'Pluie modérée', es: 'Lluvia moderada', ar: 'مطر معتدل', icon: 'rain', mood: 'rain', severity: 1 },
  65: { tr: 'Şiddetli Yağmur', en: 'Heavy Rain', de: 'Starker Regen', fr: 'Forte pluie', es: 'Lluvia fuerte', ar: 'مطر غزير', icon: 'heavy-rain', mood: 'rain', severity: 2 },
  66: { tr: 'Hafif Dondurucu Yağmur', en: 'Light Freezing Rain', de: 'Leichter Eisregen', fr: 'Pluie verglaçante légère', es: 'Lluvia helada ligera', ar: 'مطر متجمد خفيف', icon: 'freezing-rain', mood: 'rain', severity: 2 },
  67: { tr: 'Yoğun Dondurucu Yağmur', en: 'Heavy Freezing Rain', de: 'Starker Eisregen', fr: 'Forte pluie verglaçante', es: 'Lluvia helada intensa', ar: 'مطر متجمد غزير', icon: 'freezing-rain', mood: 'rain', severity: 3 },
  71: { tr: 'Hafif Kar Yağışı', en: 'Slight Snow', de: 'Leichter Schneefall', fr: 'Neige légère', es: 'Nieve ligera', ar: 'ثلج خفيف', icon: 'snow', mood: 'snow', severity: 1 },
  73: { tr: 'Orta Şiddetli Kar', en: 'Moderate Snow', de: 'Mäßiger Schneefall', fr: 'Neige modérée', es: 'Nieve moderada', ar: 'ثلج معتدل', icon: 'snow', mood: 'snow', severity: 2 },
  75: { tr: 'Yoğun Kar Yağışı', en: 'Heavy Snow', de: 'Starker Schneefall', fr: 'Forte neige', es: 'Nieve fuerte', ar: 'ثلج كثيف', icon: 'heavy-snow', mood: 'snow', severity: 3 },
  77: { tr: 'Kar Taneleri', en: 'Snow Grains', de: 'Schneegriesel', fr: 'Grains de neige', es: 'Granos de nieve', ar: 'حبيبات ثلجية', icon: 'snow', mood: 'snow', severity: 1 },
  80: { tr: 'Hafif Sağanak Yağış', en: 'Light Showers', de: 'Leichte Regenschauer', fr: 'Averses légères', es: 'Chubascos ligeros', ar: 'زخات خفيفة', icon: 'drizzle', mood: 'rain', severity: 0 },
  81: { tr: 'Orta Sağanak Yağış', en: 'Moderate Showers', de: 'Mäßige Regenschauer', fr: 'Averses modérées', es: 'Chubascos moderados', ar: 'زخات معتدلة', icon: 'rain', mood: 'rain', severity: 1 },
  82: { tr: 'Kuvvetli Sağanak', en: 'Violent Showers', de: 'Heftige Regenschauer', fr: 'Averses violentes', es: 'Chubascos intensos', ar: 'زخات عنيفة', icon: 'heavy-rain', mood: 'rain', severity: 3 },
  85: { tr: 'Hafif Kar Sağanağı', en: 'Light Snow Showers', de: 'Leichte Schneeschauer', fr: 'Averses de neige légères', es: 'Chubascos de nieve', ar: 'زخات ثلجية خفيفة', icon: 'snow', mood: 'snow', severity: 1 },
  86: { tr: 'Yoğun Kar Sağanağı', en: 'Heavy Snow Showers', de: 'Starke Schneeschauer', fr: 'Fortes averses de neige', es: 'Chubascos intensos de nieve', ar: 'زخات ثلجية كثيفة', icon: 'heavy-snow', mood: 'snow', severity: 3 },
  95: { tr: 'Gök Gürültülü Fırtına', en: 'Thunderstorm', de: 'Gewitter', fr: 'Orage', es: 'Tormenta', ar: 'عاصفة رعدية', icon: 'thunder', mood: 'thunder', severity: 3 },
  96: { tr: 'Hafif Dolulu Fırtına', en: 'Thunderstorm w/ Hail', de: 'Gewitter mit Hagel', fr: 'Orage avec grêle', es: 'Tormenta con granizo', ar: 'عاصفة رعدية مع برد', icon: 'thunder-hail', mood: 'thunder', severity: 3 },
  99: { tr: 'Şiddetli Dolulu Fırtına', en: 'Severe Hailstorm', de: 'Schweres Hagelgewitter', fr: 'Orage violent avec grêle', es: 'Tormenta severa con granizo', ar: 'عاصفة برد شديدة', icon: 'thunder-hail', mood: 'thunder', severity: 3 },
}

const FALLBACK_UNKNOWN: WmoMeta = {
  tr: 'Bilinmiyor', en: 'Unknown', de: 'Unbekannt', fr: 'Inconnu', es: 'Desconocido', ar: 'غير معروف',
  icon: 'partly-cloudy', mood: 'partly-cloudy', severity: 0,
}

const FALLBACK_VARIABLE: WmoMeta = {
  tr: 'Değişken', en: 'Variable', de: 'Wechselhaft', fr: 'Variable', es: 'Variable', ar: 'متقلب',
  icon: 'partly-cloudy', mood: 'partly-cloudy', severity: 0,
}

export function getWmoMeta(code: number | null | undefined): WmoMeta {
  if (code == null) return FALLBACK_UNKNOWN
  return WMO_MAP[code] ?? FALLBACK_VARIABLE
}

export function getWmoLabel(code: number | null | undefined, lang: Language): string {
  return getWmoMeta(code)[lang] ?? getWmoMeta(code).en
}

export function getMetarPhenomenon(code: number): string {
  if (code === 0) return 'CAVOK'
  if (code <= 2) return 'FEW/SCT'
  if (code === 3) return 'OVC'
  if (code === 45 || code === 48) return 'FG'
  if (code >= 51 && code <= 57) return 'DZ'
  if (code >= 61 && code <= 65) return 'RA'
  if (code === 66 || code === 67) return 'FZRA'
  if (code >= 71 && code <= 77) return 'SN'
  if (code >= 80 && code <= 82) return 'SHRA'
  if (code === 85 || code === 86) return 'SHSN'
  if (code === 95) return 'TSRA'
  if (code >= 96) return 'TSGR'
  return 'NSC'
}
