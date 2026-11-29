import { ChevronDown } from 'lucide-react'
import type { RiskLevel } from '../../types/analysis'
import { getConicGradient, tone } from '../../utils/risk'

interface DistributionPanelProps {
  totalFiles: number
  counts: Record<RiskLevel, number>
  riskFilter: string
  setRiskFilter: (filter: string) => void
  onNotify: (msg: string) => void
}

const LEVELS: RiskLevel[] = ['Critical', 'High', 'Moderate', 'Low']

export function DistributionPanel({
  totalFiles,
  counts,
  riskFilter,
  setRiskFilter,
  onNotify,
}: DistributionPanelProps) {
  const donutBackground = getConicGradient(counts, totalFiles)

  return (
    <div className="panel distribution-panel">
      <div className="panel-head compact">
        <div>
          <div className="panel-kicker">FILE DISTRIBUTION</div>
          <h2>Risk breakdown</h2>
        </div>
        <button
          className="period-select"
          onClick={() => {
            setRiskFilter('All risks')
            onNotify('Showing all analyzed files')
          }}
        >
          {riskFilter === 'All risks' ? 'All files' : riskFilter} <ChevronDown size={13} />
        </button>
      </div>

      <div className="distribution-content">
        <div
          className="donut"
          style={{ background: donutBackground }}
          role="img"
          aria-label={`Risk breakdown: ${counts.Critical} critical, ${counts.High} high, ${counts.Moderate} moderate, ${counts.Low} low`}
        >
          <div className="donut-center">
            <b>{totalFiles}</b>
            <span>FILES</span>
          </div>
        </div>

        <div className="distribution-list">
          {LEVELS.map((r) => {
            const pct = totalFiles > 0 ? Math.round((counts[r] / totalFiles) * 100) : 0
            return (
              <button
                key={r}
                className={`distribution-item ${riskFilter === r ? 'legend-selected' : ''}`}
                onClick={() => setRiskFilter(riskFilter === r ? 'All risks' : r)}
              >
                <i className={`risk-dot risk-dot-${tone(r)}`} />
                <span>{r}</span>
                <b>{counts[r]}</b>
                <small>{pct}%</small>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
