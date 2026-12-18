import { useEffect } from 'react'
import { UserRound } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import NyxMascot from './NyxMascot'
import { useTabSession } from '../context/TabSessionContext'
import { workspaceFor } from '../config/workspaces'
import { assistantMode } from '../config/assistant'

export default function WorkspaceHeader() {
  const { pathname, search } = useLocation()
  const session = useTabSession()
  const area = workspaceFor(pathname)
  const home = pathname === '/'
  useEffect(() => {
    if (area && area.pages.some(([suffix]) => area.path + suffix === pathname)) {
      session.set('workspace:' + area.path, pathname + search, area.defaultPath)
    }
    if (home || pathname === '/account') window.scrollTo(0, 0)
  }, [session, area, home, pathname, search])

  const renderLinks = pages => pages.map(([suffix, label]) => <NavLink key={suffix} to={area.path + suffix} end>{label}</NavLink>)
  if (home && assistantMode(pathname, search) !== 'home') return null
  const utilityPage = /^\/finance\/sheets\/?$/.test(pathname)
  const showTabs = Boolean(area && !utilityPage)

  return <header className={`workspace-header${home ? ' is-home' : ''}${showTabs ? ` is-compact is-${area.tone}` : ''}`}>
    <div className="workspace-header-main">
      {!home && <NavLink className="workspace-brand" to="/" aria-label="Nyx home" title="Return to Nyx"><NyxMascot presence dock announce /></NavLink>}
      {showTabs ? <nav className="workspace-pages" aria-label={area.label + ' navigation'}>
        <div className="workspace-main-tabs">{renderLinks(area.pages)}</div>
      </nav> : !home && <span className="workspace-home-label">{utilityPage ? 'Google Sheets' : pathname === '/account' ? 'Settings' : ''}</span>}
      <NavLink className="workspace-settings" to="/account" aria-label="Account" title="Account"><UserRound size={21} aria-hidden="true" /></NavLink>
    </div>
  </header>
}
