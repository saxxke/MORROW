export type RiskLevel = 'Critical' | 'High' | 'Moderate' | 'Low'

export type NavSection =
  | 'Overview'
  | 'Repository explorer'
  | 'Risk analysis'
  | 'Code insights'
  | 'Reports'
  | 'Settings'

export interface FunctionMetric {
  name: string
  complexity: number
  loc?: number
}

export interface FileData {
  path: string
  loc: number
  complexity: number
  changes: number
  bugs: number
  contributors: number
  language: string
  analysisSupported?: boolean
  complexityNote?: string
  functions: FunctionMetric[]
  functionCount?: number
  avgFunctionLoc?: number
  rawComplexity?: number
  rawChurn?: number
  commits?: number
  bugCommits?: number
}

export interface ScoredFile extends FileData {
  score: number
  risk: RiskLevel
}

export interface RiskWeights {
  complexity: number
  churn: number
  bugs: number
  contributors: number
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
  files: FileData[]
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

export interface SessionScanEntry {
  scanId: string | null
  result: RepoScanResult
}

export interface TreemapNodeData {
  name: string
  data?: FileData
  value?: number
  children?: TreemapNodeData[]
}
