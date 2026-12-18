import { useRef } from 'react'
import { useTabState } from '../context/TabSessionContext.jsx'
import { EMPTY_NYX_ACTIVITY, NYX_ACTIVITY_KEY, nyxActivityState } from '../assistant/activity'
import { useNyxMotion, useNyxGaze } from '../assistant/motion/useNyxMotion'
import NyxPortrait from './NyxPortrait'
import './NyxMascot.css'

const descriptions = {
  idle: '',
  choosing: '',
  listening: '',
  saved: 'Meal saved.',
  thinking: 'Nyx is thinking.',
  responding: 'Nyx has a response ready.',
  awaiting: 'Nyx is awaiting your meal approval.',
}

export default function NyxMascot({ size = 144, announce = false, presence = false, dock = false, awaitingApproval = false, choosing = false, listening = false, onHome, homeButtonRef }) {
  const [activity] = useTabState(NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)
  const activeState = nyxActivityState(activity)
  const state = activeState === 'idle' ? (awaitingApproval ? 'awaiting' : choosing ? 'choosing' : listening ? 'listening' : 'idle') : activeState

  const mascotRef = useRef(null)
  const { reaction, tap } = useNyxMotion(mascotRef, { activity: activeState, presence })
  useNyxGaze(mascotRef, presence && activeState === 'idle' && !reaction)

  return (
    <span ref={mascotRef} className={`nyx-mascot${presence ? ' nyx-mascot--presence' : ''}${dock ? ' nyx-mascot--dock' : ''}`} data-nyx-anchor={presence ? (dock ? 'dock' : 'home') : undefined} data-nyx-state={state} data-nyx-reaction={reaction || undefined} style={presence ? undefined : { width: size, height: size }}>
      {presence && !dock && <span className="nyx-presence-energy" aria-hidden="true"><i /><i /><i /><i /></span>}
      {dock ? <span className="nyx-mascot-touch"><NyxPortrait size={44} expressive /></span> : presence ? <button ref={homeButtonRef} className="nyx-mascot-touch" type="button" aria-label={onHome ? "Return to Nyx home" : "Say hello to Nyx"} title={onHome ? "Return to Nyx home" : undefined} onClick={onHome || tap}><NyxPortrait size={size} expressive /></button> : <NyxPortrait size={size} />}
      {announce && <span className="visually-hidden" aria-live="polite">{descriptions[state]}</span>}
    </span>
  )
}

