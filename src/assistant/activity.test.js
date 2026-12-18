import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_NYX_ACTIVITY, NYX_ACTIVITY_KEY, RESPONSE_DURATION, nyxActivityState, startNyxActivity } from './activity'

function makeSession() {
  let activity = EMPTY_NYX_ACTIVITY
  return {
    active: true,
    get: () => activity,
    set: (key, update) => { activity = typeof update === 'function' ? update(activity) : update },
    reset: () => { activity = EMPTY_NYX_ACTIVITY },
  }
}

const state = session => nyxActivityState(session.get(NYX_ACTIVITY_KEY))

describe('Nyx activity', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('moves from idle to thinking to responding and returns to idle', () => {
    const session = makeSession()
    expect(state(session)).toBe('idle')
    const finish = startNyxActivity(session)
    expect(state(session)).toBe('thinking')
    finish(true)
    expect(state(session)).toBe('responding')
    vi.advanceTimersByTime(RESPONSE_DURATION)
    expect(state(session)).toBe('idle')
  })

  it('shows a distinct confirmed-save state then returns to idle', () => {
    const session = makeSession()
    startNyxActivity(session)('saved')
    expect(state(session)).toBe('saved')
    vi.advanceTimersByTime(RESPONSE_DURATION)
    expect(state(session)).toBe('idle')
  })

  it('prioritizes pending requests and never announces failures as responses', () => {
    const session = makeSession()
    const first = startNyxActivity(session)
    const second = startNyxActivity(session)
    first()
    expect(state(session)).toBe('thinking')
    second()
    expect(state(session)).toBe('idle')
  })

  it('ignores a cancelled or reset request even if it later reports success', () => {
    const session = makeSession()
    const controller = new AbortController()
    const finish = startNyxActivity(session, controller.signal)
    controller.abort()
    finish(true)
    expect(state(session)).toBe('idle')
    const old = startNyxActivity(session)
    session.reset()
    old(true)
    expect(state(session)).toBe('idle')
  })

  it('does not let an old response timer clear a newer response', () => {
    const session = makeSession()
    startNyxActivity(session)(true)
    vi.advanceTimersByTime(RESPONSE_DURATION / 2)
    startNyxActivity(session)(true)
    vi.advanceTimersByTime(RESPONSE_DURATION / 2)
    expect(state(session)).toBe('responding')
    vi.advanceTimersByTime(RESPONSE_DURATION / 2)
    expect(state(session)).toBe('idle')
  })
})

