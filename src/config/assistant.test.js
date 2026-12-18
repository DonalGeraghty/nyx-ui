import { describe, expect, it } from 'vitest'
import { assistantMode, conversationMode } from './assistant'

describe('assistant route mode', () => {
  it.each([['choose', 'choose'], ['food', 'chat'], ['finance', 'chat'], [null, 'home'], ['unknown', 'home']])('maps %s to %s', (topic, mode) => {
    expect(conversationMode(topic)).toBe(mode)
  })
  it('keeps all non-home routes docked, regardless of query string', () => {
    expect(assistantMode('/finance', '?ask=food')).toBe('dock')
    expect(assistantMode('/account', '')).toBe('dock')
    expect(assistantMode('/', '?ask=food')).toBe('chat')
    expect(assistantMode('/', '?week=2026-12-14')).toBe('home')
  })
})
