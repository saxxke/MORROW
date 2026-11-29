import type { FileData, RepoMetadata, TrendPoint } from '../types/analysis'

export const mockRepoMeta: RepoMetadata = {
  owner: 'acme',
  name: 'platform',
  branch: 'main',
  scannedAt: 'Sample dataset',
  totalCommits: 716,
  isMock: true,
  sourceType: 'mock',
}

export const initialFiles: FileData[] = [
  { path: 'src/core/analyzer.ts', loc: 842, complexity: 91, changes: 84, bugs: 79, contributors: 8, language: 'TypeScript', functions: [{ name: 'analyzeRepository()', complexity: 32 }, { name: 'scoreFileRisk()', complexity: 27 }, { name: 'collectHistory()', complexity: 22 }] },
  { path: 'src/api/routes.ts', loc: 614, complexity: 74, changes: 81, bugs: 68, contributors: 6, language: 'TypeScript', functions: [{ name: 'registerRoutes()', complexity: 28 }, { name: 'handleAnalysis()', complexity: 24 }, { name: 'parseRequest()', complexity: 18 }] },
  { path: 'src/utils/parser.ts', loc: 488, complexity: 82, changes: 52, bugs: 46, contributors: 4, language: 'TypeScript', functions: [{ name: 'parseExpression()', complexity: 31 }, { name: 'tokenize()', complexity: 26 }, { name: 'resolveNode()', complexity: 19 }] },
  { path: 'src/components/GraphView.tsx', loc: 736, complexity: 67, changes: 64, bugs: 33, contributors: 5, language: 'TSX', functions: [{ name: 'GraphView()', complexity: 28 }, { name: 'layoutNodes()', complexity: 21 }, { name: 'handleZoom()', complexity: 16 }] },
  { path: 'src/hooks/useRepository.ts', loc: 324, complexity: 58, changes: 88, bugs: 61, contributors: 3, language: 'TypeScript', functions: [{ name: 'useRepository()', complexity: 24 }, { name: 'refreshData()', complexity: 17 }] },
  { path: 'src/store/analysis.ts', loc: 392, complexity: 53, changes: 47, bugs: 51, contributors: 4, language: 'TypeScript', functions: [{ name: 'analysisReducer()', complexity: 21 }, { name: 'mergeResults()', complexity: 18 }] },
  { path: 'src/components/Inspector.tsx', loc: 521, complexity: 48, changes: 57, bugs: 38, contributors: 3, language: 'TSX', functions: [{ name: 'Inspector()', complexity: 19 }, { name: 'formatMetric()', complexity: 14 }] },
  { path: 'src/core/git.ts', loc: 452, complexity: 41, changes: 63, bugs: 29, contributors: 3, language: 'TypeScript', functions: [{ name: 'getCommitLog()', complexity: 17 }, { name: 'parseDiff()', complexity: 15 }] },
  { path: 'src/utils/date.ts', loc: 148, complexity: 19, changes: 31, bugs: 14, contributors: 2, language: 'TypeScript', functions: [{ name: 'formatDate()', complexity: 9 }, { name: 'timeAgo()', complexity: 7 }] },
  { path: 'src/components/Badge.tsx', loc: 86, complexity: 12, changes: 18, bugs: 8, contributors: 2, language: 'TSX', functions: [{ name: 'Badge()', complexity: 7 }] },
  { path: 'src/core/config.ts', loc: 197, complexity: 27, changes: 25, bugs: 22, contributors: 2, language: 'TypeScript', functions: [{ name: 'loadConfig()', complexity: 12 }] },
  { path: 'src/api/client.ts', loc: 263, complexity: 36, changes: 43, bugs: 31, contributors: 3, language: 'TypeScript', functions: [{ name: 'request()', complexity: 15 }] },
  { path: 'tests/analyzer.test.ts', loc: 605, complexity: 32, changes: 28, bugs: 0, contributors: 3, language: 'TypeScript', functions: [{ name: 'analyzer tests', complexity: 14 }] },
  { path: 'src/components/Sidebar.tsx', loc: 288, complexity: 29, changes: 34, bugs: 11, contributors: 3, language: 'TSX', functions: [{ name: 'Sidebar()', complexity: 13 }] },
  { path: 'src/store/selectors.ts', loc: 172, complexity: 22, changes: 22, bugs: 17, contributors: 2, language: 'TypeScript', functions: [{ name: 'selectHotspots()', complexity: 11 }] },
  { path: 'src/utils/constants.ts', loc: 94, complexity: 8, changes: 12, bugs: 0, contributors: 1, language: 'TypeScript', functions: [{ name: '', complexity: 0 }] },
  { path: 'src/api/auth.ts', loc: 236, complexity: 44, changes: 39, bugs: 34, contributors: 2, language: 'TypeScript', functions: [{ name: 'authenticate()', complexity: 18 }] },
  { path: 'src/components/Chart.tsx', loc: 367, complexity: 37, changes: 48, bugs: 18, contributors: 3, language: 'TSX', functions: [{ name: 'Chart()', complexity: 16 }] },
]

export const mockTrend: TrendPoint[] = [
  { d: 'Mon', v: 33 },
  { d: 'Tue', v: 47 },
  { d: 'Wed', v: 39 },
  { d: 'Thu', v: 62 },
  { d: 'Fri', v: 53 },
  { d: 'Sat', v: 72 },
  { d: 'Sun', v: 66 },
  { d: 'Mon', v: 84 },
  { d: 'Tue', v: 73 },
  { d: 'Wed', v: 91 },
  { d: 'Thu', v: 78 },
  { d: 'Fri', v: 103 },
]
