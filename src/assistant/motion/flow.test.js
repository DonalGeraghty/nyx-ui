import { describe, expect, it, vi } from 'vitest'
import { FLOW, playMotion, routeMotion } from './flow'

describe('routeMotion', () => {
  it('does not animate initial rendering or unchanged paths', () => {
    expect(routeMotion(null, '/finance', 'POP')).toBeNull()
    expect(routeMotion('/finance/', '/finance', 'PUSH')).toBeNull()
  })
  it('uses the workspace tab order in both directions', () => {
    expect(routeMotion('/finance', '/finance/ledger', 'PUSH')).toEqual({ duration: FLOW.tab, direction: 1 })
    expect(routeMotion('/habits/calendar', '/habits/manage', 'POP')).toEqual({ duration: FLOW.tab, direction: -1 })
  })
  it('uses longer workspace entrances and reverses on return', () => {
    expect(routeMotion('/', '/nutrition/data', 'PUSH')).toEqual({ duration: FLOW.page, direction: 1 })
    expect(routeMotion('/nutrition/data', '/', 'PUSH')).toEqual({ duration: FLOW.page, direction: -1 })
    expect(routeMotion('/finance', '/habits', 'POP')).toEqual({ duration: FLOW.page, direction: -1 })
  })
})

describe('playMotion', () => {
  it('skips reduced motion and unavailable animation APIs', () => {
    const element = { animate: vi.fn() }
    expect(playMotion(element, { duration: FLOW.page }, { reduce: true })).toBeNull()
    expect(playMotion({}, { duration: FLOW.page })).toBeNull()
    expect(element.animate).not.toHaveBeenCalled()
  })
  it('uses minimal directional mobile movement and vertical desktop movement', () => {
    const element = { animate: vi.fn() }
    const spec = { duration: FLOW.tab, direction: -1 }
    playMotion(element, spec)
    expect(element.animate.mock.calls[0][0][0].transform).toBe('translateX(-6px)')
    playMotion(element, spec, { desktop: true })
    expect(element.animate.mock.calls[1][0][0].transform).toBe('translateY(5px)')
    expect(element.animate.mock.calls[1][1]).toEqual({ duration: FLOW.tab, easing: FLOW.ease })
  })
})
