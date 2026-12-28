import { useCallback, useEffect, useRef, useState } from 'react'
import { getWmoMeta } from '../utils/wmo'

export function useAmbientSound(weatherCode: number, windSpeedKmh: number) {
  const [enabled, setEnabled] = useState(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const thunderTimerRef = useRef<number | null>(null)

  const stop = useCallback(() => {
    if (thunderTimerRef.current != null) {
      window.clearInterval(thunderTimerRef.current)
      thunderTimerRef.current = null
    }
    if (ctxRef.current) {
      void ctxRef.current.close()
      ctxRef.current = null
      masterGainRef.current = null
    }
    setEnabled(false)
  }, [])

  const start = useCallback(() => {
    if (typeof window === 'undefined') return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    if (ctxRef.current) {
      void ctxRef.current.close()
    }

    const ctx = new AudioCtx()
    const master = ctx.createGain()
    master.gain.value = 0.22
    master.connect(ctx.destination)

    // Create looping pink-ish noise buffer (3 seconds)
    const bufferSize = ctx.sampleRate * 3
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.95 * b2 + white * 0.048
      data[i] = (b0 + b1 + b2 + white * 0.08) * 1.4
    }

    const mood = getWmoMeta(weatherCode).mood

    // Ambient Wind Bed (always subtle, stronger when windy)
    const windSrc = ctx.createBufferSource()
    windSrc.buffer = buffer
    windSrc.loop = true
    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'bandpass'
    windFilter.frequency.value = 260 + Math.min(400, windSpeedKmh * 8)
    windFilter.Q.value = 1.6
    const windGain = ctx.createGain()
    windGain.gain.value = Math.min(0.7, 0.14 + windSpeedKmh * 0.008)

    // Gentle LFO swaying wind
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.18
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 110
    lfo.connect(lfoGain)
    lfoGain.connect(windFilter.frequency)
    lfo.start()

    windSrc.connect(windFilter)
    windFilter.connect(windGain)
    windGain.connect(master)
    windSrc.start()

    // Rain / drizzle / snow soft texture
    if (mood === 'rain' || mood === 'thunder' || mood === 'snow') {
      const rainSrc = ctx.createBufferSource()
      rainSrc.buffer = buffer
      rainSrc.loop = true
      const rainFilter = ctx.createBiquadFilter()
      rainFilter.type = mood === 'snow' ? 'lowpass' : 'bandpass'
      rainFilter.frequency.value = mood === 'snow' ? 380 : 1200
      rainFilter.Q.value = 0.7
      const rainGain = ctx.createGain()
      rainGain.gain.value = mood === 'snow' ? 0.12 : mood === 'thunder' ? 0.55 : 0.35
      rainSrc.connect(rainFilter)
      rainFilter.connect(rainGain)
      rainGain.connect(master)
      rainSrc.start()
    }

    // Occasional soft distant thunder rumble
    if (mood === 'thunder') {
      thunderTimerRef.current = window.setInterval(() => {
        const now = ctx.currentTime
        const tSrc = ctx.createBufferSource()
        tSrc.buffer = buffer
        const tFilter = ctx.createBiquadFilter()
        tFilter.type = 'lowpass'
        tFilter.frequency.value = 95
        const tGain = ctx.createGain()
        tGain.gain.setValueAtTime(0.001, now)
        tGain.gain.exponentialRampToValueAtTime(0.65, now + 0.35)
        tGain.gain.exponentialRampToValueAtTime(0.001, now + 3.2)
        tSrc.connect(tFilter)
        tFilter.connect(tGain)
        tGain.connect(master)
        tSrc.start(now)
        tSrc.stop(now + 3.4)
      }, 9000)
    }

    ctxRef.current = ctx
    masterGainRef.current = master
    setEnabled(true)
  }, [weatherCode, windSpeedKmh])

  const toggle = useCallback(() => {
    if (enabled) stop()
    else start()
  }, [enabled, start, stop])

  useEffect(() => {
    return () => {
      if (thunderTimerRef.current != null) window.clearInterval(thunderTimerRef.current)
      if (ctxRef.current) void ctxRef.current.close()
    }
  }, [])

  return { enabled, toggle, stop }
}
