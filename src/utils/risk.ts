import type { FileData, RiskLevel, RiskWeights } from '../types/analysis'

export const DEFAULT_WEIGHTS: RiskWeights = {
  complexity: 35,
  churn: 25,
  bugs: 30,
  contributors: 10,
}

export function riskOf(n: number): RiskLevel {
  if (n >= 75) return 'Critical'
  if (n >= 55) return 'High'
  if (n >= 32) return 'Moderate'
  return 'Low'
}

export function tone(risk: RiskLevel): string {
  return risk.toLowerCase()
}

export function fmt(n: number): string {
  return new Intl.NumberFormat('en-US').format(n)
}

export function scoreFile(f: FileData, w: RiskWeights, maxContributors = 1): number {
  const total = w.complexity + w.churn + w.bugs + w.contributors || 1
  const complexityNorm = Math.min(1, Math.max(0, f.complexity / 100))
  const churnNorm = Math.min(1, Math.max(0, f.changes / 100))
  const bugsNorm = Math.min(1, Math.max(0, f.bugs / 100))
  const contributorsNorm = maxContributors > 0 ? Math.min(1, Math.max(0, f.contributors / maxContributors)) : 0

  return Math.round(
    100 *
      ((complexityNorm * w.complexity +
        churnNorm * w.churn +
        bugsNorm * w.bugs +
        contributorsNorm * w.contributors) /
        total),
  )
}

export function getPrimaryLanguage(files: FileData[]): string {
  if (files.length === 0) return 'Unknown'
  const totals = new Map<string, number>()
  for (const f of files) {
    totals.set(f.language, (totals.get(f.language) ?? 0) + f.loc)
  }
  let best = files[0].language
  let bestLoc = -1
  for (const [lang, loc] of totals.entries()) {
    if (loc > bestLoc) {
      best = lang
      bestLoc = loc
    }
  }
  return best
}

const RISK_COLORS: Record<RiskLevel, string> = {
  Critical: '#ff6666',
  High: '#ffaa58',
  Moderate: '#e5d66b',
  Low: '#62d99a',
}

export function getConicGradient(counts: Record<RiskLevel, number>, total: number): string {
  if (total <= 0) {
    return 'conic-gradient(#242c25 0deg 360deg)'
  }
  const order: RiskLevel[] = ['Critical', 'High', 'Moderate', 'Low']
  let currentDeg = 0
  const stops: string[] = []
  for (const level of order) {
    const sliceDeg = (counts[level] / total) * 360
    const nextDeg = currentDeg + sliceDeg
    stops.push(`${RISK_COLORS[level]} ${currentDeg.toFixed(1)}deg ${nextDeg.toFixed(1)}deg`)
    currentDeg = nextDeg
  }
  return `conic-gradient(${stops.join(', ')})`
}
