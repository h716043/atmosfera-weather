import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import type { WeatherAlert } from '../../types/weather'

interface AlertsBannerProps {
  alerts: WeatherAlert[]
}

export function AlertsBanner({ alerts }: AlertsBannerProps) {
  if (alerts.length === 0) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {alerts.map((alert) => {
        const colors =
          alert.severity === 'danger'
            ? {
                bg: 'var(--alert-danger-bg)',
                border: 'var(--alert-danger-border)',
                text: 'var(--alert-danger-text)',
                pillBg: 'var(--alert-danger-pill-bg)',
                Icon: ShieldAlert,
              }
            : alert.severity === 'warning'
              ? {
                  bg: 'var(--alert-warn-bg)',
                  border: 'var(--alert-warn-border)',
                  text: 'var(--alert-warn-text)',
                  pillBg: 'var(--alert-warn-pill-bg)',
                  Icon: AlertTriangle,
                }
              : {
                  bg: 'var(--alert-info-bg)',
                  border: 'var(--alert-info-border)',
                  text: 'var(--alert-info-text)',
                  pillBg: 'var(--alert-info-pill-bg)',
                  Icon: Info,
                }

        const Icon = colors.Icon

        return (
          <div
            key={alert.id}
            className="flex items-start gap-3 px-4 py-3 rounded-2xl backdrop-blur-md"
            style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" style={{ color: colors.text }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {alert.title}
                </span>
                {alert.value && (
                  <span
                    className="text-[11px] font-mono-num font-bold px-2.5 py-0.5 rounded-full shrink-0"
                    style={{ background: colors.pillBg, color: colors.text }}
                  >
                    {alert.value}
                  </span>
                )}
              </div>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {alert.description}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
