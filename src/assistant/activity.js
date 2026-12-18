// The mascot reports real request activity, not the selected model or provider.
// Only anonymous activity tokens are kept in the authenticated tab session.
export const NYX_ACTIVITY_KEY = 'nyx:activity'
export const EMPTY_NYX_ACTIVITY = { pending: [], response: null }
export const RESPONSE_DURATION = 3200

export function nyxActivityState(activity) {
  return activity.pending.length ? 'thinking' : activity.response ? (activity.responseKind || 'responding') : 'idle'
}

export function startNyxActivity(session, signal) {
  if (signal?.aborted || !session.active) return () => {}
  const token = Symbol('nyx request')
  session.set(NYX_ACTIVITY_KEY, current => ({
    pending: [...current.pending, token],
    response: null,
    responseKind: null,
  }), EMPTY_NYX_ACTIVITY)

  let finished = false
  const onAbort = () => finish(false)
  function finish(success = false) {
    if (finished) return
    finished = true
    signal?.removeEventListener('abort', onAbort)
    if (!session.active) return

    const current = session.get(NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)
    // An account change or session reset may already have cleared this request.
    if (!current.pending.includes(token)) return
    const response = success && !signal?.aborted ? Symbol('nyx response') : null
    session.set(NYX_ACTIVITY_KEY, previous => ({
      pending: previous.pending.filter(item => item !== token),
      response: response || previous.response,
      responseKind: response ? (success === 'saved' ? 'saved' : 'responding') : previous.responseKind,
    }), EMPTY_NYX_ACTIVITY)

    if (response) {
      setTimeout(() => {
        if (!session.active) return
        const activity = session.get(NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)
        if (activity.response === response) {
          session.set(NYX_ACTIVITY_KEY, { ...activity, response: null, responseKind: null }, EMPTY_NYX_ACTIVITY)
        }
      }, RESPONSE_DURATION)
    }
  }
  signal?.addEventListener('abort', onAbort, { once: true })
  return finish
}

