import { ArrowLeft, ArrowUpRight, ChartNoAxesCombined, ChevronDown, MessageCircle, Utensils } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import NyxMascot from '../components/NyxMascot'
import { useAuth } from '../context/AuthContext'
import { useTabSession } from '../features/finance/context/TabSessionContext'
import { workspaces, workspaceDestination } from '../config/workspaces'
import FoodConversation from '../assistant/FoodConversation'
import { useFoodConversation } from '../assistant/useFoodConversation'
import { emitNyxMotion } from '../assistant/motion/registry'
import { beginWorkspaceTransition } from '../assistant/motion/NavigationMotion'
import './AssistantHome.css'

const FinanceConversation = lazy(() => import('../features/finance/pages/AskPage'))
const topics = [{ id: 'food', label: 'Food', description: 'Meals and nutrition', tone: 'violet', Icon: Utensils }, { id: 'finance', label: 'Finance', description: 'Spending and savings', tone: 'green', Icon: ChartNoAxesCombined }]

export default function AssistantHome() {
  const session = useTabSession()
  const { user, logout } = useAuth()
  const food = useFoodConversation(logout)
  const [params, setParams] = useSearchParams()
  const topic = params.get('ask')
  const conversing = ['choose', 'food', 'finance'].includes(topic)
  const choosing = topic === 'choose'
  const selectedTopic = topics.find(item => item.id === topic)
  const rootRef = useRef(null)
  const backRef = useRef(null)
  const askRef = useRef(null)
  const wasConversing = useRef(false)
  const previousMascot = useRef(null)
  const [composerFocused, setComposerFocused] = useState(false)
  const captureMascot = () => { previousMascot.current = rootRef.current?.querySelector('.nyx-mascot--presence')?.getBoundingClientRect() }
  const selectTopic = id => { setComposerFocused(false); captureMascot(); setParams({ ask: id }, { replace: true }) }
  const close = () => { emitNyxMotion(session, 'home.returning'); setComposerFocused(false); captureMascot(); setParams({}, { replace: true }) }
  const open = () => { emitNyxMotion(session, 'assistant.opening'); captureMascot(); setParams({ ask: 'choose' }) }
  useLayoutEffect(() => {
    const from = previousMascot.current
    previousMascot.current = null
    const mascot = rootRef.current?.querySelector('.nyx-mascot--presence')
    if (!from || !mascot?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const to = mascot.getBoundingClientRect()
    if (!to.width || !from.width) return
    const x = from.left + from.width / 2 - to.left - to.width / 2
    const y = from.top + from.height / 2 - to.top - to.height / 2
    const motion = mascot.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' })
    return () => motion.cancel()
  }, [topic])
  useEffect(() => {
    if (conversing) {
      backRef.current?.focus({ preventScroll: true })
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
        {conversing && <button className="assistant-home-back" ref={backRef} type="button" onClick={close} aria-label="Return to Nyx home"><ArrowLeft size={22} /></button>}
        <NyxMascot announce presence choosing={choosing} listening={composerFocused && Boolean(selectedTopic)} awaitingApproval={topic === 'food' && Boolean(food.draft && !food.draft.analysis.needs_clarification)} />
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
        <nav className="assistant-areas" aria-label="Your workspaces">
          {workspaces.map(({ label: title, description, path, icon: Icon, tone }) => (
            <Link className="assistant-area" key={path} onClick={event => beginWorkspaceTransition(session, event, rootRef.current?.querySelector('.nyx-mascot--presence'))} to={workspaceDestination(session, workspaces.find(workspace => workspace.path === path))}>
              <span className={`assistant-area-icon is-${tone}`}><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></span>
              <span className="assistant-area-copy"><strong>{title}</strong><small>{description}</small></span>
            </Link>
          ))}
        </nav>
        <div className="assistant-ask">
          <button ref={askRef} type="button" className="assistant-ask-trigger" onClick={open}>
            <MessageCircle size={20} aria-hidden="true" /><span>Ask Nyx</span><ArrowUpRight size={18} aria-hidden="true" />
          </button>
        </div>
      </> : <>
        {choosing && <nav className="assistant-topic-cards" aria-label="Conversation topic">
          {topics.map(({ id, label, description, Icon, tone }) => <button key={id} type="button" aria-label={label} onClick={() => selectTopic(id)}>
            <Icon className={`topic-icon is-${tone}`} size={28} strokeWidth={1.7} aria-hidden="true" />
            <strong>{label}</strong><small>{description}</small>
          </button>)}
        </nav>}
        {topic === 'food' && <FoodConversation chat={food} />}
        {topic === 'finance' && (user?.isDemo ? <p className="assistant-chat-empty">Finance is unavailable in the demo.</p> : <div className="feature-finance assistant-finance-chat"><Suspense fallback={<p role="status">Loading conversation…</p>}><FinanceConversation /></Suspense></div>)}
      </>}
    </main>
  )
}
