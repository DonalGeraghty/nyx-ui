import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import WorkspaceSettings from './WorkspaceSettings'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('../context/AuthContext', () => ({ useAuth: auth.useAuth }))

it('saves individual preferences and preserves other switches', async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  auth.useAuth.mockImplementation(function useMockAuth() {
    const [preferences, setPreferences] = useState({})
    return {
      user: { workspacePreferences: preferences },
      setWorkspaceEnabled: async (id, enabled) => {
        await save(id, enabled)
        setPreferences(previous => ({ ...previous, [id]: enabled }))
      },
    }
  })
  render(<WorkspaceSettings />)
  const finance = screen.getByRole('switch', { name: 'Finance' })
  expect(finance).toBeChecked()
  fireEvent.click(finance)
  await waitFor(() => expect(finance).not.toBeChecked())
  expect(save).toHaveBeenCalledWith('finance', false)
  expect(screen.getByRole('switch', { name: 'Nutrition' })).toBeChecked()
  fireEvent.click(finance)
  await waitFor(() => expect(finance).toBeChecked())
})

it('keeps the previous setting when persistence fails', async () => {
  auth.useAuth.mockReturnValue({
    user: {},
    setWorkspaceEnabled: vi.fn().mockRejectedValue(new Error('Could not save')),
  })
  render(<WorkspaceSettings />)
  const habits = screen.getByRole('switch', { name: 'Habits' })
  fireEvent.click(habits)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not save')
  expect(habits).toBeChecked()
  expect(habits).toBeEnabled()
})
