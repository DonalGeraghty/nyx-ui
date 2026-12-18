import { describe, expect, it } from 'vitest'
import { workspaces, workspaceDestination, workspaceFor } from './workspaces'

describe('workspace navigation', () => {
  const withStored = value => ({ get: (_key, fallback) => value ?? fallback })
  const finance = workspaces.find(workspace => workspace.path === '/finance')
  const nutrition = workspaces.find(workspace => workspace.path === '/nutrition')

  it('uses the diary and overview as default destinations', () => {
    expect(workspaceDestination(withStored(), nutrition)).toBe('/nutrition/data')
    expect(workspaceDestination(withStored(), finance)).toBe('/finance')
  })
  it('restores a valid last-visited tab and its query parameters', () => {
    expect(workspaceDestination(withStored('/finance/rules'), finance)).toBe('/finance/rules')
    expect(workspaceDestination(withStored('/nutrition/data?week=2026-07-20'), nutrition)).toBe('/nutrition/data?week=2026-07-20')
  })
  it('rejects invalid or cross-workspace destinations', () => {
    expect(workspaceDestination(withStored('/nutrition/data'), finance)).toBe('/finance')
    expect(workspaceDestination(withStored('/finance/unknown'), finance)).toBe('/finance')
    expect(workspaceDestination(withStored('/finance/ask'), finance)).toBe('/finance')
    expect(workspaceDestination(withStored('/finance/sheets'), finance)).toBe('/finance')
    expect(workspaceDestination(withStored('/finance/guide'), finance)).toBe('/finance')
    expect(workspaceDestination(withStored('/nutrition'), nutrition)).toBe('/nutrition/data')
    expect(workspaceFor('/finance/ledger')).toBe(finance)
    expect(workspaceFor('/finance-other')).toBeUndefined()
  })
})

