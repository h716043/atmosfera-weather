import { describe, expect, it } from 'vitest'
import { getMoonInfo, getSolarWindows } from '../astronomy'
import { computeGdd, estimateCloudBaseMeters } from '../recommendations'
import {
  convertPrecip,
  convertPressure,
  convertTemp,
  convertWind,
  getAqiMeta,
  getBeaufort,
  getWindDirectionLabel,
} from '../units'
import { getMetarPhenomenon, getWmoLabel } from '../wmo'

describe('units conversions', () => {
  it('converts Celsius to Fahrenheit accurately', () => {
    expect(convertTemp(0, 'F')).toBe(32)
    expect(convertTemp(100, 'F')).toBe(212)
    expect(convertTemp(20, 'C')).toBe(20)
  })

  it('converts wind speed between km/h, m/s, mph and knots', () => {
    expect(convertWind(36, 'ms')).toBeCloseTo(10, 2)
    expect(convertWind(100, 'mph')).toBeCloseTo(62.14, 1)
    expect(convertWind(100, 'kt')).toBeCloseTo(54.0, 1)
  })

  it('converts pressure and precipitation units', () => {
    expect(convertPressure(1013.25, 'mmHg')).toBeCloseTo(760, 0)
    expect(convertPressure(1013.25, 'inHg')).toBeCloseTo(29.92, 1)
    expect(convertPrecip(25.4, 'in')).toBeCloseTo(1, 2)
  })

  it('maps compass bearings and Beaufort scale across languages', () => {
    expect(getWindDirectionLabel(0, 'tr')).toBe('K')
    expect(getWindDirectionLabel(90, 'en')).toBe('E')
    expect(getWindDirectionLabel(180, 'de')).toBe('S')
    expect(getBeaufort(0.5, 'tr').scale).toBe(0)
    expect(getBeaufort(55, 'en').scale).toBe(7)
    expect(getAqiMeta(10, 'ar').label).toBe('ممتاز')
  })
})

describe('astronomy calculations', () => {
  it('returns valid moon illumination and phase for reference New Moon', () => {
    const newMoonRef = new Date(Date.UTC(2000, 0, 6, 18, 14, 0))
    const info = getMoonInfo(newMoonRef)
    expect(info.illumination).toBeLessThanOrEqual(2)
    expect(info.nameEn).toBe('New Moon')
  })

  it('computes solar windows and progress inside daylight', () => {
    const win = getSolarWindows('2026-06-21T05:30', '2026-06-21T20:30', '2026-06-21T13:00')
    expect(win.progress).toBeCloseTo(0.5, 2)
    expect(win.goldenMorning).toContain(':')
    expect(win.blueEvening).toContain(':')
  })
})

describe('meteorology helpers & WMO codes', () => {
  it('estimates LCL cloud base and Growing Degree Days', () => {
    expect(estimateCloudBaseMeters(20, 12)).toBe(1000)
    expect(estimateCloudBaseMeters(5, 5)).toBe(120)
    expect(computeGdd(26, 14, 10)).toBe(10)
    expect(computeGdd(8, 2, 10)).toBe(0)
  })

  it('localizes WMO codes across all 6 languages and METAR tags', () => {
    expect(getWmoLabel(0, 'tr')).toBe('Açık Gökyüzü')
    expect(getWmoLabel(63, 'de')).toBe('Mäßiger Regen')
    expect(getWmoLabel(95, 'ar')).toBe('عاصفة رعدية')
    expect(getMetarPhenomenon(0)).toBe('CAVOK')
    expect(getMetarPhenomenon(95)).toBe('TSRA')
  })
})
