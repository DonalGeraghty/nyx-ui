import { useTabState } from '../features/finance/context/TabSessionContext'
import { EMPTY_NYX_ACTIVITY, NYX_ACTIVITY_KEY, nyxActivityState } from '../assistant/activity'
import './NyxMascot.css'

const descriptions = {
  idle: '',
  thinking: 'Nyx is thinking.',
  responding: 'Nyx has a response ready.',
}

export default function NyxMascot({ size = 144, announce = false }) {
  const [activity] = useTabState(NYX_ACTIVITY_KEY, EMPTY_NYX_ACTIVITY)
  const state = nyxActivityState(activity)

  return (
    <span className="nyx-mascot" data-nyx-state={state} style={{ width: size, height: size }}>
      <img src="/icons/nyx-512.png" alt="" width={size} height={size} />
      {announce && <span className="visually-hidden" aria-live="polite">{descriptions[state]}</span>}
    </span>
  )
}
