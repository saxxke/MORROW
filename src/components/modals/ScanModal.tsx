import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronRight,
  FolderGit2,
  Github,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { ScanProgress } from '../../types/analysis'

interface ScanModalProps {
  onClose: () => void
  scanning: boolean
  done: boolean
  error: string | null
  progress: ScanProgress | null
  filesCount: number
  onStart: (sourceType: 'local' | 'github', target: string) => void
  onReset: () => void
}

export function ScanModal({
  onClose,
  scanning,
  done,
  error,
  progress,
  filesCount,
  onStart,
  onReset,
}: ScanModalProps) {
  const [tab, setTab] = useState<'github' | 'local'>('github')
  const [target, setTarget] = useState('')

  const handleSubmit = () => {
    if (scanning) return
    onStart(tab, target)
  }

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        className="scan-modal"
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10 }}
      >
        <div className="modal-top">
          <div className="modal-mark">
            <div className="brand-mark">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close scan dialog">
            <X size={17} />
          </button>
        </div>

        <div className="modal-eyebrow">REPOSITORY ANALYSIS</div>
        <h2>
          {done
            ? 'Analysis complete.'
            : scanning
              ? 'Analyzing repository.'
              : 'Bring your code into focus.'}
        </h2>
        <p className="modal-sub">
          {done
            ? `Analyzed ${filesCount} files using Git history and static complexity.`
            : scanning
              ? progress?.message || 'Inspecting commit history and AST complexity…'
              : 'Enter a public GitHub URL or a local Git repository path on this machine.'}
        </p>

        {!done && (
          <div className="scan-tabs">
            <button
              className={tab === 'github' ? 'tab-active' : ''}
              onClick={() => {
                setTab('github')
                setTarget('')
              }}
              disabled={scanning}
            >
              <Github size={15} /> GitHub URL
            </button>
            <button
              className={tab === 'local' ? 'tab-active' : ''}
              onClick={() => {
                setTab('local')
                setTarget('')
              }}
              disabled={scanning}
            >
              <FolderGit2 size={15} /> Local repository
            </button>
          </div>
        )}

        {!done && tab === 'github' && (
          <label className="repo-input-label">
            PUBLIC REPOSITORY URL
            <div className="repo-input">
              <Github size={16} />
              <input
                placeholder="https://github.com/owner/repository"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                disabled={scanning}
              />
            </div>
          </label>
        )}

        {!done && tab === 'local' && (
          <label className="repo-input-label">
            LOCAL GIT REPOSITORY PATH
            <div className="repo-input">
              <FolderGit2 size={16} />
              <input
                placeholder="D:\projects\MORROW"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                disabled={scanning}
              />
            </div>
          </label>
        )}

        {error && (
          <div className="scan-error" role="alert">
            <AlertTriangle size={15} />
            <span>{error}</span>
          </div>
        )}

        {scanning && (
          <div className="scan-progress">
            <div>
              <span>{progress?.message ?? 'Initializing scan...'}</span>
              <span>
                {String(progress?.step ?? 0).padStart(2, '0')} /{' '}
                {String(progress?.totalSteps ?? 4).padStart(2, '0')}
              </span>
            </div>
            <div className="scan-progress-bar">
              <div style={{ width: `${progress?.percent ?? 10}%` }} />
            </div>
          </div>
        )}

        {done && (
          <div className="scan-complete">
            <div>
              <Check size={19} />
            </div>
            <span>
              <b>Repository analysis loaded</b>
              <small>{filesCount} files · Git history + static complexity</small>
            </span>
          </div>
        )}

        <div className="modal-actions">
          {done ? (
            <button
              className="scan-button modal-primary"
              onClick={() => {
                onReset()
                onClose()
              }}
            >
              Explore dashboard <ChevronRight size={16} />
            </button>
          ) : (
            <button className="scan-button modal-primary" onClick={handleSubmit} disabled={scanning}>
              {scanning ? (
                <>
                  <RefreshCw className="spin" size={15} /> Scanning...
                </>
              ) : (
                <>
                  Analyze repository <ArrowUpRight size={15} />
                </>
              )}
            </button>
          )}

          {!done && !scanning && (
            <button
              className="example-button"
              onClick={() =>
                setTarget(
                  tab === 'github'
                    ? 'https://github.com/expressjs/express'
                    : 'D:\\projects\\MORROW',
                )
              }
            >
              Try an example <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        <div className="modal-foot">
          <ShieldCheck size={13} /> Read-only analysis <span>·</span> No repository code is executed
        </div>
      </motion.div>
    </motion.div>
  )
}
