// Canonical workspace routes. The last visited view is UI state only and lives
// in the current authenticated tab session, not in persistent account data.
export const workspaces = [
  { path: '/nutrition', defaultPath: '/nutrition/data', label: 'Nutrition', pages: [['/data', 'Diary'], ['/charts', 'Week'], ['', 'Log meal']], more: [] },
  { path: '/finance', defaultPath: '/finance', label: 'Finance', pages: [['', 'Overview'], ['/ledger', 'Ledger'], ['/ask', 'Ask']], more: [['/rules', 'Rules'], ['/sheets', 'Sheets'], ['/guide', 'Guide']] },
  { path: '/habits', defaultPath: '/habits', label: 'Habits', pages: [['', 'Today'], ['/manage', 'Manage'], ['/calendar', 'Calendar']], more: [] },
]

export function workspaceFor(pathname) {
  return workspaces.find(({ path }) => pathname === path || pathname.startsWith(path + '/'))
}

export function workspaceDestination(session, workspace) {
  const stored = session.get('workspace:' + workspace.path, workspace.defaultPath)
  if (typeof stored !== 'string') return workspace.defaultPath
  const path = stored.split('?')[0]
  return [...workspace.pages, ...workspace.more].some(([suffix]) => workspace.path + suffix === path)
    ? stored : workspace.defaultPath
}
