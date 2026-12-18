import { lazy, Suspense, useEffect, useRef } from 'react'
import { UserRound } from 'lucide-react'
import NyxMascot from './components/NyxMascot'
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import LoginSplash from './pages/LoginSplash'
import AssistantHome from './pages/AssistantHome'
import { AuthProvider, useAuth } from './context/AuthContext'
import { TabSessionProvider, useTabSession } from './features/finance/context/TabSessionContext'
import { FinanceRefreshButton, FinanceRefreshNotice } from './features/finance/components/FinanceRefresh'
import { useFinanceRefresh } from './features/finance/hooks/useFinanceRefresh'
import { workspaceFor } from './config/workspaces'
import NavigationMotion from './assistant/motion/NavigationMotion'
import MotionOutlet from './assistant/motion/MotionOutlet'
import './features/finance/finance.css'

const DataPage = lazy(() => import('./pages/DataPage'))
const ChartsPage = lazy(() => import('./pages/ChartsPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const Habits = lazy(() => import('./features/habits/Habits'))
const DashboardPage = lazy(() => import('./features/finance/pages/DashboardPage'))
const TransactionsPage = lazy(() => import('./features/finance/pages/TransactionsPage'))
const RulesPage = lazy(() => import('./features/finance/pages/RulesPage'))
const SheetsPage = lazy(() => import('./features/finance/pages/SheetsPage'))

const legacyRoutes = {
  '/data': '/nutrition/data',
  '/charts': '/nutrition/charts',
  '/transactions': '/finance/ledger',
  '/rules': '/finance/rules',
  '/instructions': '/finance',
  '/finance/guide': '/finance',
  '/budget': '/finance',
}

function LegacyRedirect({ to }) {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: to, search, hash }} replace />
}

function AppNavigation() {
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
  if (home && ['choose', 'food', 'finance'].includes(new URLSearchParams(search).get('ask'))) return null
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

function AccountWorkspace({ accountId }) {
  const appRef = useRef(null)
  return <TabSessionProvider key={accountId}>
    <div ref={appRef} className="app midnight">
      <NavigationMotion appRef={appRef}>
        <AppNavigation />
        <Suspense fallback={<div className="page-loading midnight-skeleton" role="status"><span>Loading page&hellip;</span><i aria-hidden="true" /><i aria-hidden="true" /></div>}>
          <MotionOutlet appRef={appRef} />
        </Suspense>
      </NavigationMotion>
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
  const showStatus = /^\/finance\/rules\/?$/.test(pathname) && ['working', 'error'].includes(refresh.phase)
  return <div className="feature-finance">
    {!/^\/finance\/sheets\/?$/.test(pathname) && <div className="finance-workspace-actions"><FinanceRefreshButton /></div>}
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
            <Route index element={<Navigate to="/nutrition/data" replace />} />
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
            <Route path="sheets" element={<SheetsPage />} />
          </Route>
          {/* Retired assistant routes resolve to the single home conversation. */}
          <Route path="finance/ask" element={<Navigate to="/?ask=finance" replace />} />
          <Route path="ask" element={<Navigate to="/?ask=finance" replace />} />
          <Route path="recommendations" element={<Navigate to="/?ask=food" replace />} />
          <Route path="account" element={<AccountPage />} />
          {Object.entries(legacyRoutes).map(([path, to]) => <Route key={path} path={path} element={<LegacyRedirect to={to} />} />)}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AuthProvider>
}

