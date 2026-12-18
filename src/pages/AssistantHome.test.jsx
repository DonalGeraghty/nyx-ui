import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import AssistantHome from './AssistantHome'

function renderHome() {
  const { container } = render(<MemoryRouter><AssistantHome /></MemoryRouter>)
  // jsdom lacks the native dialog methods. The browser owns modal behavior;
  // simulate the open/close state here to test our controls and destinations.
  const dialog = container.querySelector('dialog')
  dialog.showModal = vi.fn(() => { dialog.open = true })
  dialog.close = vi.fn(() => { dialog.open = false; fireEvent(dialog, new Event('close')) })
  return { container, dialog }
}

describe('Nyx assistant home', () => {
  it('keeps one model-independent identity and links to all existing workspaces', () => {
    const { container } = renderHome()
    expect(screen.getByRole('heading', { name: 'Nyx' })).toBeVisible()
    expect(container.querySelector('.nyx-mascot--presence')).toHaveAttribute('data-nyx-state', 'idle')
    const workspaces = screen.getByRole('navigation', { name: 'Your workspaces' })
    expect(within(workspaces).getByRole('link', { name: /Nutrition/ })).toHaveAttribute('href', '/nutrition/data')
    expect(within(workspaces).getByRole('link', { name: /Finance/ })).toHaveAttribute('href', '/finance')
    expect(within(workspaces).getByRole('link', { name: /Habits/ })).toHaveAttribute('href', '/habits')
  })

  it('opens a modal with only the currently supported AI actions', () => {
    const { dialog } = renderHome()
    const trigger = screen.getByRole('button', { name: 'Ask Nyx' })
    expect(dialog.open).toBe(false)
    fireEvent.click(trigger)
    expect(dialog.showModal).toHaveBeenCalledOnce()
    const sheet = screen.getByRole('dialog', { name: 'Ask Nyx' })
    expect(within(sheet).getByRole('link', { name: /Analyze a meal/ })).toHaveAttribute('href', '/nutrition')
    expect(within(sheet).getByRole('link', { name: /Ask about your finances/ })).toHaveAttribute('href', '/finance/ask')
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close Ask Nyx' }))
    expect(dialog.open).toBe(false)
    expect(trigger).toHaveFocus()
  })

  it('closes the sheet on choosing an action or tapping the backdrop', () => {
    const { dialog } = renderHome()
    const trigger = screen.getByRole('button', { name: 'Ask Nyx' })
    fireEvent.click(trigger)
    fireEvent.click(dialog)
    expect(dialog.open).toBe(false)
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('link', { name: /Analyze a meal/ }))
    expect(dialog.open).toBe(false)
  })
})
