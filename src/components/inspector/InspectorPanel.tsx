import {
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  FileCode2,
  MoreHorizontal,
  PanelRightClose,
  Sparkles,
} from 'lucide-react'
import type { ScoredFile } from '../../types/analysis'
import { fmt, riskOf, tone } from '../../utils/risk'
import { IconButton } from '../ui/IconButton'

interface InspectorPanelProps {
  file: ScoredFile
  onClose: () => void
  onNotify: (msg: string) => void
}

export function InspectorPanel({ file, onClose, onNotify }: InspectorPanelProps) {
  const s = file.score
  const r = riskOf(s)

  const recommendations =
    r === 'Critical'
      ? [
          'Split large functions into focused units',
          'Add regression tests around error paths',
          'Review recent high-churn changes',
        ]
      : r === 'High'
        ? [
            'Reduce branching in the main execution path',
            'Add coverage for edge cases',
            'Consider extracting shared logic',
          ]
        : ['Keep functions small and focused', 'Monitor upcoming changes']

  const signals = [
    { name: 'Cyclomatic complexity', value: file.complexity },
    { name: 'Change frequency', value: file.changes },
    { name: 'Bug-fix history', value: file.bugs },
  ]

  return (
    <>
      <div className="inspector-head">
        <div>
          <div className="panel-kicker">FILE INSPECTOR</div>
          <h2>File details</h2>
        </div>
        <IconButton label="Close file inspector" onClick={onClose}>
          <PanelRightClose size={16} />
        </IconButton>
      </div>

      <div className="file-title">
        <div className="file-type">
          <FileCode2 size={17} />
        </div>
        <div className="file-title-copy">
          <b>{file.path.split('/').at(-1)}</b>
          <span>{file.path}</span>
        </div>
        <button
          className="more-button"
          aria-label="More file options"
          onClick={() => onNotify(`${file.language} · ${fmt(file.loc)} LOC`)}
        >
          <MoreHorizontal size={17} />
        </button>
      </div>

      <div className={`risk-score risk-score-${tone(r)}`}>
        <div className="risk-score-left">
          <span>OVERALL RISK</span>
          <b>
            {s}
            <small> / 100</small>
          </b>
        </div>
        <div className="risk-score-right">
          <span className={`risk-badge badge-${tone(r)}`}>
            <i />
            {r} risk
          </span>
          <span>Heuristic score</span>
        </div>
      </div>

      {file.analysisSupported === false && file.complexityNote && (
        <div className="insight-footer" style={{ marginTop: 0, marginBottom: 10 }}>
          <span>{file.complexityNote}</span>
        </div>
      )}

      <div className="signal-title">
        RISK SIGNALS{' '}
        <button
          aria-label="Risk signal explanation"
          onClick={() =>
            onNotify('Risk score blends normalized complexity, churn, bug-fix history, and contributors')
          }
        >
          <CircleHelp size={13} />
        </button>
      </div>

      <div className="signal-list">
        {signals.map((x) => (
          <div className="signal-row" key={x.name}>
            <div>
              <span>{x.name}</span>
              <b>
                {x.value}
                <small> / 100</small>
              </b>
            </div>
            <div className="signal-track">
              <i style={{ width: `${Math.min(100, Math.max(0, x.value))}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mini-stats">
        <div>
          <span>LINES OF CODE</span>
          <b>{fmt(file.loc)}</b>
        </div>
        <div>
          <span>CONTRIBUTORS</span>
          <b>
            {file.contributors}
            {typeof file.commits === 'number' ? ` · ${file.commits}c` : ''}
          </b>
        </div>
      </div>

      <div className="functions-section">
        <div className="section-title">
          MOST COMPLEX FUNCTIONS{' '}
          <button
            aria-label="Function details info"
            onClick={() =>
              onNotify(`${file.functionCount ?? file.functions.length} functions detected`)
            }
          >
            <MoreHorizontal size={16} />
          </button>
        </div>
        {file.functions.length === 0 ? (
          <div className="function-row">
            <span className="function-index">--</span>
            <code>
              {file.analysisSupported === false
                ? 'Parser not supported for this file type'
                : 'No functions detected'}
            </code>
            <span className="function-score">0</span>
          </div>
        ) : (
          file.functions.map((f, i) => (
            <div className="function-row" key={`${f.name || 'module'}-${i}`}>
              <span className="function-index">{String(i + 1).padStart(2, '0')}</span>
              <code>{f.name || 'module scope'}</code>
              <span className={`function-score ${f.complexity > 22 ? 'function-score-high' : ''}`}>
                {f.complexity}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="recommendations">
        <div className="recommendation-title">
          <Sparkles size={14} /> REFACTORING IDEAS
        </div>
        {recommendations.map((idea, i) => (
          <div key={idea} className="recommendation-item">
            <span>{String(i + 1).padStart(2, '0')}</span>
            <p>{idea}</p>
            <ChevronRight size={14} />
          </div>
        ))}
      </div>

      <button
        className="file-action"
        onClick={() => {
          navigator.clipboard?.writeText(file.path).catch(() => {})
          onNotify(`Copied ${file.path}`)
        }}
      >
        Copy file path <ArrowUpRight size={14} />
      </button>
    </>
  )
}
