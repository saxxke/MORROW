import { useState } from 'react'
import { Bell, ChevronDown, GitBranch, Github, Menu, Plus } from 'lucide-react'
import type { RepoMetadata, SessionScanEntry } from '../../types/analysis'
import { IconButton } from '../ui/IconButton'

interface TopbarProps {
  repo: RepoMetadata
  history: SessionScanEntry[]
  activeScanId: string | null
  onSelectSession: (entry: SessionScanEntry) => void
  onOpenMobileMenu: () => void
  onOpenScan: () => void
  onNotify: (msg: string) => void
}

export function Topbar({
  repo,
  history,
  activeScanId,
  onSelectSession,
  onOpenMobileMenu,
  onOpenScan,
  onNotify,
}: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onOpenMobileMenu} aria-label="Open menu">
        <Menu size={19} />
      </button>

      <div className="repo-select-wrap">
        <button
          className="repo-select repo-select-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-label="Switch scanned repository"
        >
          <div className="repo-icon">
            <Github size={17} />
          </div>
          <div>
            <b>
              {repo.owner} / <span>{repo.name}</span>
            </b>
            <div className="repo-sub">
              <span className="branch">
                <GitBranch size={12} /> {repo.branch}
              </span>
              <span className="dot-sep">·</span>
              <span>{repo.scannedAt}</span>
            </div>
          </div>
          <ChevronDown size={15} />
        </button>

        {menuOpen && (
          <div className="repo-dropdown" role="menu">
            <div className="repo-dropdown-title">SESSION HISTORY</div>
            {history.map((entry, idx) => {
              const isActive = entry.scanId === activeScanId
              return (
                <button
                  key={entry.scanId ?? `mock-${idx}`}
                  className={`repo-dropdown-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onSelectSession(entry)
                    setMenuOpen(false)
                  }}
                >
                  <span>
                    {entry.result.repo.owner}/{entry.result.repo.name}
                  </span>
                  <small>{entry.result.repo.isMock ? 'Sample' : entry.result.repo.branch}</small>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        <span className="scan-status">
          <i className={repo.isMock ? 'status-mock' : ''} />
          {repo.isMock ? 'Sample mode' : 'Live scan'}
        </span>
        <IconButton label="Notifications" onClick={() => onNotify('You’re all caught up')}>
          <Bell size={17} />
        </IconButton>
        <button className="scan-button" onClick={onOpenScan}>
          <Plus size={16} /> Scan repository
        </button>
      </div>
    </header>
  )
}
