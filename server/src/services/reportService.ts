import type { RiskWeights, ScanRecord } from '../types.js'
import { computeWeightedScore, DEFAULT_RISK_WEIGHTS } from './riskEngine.js'

function riskTier(score: number): string {
  if (score >= 75) return 'Critical'
  if (score >= 55) return 'High'
  if (score >= 32) return 'Moderate'
  return 'Low'
}

export function buildReportPayload(record: ScanRecord, weights: RiskWeights = DEFAULT_RISK_WEIGHTS) {
  const result = record.result!
  const maxContributors = Math.max(1, ...result.files.map((f) => f.contributors))

  const scoredFiles = result.files
    .map((f) => {
      const score = computeWeightedScore(f, maxContributors, weights)
      return {
        ...f,
        score,
        risk: riskTier(score),
      }
    })
    .sort((a, b) => b.score - a.score)

  const avgRisk = scoredFiles.length
    ? Math.round(scoredFiles.reduce((sum, f) => sum + f.score, 0) / scoredFiles.length)
    : 0

  return {
    scanId: record.id,
    generatedAt: new Date().toISOString(),
    repository: result.repo,
    weights,
    summary: {
      ...result.summary,
      averageRiskScore: avgRisk,
      highRiskFiles: scoredFiles.filter((f) => f.score >= 55).length,
    },
    topHotspots: scoredFiles.slice(0, 10),
    files: scoredFiles,
  }
}

export function buildMarkdownReport(record: ScanRecord, weights: RiskWeights = DEFAULT_RISK_WEIGHTS): string {
  const report = buildReportPayload(record, weights)
  const lines = [
    `# Code Smell Visualizer Report — ${report.repository.owner}/${report.repository.name}`,
    ``,
    `- **Scan ID:** ${report.scanId}`,
    `- **Generated:** ${report.generatedAt}`,
    `- **Source:** ${report.repository.sourceType} (${report.repository.sourceLocation ?? 'N/A'})`,
    `- **Branch:** ${report.repository.branch}`,
    `- **Commits Analyzed:** ${report.repository.totalCommits}`,
    `- **Files Analyzed:** ${report.summary.filesAnalyzed}`,
    `- **Total LOC:** ${report.summary.totalLoc.toLocaleString('en-US')}`,
    `- **Average Risk Score:** ${report.summary.averageRiskScore} / 100`,
    ``,
    `> *Note: Risk scores are heuristic prioritization metrics combining normalized complexity, churn, bug-fix history, and contributor activity.*`,
    ``,
    `## Top 10 Hotspots`,
    ``,
    `| Rank | File | Risk | Score | LOC | Complexity | Churn | Bugs | Contributors |`,
    `| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |`,
    ...report.topHotspots.map(
      (f, i) =>
        `| ${i + 1} | \`${f.path}\` | ${f.risk} | ${f.score} | ${f.loc} | ${f.complexity} | ${f.changes} | ${f.bugs} | ${f.contributors} |`,
    ),
    ``,
    `## File-Level Risk Breakdown`,
    ``,
    `| File | Language | Risk | Score | LOC | Commits | Bug Commits |`,
    `| --- | --- | --- | ---: | ---: | ---: | ---: |`,
    ...report.files.map(
      (f) =>
        `| \`${f.path}\` | ${f.language} | ${f.risk} | ${f.score} | ${f.loc} | ${f.commits} | ${f.bugCommits} |`,
    ),
    ``,
  ]
  return lines.join('\n')
}
