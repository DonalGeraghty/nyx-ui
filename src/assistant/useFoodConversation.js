import { useStoredState, useTabSession } from '../context/TabSessionContext.jsx'
import { emitNyxMotion } from './motion/registry'
import { startNyxActivity } from './activity'
import { converseMeal, logMeal } from '../services/nutrition'
import { createClientRequestId } from '../utils/clientRequestId'
import { aiRequestError } from '../utils/aiErrors'

const KEY = 'assistant.food'
const EMPTY = { messages: [], history: [], input: '', draft: null, busy: '', error: '', showAccountLink: false, savePending: false, failedPhotos: false }
const MAX_HISTORY = 24
const limitText = text => Array.from(text).slice(0, 2000).join('')

function responseText(analysis) {
  if (analysis.needs_clarification && analysis.clarification_question) return analysis.clarification_question
  if (!analysis.items?.length) return 'I need a little more detail about the meal before I can estimate it.'
  return 'Here is my updated estimate. You can refine it or log it when you are happy.'
}

function historyText(analysis, content) {
  const items = (analysis.items || []).map(item => `${item.food}: ${item.portion} (${item.calories} kcal, ${item.protein_g} g protein)`).join('; ')
  return limitText(`${content}${items ? ` Current unconfirmed draft: ${items}.` : ''}`)
}

export function useFoodConversation(logout) {
  const session = useTabSession()
  const [chat, setChat] = useStoredState(session, KEY, EMPTY)
  const setInput = input => setChat(current => ({ ...current, input }))
  const send = async (event, attachments = [], thumbnails = []) => {
    event.preventDefault()
    const current = session.get(KEY, EMPTY)
    const typedMessage = current.input.trim()
    const question = typedMessage || (attachments.length ? "Estimate the calories and protein from the attached images." : "")
    if (!question || current.busy || current.savePending) return
    if (current.history.length >= MAX_HISTORY) {
      setChat(state => ({ ...state, error: 'This meal has reached its refinement limit. Review or discard the draft before starting another.' }))
      return
    }
    const controller = new AbortController()
    session.setRequest(KEY, controller)
    const finish = startNyxActivity(session, controller.signal)
    // The synthetic prompt is private to the API/history. The visible turn shows
    // only the typed text and a small, session-only copy of each photo.
    const userMessage = { role: 'user', content: typedMessage, ...(thumbnails.length ? { photos: thumbnails, photoStatus: 'sending' } : {}) }
    setChat(state => ({ ...state, input: '', busy: 'analyze', error: '', showAccountLink: false, failedPhotos: false, messages: [...state.messages, userMessage] }))
    try {
      const analysis = await (attachments.length
        ? converseMeal(question, current.history, controller.signal, attachments)
        : converseMeal(question, current.history, controller.signal))
      if (controller.signal.aborted || session.requests[KEY] !== controller) return
      const content = responseText(analysis)
      const history = [...current.history, { role: 'user', content: question }, { role: 'assistant', content: historyText(analysis, content) }]
      const draft = analysis.items?.length ? { analysis, clientRequestId: createClientRequestId(), sourceMessage: limitText(history.filter(turn => turn.role === 'user').map(turn => turn.content).join('\n')) } : null
      const sentMessage = thumbnails.length ? { ...userMessage, photoStatus: 'sent' } : userMessage
      setChat(state => ({ ...state, history, draft, messages: [...current.messages, sentMessage, { role: 'assistant', content }] }))
      finish(true)
    } catch (error) {
      if (controller.signal.aborted || session.requests[KEY] !== controller) return
      if (error.status === 401) { logout(); return }
      const details = aiRequestError(error, 'analyzing food', 'Could not analyze this meal.')
      // Restore the failed turn for retry and keep the last valid draft visible.
      setChat(state => ({ ...state, input: current.input, messages: current.messages, error: details.message + (attachments.length ? " Reattach the images to try again." : ""), showAccountLink: details.showAccountLink, failedPhotos: attachments.length > 0 }))
    } finally {
      finish()
      if (session.requests[KEY] === controller) {
        session.setRequest(KEY, null)
        setChat(state => ({ ...state, busy: '' }))
      }
    }
  }
  const accept = async () => {
    const current = session.get(KEY, EMPTY)
    if (current.busy || !current.draft || current.draft.analysis.needs_clarification || current.failedPhotos) return
    const draft = { ...current.draft, eatenAt: current.draft.eatenAt || new Date().toISOString() }
    setChat(state => ({ ...state, draft, busy: 'save', error: '', showAccountLink: false, savePending: true }))
    const finish = startNyxActivity(session)
    try {
      await logMeal(draft.analysis.items, draft.sourceMessage, { clientRequestId: draft.clientRequestId, eatenAt: draft.eatenAt })
      if (!session.active) return
      setChat(state => ({ ...state, draft: null, history: [], savePending: false, error: '', messages: [...state.messages, { role: 'assistant', content: 'Meal logged successfully.', receipt: draft.analysis }] }))
      finish('saved')
      emitNyxMotion(session, 'meal.logged')
    } catch (error) {
      if (!session.active) return
      if (error.status === 401) { logout(); return }
      // Any ambiguous write failure must be retried with the identical key and timestamp.
      setChat(state => ({ ...state, error: 'Could not confirm the save. Retry logging this same draft to avoid duplicate entries.' }))
    } finally {
      finish()
      if (session.active) setChat(state => ({ ...state, busy: '' }))
    }
  }
  const discard = () => {
    const current = session.get(KEY, EMPTY)
    if (current.busy || current.savePending) return
    setChat(state => ({ ...state, draft: null, history: [], input: '', error: '', showAccountLink: false, failedPhotos: false, messages: [...state.messages, { role: 'assistant', content: 'Draft discarded. Nothing was saved.' }] }))
  }
  const reset = () => {
    const current = session.get(KEY, EMPTY)
    if (current.busy === 'save' || current.savePending) return
    session.requests[KEY]?.abort()
    session.setRequest(KEY, null)
    setChat({ ...EMPTY })
  }
  return { ...chat, setInput, send, accept, discard, reset }
}
