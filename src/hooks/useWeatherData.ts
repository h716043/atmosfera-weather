import { useCallback, useEffect, useState } from 'react'
import { fetchCitySummaries, fetchWeatherBundle } from '../services/weatherApi'
import type { CityLocation, CitySummary, WeatherBundle } from '../types/weather'

export function useWeatherData(activeCity: CityLocation, savedCities: CityLocation[]) {
  const [bundle, setBundle] = useState<WeatherBundle | null>(null)
  const [summaries, setSummaries] = useState<CitySummary[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadActive = useCallback(
    async (bypassCache = false) => {
      try {
        if (bypassCache) setRefreshing(true)
        else setLoading(true)
        setError(null)
        const data = await fetchWeatherBundle(activeCity.latitude, activeCity.longitude, bypassCache)
        setBundle(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Veri alınamadı')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [activeCity.latitude, activeCity.longitude],
  )

  const loadSummaries = useCallback(async () => {
    try {
      const list = await fetchCitySummaries(savedCities)
      setSummaries(list)
    } catch {
      // Keep previous summaries silently
    }
  }, [savedCities])

  useEffect(() => {
    let alive = true
    const run = async () => {
      try {
        const data = await fetchWeatherBundle(activeCity.latitude, activeCity.longitude, false)
        if (alive) {
          setBundle(data)
          setError(null)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Veri alınamadı')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void run()
    return () => { alive = false }
  }, [activeCity.latitude, activeCity.longitude])

  useEffect(() => {
    let alive = true
    const run = async () => {
      try {
        const list = await fetchCitySummaries(savedCities)
        if (alive) setSummaries(list)
      } catch {
        // Keep previous summaries silently
      }
    }
    void run()
    return () => { alive = false }
  }, [savedCities])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadActive(true), loadSummaries()])
  }, [loadActive, loadSummaries])

  return {
    bundle,
    summaries,
    loading,
    refreshing,
    error,
    refreshAll,
  }
}
