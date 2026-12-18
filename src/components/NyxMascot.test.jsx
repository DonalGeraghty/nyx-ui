import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NyxMascot from './NyxMascot'
import { TabSessionProvider } from '../features/finance/context/TabSessionContext'

describe('Nyx presence', () => {
  afterEach(() => vi.useRealTimers())

  it('reacts to a greeting and returns to the idle portrait', () => {
    vi.useFakeTimers()
    const { container } = render(<TabSessionProvider><NyxMascot presence /></TabSessionProvider>)
    const mascot = container.querySelector('[data-nyx-state]')
    expect(mascot).toHaveAttribute('data-nyx-state', 'idle')
    fireEvent.click(screen.getByRole('button', { name: 'Say hello to Nyx' }))
    expect(mascot).toHaveAttribute('data-nyx-reaction', 'curiosity')
    act(() => vi.advanceTimersByTime(850))
    expect(mascot).not.toHaveAttribute('data-nyx-reaction')
  })
})
