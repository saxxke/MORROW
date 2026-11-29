import { useEffect, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import { hierarchy, treemap, treemapSquarify, type HierarchyRectangularNode } from 'd3-hierarchy'
import { ChevronRight, Filter, Search, SlidersHorizontal } from 'lucide-react'
import type { RiskLevel, ScoredFile, TreemapNodeData } from '../../types/analysis'
import { fmt, tone } from '../../utils/risk'
import { IconButton } from '../ui/IconButton'

interface TreemapPanelProps {
  visible: ScoredFile[]
  selected: ScoredFile | null
  path: string
  setPath: (path: string) => void
  query: string
  setQuery: (q: string) => void
  riskFilter: string
  setRiskFilter: (r: string) => void
  language: string
  setLanguage: (l: string) => void
  languages: string[]
  showFilters: boolean
  setShowFilters: (show: boolean) => void
  onSelectFile: (file: ScoredFile) => void
}

const RISK_LEVELS: RiskLevel[] = ['Low', 'Moderate', 'High', 'Critical']

export function TreemapPanel({
  visible,
  selected,
  path,
  setPath,
  query,
  setQuery,
  riskFilter,
  setRiskFilter,
  language,
  setLanguage,
  languages,
  showFilters,
  setShowFilters,
  onSelectFile,
}: TreemapPanelProps) {
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const tree = useMemo<HierarchyRectangularNode<TreemapNodeData>>(() => {
    const root: TreemapNodeData = { name: 'root', children: [] }

    for (const f of visible) {
      const parts = f.path.split('/')
      let cursor = root
      for (const part of parts.slice(0, -1)) {
        cursor.children = cursor.children ?? []
        let child = cursor.children.find((n) => !n.data && n.name === part)
        if (!child) {
          child = { name: part, children: [] }
          cursor.children.push(child)
        }
        cursor = child
      }
      cursor.children = cursor.children ?? []
      cursor.children.push({ name: parts[parts.length - 1], data: f, value: f.loc })
    }

    let target: TreemapNodeData = root
    for (const part of path.split('/').filter(Boolean)) {
      const next = target.children?.find((n) => !n.data && n.name === part)
      if (next) target = next
    }

    const h = hierarchy<TreemapNodeData>(target)
      .sum((d) => d.value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))

    return treemap<TreemapNodeData>()
      .tile(treemapSquarify)
      .size([720, 300])
      .paddingInner(4)
      .paddingOuter(3)
      .paddingTop((n) => (n.depth ? 16 : 0))
      .round(true)(h)
  }, [visible, path])

  const pathParts = path.split('/').filter(Boolean)

  return (
    <div className="panel treemap-panel">
      <div className="panel-head">
        <div>
          <div className="panel-kicker">
            <span className="live-dot" /> RISK LANDSCAPE
          </div>
          <h2>Hotspots at a glance</h2>
        </div>
        <div className="panel-head-right">
          <span className="loc-legend">
            <i /> Larger = more code
          </span>
          <IconButton label="Treemap options" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal size={16} />
          </IconButton>
        </div>
      </div>

      <div className="treemap-toolbar">
        <div className="breadcrumbs">
          <button
            className={pathParts.length === 0 ? 'crumb-current' : ''}
            onClick={() => setPath('')}
          >
            Repository
          </button>
          {pathParts.map((part, i, all) => {
            const targetPath = all.slice(0, i + 1).join('/')
            return (
              <span className="crumb-part" key={targetPath}>
                <ChevronRight size={13} />
                <button
                  className={i === all.length - 1 ? 'crumb-current' : ''}
                  onClick={() => setPath(targetPath)}
                >
                  {part}
                </button>
              </span>
            )
          })}
        </div>

        <div className="treemap-tools">
          <label className="search-box">
            <Search size={14} />
            <input
              ref={searchInputRef}
              aria-label="Search files"
              placeholder="Find a file..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <kbd>Ctrl K</kbd>
          </label>
          <button
            className={`filter-button ${showFilters ? 'filter-active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={14} /> Filters {showFilters && <span className="filter-active-dot" />}
          </button>
        </div>
      </div>

      {showFilters && (
        <motion.div
          className="filter-drawer"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
        >
          <div>
            <label>Risk level</label>
            <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
              <option>All risks</option>
              <option>Critical</option>
              <option>High</option>
              <option>Moderate</option>
              <option>Low</option>
            </select>
          </div>
          <div>
            <label>Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              {languages.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => {
              setRiskFilter('All risks')
              setLanguage('All languages')
              setQuery('')
              setPath('')
            }}
          >
            Reset filters
          </button>
        </motion.div>
      )}

      <div className="treemap-wrap">
        <svg
          viewBox="0 0 720 300"
          role="img"
          aria-label="Interactive treemap of source files sized by lines of code and colored by risk level"
        >
          {tree
            .descendants()
            .filter((node) => node.depth > 0)
            .map((node) => {
              const w = Math.max(0, node.x1 - node.x0)
              const h = Math.max(0, node.y1 - node.y0)

              if (!node.data.data) {
                const dir = node.data.name
                const relSegments = node
                  .ancestors()
                  .filter((a) => a.depth > 0)
                  .map((a) => a.data.name)
                  .reverse()
                const full = [path, ...relSegments].filter(Boolean).join('/')

                return (
                  <g
                    key={`dir-${full}`}
                    className="tree-directory"
                    transform={`translate(${node.x0},${node.y0})`}
                    onClick={() => setPath(full)}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open ${full} directory`}
                    onKeyDown={(e) => e.key === 'Enter' && setPath(full)}
                  >
                    <rect width={w} height={h} />
                    {w > 48 && h > 18 && (
                      <text x="8" y="12">
                        {dir}/ <tspan>{node.leaves().length} files</tspan>
                      </text>
                    )}
                  </g>
                )
              }

              const f = node.data.data as ScoredFile
              const fits = w > 66 && h > 38

              return (
                <g
                  key={f.path}
                  className={`tree-cell risk-${tone(f.risk)} ${selected?.path === f.path ? 'cell-selected' : ''}`}
                  transform={`translate(${node.x0},${node.y0})`}
                  onClick={() => onSelectFile(f)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${f.path}, risk ${f.score}, ${f.loc} lines`}
                  onKeyDown={(e) => e.key === 'Enter' && onSelectFile(f)}
                >
                  <rect width={w} height={h} rx="5" />
                  <rect className="cell-hover" width={w} height={h} rx="5" />
                  <title>
                    {f.path} · Risk {f.score} ({f.risk}) · {f.loc} LOC
                  </title>
                  {fits && (
                    <>
                      <text className="cell-name" x="11" y="22">
                        {f.path.split('/').at(-1)}
                      </text>
                      {h > 60 && (
                        <>
                          <text className="cell-loc" x="11" y="42">
                            {fmt(f.loc)} lines
                          </text>
                          <text className="cell-score" x={w - 12} y="22" textAnchor="end">
                            {String(f.score).padStart(2, '0')}
                          </text>
                        </>
                      )}
                    </>
                  )}
                </g>
              )
            })}
        </svg>

        {visible.length === 0 && (
          <div className="empty-state">
            No files match these filters.
            <button
              onClick={() => {
                setQuery('')
                setRiskFilter('All risks')
                setLanguage('All languages')
                setPath('')
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      <div className="treemap-legend">
        <span className="legend-title">RISK LEVEL</span>
        {RISK_LEVELS.map((r) => (
          <button
            key={r}
            className={`legend-item ${riskFilter === r ? 'legend-selected' : ''}`}
            onClick={() => setRiskFilter(riskFilter === r ? 'All risks' : r)}
          >
            <i className={`risk-dot risk-dot-${tone(r)}`} />
            {r}
          </button>
        ))}
        <span className="legend-count">{visible.length} files shown</span>
      </div>
    </div>
  )
}
