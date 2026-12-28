import { CloudSun, LayoutDashboard, Sparkles } from 'lucide-react'
import type { Language, ThemeStyle } from '../types/weather'

interface ThemeSwitcherProps {
  theme: ThemeStyle
  onChange: (theme: ThemeStyle) => void
  lang: Language
  compact?: boolean
  fullWidth?: boolean
}

const OPTIONS: Array<{ id: ThemeStyle; labels: Record<Language, string>; Icon: typeof CloudSun }> = [
  { id: 'dynamic', labels: { tr: 'Canlı', en: 'Live', de: 'Live', fr: 'Actif', es: 'Vivo', ar: 'حي' }, Icon: CloudSun },
  { id: 'pro', labels: { tr: 'Pro', en: 'Pro', de: 'Pro', fr: 'Pro', es: 'Pro', ar: 'احترافي' }, Icon: LayoutDashboard },
  { id: 'minimal', labels: { tr: 'Minimal', en: 'Minimal', de: 'Hell', fr: 'Clair', es: 'Claro', ar: 'مبسط' }, Icon: Sparkles },
]

export function ThemeSwitcher({ theme, onChange, lang, compact = false, fullWidth = false }: ThemeSwitcherProps) {
  return (
    <div
      className={`${fullWidth ? 'flex w-full' : 'inline-flex'} items-center p-1 rounded-full gap-0.5`}
      style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-color)' }}
      role="group"
      aria-label={lang === 'tr' ? 'Tema stili' : 'Theme style'}
    >
      {OPTIONS.map(({ id, labels, Icon }) => {
        const active = theme === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            title={labels[lang]}
            className={`${fullWidth ? 'flex-1 justify-center' : ''} flex items-center gap-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap`}
            style={{
              padding: compact ? '5px 8px' : '5px 7px',
              background: active ? 'var(--accent)' : 'transparent',
              color: active ? 'var(--btn-text)' : 'var(--text-secondary)',
            }}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {!compact && <span>{labels[lang]}</span>}
          </button>
        )
      })}
    </div>
  )
}
