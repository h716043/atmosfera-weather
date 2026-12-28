import type { Language } from '../types/weather'
import { getLocale } from './i18n'

const SYNODIC_MONTH = 29.530588853
// Known reference New Moon: 2000-01-06 18:14 UTC
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0)

export interface MoonInfo {
  phase: number // 0..1
  ageDays: number
  illumination: number // 0..100
  isWaxing: boolean
  nameTr: string
  nameEn: string
  nextFullMoon: Date
  nextNewMoon: Date
}

export function getMoonInfo(date: Date = new Date()): MoonInfo {
  const daysSince = (date.getTime() - REF_NEW_MOON_MS) / 86400000
  const phase = ((daysSince % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH / SYNODIC_MONTH
  const ageDays = phase * SYNODIC_MONTH
  const illumination = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100)
  const isWaxing = phase < 0.5

  let nameTr = 'Yeni Ay'
  let nameEn = 'New Moon'
  if (phase < 0.03 || phase > 0.97) {
    nameTr = 'Yeni Ay'
    nameEn = 'New Moon'
  } else if (phase < 0.22) {
    nameTr = 'Büyüyen Hilal'
    nameEn = 'Waxing Crescent'
  } else if (phase < 0.28) {
    nameTr = 'İlk Dördün'
    nameEn = 'First Quarter'
  } else if (phase < 0.47) {
    nameTr = 'Büyüyen Şişkin Ay'
    nameEn = 'Waxing Gibbous'
  } else if (phase < 0.53) {
    nameTr = 'Dolunay'
    nameEn = 'Full Moon'
  } else if (phase < 0.72) {
    nameTr = 'Küçülen Şişkin Ay'
    nameEn = 'Waning Gibbous'
  } else if (phase < 0.78) {
    nameTr = 'Son Dördün'
    nameEn = 'Last Quarter'
  } else {
    nameTr = 'Küçülen Hilal'
    nameEn = 'Waning Crescent'
  }

  const daysToNew = ((1 - phase) % 1) * SYNODIC_MONTH || SYNODIC_MONTH
  const daysToFull = ((0.5 - phase + 1) % 1) * SYNODIC_MONTH || SYNODIC_MONTH

  return {
    phase,
    ageDays,
    illumination,
    isWaxing,
    nameTr,
    nameEn,
    nextNewMoon: new Date(date.getTime() + daysToNew * 86400000),
    nextFullMoon: new Date(date.getTime() + daysToFull * 86400000),
  }
}

export interface SolarWindows {
  sunriseMin: number
  sunsetMin: number
  solarNoonMin: number
  progress: number // 0..1 while day, -1 before, 2 after
  goldenMorning: string
  goldenEvening: string
  blueMorning: string
  blueEvening: string
  civilDawn: string
  civilDusk: string
  nauticalDawn: string
  nauticalDusk: string
  astronomicalDawn: string
  astronomicalDusk: string
}

function isoToMinutes(iso: string | null | undefined): number {
  if (!iso) return 360
  const m = iso.match(/T(\d{2}):(\d{2})/)
  if (!m) return 360
  return Number(m[1]) * 60 + Number(m[2])
}

function minutesToStr(total: number): string {
  const norm = ((Math.round(total) % 1440) + 1440) % 1440
  const h = Math.floor(norm / 60)
  const m = norm % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function getSolarWindows(
  sunriseIso: string | null | undefined,
  sunsetIso: string | null | undefined,
  currentIso: string | null | undefined,
): SolarWindows {
  const sunriseMin = isoToMinutes(sunriseIso)
  const sunsetMin = isoToMinutes(sunsetIso)
  const nowMin = isoToMinutes(currentIso)
  const solarNoonMin = (sunriseMin + sunsetMin) / 2
  const span = Math.max(1, sunsetMin - sunriseMin)
  const progress = (nowMin - sunriseMin) / span

  return {
    sunriseMin,
    sunsetMin,
    solarNoonMin,
    progress,
    blueMorning: `${minutesToStr(sunriseMin - 36)} – ${minutesToStr(sunriseMin - 8)}`,
    goldenMorning: `${minutesToStr(sunriseMin - 8)} – ${minutesToStr(sunriseMin + 42)}`,
    goldenEvening: `${minutesToStr(sunsetMin - 42)} – ${minutesToStr(sunsetMin + 8)}`,
    blueEvening: `${minutesToStr(sunsetMin + 8)} – ${minutesToStr(sunsetMin + 36)}`,
    civilDawn: minutesToStr(sunriseMin - 29),
    civilDusk: minutesToStr(sunsetMin + 29),
    nauticalDawn: minutesToStr(sunriseMin - 62),
    nauticalDusk: minutesToStr(sunsetMin + 62),
    astronomicalDawn: minutesToStr(sunriseMin - 96),
    astronomicalDusk: minutesToStr(sunsetMin + 96),
  }
}

export function formatMoonDate(d: Date, lang: Language): string {
  return d.toLocaleDateString(getLocale(lang), {
    day: 'numeric',
    month: 'long',
  })
}
