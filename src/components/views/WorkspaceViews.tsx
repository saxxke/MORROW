import { useMemo, useState } from 'react'
import { Download, FileCode2, Search, SlidersHorizontal } from 'lucide-react'
import { getReportDownloadUrl } from '../../services/scanApi'
import type { NavSection, RepoMetadata, RiskWeights, ScoredFile } from '../../types/analysis'
import { DEFAULT_WEIGHTS, fmt, riskOf, tone } from '../../utils/risk'

interface WorkspaceViewsProps {
  activeNav: Exclude<NavSection, 'Overview'>
  activeScanId: string | null
  repo: RepoMetadata
  scored: ScoredFile[]
  topHotspots: ScoredFile[]
  weights: RiskWeights
  setWeights: (w: RiskWeights) => void
  onSelectFile: (file: ScoredFile) => void
  onNavigateOverview: () => void
  onNotify: (msg: string) => void
}

const WEIGHT_FIELDS: { key: keyof RiskWeights; label: string; color: string }[] = [
  { key: 'complexity', label: 'Complexity', color: '#e5d66b' },
  { key: 'churn', label: 'Change frequency', color: '#ffa858' },
  { key: 'bugs', label: 'Bug history', color: '#ff6666' },
  { key: 'contributors', label: 'Contributors', color: '#62d99a' },
]

