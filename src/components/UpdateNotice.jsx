import { useEffect, useState } from 'react'
import './UpdateNotice.css'

const CHECK_INTERVAL = 5 * 60 * 1000

export default function UpdateNotice({ buildId }) {
  const [available, setAvailable] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (!buildId) return
    const controller = new AbortController()
    let checking = false

    async function check() {
      if (checking || document.visibilityState === 'hidden' || controller.signal.aborted) return
      checking = true
      try {
        const response = await fetch('/version.json', {
          cache: 'no-store',
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        })
        if (!response.ok) return
        const version = await response.json()
        if (!controller.signal.aborted && typeof version.buildId === 'string' && version.buildId && version.buildId !== buildId) {
          setAvailable(true)
        }
      } catch {
        // An offline or temporarily unavailable endpoint must not block Nyx.
      } finally {
        checking = false
      }
    }

    check()
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    document.addEventListener('visibilitychange', check)
    const interval = window.setInterval(check, CHECK_INTERVAL)
    return () => {
      controller.abort()
      window.clearInterval(interval)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [buildId])

  if (!available || dismissed) return null
  return (
    <aside className="nyx-update-notice" aria-label="Nyx update">
      <span role="status">A new version of Nyx is ready.</span>
      <button type="button" className="nyx-update-refresh" onClick={() => window.location.reload()}>Refresh</button>
      <button type="button" className="nyx-update-later" onClick={() => setDismissed(true)}>Later</button>
    </aside>
  )
}
