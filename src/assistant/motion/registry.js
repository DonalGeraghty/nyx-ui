// Transient, model-independent reactions. Real AI activity always takes precedence.
export const REACTIONS = {
  shimmer: { duration: 1400, priority: 10, cooldown: 20000 },
  curiosity: { duration: 850, priority: 20, cooldown: 500 },
  awakening: { duration: 1500, priority: 30, cooldown: 30000 },
  satisfaction: { duration: 1500, priority: 40, cooldown: 500 },
}
export const TRIGGERS = {
  'idle.shimmer': 'shimmer',
  'mascot.tapped': 'curiosity',
  'assistant.opening': 'curiosity',
  'workspace.opening': 'curiosity',
  'home.returning': 'awakening',
  'app.resumed': 'awakening',
  'meal.logged': 'satisfaction',
  'habit.completed': 'satisfaction',
  'finance.refreshed': 'satisfaction',
}
export const MOTION_KEY = 'nyx:motion'
export const EMPTY_MOTION = { reaction: null, last: {} }
export const QUIET_RETURN_MS = 30 * 60 * 1000

export function emitNyxMotion(session, event, now = Date.now()) {
  const name = TRIGGERS[event]
  if (!name || !session.active) return false
  const config = REACTIONS[name]
  const current = session.get(MOTION_KEY, EMPTY_MOTION)
  const { reaction, last } = current
  if (reaction && reaction.expires > now && REACTIONS[reaction.name].priority > config.priority) return false
  if (last[name] !== undefined && now - last[name] < config.cooldown) return false
  const next = { name, event, expires: now + config.duration }
  session.set(MOTION_KEY, { reaction: next, last: { ...last, [name]: now } }, EMPTY_MOTION)
  setTimeout(() => {
    if (!session.active) return
    const state = session.get(MOTION_KEY, EMPTY_MOTION)
    if (state.reaction === next) session.set(MOTION_KEY, { ...state, reaction: null }, EMPTY_MOTION)
  }, config.duration)
  return true
}

export function visibleReaction(motion, activity) {
  if (activity === 'saved') return motion.reaction?.name === 'satisfaction' ? 'satisfaction' : null
  if (activity !== 'idle' || !motion.reaction) return null
  return motion.reaction.name
}
