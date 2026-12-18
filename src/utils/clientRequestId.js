// Generate an idempotency key for each user-initiated save, outside React rendering.
export function createClientRequestId() {
  return globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(16).slice(2)}`
}
