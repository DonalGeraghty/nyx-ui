import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import UpdateNotice from './UpdateNotice'

const versionResponse = buildId => ({ ok: true, json: async () => ({ buildId }) })

describe('UpdateNotice', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('checks for updates when the app returns to the foreground', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(versionResponse('old')).mockResolvedValue(versionResponse('new'))
    vi.stubGlobal('fetch', fetch)
    await act(async () => { render(<UpdateNotice buildId="old" />) })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    fireEvent(window, new Event('focus'))
    expect(await screen.findByText('A new version of Nyx is ready.')).toBeVisible()
    expect(fetch).toHaveBeenCalledWith('/version.json', expect.objectContaining({ cache: 'no-store' }))
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('does not check for a release during development', () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    render(<UpdateNotice buildId={null} />)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('silently tolerates a network failure', async () => {
    const fetch = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', fetch)
    render(<UpdateNotice buildId="old" />)
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
