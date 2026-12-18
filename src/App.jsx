import { lazy, Suspense, useRef } from 'react'
import WorkspaceHeader from './components/WorkspaceHeader'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import LoginSplash from './pages/LoginSplash'
import AssistantHome from './pages/AssistantHome'
import { AuthProvider, useAuth } from './context/AuthContext'
import { TabSessionProvider } from './context/TabSessionContext.jsx'
import { FinanceRefreshButton } from './features/finance/components/FinanceRefresh'
import NavigationMotion from './assistant/motion/NavigationMotion'
import MotionOutlet from './assistant/motion/MotionOutlet'
import { isWorkspaceEnabled, workspaceFor } from './config/workspaces'
import { assistantTopics, enabledAssistantTopics } from './config/assistant'
import './features/finance/finance.css'

const DataPage = lazy(() => import('./pages/DataPage'))
const ChartsPage = lazy(() => import('./pages/ChartsPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const Habits = lazy(() => import('./features/habits/Habits'))
const DashboardPage = lazy(() => import('./features/finance/pages/DashboardPage'))
const TransactionsPage = lazy(() => import('./features/finance/pages/TransactionsPage'))
const SheetsPage = lazy(() => import('./features/finance/pages/SheetsPage'))

const legacyRoutes = {
  '/data': '/nutrition/data',
  '/charts': '/nutrition/charts',
  '/transactions': '/finance/ledger',
  '/rules': '/finance',
  '/instructions': '/finance',
  '/finance/guide': '/finance',
  '/budget': '/finance',
}

function LegacyRedirect({ to }) {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: to, search, hash }} replace />
}

function WorkspaceGate({ children }) {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const workspace = workspaceFor(pathname.toLowerCase())
  if (workspace && !isWorkspaceEnabled(user, workspace.id)) return <Navigate to="/" replace />
  if (pathname === '/') {
    const topic = new URLSearchParams(search).get('ask')
    const selected = assistantTopics.find(item => item.id === topic)
    if ((selected && !isWorkspaceEnabled(user, selected.workspaceId))
        || (topic === 'choose' && !enabledAssistantTopics(user).length)) {
      return <Navigate to="/" replace />
    }
  }
  return children
}

function AccountWorkspace({ accountId }) {
  const appRef = useRef(null)
  return <TabSessionProvider key={accountId}>
    <div ref={appRef} className="app midnight">
      <NavigationMotion appRef={appRef}>
        <WorkspaceGate>
        <WorkspaceHeader />
        <Suspense fallback={<div className="page-loading midnight-skeleton" role="status"><span>Loading page&hellip;</span><i aria-hidden="true" /><i aria-hidden="true" /></div>}>
          <MotionOutlet appRef={appRef} />
        </Suspense>
        </WorkspaceGate>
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
  if (user.isDemo) return <main className="content-page"><div className="content-inner">
    <h1>Finance</h1>
    <p>Sign in with a Janus account, or start the local Janus demo to explore Finance.</p>
  </div></main>
  return <div className="feature-finance">
    {!/^\/finance\/sheets\/?$/.test(pathname) && <div className="finance-workspace-actions"><FinanceRefreshButton /></div>}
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
            <Route path="rules" element={<Navigate to="/finance" replace />} />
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

