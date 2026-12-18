import { describe, expect, it, vi } from 'vitest'
import { createTabSession } from './tabSession'

describe('authenticated tab session', () => {
  it('stores values and functional updates and unsubscribes listeners', () => {
    const session = createTabSession()
    const listener = vi.fn()
    const unsubscribe = session.subscribe(listener)
    expect(session.get('count', 0)).toBe(0)
    session.set('count', n => n + 1, 0)
    expect(session.get('count', 0)).toBe(1)
    expect(listener).toHaveBeenCalledOnce()
    unsubscribe()
    session.set('count', 2, 0)
    expect(listener).toHaveBeenCalledOnce()
  })

  it('aborts pending requests and discards account-specific state on disposal', () => {
    const session = createTabSession()
    const request = { abort: vi.fn() }
    session.setRequest('pending', request)
    session.set('value', 'private')
    session.positions.set('ledger', { window: 10 })
    session.dispose()
    expect(request.abort).toHaveBeenCalledOnce()
    expect(session.requests).toEqual({})
    expect(session.positions.size).toBe(0)
    expect(session.active).toBe(false)
    session.set('value', 'late result')
    expect(session.get('value', null)).toBeNull()
  })
})
