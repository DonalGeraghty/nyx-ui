import { workspaceFor } from '../../config/workspaces'

export const FLOW = Object.freeze({ page: 240, tab: 160, content: 180, mascot: 340, ease: 'cubic-bezier(.2,.8,.2,1)' })

const normalize = path => path?.replace(/\/+$/, '') || '/'

// The workspace definitions are the source of truth for tab direction.
export function routeMotion(previous, next, navigationType) {
  if (!previous || normalize(previous) === normalize(next)) return null
  const from = normalize(previous)
  const to = normalize(next)
  const a = workspaceFor(from)
  const b = workspaceFor(to)
  if (a && a === b) {
    const index = path => a.pages.findIndex(([suffix]) => a.path + suffix === path)
    const before = index(from)
    const after = index(to)
    if (before >= 0 && after >= 0) return { duration: FLOW.tab, direction: after > before ? 1 : -1 }
  }
  return { duration: FLOW.page, direction: to === '/' || (from !== '/' && navigationType === 'POP') ? -1 : 1 }
}

export function playMotion(element, { duration, direction = 0 }, { desktop = false, reduce = false } = {}) {
  if (reduce || !element?.animate) return null
  const distance = duration === FLOW.tab ? 6 : 10
  // Only compositor-friendly movement; no retained styles, layout work or navigation delay.
  const transform = direction === 0 ? 'translateY(4px)' : desktop
    ? 'translateY(5px)' : `translateX(${distance * direction}px)`
  return element.animate(
    [{ opacity: direction === 0 ? .8 : .58, transform }, { opacity: 1, transform: 'none' }],
    { duration, easing: FLOW.ease },
  )
}

// FLIP: map the destination portrait onto the previous portrait's visual bounds.
export function mascotFlight(from, to) {
  if (!from?.width || !to?.width || !from.height || !to.height) return null
  const x = from.left + from.width / 2 - to.left - to.width / 2
  const y = from.top + from.height / 2 - to.top - to.height / 2
  const scale = from.width / to.width
  if (Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(scale - 1) < .02) return null
  return [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }]
}
