export function createTabSession() {
  const values = new Map()
  const listeners = new Set()
  return {
    active: true,
    requests: {},
    positions: new Map(),
    activate() { this.active = true },
    setRequest(key, request) {
      if (request) this.requests[key] = request
      else delete this.requests[key]
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    get(key, initial) { return values.has(key) ? values.get(key) : initial },
    set(key, update, initial) {
      if (!this.active) return
      const next = typeof update === 'function' ? update(this.get(key, initial)) : update
      values.set(key, next)
      listeners.forEach((listener) => listener())
    },
    dispose() {
      this.active = false
      Object.values(this.requests).forEach((controller) => controller?.abort())
      this.requests = {}
      values.clear()
      this.positions.clear()
    },
  }
}

