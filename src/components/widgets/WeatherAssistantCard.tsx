import { useMemo, useState } from 'react'
import { Bot, Send, Sparkles, Volume2, VolumeX } from 'lucide-react'
import { useSpeechBriefing } from '../../hooks/useSpeechBriefing'
import type { AppSettings, CityLocation, WeatherBundle } from '../../types/weather'
import { t6 } from '../../utils/i18n'
import { answerWeatherQuestion, generateDailyBriefing } from '../../utils/recommendations'

interface WeatherAssistantCardProps {
  city: CityLocation
  bundle: WeatherBundle
  settings: AppSettings
}

export function WeatherAssistantCard({ city, bundle, settings }: WeatherAssistantCardProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [askedText, setAskedText] = useState<string | null>(null)
  const speech = useSpeechBriefing(settings.language)

  const briefing = useMemo(
    () =>
      generateDailyBriefing(
        city.name,
        bundle.forecast,
        bundle.airQuality,
        settings.language,
        settings.tempUnit,
      ),
    [city.name, bundle.forecast, bundle.airQuality, settings.language, settings.tempUnit],
  )

  const quickChips = [
    t6(settings.language, { tr: 'Yarın şemsiye gerekir mi?', en: 'Umbrella tomorrow?', de: 'Regen morgen?', fr: 'Parapluie demain ?', es: '¿Paraguas mañana?', ar: 'مظلة غداً؟' }),
    t6(settings.language, { tr: 'Hafta sonu nasıl?', en: 'Weekend weather?', de: 'Wochenende?', fr: 'Météo week-end ?', es: '¿Fin de semana?', ar: 'طقس العطلة؟' }),
    t6(settings.language, { tr: 'Araç yıkamak için en iyi gün?', en: 'Best car wash day?', de: 'Beste Zeit Autowäsche?', fr: 'Jour lavage auto ?', es: '¿Mejor día lavar coche?', ar: 'أفضل يوم لغسيل السيارة؟' }),
    t6(settings.language, { tr: 'En rüzgârlı gün hangisi?', en: 'Windiest day?', de: 'Windigster Tag?', fr: 'Jour plus venteux ?', es: '¿Día más ventoso?', ar: 'أكثر يوم رياحاً؟' }),
    t6(settings.language, { tr: 'En sıcak gün?', en: 'Warmest day?', de: 'Wärmster Tag?', fr: 'Jour plus chaud ?', es: '¿Día más cálido?', ar: 'أحر يوم؟' }),
  ]

  const ask = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setAskedText(trimmed)
    setAnswer(
      answerWeatherQuestion(
        trimmed,
        bundle.forecast,
        bundle.airQuality,
        settings.language,
        settings.tempUnit,
      ),
    )
    setQuestion('')
  }

  return (
    <div className="app-card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--accent-soft)' }}>
            <Bot className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h2 className="font-display font-semibold text-base leading-none" style={{ color: 'var(--text-primary)' }}>
              {t6(settings.language, {
                tr: 'Akıllı Günlük Brifing & Soru-Cevap',
                en: 'Smart Daily Briefing & Q&A',
                de: 'Tagesbriefing & Schnellfragen',
                fr: 'Briefing & Questions',
                es: 'Resumen Diario y Preguntas',
                ar: 'الملخص الذكي والأسئلة',
              })}
            </h2>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {t6(settings.language, {
                tr: 'Canlı tahmin verisiyle anında yanıtlar (API anahtarı gerekmez)',
                en: 'Instant local answers from live forecast data',
                de: 'Sofortige Antworten aus den Live-Daten',
                fr: 'Réponses instantanées depuis les prévisions',
                es: 'Respuestas instantáneas con datos reales',
                ar: 'إجابات فورية من بيانات التوقعات المباشرة',
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {speech.supported && (
            <button
              type="button"
              onClick={() => (speech.speaking ? speech.stop() : speech.speak(answer ? `${briefing} ${answer}` : briefing))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
              style={{
                background: speech.speaking ? '#ef4444' : 'var(--accent-soft)',
                color: speech.speaking ? '#fff' : 'var(--accent)',
              }}
            >
              {speech.speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {speech.speaking
                ? t6(settings.language, { tr: 'Durdur', en: 'Stop', de: 'Stopp', fr: 'Arrêt', es: 'Parar', ar: 'إيقاف' })
                : t6(settings.language, { tr: 'Sesli Dinle', en: 'Listen', de: 'Anhören', fr: 'Écouter', es: 'Escuchar', ar: 'استماع' })}
            </button>
          )}
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
        </div>
      </div>

      {/* Live Daily Briefing */}
      <div
        className="p-3.5 rounded-2xl text-sm leading-relaxed"
        style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
      >
        {briefing}
      </div>

      {/* Quick Chips */}
      <div className="flex flex-wrap gap-1.5">
        {quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => ask(chip)}
            className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-all hover:opacity-90"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)', border: '1px solid var(--border-strong)' }}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Q&A Answer Bubble */}
      {answer && askedText && (
        <div
          className="px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed"
          style={{ background: 'var(--surface-strong)', border: '1px solid var(--border-strong)' }}
        >
          <div className="text-[10px] font-semibold mb-0.5" style={{ color: 'var(--text-muted)' }}>
            “{askedText}”
          </div>
          <div className="font-medium text-sm" style={{ color: 'var(--accent)' }}>
            {answer}
          </div>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          ask(question)
        }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full"
        style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t6(settings.language, {
            tr: 'Örn: Hafta sonu piknik yapılır mı? En sıcak gün hangisi?',
            en: 'Ask: Best day for car wash? Windiest day?',
            de: 'Frage: Regen morgen? Wärmster Tag?',
            fr: 'Question : Pluie demain ? Jour le plus chaud ?',
            es: 'Pregunta: ¿Llueve mañana? ¿Día más cálido?',
            ar: 'اسأل: هل ستمطر غداً؟ أحر يوم؟',
          })}
          className="flex-1 bg-transparent text-xs outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
        <button
          type="submit"
          className="p-1.5 rounded-full cursor-pointer"
          style={{ background: 'var(--accent)', color: 'var(--btn-text)' }}
          aria-label="Ask"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  )
}
