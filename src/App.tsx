import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  FileCode2,
  GitBranch,
} from 'lucide-react'
import { DistributionPanel } from './components/dashboard/DistributionPanel'
import { TreemapPanel } from './components/dashboard/TreemapPanel'
import { TrendPanel } from './components/dashboard/TrendPanel'
import { InspectorPanel } from './components/inspector/InspectorPanel'
import { SummaryPanel } from './components/inspector/SummaryPanel'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { ScanModal } from './components/modals/ScanModal'
import { IconButton } from './components/ui/IconButton'
import { MetricCard } from './components/ui/MetricCard'
import { WorkspaceViews } from './components/views/WorkspaceViews'
import { initialFiles, mockRepoMeta, mockTrend } from './data/mockRepository'
import { getScanProgress, getScanResult, startRepositoryScan } from './services/scanApi'
import type {
  FileData,
  NavSection,
  RepoMetadata,
  RepoScanResult,
  RiskLevel,
  RiskWeights,
  ScanProgress,
  ScoredFile,
  SessionScanEntry,
  TrendPoint,
} from './types/analysis'
import { DEFAULT_WEIGHTS, fmt, getPrimaryLanguage, riskOf, scoreFile } from './utils/risk'

const INITIAL_MOCK_RESULT: RepoScanResult = {
  repo: mockRepoMeta,
  files: initialFiles,
  trend: mockTrend,
  summary: {
    filesAnalyzed: initialFiles.length,
    totalLoc: initialFiles.reduce((sum, f) => sum + f.loc, 0),
    unsupportedFiles: 0,
    truncated: false,
  },
  defaultWeights: DEFAULT_WEIGHTS,
}

