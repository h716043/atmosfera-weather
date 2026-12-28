import { useMemo, useState } from 'react'
import { Award, RefreshCw } from 'lucide-react'
import type { AppSettings, ExtremesCityRow } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { formatTemp, formatWind } from '../../utils/units'

interface WeatherQuizCardProps {
  extremes: ExtremesCityRow[]
  settings: AppSettings
}

interface QuizQ {
  prompt: string
  options: string[]
  correctIdx: number
  fact: string
}

function buildQuestions(rows: ExtremesCityRow[], settings: AppSettings, seed: number): QuizQ[] {
  if (rows.length < 4) return []
  const pick = (offset: number) => rows[(seed * 3 + offset) % rows.length]
  const qs: QuizQ[] = []

  // Q1: Hottest pair
  const a = pick(0)
  const b = pick(5)
  if (a.name !== b.name) {
    qs.push({
      prompt: t6(settings.language, {
        tr: `Şu anda ${a.name} mu yoksa ${b.name} mu daha sıcak?`,
        en: `Which city is warmer right now: ${a.name} or ${b.name}?`,
      }),
      options: [a.name, b.name],
      correctIdx: a.tempC >= b.tempC ? 0 : 1,
      fact: `${a.name}: ${formatTemp(a.tempC, settings.tempUnit, 1)} · ${b.name}: ${formatTemp(b.tempC, settings.tempUnit, 1)}`,
    })
  }

  // Q2: Windiest among 3
  const wList: ExtremesCityRow[] = []
  for (let off = 0; off < rows.length && wList.length < 3; off++) {
    const candidate = pick(2 + off * 7)
    if (!wList.some((x) => x.name === candidate.name)) wList.push(candidate)
  }
  if (wList.length === 3) {
    const windBest = wList.reduce((acc, cur, idx) => (cur.windKmh > wList[acc].windKmh ? idx : acc), 0)
    qs.push({
      prompt: t6(settings.language, {
        tr: 'Bu 3 şehir arasında şu an en rüzgârlısı hangisi?',
        en: 'Which of these 3 cities is the windiest right now?',
      }),
      options: wList.map((x) => x.name),
      correctIdx: windBest,
      fact: wList.map((x) => `${x.name}: ${formatWind(x.windKmh, settings.windUnit)}`).join(' · '),
    })
  }

  // Q3: Cleanest AQI
  const aqList = rows.filter((r) => r.aqi != null)
  if (aqList.length >= 3) {
    const step = Math.max(1, Math.floor(aqList.length / 3))
    const sample: ExtremesCityRow[] = []
    for (let off = 0; off < aqList.length && sample.length < 3; off++) {
      const candidate = aqList[(seed + off * step) % aqList.length]
      if (!sample.some((x) => x.name === candidate.name)) sample.push(candidate)
    }
    if (sample.length === 3) {
      const cleanBest = sample.reduce((acc, cur, idx) => ((cur.aqi ?? 999) < (sample[acc].aqi ?? 999) ? idx : acc), 0)
      qs.push({
        prompt: t6(settings.language, {
          tr: 'Hava kalitesi (en düşük EU AQI) en temiz olan şehir hangisi?',
          en: 'Which city currently has the cleanest air (lowest EU AQI)?',
        }),
        options: sample.map((x) => x.name),
        correctIdx: cleanBest,
        fact: sample.map((x) => `${x.name}: AQI ${Math.round(x.aqi ?? 0)}`).join(' · '),
      })
    }
  }

  return qs
}

export function WeatherQuizCard({ extremes, settings }: WeatherQuizCardProps) {
  const [seed, setSeed] = useState(1)
  const [qIdx, setQIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)

  const questions = useMemo(() => buildQuestions(extremes, settings, seed), [extremes, settings, seed])
  const current = questions[qIdx % Math.max(1, questions.length)]
  if (!current) return null

  const choose = (i: number) => {
    if (picked != null) return
    setPicked(i)
    if (i === current.correctIdx) setScore((s) => s + 1)
  }

  const next = () => {
    setPicked(null)
    if (qIdx + 1 >= questions.length) {
      setSeed((s) => s + 1)
      setQIdx(0)
    } else {
      setQIdx((q) => q + 1)
    }
  }

  return (
    <div className="app-card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Canlı Hava Durumu Bilgi Oyunu',
                en: 'Live Weather Trivia Quiz',
              })}
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Gerçek anlık dünya verilerinden türetilen sorular.',
                en: 'Generated directly from live global telemetry.',
              })}
            </p>
          </div>
        </div>
        <span className="app-pill px-3 py-1 rounded-full text-xs font-mono-num font-bold">
          {t6(settings.language, { tr: 'Skor', en: 'Score' })}: {score}
        </span>
      </div>

      <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
        {current.prompt}
      </div>

      <div className="flex flex-wrap gap-2">
        {current.options.map((opt, idx) => {
          const isCorrect = idx === current.correctIdx
          const isPicked = picked === idx
          const bg =
            picked == null
              ? 'var(--surface-subtle)'
              : isCorrect
                ? 'rgba(16,185,129,0.22)'
                : isPicked
                  ? 'rgba(239,68,68,0.22)'
                  : 'var(--surface-subtle)'
          const border =
            picked == null
              ? 'var(--border-color)'
              : isCorrect
                ? '#10b981'
                : isPicked
                  ? '#ef4444'
                  : 'var(--border-color)'
          return (
            <button
              key={opt}
              type="button"
              onClick={() => choose(idx)}
              className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all"
              style={{ background: bg, border: `1px solid ${border}`, color: 'var(--text-primary)' }}
            >
              {opt}
            </button>
          )
        })}
      </div>

      {picked != null && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs" style={{ borderTop: '1px solid var(--border-color)' }}>
          <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
            {current.fact}
          </span>
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          >
            <RefreshCw className="w-3 h-3" /> {t6(settings.language, { tr: 'Sonraki', en: 'Next' })}
          </button>
        </div>
      )}
    </div>
  )
}
