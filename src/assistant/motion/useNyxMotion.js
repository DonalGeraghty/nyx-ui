import { useEffect, useRef } from 'react'
import { useStoredState, useTabSession } from '../../features/finance/context/TabSessionContext'
import { EMPTY_MOTION, MOTION_KEY, QUIET_RETURN_MS, emitNyxMotion, visibleReaction } from './registry'

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export function useNyxMotion({ activity, presence }) {
  const session = useTabSession()
  const [motion] = useStoredState(session, MOTION_KEY, EMPTY_MOTION)
  const ref = useRef(null)
  const reaction = visibleReaction(motion, activity)
  useEffect(() => {
    if (!presence) return
    const node = ref.current
    if (!node) return
    let timer
    let hiddenAt = null
    const schedule = () => {
      clearTimeout(timer)
      if (document.hidden || reducedMotion()) return
      timer = setTimeout(() => {
        if (activity === 'idle') emitNyxMotion(session, 'idle.shimmer')
        schedule()
      }, 20000 + Math.random() * 20000)
    }
    const visibility = () => {
      node.dataset.nyxHidden = String(document.hidden)
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt !== null && Date.now() - hiddenAt >= QUIET_RETURN_MS) emitNyxMotion(session, 'app.resumed')
      schedule()
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', visibility) }
  }, [session, activity, presence])
  return { ref, reaction, tap: () => emitNyxMotion(session, 'mascot.tapped') }
}

// Mutate only CSS variables, never React state, on pointer motion.
export function useNyxGaze(ref, enabled) {
  useEffect(() => {
    const node = ref.current
    if (!node || !enabled) return
    let frame = 0
    let touchTimer
    const reset = () => {
      cancelAnimationFrame(frame)
      node.style.removeProperty('--nyx-gaze-x')
      node.style.removeProperty('--nyx-gaze-y')
      node.style.removeProperty('--nyx-tilt')
      delete node.dataset.nyxGaze
    }
    const look = event => {
      if (reducedMotion() || document.hidden) { reset(); return }
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const rect = node.getBoundingClientRect()
        if (!rect.width) return
        const dx = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width * .7) / 240))
        const dy = Math.max(-1, Math.min(1, (event.clientY - rect.top - rect.height * .53) / 240))
        node.style.setProperty('--nyx-gaze-x', `${dx * 1.15}%`)
        node.style.setProperty('--nyx-gaze-y', `${dy * .85}%`)
        node.style.setProperty('--nyx-tilt', `${dx * 2}deg`)
        node.dataset.nyxGaze = 'true'
      })
    }
    const move = event => { if (event.pointerType === 'mouse') look(event) }
    const tap = event => {
      if (event.pointerType !== 'touch') return
      look(event)
      clearTimeout(touchTimer)
      touchTimer = setTimeout(reset, 650)
    }
    const leave = event => { if (!event.relatedTarget) reset() }
    const visibility = () => { if (document.hidden) reset() }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', tap, { passive: true })
    window.addEventListener('pointerout', leave)
    window.addEventListener('blur', reset)
    document.addEventListener('visibilitychange', visibility)
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    preference?.addEventListener?.('change', reset)
    return () => {
      clearTimeout(touchTimer)
      reset()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', tap)
      window.removeEventListener('pointerout', leave)
      window.removeEventListener('blur', reset)
      document.removeEventListener('visibilitychange', visibility)
      preference?.removeEventListener?.('change', reset)
    }
  }, [ref, enabled])
}
