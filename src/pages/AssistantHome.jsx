import { ArrowUpRight, ChevronDown, ChevronRight, MessageCircle, UserRound } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import NyxMascot from '../components/NyxMascot'
import { useAuth } from '../context/AuthContext'
import { useTabSession } from '../context/TabSessionContext.jsx'
import { enabledWorkspaces, workspaceDestination } from '../config/workspaces'
import { enabledAssistantTopics, conversationMode } from '../config/assistant'
import FoodConversation from '../assistant/FoodConversation'
import { useFoodConversation } from '../assistant/useFoodConversation'
import { emitNyxMotion } from '../assistant/motion/registry'
import './AssistantHome.css'

const FinanceConversation = lazy(() => import('../features/finance/pages/AskPage'))

export default function AssistantHome() {
  const session = useTabSession()
  const { user, logout } = useAuth()
  const topics = enabledAssistantTopics(user)
  const workspaces = enabledWorkspaces(user)
  const food = useFoodConversation(logout)
  const [params, setParams] = useSearchParams()
  const topic = params.get('ask')
  const mode = conversationMode(topic)
  const conversing = mode !== 'home'
  const choosing = mode === 'choose'
  const selectedTopic = topics.find(item => item.id === topic)
  const rootRef = useRef(null)
  const homeButtonRef = useRef(null)
  const askRef = useRef(null)
  const wasConversing = useRef(false)
  const [composerFocused, setComposerFocused] = useState(false)
  const selectTopic = id => { setComposerFocused(false); setParams({ ask: id }, { replace: true }) }
  const close = () => { emitNyxMotion(session, 'home.returning'); setComposerFocused(false); setParams({}, { replace: true }) }
  const open = () => { emitNyxMotion(session, 'assistant.opening'); setParams({ ask: 'choose' }) }
  useEffect(() => {
    if (conversing) {
      homeButtonRef.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    } else if (wasConversing.current) askRef.current?.focus({ preventScroll: true })
    wasConversing.current = conversing
  }, [conversing, topic])
  useEffect(() => {
    if (!conversing) return
    const root = rootRef.current
    const viewport = window.visualViewport
    const update = () => root?.style.setProperty('--assistant-height', `${viewport?.height || window.innerHeight}px`)
    update()
    viewport?.addEventListener('resize', update)
    window.addEventListener('resize', update)
    return () => { viewport?.removeEventListener('resize', update); window.removeEventListener('resize', update); root?.style.removeProperty('--assistant-height') }
  }, [conversing])

  return (
    <main ref={rootRef} onFocusCapture={event => { if (event.target.closest(".assistant-composer input")) setComposerFocused(true) }} onBlurCapture={event => { if (event.target.closest(".assistant-composer input")) setComposerFocused(false) }} className={`assistant-home${conversing ? ' is-conversing' : ''}${choosing ? ' is-choosing' : ''}`}>
      <header className="assistant-identity">
        {conversing && <Link className="assistant-home-account workspace-settings" to="/account" aria-label="Account" title="Account"><UserRound size={21} aria-hidden="true" /></Link>}
        <NyxMascot announce presence onHome={conversing ? close : undefined} homeButtonRef={homeButtonRef} choosing={choosing} listening={composerFocused && Boolean(selectedTopic)} awaitingApproval={topic === 'food' && Boolean(food.draft && !food.draft.analysis.needs_clarification)} />
        {choosing ? <h1>What&apos;s on your mind?</h1> : <div className="assistant-identity-title">
          <h1>Nyx</h1>
          {selectedTopic && <details className="assistant-topic-switch" key={topic}
            onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary').focus() } }}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false }}>
            <summary aria-label={`Change conversation topic: ${selectedTopic.label}`}><selectedTopic.Icon className={`topic-icon is-${selectedTopic.tone}`} size={13} aria-hidden="true" />{selectedTopic.label}<ChevronDown size={13} aria-hidden="true" /></summary>
            <div className="assistant-topic-menu">{topics.map(({ id, label, Icon, tone }) => <button key={id} type="button" aria-pressed={topic === id} onClick={event => { event.currentTarget.closest('details').open = false; selectTopic(id) }}><Icon className={`topic-icon is-${tone}`} size={18} aria-hidden="true" />{label}</button>)}</div>
          </details>}
        </div>}
      </header>
      {!conversing ? <>
        {workspaces.length > 0 && <nav className="assistant-areas" aria-label="Your workspaces">
          {workspaces.map(workspace => {
            const { label: title, description, path, icon: Icon, tone } = workspace
            return (
              <Link className="assistant-area" key={path} to={workspaceDestination(session, workspace)}>
                <span className={`assistant-area-icon is-${tone}`}><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></span>
                <span className="assistant-area-copy"><strong>{title}</strong><small>{description}</small></span>
              </Link>
            )
          })}
        </nav>}
        {!workspaces.length && <Link className="assistant-chat-empty" to="/account">Choose workspaces in Settings</Link>}
        {topics.length > 0 && <div className="assistant-ask">
          <button ref={askRef} type="button" className="assistant-ask-trigger" onClick={open}>
            <MessageCircle size={20} aria-hidden="true" /><span>Ask Nyx</span><ArrowUpRight size={18} aria-hidden="true" />
          </button>
        </div>}
      </> : <>
        {choosing && <nav className="assistant-topic-cards" aria-label="Conversation topic">
          {topics.map(({ id, label, description, Icon, tone }) => <button key={id} type="button" aria-label={label} onClick={() => selectTopic(id)}>
            <Icon className={`topic-icon is-${tone}`} size={28} strokeWidth={1.7} aria-hidden="true" />
            <span className="assistant-topic-copy"><strong>{label}</strong><small>{description}</small></span>
            <ChevronRight className="assistant-topic-arrow" size={16} aria-hidden="true" />
          </button>)}
        </nav>}
        {topic === 'food' && <FoodConversation chat={food} />}
        {topic === 'finance' && (user?.isDemo ? <p className="assistant-chat-empty">Finance is unavailable in the demo.</p> : <div className="feature-finance assistant-finance-chat"><Suspense fallback={<p role="status">Loading conversation…</p>}><FinanceConversation /></Suspense></div>)}
      </>}
    </main>
  )
}
