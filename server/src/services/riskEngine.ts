import type { AnalyzedFile, RiskWeights } from '../types.js'

export const DEFAULT_RISK_WEIGHTS: RiskWeights = {
  complexity: 35,
  churn: 25,
  bugs: 30,
  contributors: 10,
}

export interface RawFileMetrics {
  path: string
  loc: number
  language: string
  analysisSupported: boolean
  complexityNote?: string
  rawComplexity: number
  functionCount: number
  avgFunctionLoc: number
  functions: AnalyzedFile['functions']
  commits: number
  rawChurn: number
  bugCommits: number
  contributors: number
}

function normalize(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0
  return Math.min(1, value / max)
}

export function normalizeFiles(rawFiles: RawFileMetrics[]): AnalyzedFile[] {
  const maxComplexity = Math.max(1, ...rawFiles.map((f) => f.rawComplexity))
  const maxChurnSignal = Math.max(1, ...rawFiles.map((f) => f.commits * 10 + Math.sqrt(f.rawChurn)))
  const maxBugCommits = Math.max(1, ...rawFiles.map((f) => f.bugCommits))

  return rawFiles.map((f) => {
    const complexityNorm = f.analysisSupported ? normalize(f.rawComplexity, maxComplexity) : 0
    const churnNorm = normalize(f.commits * 10 + Math.sqrt(f.rawChurn), maxChurnSignal)
    const bugsNorm = normalize(f.bugCommits, maxBugCommits)

    return {
      path: f.path,
      loc: f.loc,
      complexity: Math.round(complexityNorm * 100),
      changes: Math.round(churnNorm * 100),
      bugs: Math.round(bugsNorm * 100),
      contributors: f.contributors,
      language: f.language,
      analysisSupported: f.analysisSupported,
      complexityNote: f.complexityNote,
      functions: f.functions,
      functionCount: f.functionCount,
      avgFunctionLoc: f.avgFunctionLoc,
      rawComplexity: f.rawComplexity,
      rawChurn: f.rawChurn,
      commits: f.commits,
      bugCommits: f.bugCommits,
    }
  })
}

export function computeWeightedScore(
  file: AnalyzedFile,
  maxContributors: number,
  weights: RiskWeights = DEFAULT_RISK_WEIGHTS,
): number {
  const total = weights.complexity + weights.churn + weights.bugs + weights.contributors || 1
  const cNorm = file.complexity / 100
  const chNorm = file.changes / 100
  const bNorm = file.bugs / 100
  const coNorm = maxContributors > 0 ? Math.min(1, file.contributors / maxContributors) : 0

  return Math.round(
    100 *
      ((cNorm * weights.complexity +
        chNorm * weights.churn +
        bNorm * weights.bugs +
        coNorm * weights.contributors) /
        total),
  )
}
