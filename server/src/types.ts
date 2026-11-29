export type RiskLevel = 'Critical' | 'High' | 'Moderate' | 'Low'

export interface FunctionMetric {
  name: string
  complexity: number
  loc?: number
}

export interface RiskWeights {
  complexity: number
  churn: number
  bugs: number
  contributors: number
}

export interface AnalyzedFile {
  path: string
  loc: number
  complexity: number
  changes: number
  bugs: number
  contributors: number
  language: string
  analysisSupported: boolean
  complexityNote?: string
  functions: FunctionMetric[]
  functionCount: number
  avgFunctionLoc: number
  rawComplexity: number
  rawChurn: number
  commits: number
  bugCommits: number
}

export interface TrendPoint {
  d: string
  v: number
}

export interface RepoMetadata {
  owner: string
  name: string
  branch: string
  scannedAt: string
  totalCommits: number
  isMock: boolean
  sourceType: 'mock' | 'local' | 'github'
  sourceLocation?: string
}

export interface ScanSummary {
  filesAnalyzed: number
  totalLoc: number
  unsupportedFiles: number
  truncated: boolean
}

export interface RepoScanResult {
  repo: RepoMetadata
  files: AnalyzedFile[]
  trend: TrendPoint[]
  summary: ScanSummary
  defaultWeights: RiskWeights
}

export type ScanStatus =
  | 'queued'
  | 'cloning'
  | 'git_history'
  | 'static_analysis'
  | 'scoring'
  | 'completed'
  | 'failed'

export interface ScanProgress {
  scanId: string
  status: ScanStatus
  step: number
  totalSteps: number
  percent: number
  message: string
}

export interface ScanRecord {
  id: string
  sourceType: 'local' | 'github'
  target: string
  createdAt: string
  progress: ScanProgress
  result?: RepoScanResult
  error?: string
}