export function App() {
  const [sessionHistory, setSessionHistory] = useState<SessionScanEntry[]>([
    { scanId: null, result: INITIAL_MOCK_RESULT },
  ])
  const [activeScanId, setActiveScanId] = useState<string | null>(null)
  const [repo, setRepo] = useState<RepoMetadata>(mockRepoMeta)
  const [files, setFiles] = useState<FileData[]>(initialFiles)
  const [trend, setTrend] = useState<TrendPoint[]>(mockTrend)
  const [selectedPath, setSelectedPath] = useState<string | null>(initialFiles[0]?.path ?? null)
  const [activeNav, setActiveNav] = useState<NavSection>('Overview')
  const [query, setQuery] = useState('')
  const [riskFilter, setRiskFilter] = useState('All risks')
  const [language, setLanguage] = useState('All languages')
  const [weights, setWeights] = useState<RiskWeights>(DEFAULT_WEIGHTS)

  const [scanOpen, setScanOpen] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanDone, setScanDone] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanProgress, setScanProgress] = useState<ScanProgress | null>(null)

  const [path, setPath] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<number | null>(null)
  const pollTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
      if (pollTimerRef.current !== null) window.clearInterval(pollTimerRef.current)
    }
  }, [])

  const notify = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    setToast(msg)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2600)
  }

  const maxContributors = useMemo(
    () => Math.max(1, ...files.map((f) => f.contributors)),
    [files],
  )

  const scored = useMemo<ScoredFile[]>(
    () =>
      files.map((f) => {
        const s = scoreFile(f, weights, maxContributors)
        return { ...f, score: s, risk: riskOf(s) }
      }),
    [files, weights, maxContributors],
  )

  const selected = useMemo(
    () => scored.find((f) => f.path === selectedPath) ?? null,
    [scored, selectedPath],
  )

  const visible = useMemo(
    () =>
      scored.filter(
        (f) =>
          (!query || f.path.toLowerCase().includes(query.toLowerCase())) &&
          (riskFilter === 'All risks' || f.risk === riskFilter) &&
          (language === 'All languages' || f.language === language) &&
          (!path || f.path.startsWith(`${path}/`)),
      ),
    [scored, query, riskFilter, language, path],
  )

  const topHotspots = useMemo(
    () => [...scored].sort((a, b) => b.score - a.score).slice(0, 10),
    [scored],
  )

  const counts = useMemo<Record<RiskLevel, number>>(
    () => ({
      Critical: scored.filter((f) => f.risk === 'Critical').length,
      High: scored.filter((f) => f.risk === 'High').length,
      Moderate: scored.filter((f) => f.risk === 'Moderate').length,
      Low: scored.filter((f) => f.risk === 'Low').length,
    }),
    [scored],
  )

  const highRiskCount = counts.Critical + counts.High
  const riskPct = scored.length
    ? Math.round(scored.reduce((a, f) => a + f.score, 0) / scored.length)
    : 0
  const totalLoc = useMemo(() => files.reduce((a, f) => a + f.loc, 0), [files])
  const primaryLanguage = useMemo(() => getPrimaryLanguage(files), [files])
  const languages = useMemo(
    () => ['All languages', ...Array.from(new Set(files.map((f) => f.language)))],
    [files],
  )

  function applyScanResult(scanId: string | null, result: RepoScanResult) {
    setActiveScanId(scanId)
    setRepo(result.repo)
    setFiles(result.files)
    setTrend(result.trend.length ? result.trend : [{ d: 'Now', v: result.repo.totalCommits }])
    setSelectedPath(result.files[0]?.path ?? null)
    setPath('')
    setQuery('')
    setRiskFilter('All risks')
    setLanguage('All languages')
  }

  async function startScan(sourceType: 'local' | 'github', target: string) {
    if (!target.trim()) {
      setScanError(
        sourceType === 'github'
          ? 'Please enter a public GitHub repository URL.'
          : 'Please enter a local Git repository path.',
      )
      return
    }

    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }

    setScanning(true)
    setScanDone(false)
    setScanError(null)
    setScanProgress(null)

    try {
      const { scanId, progress } = await startRepositoryScan(sourceType, target)
      setScanProgress(progress)

      pollTimerRef.current = window.setInterval(async () => {
        try {
          const status = await getScanProgress(scanId)
          setScanProgress(status.progress)

          if (status.progress.status === 'completed') {
            if (pollTimerRef.current !== null) {
              window.clearInterval(pollTimerRef.current)
              pollTimerRef.current = null
            }
            const full = await getScanResult(scanId)
            if (full.result) {
              setSessionHistory((prev) => [{ scanId, result: full.result! }, ...prev])
              applyScanResult(scanId, full.result)
              setScanning(false)
              setScanDone(true)
              notify(`Scanned ${full.result.repo.owner}/${full.result.repo.name}`)
            } else {
              setScanning(false)
              setScanError(full.error || 'Scan completed without result payload.')
            }
          } else if (status.progress.status === 'failed') {
            if (pollTimerRef.current !== null) {
              window.clearInterval(pollTimerRef.current)
              pollTimerRef.current = null
            }
            setScanning(false)
            setScanError(status.error || status.progress.message || 'Repository scan failed.')
          }
        } catch (err) {
          if (pollTimerRef.current !== null) {
            window.clearInterval(pollTimerRef.current)
            pollTimerRef.current = null
          }
          setScanning(false)
          setScanError(err instanceof Error ? err.message : 'Lost connection to analyzer backend.')
        }
      }, 600)
    } catch (err) {
      setScanning(false)
      setScanError(err instanceof Error ? err.message : 'Failed to start repository scan.')
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
        highRiskCount={highRiskCount}
        onOpenScan={() => {
          setScanError(null)
          setScanDone(false)
          setScanOpen(true)
        }}
      />

      <main className="main-area">
        <Topbar
          repo={repo}
          history={sessionHistory}
          activeScanId={activeScanId}
          onSelectSession={(entry) => {
            applyScanResult(entry.scanId, entry.result)
            notify(`Switched to ${entry.result.repo.owner}/${entry.result.repo.name}`)
          }}
          onOpenMobileMenu={() => setMobileMenu(true)}
          onOpenScan={() => {
            setScanError(null)
            setScanDone(false)
            setScanOpen(true)
          }}
          onNotify={notify}
        />

        <div className="page-content">
          <div className="page-title-row">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> {activeNav.toUpperCase()}
              </div>
              <h1>
                Codebase health<span className="title-period">.</span>
              </h1>
              <p className="page-subtitle">
                A clearer picture of where your code needs attention.
              </p>
            </div>
            <div className="title-actions">
              <button
                className="date-button"
                onClick={() => notify(repo.isMock ? 'Showing sample dataset' : 'Showing live scan')}
              >
                <span className="status-pulse" /> {repo.isMock ? 'Sample dataset' : 'Live scan'}{' '}
                <ChevronDown size={14} />
              </button>
              <IconButton label="Export report" onClick={() => setActiveNav('Reports')}>
                <Download size={16} />
              </IconButton>
            </div>
          </div>

          <section className="metrics-row" aria-label="Repository metrics">
            <MetricCard
              label="Files analyzed"
              value={fmt(files.length)}
              subtitle={`${fmt(totalLoc)} total LOC`}
              icon={<FileCode2 size={16} />}
            />
            <MetricCard
              label="Elevated risk files"
              value={String(highRiskCount).padStart(2, '0')}
              unit={` / ${files.length}`}
              subtitle={`${counts.Critical} critical · ${counts.High} high`}
              icon={<AlertTriangle size={16} />}
              accent
            />
            <MetricCard
              label="Average risk score"
              value={String(riskPct)}
              unit=" / 100"
              subtitle="Heuristic prioritization"
              icon={<Activity size={16} />}
            />
            <MetricCard
              label="Commits analyzed"
              value={fmt(repo.totalCommits)}
              subtitle={repo.isMock ? 'Sample git history' : `Branch: ${repo.branch}`}
              icon={<GitBranch size={16} />}
            />
          </section>

          {activeNav === 'Overview' ? (
            <section className="analysis-layout">
              <div className="analysis-main">
                <TreemapPanel
                  visible={visible}
                  selected={selected}
                  path={path}
                  setPath={setPath}
                  query={query}
                  setQuery={setQuery}
                  riskFilter={riskFilter}
                  setRiskFilter={setRiskFilter}
                  language={language}
                  setLanguage={setLanguage}
                  languages={languages}
                  showFilters={showFilters}
                  setShowFilters={setShowFilters}
                  onSelectFile={(f) => setSelectedPath(f.path)}
                />

                <div className="lower-grid">
                  <DistributionPanel
                    totalFiles={files.length}
                    counts={counts}
                    riskFilter={riskFilter}
                    setRiskFilter={setRiskFilter}
                    onNotify={notify}
                  />
                  <TrendPanel trend={trend} onNotify={notify} />
                </div>
              </div>

              <aside className="inspector-column">
                <div className="panel inspector-panel">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selected?.path ?? 'summary'}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      {selected ? (
                        <InspectorPanel
                          file={selected}
                          onClose={() => setSelectedPath(null)}
                          onNotify={notify}
                        />
                      ) : (
                        <SummaryPanel
                          repo={repo}
                          topHotspots={topHotspots}
                          totalLoc={totalLoc}
                          primaryLanguage={primaryLanguage}
                          highRiskCount={highRiskCount}
                          weights={weights}
                          setWeights={setWeights}
                          onSelect={(f) => setSelectedPath(f.path)}
                          onNotify={notify}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </aside>
            </section>
          ) : (
            <WorkspaceViews
              activeNav={activeNav}
              activeScanId={activeScanId}
              repo={repo}
              scored={scored}
              topHotspots={topHotspots}
              weights={weights}
              setWeights={setWeights}
              onSelectFile={(f) => setSelectedPath(f.path)}
              onNavigateOverview={() => setActiveNav('Overview')}
              onNotify={notify}
            />
          )}

          <footer className="footer">
            <span>
              <span className="footer-mark">m</span> Morrow <span className="footer-dot">·</span>{' '}
              Built for the curious
            </span>
            <span>
              {repo.isMock
                ? 'Sample mock dataset (use Scan repository for real analysis)'
                : `Live analysis · ${repo.owner}/${repo.name}`}{' '}
              <span className="footer-dot">·</span>{' '}
              <button
                onClick={() =>
                  notify(
                    'Risk score is a heuristic prioritization metric, not a guarantee of bugs.',
                  )
                }
              >
                About risk scores <CircleHelp size={12} />
              </button>
            </span>
          </footer>
        </div>
      </main>

      <AnimatePresence>
        {scanOpen && (
          <ScanModal
            onClose={() => {
              setScanOpen(false)
              setScanning(false)
              if (pollTimerRef.current !== null) {
                window.clearInterval(pollTimerRef.current)
                pollTimerRef.current = null
              }
            }}
            scanning={scanning}
            done={scanDone}
            error={scanError}
            progress={scanProgress}
            filesCount={files.length}
            onStart={startScan}
            onReset={() => {
              setScanDone(false)
              setScanning(false)
              setScanError(null)
            }}
          />
        )}
      </AnimatePresence>

      {toast && (
        <motion.div className="toast" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Check size={15} />
          {toast}
        </motion.div>
      )}
    </div>
  )
}

export default App
