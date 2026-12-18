import { ChartNoAxesCombined, ListChecks, Utensils } from 'lucide-react'

// Canonical workspace routes. The last visited view is UI state only and lives
// in the current authenticated tab session, not in persistent account data.
export const workspaces = [
  { id: 'nutrition', path: '/nutrition', defaultPath: '/nutrition/data', label: 'Nutrition', icon: Utensils, tone: 'violet', description: 'Food diary and weekly analysis', pages: [['/data', 'Diary'], ['/charts', 'Week']] },
  { id: 'finance', path: '/finance', defaultPath: '/finance', label: 'Finance', icon: ChartNoAxesCombined, tone: 'green', description: 'Spending, budgets and savings', pages: [['', 'Overview'], ['/ledger', 'Ledger']] },
  { id: 'habits', path: '/habits', defaultPath: '/habits', label: 'Habits', icon: ListChecks, tone: 'blue', description: 'Daily routines and progress', pages: [['', 'Today'], ['/manage', 'Manage'], ['/calendar', 'Calendar']] },
]

export function workspaceFor(pathname) {
  return workspaces.find(({ path }) => pathname === path || pathname.startsWith(path + '/'))
}

export function workspaceDestination(session, workspace) {
  const stored = session.get('workspace:' + workspace.path, workspace.defaultPath)
  if (typeof stored !== 'string') return workspace.defaultPath
  const path = stored.split('?')[0]
  return workspace.pages.some(([suffix]) => workspace.path + suffix === path)
    ? stored : workspace.defaultPath
}


export function isWorkspaceEnabled(user, id) {
  return user?.workspacePreferences?.[id] !== false
}

export function enabledWorkspaces(user) {
  return workspaces.filter(({ id }) => isWorkspaceEnabled(user, id))
}

export function normalizeWorkspacePreferences(preferences) {
  return Object.fromEntries(workspaces.map(({ id }) => [id, preferences?.[id] !== false]))
}
