import { Component, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useTabSession } from '../../features/finance/context/TabSessionContext'
import { emitNyxMotion } from './registry'
import { reducedMotion } from './useNyxMotion'
import { FLOW, mascotFlight } from './flow'
import './navigation.css'

// Capture the actual on-screen portrait before React changes its layout.
// Animate the destination portrait only; no cloned avatar, timer, or delayed route.
class MascotFlight extends Component {
  animation = null

  anchor = (mode) => this.props.appRef.current?.querySelector(`[data-nyx-anchor="${mode === 'dock' ? 'dock' : 'home'}"]`)

  getSnapshotBeforeUpdate(previous) {
    if (previous.mode === this.props.mode || reducedMotion()) return null
    return this.anchor(previous.mode)?.getBoundingClientRect() || null
  }

  componentDidUpdate(previous, _state, from) {
    if (previous.mode === this.props.mode) return
    this.animation?.cancel()
    if (!from || reducedMotion()) return
    // Home/account scroll to the top; measure after that change, not before.
    if (this.props.mode === 'home') window.scrollTo(0, 0)
    const target = this.anchor(this.props.mode)
    const frames = target && mascotFlight(from, target.getBoundingClientRect())
    if (!frames || !target.animate) return
    this.animation = target.animate(frames, { duration: FLOW.mascot, easing: FLOW.ease })
  }

  componentWillUnmount() { this.animation?.cancel() }

  render() { return this.props.children }
}

export default function NavigationMotion({ appRef, children }) {
  const { pathname, search } = useLocation()
  const session = useTabSession()
  const previous = useRef(null)
  const topic = new URLSearchParams(search).get('ask')
  const mode = pathname !== '/' ? 'dock' : topic === 'choose' ? 'choose' : ['food', 'finance'].includes(topic) ? 'chat' : 'home'

  useEffect(() => {
    const before = previous.current
    if (pathname === '/' && before !== '/') emitNyxMotion(session, 'home.returning')
    else if (before === '/' && pathname !== '/') emitNyxMotion(session, 'workspace.opening')
    previous.current = pathname
  }, [pathname, session])

  return <MascotFlight appRef={appRef} mode={mode}>{children}</MascotFlight>
}
