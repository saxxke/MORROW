import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Layers3,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import type { RepoMetadata, RiskWeights, ScoredFile } from '../../types/analysis'
import { fmt, riskOf, tone } from '../../utils/risk'
import { IconButton } from '../ui/IconButton'

interface SummaryPanelProps {
  repo: RepoMetadata
  topHotspots: ScoredFile[]
  totalLoc: number
  primaryLanguage: string
  highRiskCount: number
  weights: RiskWeights
  setWeights: (w: RiskWeights) => void
  onSelect: (file: ScoredFile) => void
  onNotify: (msg: string) => void
}

const WEIGHT_FIELDS: { key: keyof RiskWeights; label: string; color: string }[] = [
  { key: 'complexity', label: 'Complexity', color: '#e5d66b' },
  { key: 'churn', label: 'Change frequency', color: '#ffa858' },
  { key: 'bugs', label: 'Bug history', color: '#ff6666' },
  { key: 'contributors', label: 'Contributors', color: '#62d99a' },
]

export function SummaryPanel({
  repo,
  topHotspots,
  totalLoc,
  primaryLanguage,
  highRiskCount,
  weights,
  setWeights,
  onSelect,
  onNotify,
}: SummaryPanelProps) {
  const [open, setOpen] = useState(false)

  const healthLabel = highRiskCount === 0 ? 'Healthy' : highRiskCount <= 4 ? 'Moderate' : 'Attention'
  const totalWeight = weights.complexity + weights.churn + weights.bugs + weights.contributors || 1

  const dominantSignal = (() => {
    const entries: [string, number][] = [
      ['Complexity', weights.complexity],
      ['Change frequency', weights.churn],
      ['Bug-fix history', weights.bugs],
      ['Contributor activity', weights.contributors],
    ]
    entries.sort((a, b) => b[1] - a[1])
    return entries[0][0]
  })()

  return (
    <>
      <div className="inspector-head">
        <div>
          <div className="panel-kicker">REPOSITORY INSIGHTS</div>
          <h2>At a glance</h2>
        </div>
        <IconButton
          label="Refresh analysis"
          onClick={() =>
            onNotify(repo.isMock ? 'Sample dataset active' : 'Live analysis metrics up to date')
          }
        >
          <RefreshCw size={15} />
        </IconButton>
      </div>

      <div className="repo-summary">
        <div className="summary-icon">
          <Layers3 size={18} />
        </div>
        <div>
          <b>
            {repo.owner} / {repo.name}
          </b>
          <span>
            {primaryLanguage} · {fmt(totalLoc)} LOC
          </span>
        </div>
        <span className="health-pill">
          <ShieldCheck size={12} /> {healthLabel}
        </span>
      </div>

      <div className="summary-note">
        <span className="note-spark">
          <Sparkles size={14} />
        </span>
        <p>
          <b>{highRiskCount} elevated-risk files detected.</b> Heuristic prioritization ranked
          below using normalized repository signals.
        </p>
      </div>

      <div className="section-title hotspot-heading">
        TOP 10 HOTSPOTS{' '}
        <button
          aria-label="Top hotspots info"
          onClick={() => onNotify(`Showing top ${topHotspots.length} highest risk files`)}
        >
          <ArrowUpRight size={14} />
        </button>
      </div>

      <div className="hotspot-list hotspot-scroll">
        {topHotspots.map((f, i) => (
          <button className="hotspot-row" key={f.path} onClick={() => onSelect(f)}>
            <span className="hotspot-rank">{String(i + 1).padStart(2, '0')}</span>
            <div className="hotspot-file">
              <b>{f.path.split('/').at(-1)}</b>
              <span>{f.path}</span>
            </div>
            <span className={`hotspot-score risk-text-${tone(riskOf(f.score))}`}>{f.score}</span>
            <ChevronRight size={14} />
          </button>
        ))}
      </div>

      <button className="weights-toggle" onClick={() => setOpen(!open)}>
        <span>
          <SlidersHorizontal size={14} /> Risk score weights
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="weights-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {WEIGHT_FIELDS.map((w) => {
              const normalizedPct = Math.round((weights[w.key] / totalWeight) * 100)
              return (
                <label key={w.key} className="weight-row">
                  <span>
                    <i style={{ background: w.color }} />
                    {w.label}
                  </span>
                  <input
                    aria-label={`${w.label} weight`}
                    type="range"
                    min="0"
                    max="100"
                    value={weights[w.key]}
                    onChange={(e) => setWeights({ ...weights, [w.key]: Number(e.target.value) })}
                  />
                  <b>{normalizedPct}%</b>
                </label>
              )
            })}
            <p>Weights auto-normalize to 100% and recalculate all scores live.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="insight-footer">
        <Activity size={14} />
        <span>{dominantSignal} currently carries the highest scoring weight.</span>
      </div>
    </>
  )
}
