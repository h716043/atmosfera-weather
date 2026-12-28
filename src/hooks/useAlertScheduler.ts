import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchWeatherBundle } from '../services/weatherApi'
import type { AlertLogEntry, AppSettings, CityLocation, WeatherAlert } from '../types/weather'
import { computeAlerts } from '../utils/recommendations'
import { useLocalStorage } from './useLocalStorage'

function isInQuietHours(hour: number, enabled: boolean, start: number, end: number): boolean {
  if (!enabled) return false
  if (start === end) return false
  if (start < end) return hour >= start && hour < end
  // Overnight range, e.g. 23 -> 7
  return hour >= start || hour < end
}

export function useAlertScheduler(
  activeCity: CityLocation,
  settings: AppSettings,
  currentAlerts: WeatherAlert[],
) {
  const [alertLog, setAlertLog] = useLocalStorage<AlertLogEntry[]>('atmosfera-alert-log-v1', [])
  const [lastNotified, setLastNotified] = useLocalStorage<Record<string, number>>('atmosfera-alert-dedup-v1', {})
  const [lastCheckAt, setLastCheckAt] = useState<number | null>(null)
  const [nextCheckAt, setNextCheckAt] = useState<number | null>(null)
  const [currentHour, setCurrentHour] = useState<number>(() => new Date().getHours())
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  )

  const latestRef = useRef({ activeCity, settings, currentAlerts, lastNotified })
  useEffect(() => {
    latestRef.current = { activeCity, settings, currentAlerts, lastNotified }
  })

  const dispatchAlerts = useCallback(
    (cityName: string, alertsToEval: WeatherAlert[], bypassCooldown = false) => {
      const { settings: s, lastNotified: dedup } = latestRef.current
      const sched = s.alerts.schedule
      const now = Date.now()
      const currentHour = new Date().getHours()
      const quiet = isInQuietHours(currentHour, sched.quietHoursEnabled, sched.quietStartHour, sched.quietEndHour)
      const cooldownMs = sched.cooldownMinutes * 60 * 1000

      const fired: AlertLogEntry[] = []
      const nextDedup = { ...dedup }

      for (const a of alertsToEval) {
        const key = `${cityName}:${a.id}`
        const lastTs = dedup[key] ?? 0
        if (!bypassCooldown && now - lastTs < cooldownMs) continue
        if (!bypassCooldown && quiet) continue

        nextDedup[key] = now
        fired.push({
          id: `${now}-${a.id}-${Math.random().toString(36).slice(2, 6)}`,
          alertId: a.id,
          city: cityName,
          title: a.title,
          value: a.value,
          severity: a.severity,
          timestamp: now,
        })

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted' &&
          s.alerts.browserNotifications
        ) {
          try {
            new Notification(`Atmosfer · ${cityName}`, {
              body: `${a.title}${a.value ? ` (${a.value})` : ''} — ${a.description}`,
              icon: './icons/icon-192.png',
              tag: key,
            })
          } catch {
            // Ignore notification errors in restricted contexts
          }
        }
      }

      if (fired.length > 0) {
        setLastNotified(nextDedup)
        setAlertLog((prev) => [...fired, ...prev].slice(0, 30))
      }
      return fired.length
    },
    [setAlertLog, setLastNotified],
  )

  const runCheckNow = useCallback(
    async (bypassCooldown = false) => {
      const { activeCity: city, settings: s } = latestRef.current
      const now = Date.now()
      setLastCheckAt(now)
      setNextCheckAt(
        s.alerts.enabled && s.alerts.schedule.enabled
          ? now + s.alerts.schedule.intervalMinutes * 60 * 1000
          : null,
      )
      try {
        const bundle = await fetchWeatherBundle(city.latitude, city.longitude, true)
        const fresh = computeAlerts(bundle.forecast, bundle.airQuality, s.alerts, s.language)
        return dispatchAlerts(city.name, fresh, bypassCooldown)
      } catch {
        return dispatchAlerts(city.name, latestRef.current.currentAlerts, bypassCooldown)
      }
    },
    [dispatchAlerts],
  )

  useEffect(() => {
    const enabled = settings.alerts.enabled && settings.alerts.schedule.enabled
    if (!enabled) return
    const intervalMs = settings.alerts.schedule.intervalMinutes * 60 * 1000
    const timer = window.setInterval(() => {
      void runCheckNow(false)
    }, intervalMs)
    const scheduleTimer = window.setTimeout(() => {
      setNextCheckAt(Date.now() + intervalMs)
    }, 0)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(scheduleTimer)
    }
  }, [settings.alerts.enabled, settings.alerts.schedule.enabled, settings.alerts.schedule.intervalMinutes, runCheckNow])

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported')
      return 'unsupported' as const
    }
    const perm = await Notification.requestPermission()
    setPermission(perm)
    return perm
  }, [])

  const clearLog = useCallback(() => {
    setAlertLog([])
    setLastNotified({})
  }, [setAlertLog, setLastNotified])

  useEffect(() => {
    const id = window.setInterval(() => setCurrentHour(new Date().getHours()), 60 * 1000)
    return () => window.clearInterval(id)
  }, [])

  const isQuietNow = isInQuietHours(
    currentHour,
    settings.alerts.schedule.quietHoursEnabled,
    settings.alerts.schedule.quietStartHour,
    settings.alerts.schedule.quietEndHour,
  )

  return {
    alertLog,
    lastCheckAt,
    nextCheckAt: settings.alerts.enabled && settings.alerts.schedule.enabled ? nextCheckAt : null,
    isQuietNow,
    permission,
    runCheckNow,
    requestPermission,
    clearLog,
  }
}
