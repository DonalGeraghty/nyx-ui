import { describe, expect, it } from 'vitest'
import { mascotFlight } from './flow'

const home = { left: 100, top: 120, width: 200, height: 200 }
const dock = { left: 8, top: 8, width: 44, height: 44 }

describe('mascotFlight', () => {
  it('moves and scales from the old visual centre to the new dock', () => {
    expect(mascotFlight(home, dock)).toEqual([
      { transform: `translate(170px, 190px) scale(${200 / 44})` }, { transform: 'none' },
    ])
  })
  it('reverses the flight back to home', () => {
    expect(mascotFlight(dock, home)[0].transform).toBe('translate(-170px, -190px) scale(0.22)')
  })
  it('skips unchanged or unmeasurable anchors', () => {
    expect(mascotFlight(dock, dock)).toBeNull()
    expect(mascotFlight({ ...home, width: 0 }, dock)).toBeNull()
    expect(mascotFlight(home, null)).toBeNull()
  })
})
