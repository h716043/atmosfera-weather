import { Keyboard, X } from 'lucide-react'
import type { Language } from '../types/weather'
import { tr } from '../utils/i18n'

interface ShortcutsModalProps {
  open: boolean
  lang: Language
  onClose: () => void
}

export function ShortcutsModal({ open, lang, onClose }: ShortcutsModalProps) {
  if (!open) return null

  const groups: Array<{ title: string; items: Array<{ key: string; desc: string }> }> = [
    {
      title: tr(lang, 'Genel & Araçlar', 'General & Tools'),
      items: [
        { key: 'Ctrl + K', desc: tr(lang, 'Komut paleti & hızlı şehir arama', 'Command palette & quick search') },
        { key: '?', desc: tr(lang, 'Klavye kısayolları penceresi', 'Toggle this shortcuts modal') },
        { key: 'T', desc: tr(lang, 'Tema değiştir (Dinamik / Pro / Minimal)', 'Cycle theme (Dynamic / Pro / Minimal)') },
        { key: 'Z', desc: tr(lang, 'Zen ekran koruyucu modu', 'Toggle Zen ambient mode') },
        { key: 'S', desc: tr(lang, 'Paylaşım kartı oluştur (Story / Post)', 'Open Share Card modal') },
        { key: 'Esc', desc: tr(lang, 'Açık pencereyi kapat', 'Close active modal') },
      ],
    },
    {
      title: tr(lang, 'Hızlı Görünüm Geçişleri', 'Quick View Navigation'),
      items: [
        { key: '1', desc: tr(lang, 'Genel Bakış', 'Overview') },
        { key: '2', desc: tr(lang, 'Detaylı Grafikler', 'Charts') },
        { key: '3', desc: tr(lang, 'Isı Haritası & Planlayıcı', 'Heatmap & Planners') },
        { key: '4', desc: tr(lang, 'Çoklu Model (ECMWF/GFS)', 'Multi-Model') },
        { key: '5', desc: tr(lang, 'Canlı Radar Haritası', 'Live Radar Map') },
        { key: '6', desc: tr(lang, 'Yolculuk Hava Planı', 'Trip Planner') },
        { key: '7', desc: tr(lang, 'Hava Kalitesi & UV', 'Air Quality & UV') },
        { key: '8', desc: tr(lang, 'Astronomi & Geçmiş', 'Astro & History') },
        { key: '9', desc: tr(lang, 'Enerji (PV / Rüzgâr / HDD)', 'Energy (PV / Wind / HDD)') },
        { key: '0', desc: tr(lang, 'Uzman (Deniz / Tarım / Fırtına)', 'Specialist (Marine / Agri / Storm)') },
      ],
    },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr(lang, 'Klavye Kısayolları', 'Keyboard Shortcuts')}
        className="app-card w-full max-w-xl p-6 flex flex-col gap-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
              {tr(lang, 'Klavye Kısayolları', 'Keyboard Shortcuts')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'Kapat', 'Close')}
            className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {groups.map((grp) => (
            <div key={grp.title} className="flex flex-col gap-2">
              <div className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                {grp.title}
              </div>
              <div className="flex flex-col gap-1.5">
                {grp.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-xl text-xs"
                    style={{ background: 'var(--surface-subtle)' }}
                  >
                    <span style={{ color: 'var(--text-secondary)' }}>{item.desc}</span>
                    <kbd
                      className="px-2 py-0.5 rounded-md font-mono-num text-[10px] font-bold shrink-0"
                      style={{ background: 'var(--bg-elevated, rgba(255,255,255,0.08))', border: '1px solid var(--border-color)', color: 'var(--accent)' }}
                    >
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
