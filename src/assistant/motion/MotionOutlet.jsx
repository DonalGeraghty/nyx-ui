import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { playMotion, routeMotion } from './flow'
import { reducedMotion } from './useNyxMotion'

// Inside Suspense: the entrance runs when the destination actually commits,
// including persistent workspace layouts and lazy routes. Never remount an
// outlet just to play an animation.
export default function MotionOutlet({ appRef }) {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const previous = useRef(null)
  useLayoutEffect(() => {
    const spec = routeMotion(previous.current, pathname, navigationType)
    previous.current = pathname
    if (!spec || reducedMotion()) return
    const page = appRef.current?.querySelector('main')
    const desktop = window.matchMedia?.('(min-width: 800px)').matches === true
    const animation = playMotion(page, spec, { desktop })
    return () => animation?.cancel()
  }, [appRef, pathname, navigationType])
  return <Outlet />
}
