import { afterEach, describe, expect, it, vi } from 'vitest'
import { createClientRequestId } from './clientRequestId'

describe('createClientRequestId', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('uses the browser UUID generator for each new request', () => {
    const randomUUID = vi.fn().mockReturnValueOnce('first-id').mockReturnValueOnce('second-id')
    vi.stubGlobal('crypto', { randomUUID })
    expect(createClientRequestId()).toBe('first-id')
    expect(createClientRequestId()).toBe('second-id')
    expect(randomUUID).toHaveBeenCalledTimes(2)
  })

  it('preserves the fallback on browsers without randomUUID', () => {
    vi.stubGlobal('crypto', {})
    vi.spyOn(Date, 'now').mockReturnValue(123)
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0.25)
    expect(createClientRequestId()).toBe('123-8')
    expect(createClientRequestId()).toBe('123-4')
  })
})
