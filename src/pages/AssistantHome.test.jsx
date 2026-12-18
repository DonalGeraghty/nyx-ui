import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AssistantHome from './AssistantHome'

function renderHome() {
  render(<MemoryRouter><AssistantHome /></MemoryRouter>)
}

describe('Nyx assistant home', () => {
  it('keeps one model-independent identity and links to all existing workspaces', () => {
    renderHome()
    expect(screen.getByRole('heading', { name: 'Nyx' })).toBeVisible()
    const workspaces = screen.getByRole('navigation', { name: 'Your workspaces' })
    expect(within(workspaces).getByRole('link', { name: /Nutrition/ })).toHaveAttribute('href', '/nutrition/data')
    expect(within(workspaces).getByRole('link', { name: /Finance/ })).toHaveAttribute('href', '/finance')
    expect(within(workspaces).getByRole('link', { name: /Habits/ })).toHaveAttribute('href', '/habits')
  })

  it('only offers currently supported AI actions from the assistant hub', () => {
    renderHome()
    screen.getByText('Ask Nyx').closest('details').open = true
    expect(screen.getByRole('link', { name: /Analyze a meal/ })).toHaveAttribute('href', '/nutrition')
    expect(screen.getByRole('link', { name: /Ask about your finances/ })).toHaveAttribute('href', '/finance/ask')
  })
})
