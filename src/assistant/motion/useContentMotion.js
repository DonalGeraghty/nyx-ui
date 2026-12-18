import { useLayoutEffect, useRef } from 'react'
import { FLOW, playMotion } from './flow'
import { reducedMotion } from './useNyxMotion'

// Animate committed results, not clicks, loading placeholders or each row.
// Ref + selector preserve existing component trees and scroll positions.
export function useContentMotion(ref, key, ready = true, selector = '[data-nyx-content]') {
  const previous = useRef(null)
  useLayoutEffect(() => {
    if (!ready) return
    if (previous.current === key) return
    previous.current = key
    const scope = ref.current
    if (!scope || reducedMotion()) return
    const animations = Array.from(scope.querySelectorAll(selector), element => playMotion(element, { duration: FLOW.content }))
    return () => animations.forEach(animation => animation?.cancel())
  }, [ref, key, ready, selector])
}
