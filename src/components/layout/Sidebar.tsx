import {
  Activity,
  BookOpen,
  Braces,
  ChevronDown,
  ChevronRight,
  FileSearch,
  LayoutDashboard,
  MoreHorizontal,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import type { NavSection } from '../../types/analysis'
import { Logo } from '../ui/Logo'

interface SidebarProps {
  activeNav: NavSection
  setActiveNav: (nav: NavSection) => void
  mobileMenu: boolean
  setMobileMenu: (open: boolean) => void
  highRiskCount: number
  onOpenScan: () => void
}

const NAV_ITEMS: { name: NavSection; icon: JSX.Element }[] = [
  { name: 'Overview', icon: <LayoutDashboard /> },
  { name: 'Repository explorer', icon: <FileSearch /> },
  { name: 'Risk analysis', icon: <Activity /> },
  { name: 'Code insights', icon: <Braces /> },
  { name: 'Reports', icon: <BookOpen /> },
]

export function Sidebar({
  activeNav,
  setActiveNav,
  mobileMenu,
  setMobileMenu,
  highRiskCount,
  onOpenScan,
}: SidebarProps) {
  const selectNav = (name: NavSection) => {
    setActiveNav(name)
    setMobileMenu(false)
  }

  return (
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <div className="sidebar-head">
        <Logo />
        <button
          className="mobile-close"
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      <div className="workspace-switch">
        <div className="workspace-avatar">M</div>
        <div className="workspace-copy">
          <b>Morrow Local</b>
          <span>Developer workspace</span>
        </div>
        <ChevronDown size={15} />
      </div>

      <div className="nav-label">WORKSPACE</div>
      <nav className="main-nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.name}
            className={`nav-item ${activeNav === item.name ? 'nav-active' : ''}`}
            onClick={() => selectNav(item.name)}
          >
            {item.icon}
            <span>{item.name}</span>
            {item.name === 'Risk analysis' && highRiskCount > 0 && (
              <i className="nav-count">{highRiskCount}</i>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="upgrade-card">
          <div className="upgrade-icon">
            <Sparkles size={15} />
          </div>
          <b>Make sense of the mess.</b>
          <p>Scan a local or GitHub repository to map real hotspots.</p>
          <button onClick={onOpenScan}>
            Scan repository <ChevronRight size={14} />
          </button>
        </div>

        <button
          className={`nav-item settings-link ${activeNav === 'Settings' ? 'nav-active' : ''}`}
          onClick={() => selectNav('Settings')}
        >
          <Settings2 />
          <span>Settings</span>
        </button>

        <div className="profile">
          <div className="profile-avatar">DEV</div>
          <div className="profile-copy">
            <b>Local Session</b>
            <span>Workspace ready</span>
          </div>
          <MoreHorizontal size={17} />
        </div>
      </div>
    </aside>
  )
}
