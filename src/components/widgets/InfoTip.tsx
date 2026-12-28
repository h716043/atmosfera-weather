import { useState } from 'react'
import { HelpCircle } from 'lucide-react'

interface InfoTipProps {
  text: string
}

export function InfoTip({ text }: InfoTipProps) {
  const [open, setOpen] = useState(false)

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        aria-label={text}
        className="inline-flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
        style={{ color: 'var(--accent)' }}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full start-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 rounded-xl text-[11px] font-normal normal-case tracking-normal leading-relaxed shadow-xl z-50 pointer-events-none"
          style={{
            background: 'var(--chart-tooltip-bg)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
          }}
        >
          {text}
        </span>
      )}
    </span>
  )
}
