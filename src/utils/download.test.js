import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadText } from './download'

describe('shared text export', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('creates a typed blob, downloads it, and removes the temporary URL and element', () => {
    const createObjectURL = vi.fn(() => 'blob:export')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      expect(this.isConnected).toBe(true)
      expect(this.download).toBe('rules.json')
    })
    downloadText('rules.json', '{}', 'application/json')
    expect(click).toHaveBeenCalledOnce()
    expect(createObjectURL.mock.calls[0][0].type).toBe('application/json;charset=utf-8')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:export')
    expect(document.querySelector('a[download="rules.json"]')).toBeNull()
  })

  it('cleans up resources even when initiating the download fails', () => {
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:export'), revokeObjectURL })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => { throw new Error('Download failed') })
    expect(() => downloadText('food.csv', '\uFEFFfood')).toThrow('Download failed')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:export')
    expect(document.querySelector('a[download="food.csv"]')).toBeNull()
  })
})
