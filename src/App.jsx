import { lazy, Suspense, useEffect } from 'react'
import { ArrowLeft, Ellipsis, Settings } from 'lucide-react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import LoginSplash from './pages/LoginSplash'
import NyxHome from './pages/NyxHome'
import AssistantHome from './pages/AssistantHome'
import { AuthProvider, useAuth } from './context/AuthContext'
import { TabSessionProvider, useTabSession } from './features/finance/context/TabSessionContext'
import { FinanceRefreshButton, FinanceRefreshNotice } from './features/finance/components/FinanceRefresh'
import { useFinanceRefresh } from './features/finance/hooks/useFinanceRefresh'
import { workspaces, workspaceFor, workspaceDestination } from './config/workspaces'
import './features/finance/finance.css'

const DataPage = lazy(() => import('./pages/DataPage'))
const ChartsPage = lazy(() => import('./pages/ChartsPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const Habits = lazy(() => import('./features/habits/Habits'))
const DashboardPage = lazy(() => import('./features/finance/pages/DashboardPage'))
const TransactionsPage = lazy(() => import('./features/finance/pages/TransactionsPage'))
const RulesPage = lazy(() => import('./features/finance/pages/RulesPage'))
const AskPage = lazy(() => import('./features/finance/pages/AskPage'))
const SheetsPage = lazy(() => import('./features/finance/pages/SheetsPage'))
const InstructionsPage = lazy(() => import('./features/finance/pages/InstructionsPage'))

const legacyRoutes = {
  '/data': '/nutrition/data',
  '/charts': '/nutrition/charts',
  '/recommendations': '/nutrition',
  '/transactions': '/finance/ledger',
  '/rules': '/finance/rules',
  '/ask': '/finance/ask',
  '/instructions': '/finance/guide',
  '/budget': '/finance',
}

function LegacyRedirect({ to }) {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: to, search, hash }} replace />
}

function AppNavigation() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const session = useTabSession()
  const area = workspaceFor(pathname)
  const home = pathname === '/'
  useEffect(() => {
    if (area && [...area.pages, ...area.more].some(([suffix]) => area.path + suffix === pathname)) {
      session.set('workspace:' + area.path, pathname + search, area.defaultPath)
    }
    if (home || pathname === '/account') window.scrollTo(0, 0)
  }, [session, area, home, pathname, search])

  const renderLinks = pages => pages.map(([suffix, label]) => <NavLink key={suffix} to={area.path + suffix} end>{label}</NavLink>)
  const advanced = area?.more.find(([suffix]) => area.path + suffix === pathname)
  const financeToolbar = area?.path === '/finance' && !user?.isDemo

  return <header className={`workspace-header${home ? ' is-home' : ''}`}>
    <div className="workspace-header-main">
      {!home && <NavLink className="workspace-brand" to="/" aria-label="Nyx home"><ArrowLeft size={22} aria-hidden="true" /></NavLink>}
      {!home && <nav className="workspace-areas" aria-label="Primary navigation">
        {workspaces.map(workspace => (
          <Link key={workspace.path} to={area?.path === workspace.path ? pathname + search : workspaceDestination(session, workspace)}
            aria-current={area?.path === workspace.path ? 'location' : undefined}
            className={area?.path === workspace.path ? 'active' : undefined}>
            {workspace.label}
          </Link>
        ))}
        <NavLink className="workspace-account" to="/account" aria-label="Account" title="Settings"><Settings size={20} aria-hidden="true" /></NavLink>
      </nav>}
      {home && <NavLink className="workspace-settings" to="/account" aria-label="Account" title="Settings"><Settings size={21} aria-hidden="true" /></NavLink>}
    </div>
    {area && <nav className={`workspace-pages${financeToolbar ? ' workspace-finance-pages' : ''}`} aria-label={area.label + ' navigation'}>
      <div className="workspace-main-tabs">{renderLinks(area.pages)}</div>
      {area.more.length > 0 && <details className="workspace-more" key={pathname}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.currentTarget.open = false
            event.currentTarget.querySelector('summary').focus()
          }
        }}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
        }}>
        <summary className={advanced ? 'active' : undefined} aria-label="More finance pages">
          <Ellipsis size={19} aria-hidden="true" /><span>{advanced ? advanced[1] : 'More'}</span>
        </summary>
        <div className="workspace-more-links" onClick={event => {
          if (event.target.closest('a')) event.currentTarget.parentElement.open = false
        }}>{renderLinks(area.more)}</div>
      </details>}
      {financeToolbar && <FinanceRefreshButton />}
    </nav>}
  </header>
}

function AccountWorkspace({ accountId }) {
  return <TabSessionProvider key={accountId}>
    <div className="app midnight">
      <AppNavigation />
      <Suspense fallback={<div className="page-loading midnight-skeleton" role="status"><span>Loading page&hellip;</span><i aria-hidden="true" /><i aria-hidden="true" /></div>}>
        <Outlet />
      </Suspense>
    </div>
  </TabSessionProvider>
}

function ProtectedLayout() {
  const { user, loading } = useAuth()
  if (loading) return <div className="auth-loading" role="status">Restoring your session&hellip;</div>
  if (!user) return <LoginSplash />
  return <AccountWorkspace key={user.accountId} accountId={user.accountId} />
}

function FinanceLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const refresh = useFinanceRefresh()
  if (user.isDemo) return <main className="content-page"><div className="content-inner">
    <h1>Finance</h1>
    <p>Sign in with a Janus account, or start the local Janus demo to explore Finance.</p>
  </div></main>
  const showStatus = /^\/finance\/(guide|rules)\/?$/.test(pathname) && ['working', 'error'].includes(refresh.phase)
  return <div className="feature-finance">
    {showStatus && <div className="finance-refresh-global"><FinanceRefreshNotice state={refresh} hasData={Boolean(refresh.sync)} /></div>}
    <Outlet />
  </div>
}

export default function App() {
  return <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route element={<ProtectedLayout />}>
          <Route index element={<AssistantHome />} />
          <Route path="nutrition">
            <Route index element={<NyxHome />} />
            <Route path="data" element={<DataPage />} />
            <Route path="charts" element={<ChartsPage />} />
          </Route>
          <Route path="habits" element={<Habits />}>
            <Route index element={null} />
            <Route path="manage" element={null} />
            <Route path="calendar" element={null} />
          </Route>
          <Route path="finance" element={<FinanceLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="ledger" element={<TransactionsPage />} />
            <Route path="rules" element={<RulesPage />} />
            <Route path="ask" element={<AskPage />} />
            <Route path="sheets" element={<SheetsPage />} />
            <Route path="guide" element={<InstructionsPage />} />
          </Route>
          <Route path="account" element={<AccountPage />} />
          {Object.entries(legacyRoutes).map(([path, to]) => <Route key={path} path={path} element={<LegacyRedirect to={to} />} />)}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AuthProvider>
}
