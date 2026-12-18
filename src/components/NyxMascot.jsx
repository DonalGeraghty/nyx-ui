import { useTabState } from '../features/finance/context/TabSessionContext'
import { EMPTY_NYX_ACTIVITY, NYX_ACTIVITY_KEY, nyxActivityState } from '../assistant/activity'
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

export default function NyxMascot({ size = 144, announce = false, presence = false, awaitingApproval = false, choosing = false, listening = false }) {
  const [activity] = useTabState(NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)
  const activeState = nyxActivityState(activity)
  const state = activeState === 'idle' ? (awaitingApproval ? 'awaiting' : choosing ? 'choosing' : listening ? 'listening' : 'idle') : activeState

  return (
    <span className={`nyx-mascot${presence ? ' nyx-mascot--presence' : ''}`} data-nyx-state={state} style={presence ? undefined : { width: size, height: size }}>
      {presence && <span className="nyx-presence-energy" aria-hidden="true"><i /><i /><i /><i /></span>}
      <img src="/icons/nyx-512.png" alt="" width={size} height={size} />
      {announce && <span className="visually-hidden" aria-live="polite">{descriptions[state]}</span>}
    </span>
  )
}

