import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useStoredState, useTabSession } from '../../features/finance/context/TabSessionContext'
import NyxPortrait from '../../components/NyxPortrait'
import { EMPTY_NYX_ACTIVITY, NYX_ACTIVITY_KEY, nyxActivityState } from '../activity'
import { EMPTY_MOTION, MOTION_KEY, emitNyxMotion } from './registry'
import { reducedMotion } from './useNyxMotion'
import './navigation.css'

const KEY = 'nyx:departure'
const DURATION = 250

// Keep navigation synchronous. A non-interactive visual echo of the old
// portrait can finish its reaction even when the real homepage unmounts.
export function beginWorkspaceTransition(session, event, mascot) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion()) return
  if (nyxActivityState(session.get(NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)) !== 'idle') return
  const rect = mascot?.getBoundingClientRect()
  if (!rect?.width || !rect.height) return
  emitNyxMotion(session, 'workspace.opening')
  const departure = { x: rect.left, y: rect.top, size: rect.width }
  session.set(KEY, departure, null)
  setTimeout(() => {
    if (session.active && session.get(KEY, null) === departure) session.set(KEY, null, null)
  }, DURATION)
}

export default function NavigationMotion() {
  const { pathname } = useLocation()
  const session = useTabSession()
  const previous = useRef(null)
  const [departure] = useStoredState(session, KEY, null)
  const [motion] = useStoredState(session, MOTION_KEY, EMPTY_MOTION)
  const [activity] = useStoredState(session, NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)
  useEffect(() => {
    if (pathname === '/' && previous.current !== '/') emitNyxMotion(session, 'home.returning')
    previous.current = pathname
  }, [pathname, session])

  if (pathname === '/' || ['thinking', 'responding'].includes(nyxActivityState(activity))) return null
  return <>
    {departure && <span className="nyx-departure" aria-hidden="true" style={{ left: departure.x, top: departure.y, width: departure.size }}><NyxPortrait expressive /></span>}
    {!departure && motion.reaction?.name === 'satisfaction' && <span className="nyx-workspace-reaction nyx-departure" aria-hidden="true"><NyxPortrait expressive /></span>}
  </>
}
