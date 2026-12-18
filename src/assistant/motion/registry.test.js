import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_MOTION, MOTION_KEY, emitNyxMotion, visibleReaction } from './registry'

function makeSession() {
  let state = EMPTY_MOTION
  return { active: true, get: () => state, set: (key, value) => { state = value } }
}

describe('Nyx motion registry', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('expires a reaction and rejects unknown triggers', () => {
    const session = makeSession()
    expect(emitNyxMotion(session, 'unknown', 0)).toBe(false)
    expect(emitNyxMotion(session, 'mascot.tapped', 0)).toBe(true)
    expect(visibleReaction(session.get(MOTION_KEY), 'idle')).toBe('curiosity')
    vi.advanceTimersByTime(850)
    expect(visibleReaction(session.get(MOTION_KEY), 'idle')).toBeNull()
  })

  it('prioritizes successful actions and ignores lower-priority or cooldown events', () => {
    const session = makeSession()
    emitNyxMotion(session, 'idle.shimmer', 0)
    expect(emitNyxMotion(session, 'meal.logged', 100)).toBe(true)
    expect(emitNyxMotion(session, 'assistant.opening', 200)).toBe(false)
    expect(emitNyxMotion(session, 'habit.completed', 300)).toBe(false)
    vi.advanceTimersByTime(1400)
    expect(visibleReaction(session.get(MOTION_KEY), 'idle')).toBe('satisfaction')
    vi.advanceTimersByTime(100)
    expect(visibleReaction(session.get(MOTION_KEY), 'idle')).toBeNull()
  })

  it('gives real AI activity precedence', () => {
    const session = makeSession()
    emitNyxMotion(session, 'finance.refreshed', 0)
    const motion = session.get(MOTION_KEY)
    expect(visibleReaction(motion, 'thinking')).toBeNull()
    expect(visibleReaction(motion, 'responding')).toBeNull()
    expect(visibleReaction(motion, 'saved')).toBe('satisfaction')
  })
})
