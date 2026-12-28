import {
  Activity,
  BarChart3,
  Compass,
  Flame,
  GitCompareArrows,
  Globe2,
  Home,
  Map as MapIcon,
  Route,
  Settings,
  SunMoon,
  Wind,
  Zap,
} from 'lucide-react'
import type { Language, ThemeStyle, ViewId } from '../types/weather'
import { NAV_LABELS, tr } from '../utils/i18n'
import { ThemeSwitcher } from './ThemeSwitcher'

interface SidebarProps {
  activeView: ViewId
  onSelect: (view: ViewId) => void
  lang: Language
  theme: ThemeStyle
  onThemeChange: (t: ThemeStyle) => void
  alertCount: number
}

const NAV_ITEMS: Array<{ id: ViewId; Icon: typeof Home }> = [
  { id: 'overview', Icon: Home },
  { id: 'charts', Icon: BarChart3 },
  { id: 'heatmap', Icon: Flame },
  { id: 'models', Icon: GitCompareArrows },
  { id: 'radar', Icon: MapIcon },
  { id: 'trip', Icon: Route },
  { id: 'air', Icon: Wind },
  { id: 'astro', Icon: SunMoon },
  { id: 'energy', Icon: Zap },
  { id: 'specialist', Icon: Compass },
  { id: 'cities', Icon: Globe2 },
  { id: 'settings', Icon: Settings },
]

export function Sidebar({ activeView, onSelect, lang, theme, onThemeChange, alertCount }: SidebarProps) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-[272px] shrink-0 p-4 sticky top-0 h-screen">
        <div className="app-card flex flex-col h-full p-4 justify-between overflow-hidden">
          <div>
            {/* Brand */}
            <div className="flex items-center gap-3 px-2 pb-5 mb-4" style={{ borderBottom: '1px solid var(--border-color)' }}>
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--accent), #0284c7)' }}
              >
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg tracking-tight leading-none" style={{ color: 'var(--text-primary)' }}>
                  Atmosfer
                </h1>
                <p className="text-[11px] mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>
                  {tr(lang, 'Meteoroloji İstasyonu', 'Weather Intelligence')}
                </p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex flex-col gap-1" aria-label="Main navigation">
              {NAV_ITEMS.map(({ id, Icon }) => {
                const active = activeView === id
                const label = NAV_LABELS[id][lang]
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelect(id)}
                    className="relative flex items-center justify-between gap-2 w-full px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer text-left"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                    }}
                  >
                    {active && (
                      <span
                        className="absolute start-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full"
                        style={{
                          background: 'var(--accent)',
                          boxShadow: '0 0 10px var(--accent)',
                        }}
                      />
                    )}
                    <span className="flex items-center gap-2.5 min-w-0 ps-1">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {id === 'settings' && alertCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-slate-950">
                        {alertCount}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Bottom Theme Selector & Data Attribution */}
          <div className="pt-4 mt-4 flex flex-col gap-3" style={{ borderTop: '1px solid var(--border-color)' }}>
            <div>
              <div className="text-[10px] uppercase tracking-wider font-semibold mb-2 px-1" style={{ color: 'var(--text-muted)' }}>
                {tr(lang, 'Arayüz Stili', 'Interface Style')}
              </div>
              <ThemeSwitcher theme={theme} onChange={onThemeChange} lang={lang} fullWidth />
            </div>
            <div className="text-[10px] px-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Open-Meteo · Copernicus · RainViewer
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pb-2 pt-1.5"
        aria-label="Mobile navigation"
      >
        <div className="app-card-strong flex items-center justify-between overflow-x-auto no-scrollbar px-1.5 py-1.5 gap-0.5" style={{ borderRadius: '20px' }}>
          {NAV_ITEMS.map(({ id, Icon }) => {
            const active = activeView === id
            const label = NAV_LABELS[id].short[lang]
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className="flex flex-col items-center justify-center min-w-[46px] py-1.5 px-1 rounded-xl text-[10px] font-medium transition-all shrink-0 cursor-pointer"
                style={{
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}
