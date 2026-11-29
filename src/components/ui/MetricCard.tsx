import type { ReactNode } from 'react'

interface MetricCardProps {
  label: string
  value: string
  unit?: string
  subtitle: string
  icon: ReactNode
  accent?: boolean
}

export function MetricCard({
  label,
  value,
  unit,
  subtitle,
  icon,
  accent = false,
}: MetricCardProps) {
  return (
    <div className={`metric ${accent ? 'metric-accent' : ''}`}>
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <div className="metric-value">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      <div className="metric-foot">
        <span>{subtitle}</span>
      </div>
    </div>
  )
}