export function WorkspaceViews({
  activeNav,
  activeScanId,
  repo,
  scored,
  topHotspots,
  weights,
  setWeights,
  onSelectFile,
  onNavigateOverview,
  onNotify,
}: WorkspaceViewsProps) {
  const [tableQuery, setTableQuery] = useState('')
  const [sortBy, setSortBy] = useState<'score' | 'loc' | 'complexity' | 'changes' | 'bugs'>('score')

  const totalWeight = weights.complexity + weights.churn + weights.bugs + weights.contributors || 1

  const sortedFiles = useMemo(() => {
    const q = tableQuery.trim().toLowerCase()
    return scored
      .filter((f) => !q || f.path.toLowerCase().includes(q) || f.language.toLowerCase().includes(q))
      .sort((a, b) => b[sortBy] - a[sortBy])
  }, [scored, tableQuery, sortBy])

  const languageStats = useMemo(() => {
    const map = new Map<string, { files: number; loc: number; avgRiskSum: number }>()
    for (const f of scored) {
      const cur = map.get(f.language) ?? { files: 0, loc: 0, avgRiskSum: 0 }
      cur.files += 1
      cur.loc += f.loc
      cur.avgRiskSum += f.score
      map.set(f.language, cur)
    }
    return Array.from(map.entries())
      .map(([language, stats]) => ({
        language,
        files: stats.files,
        loc: stats.loc,
        avgRisk: Math.round(stats.avgRiskSum / stats.files),
      }))
      .sort((a, b) => b.loc - a.loc)
  }, [scored])

  const topFunctions = useMemo(() => {
    return scored
      .flatMap((f) =>
        f.functions
          .filter((fn) => fn.name)
          .map((fn) => ({ ...fn, filePath: f.path, file: f })),
      )
      .sort((a, b) => b.complexity - a.complexity)
      .slice(0, 12)
  }, [scored])

  function downloadText(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    onNotify(`Downloaded ${filename}`)
  }

  function exportReport(format: 'json' | 'md') {
    if (activeScanId && !repo.isMock) {
      const a = document.createElement('a')
      a.href = getReportDownloadUrl(activeScanId, format)
      a.download = `${repo.name}-risk-report.${format}`
      a.click()
      onNotify(`Downloading ${repo.name}-risk-report.${format}`)
      return
    }

    if (format === 'json') {
      const payload = {
        repository: repo,
        generatedAt: new Date().toISOString(),
        weights,
        summary: {
          filesAnalyzed: scored.length,
          totalLoc: scored.reduce((s, f) => s + f.loc, 0),
          averageRisk: scored.length
            ? Math.round(scored.reduce((s, f) => s + f.score, 0) / scored.length)
            : 0,
        },
        topHotspots,
        files: scored,
      }
      downloadText(`${repo.name}-risk-report.json`, JSON.stringify(payload, null, 2), 'application/json')
      return
    }

    const totalLoc = scored.reduce((s, f) => s + f.loc, 0)
    const avgRisk = scored.length
      ? Math.round(scored.reduce((s, f) => s + f.score, 0) / scored.length)
      : 0
    const lines = [
      `# Code Smell Visualizer Report — ${repo.owner}/${repo.name}`,
      ``,
      `- **Branch:** ${repo.branch}`,
      `- **Source:** ${repo.isMock ? 'Sample Dataset (Mock)' : repo.sourceType}`,
      `- **Files Analyzed:** ${scored.length}`,
      `- **Total LOC:** ${fmt(totalLoc)}`,
      `- **Average Risk Score:** ${avgRisk} / 100`,
      ``,
      `## Top 10 Hotspots`,
      ``,
      `| Rank | File | Risk | Score | LOC | Complexity | Churn | Bugs | Contributors |`,
      `| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |`,
      ...topHotspots.map(
        (f, idx) =>
          `| ${idx + 1} | \`${f.path}\` | ${f.risk} | ${f.score} | ${f.loc} | ${f.complexity} | ${f.changes} | ${f.bugs} | ${f.contributors} |`,
      ),
      ``,
    ]
    downloadText(`${repo.name}-risk-report.md`, lines.join('\n'), 'text/markdown')
  }

  const renderWeightSliders = () => (
    <div className="weights-panel" style={{ marginTop: 12 }}>
      {WEIGHT_FIELDS.map((w) => {
        const pct = Math.round((weights[w.key] / totalWeight) * 100)
        return (
          <label key={w.key} className="weight-row">
            <span>
              <i style={{ background: w.color }} />
              {w.label}
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={weights[w.key]}
              onChange={(e) => setWeights({ ...weights, [w.key]: Number(e.target.value) })}
            />
            <b>{pct}%</b>
          </label>
        )
      })}
      <p>Weights auto-normalize to 100% across all four signals.</p>
    </div>
  )

  if (activeNav === 'Repository explorer') {
    return (
      <section className="panel view-panel">
        <div className="panel-head">
          <div>
            <div className="panel-kicker">REPOSITORY EXPLORER</div>
            <h2>All analyzed files ({sortedFiles.length})</h2>
          </div>
          <div className="treemap-tools">
            <label className="search-box">
              <Search size={14} />
              <input
                aria-label="Filter repository files"
                placeholder="Filter path or language..."
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
              />
            </label>
            <select
              className="period-select"
              aria-label="Sort files by"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'score' | 'loc' | 'complexity' | 'changes' | 'bugs')
              }
            >
              <option value="score">Sort: Risk score</option>
              <option value="loc">Sort: LOC</option>
              <option value="complexity">Sort: Complexity</option>
              <option value="changes">Sort: Churn</option>
              <option value="bugs">Sort: Bug history</option>
            </select>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Language</th>
                <th>LOC</th>
                <th>Complexity</th>
                <th>Churn</th>
                <th>Bugs</th>
                <th>Contributors</th>
                <th>Risk</th>
              </tr>
            </thead>
            <tbody>
              {sortedFiles.map((f) => (
                <tr
                  key={f.path}
                  onClick={() => {
                    onSelectFile(f)
                    onNavigateOverview()
                  }}
                >
                  <td>
                    <span className="table-file">
                      <FileCode2 size={13} /> {f.path}
                    </span>
                  </td>
                  <td>{f.language}</td>
                  <td className="mono">{fmt(f.loc)}</td>
                  <td className="mono">{f.complexity}</td>
                  <td className="mono">{f.changes}</td>
                  <td className="mono">{f.bugs}</td>
                  <td className="mono">{f.contributors}</td>
                  <td>
                    <span className={`risk-badge badge-${tone(f.risk)}`}>
                      <i /> {f.score} · {f.risk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    )
  }

  if (activeNav === 'Risk analysis') {
    return (
      <section className="panel view-panel">
        <div className="panel-head">
          <div>
            <div className="panel-kicker">RISK ANALYSIS</div>
            <h2>Top 10 hotspots &amp; signal weights</h2>
          </div>
        </div>

        <div className="view-split">
          <div className="hotspot-list">
            {topHotspots.map((f, i) => (
              <button
                className="hotspot-row"
                key={f.path}
                onClick={() => {
                  onSelectFile(f)
                  onNavigateOverview()
                }}
              >
                <span className="hotspot-rank">{String(i + 1).padStart(2, '0')}</span>
                <div className="hotspot-file">
                  <b>{f.path}</b>
                  <span>
                    {f.language} · {fmt(f.loc)} LOC · Complexity {f.complexity} · Churn {f.changes} ·
                    Bugs {f.bugs}
                  </span>
                </div>
                <span className={`hotspot-score risk-text-${tone(riskOf(f.score))}`}>{f.score}</span>
              </button>
            ))}
          </div>

          <div className="panel view-subpanel">
            <div className="panel-kicker">
              <SlidersHorizontal size={12} /> WEIGHT MODEL
            </div>
            <h3>Live scoring weights</h3>
            {renderWeightSliders()}
          </div>
        </div>
      </section>
    )
  }

  if (activeNav === 'Code insights') {
    return (
      <section className="panel view-panel">
        <div className="panel-head">
          <div>
            <div className="panel-kicker">CODE INSIGHTS</div>
            <h2>Language &amp; function complexity breakdown</h2>
          </div>
        </div>

        <div className="view-split">
          <div className="panel view-subpanel">
            <div className="panel-kicker">BY LANGUAGE</div>
            <h3>Distribution</h3>
            <div className="hotspot-list" style={{ marginTop: 10 }}>
              {languageStats.map((item) => (
                <div className="hotspot-row" key={item.language}>
                  <div className="hotspot-file">
                    <b>{item.language}</b>
                    <span>
                      {item.files} files · {fmt(item.loc)} LOC
                    </span>
                  </div>
                  <span className={`hotspot-score risk-text-${tone(riskOf(item.avgRisk))}`}>
                    {item.avgRisk} avg
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel view-subpanel">
            <div className="panel-kicker">FUNCTION HOTSPOTS</div>
            <h3>Most complex functions</h3>
            <div className="hotspot-list" style={{ marginTop: 10 }}>
              {topFunctions.map((fn, idx) => (
                <button
                  className="hotspot-row"
                  key={`${fn.filePath}-${fn.name}-${idx}`}
                  onClick={() => {
                    onSelectFile(fn.file)
                    onNavigateOverview()
                  }}
                >
                  <span className="hotspot-rank">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="hotspot-file">
                    <b>{fn.name}</b>
                    <span>{fn.filePath}</span>
                  </div>
                  <span
                    className={`function-score ${fn.complexity > 22 ? 'function-score-high' : ''}`}
                  >
                    {fn.complexity}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (activeNav === 'Reports') {
    return (
      <section className="panel view-panel">
        <div className="panel-head">
          <div>
            <div className="panel-kicker">REPORTS</div>
            <h2>Export repository risk report</h2>
          </div>
          <div className="title-actions">
            <button className="filter-button" onClick={() => exportReport('json')}>
              <Download size={14} /> Download JSON
            </button>
            <button className="scan-button" onClick={() => exportReport('md')}>
              <Download size={14} /> Download Markdown
            </button>
          </div>
        </div>

        <p className="page-subtitle" style={{ marginTop: 10 }}>
          Generates a complete summary for <b>{repo.owner}/{repo.name}</b> including Top 10
          hotspots and file-level risk breakdown.
        </p>

        <div className="data-table-wrap" style={{ marginTop: 16 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Hotspot File</th>
                <th>Risk Score</th>
                <th>LOC</th>
                <th>Complexity</th>
                <th>Churn</th>
                <th>Bug History</th>
              </tr>
            </thead>
            <tbody>
              {topHotspots.map((f, i) => (
                <tr key={f.path}>
                  <td className="mono">{String(i + 1).padStart(2, '0')}</td>
                  <td className="mono">{f.path}</td>
                  <td>
                    <span className={`risk-badge badge-${tone(f.risk)}`}>
                      <i /> {f.score} ({f.risk})
                    </span>
                  </td>
                  <td className="mono">{fmt(f.loc)}</td>
                  <td className="mono">{f.complexity}</td>
                  <td className="mono">{f.changes}</td>
                  <td className="mono">{f.bugs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    )
  }

  return (
    <section className="panel view-panel">
      <div className="panel-head">
        <div>
          <div className="panel-kicker">SETTINGS</div>
          <h2>Risk model &amp; thresholds</h2>
        </div>
        <button
          className="filter-button"
          onClick={() => {
            setWeights(DEFAULT_WEIGHTS)
            onNotify('Reset risk weights to default (35 / 25 / 30 / 10)')
          }}
        >
          Reset defaults
        </button>
      </div>

      <div className="view-split" style={{ marginTop: 14 }}>
        <div className="panel view-subpanel">
          <h3>Risk Tier Thresholds</h3>
          <div className="hotspot-list" style={{ marginTop: 10 }}>
            <div className="hotspot-row">
              <div className="hotspot-file">
                <b>Critical Risk</b>
                <span>Score &ge; 75</span>
              </div>
              <span className="risk-badge badge-critical">
                <i /> 75 – 100
              </span>
            </div>
            <div className="hotspot-row">
              <div className="hotspot-file">
                <b>High Risk</b>
                <span>Score 55 – 74</span>
              </div>
              <span className="risk-badge badge-high">
                <i /> 55 – 74
              </span>
            </div>
            <div className="hotspot-row">
              <div className="hotspot-file">
                <b>Moderate Risk</b>
                <span>Score 32 – 54</span>
              </div>
              <span className="risk-badge badge-moderate">
                <i /> 32 – 54
              </span>
            </div>
            <div className="hotspot-row">
              <div className="hotspot-file">
                <b>Low Risk</b>
                <span>Score &lt; 32</span>
              </div>
              <span className="risk-badge badge-low">
                <i /> 0 – 31
              </span>
            </div>
          </div>
        </div>

        <div className="panel view-subpanel">
          <h3>Active Signal Weights</h3>
          {renderWeightSliders()}
        </div>
      </div>
    </section>
  )
}
