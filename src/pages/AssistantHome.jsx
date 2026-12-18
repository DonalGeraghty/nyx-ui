import { ArrowLeft, ArrowUpRight, ChartNoAxesCombined, ListChecks, MessageCircle, Utensils } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import NyxMascot from '../components/NyxMascot'
import { useAuth } from '../context/AuthContext'
import { useTabSession } from '../features/finance/context/TabSessionContext'
import { workspaces, workspaceDestination } from '../config/workspaces'
import FoodConversation from '../assistant/FoodConversation'
import { useFoodConversation } from '../assistant/useFoodConversation'
import './AssistantHome.css'

const FinanceConversation = lazy(() => import('../features/finance/pages/AskPage'))
const areas = [
  { title: 'Nutrition', description: 'Food diary and weekly analysis', path: '/nutrition', icon: Utensils, tone: 'violet' },
  { title: 'Finance', description: 'Spending, budgets and savings', path: '/finance', icon: ChartNoAxesCombined, tone: 'green' },
  { title: 'Habits', description: 'Daily routines and progress', path: '/habits', icon: ListChecks, tone: 'blue' },
]
const topics = [{ id: 'food', label: 'Food', Icon: Utensils }, { id: 'finance', label: 'Finance', Icon: ChartNoAxesCombined }]

export default function AssistantHome() {
  const session = useTabSession()
  const { user, logout } = useAuth()
  const food = useFoodConversation(logout)
  const [params, setParams] = useSearchParams()
  const topic = params.get('ask')
  const conversing = ['choose', 'food', 'finance'].includes(topic)
  const rootRef = useRef(null)
  const backRef = useRef(null)
  const askRef = useRef(null)
  const wasConversing = useRef(false)
  const previousMascot = useRef(null)
  const captureMascot = () => { previousMascot.current = rootRef.current?.querySelector('.nyx-mascot--presence')?.getBoundingClientRect() }
  const selectTopic = id => setParams({ ask: id }, { replace: true })
  const close = () => { captureMascot(); setParams({}, { replace: true }) }
  const open = () => { captureMascot(); setParams({ ask: 'choose' }) }
  useLayoutEffect(() => {
    const from = previousMascot.current
    previousMascot.current = null
    const mascot = rootRef.current?.querySelector('.nyx-mascot--presence')
    if (!from || !mascot?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const to = mascot.getBoundingClientRect()
    if (!to.width || !from.width) return
    const x = from.left + from.width / 2 - to.left - to.width / 2
    const y = from.top + from.height / 2 - to.top - to.height / 2
    const motion = mascot.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' })
    return () => motion.cancel()
  }, [conversing])
  useEffect(() => {
    if (conversing) {
      backRef.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    } else if (wasConversing.current) askRef.current?.focus({ preventScroll: true })
    wasConversing.current = conversing
  }, [conversing])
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
    <main ref={rootRef} className={`assistant-home${conversing ? ' is-conversing' : ''}`}>
      <header className="assistant-identity">
        {conversing && <button className="assistant-home-back" ref={backRef} type="button" onClick={close} aria-label="Return to Nyx home"><ArrowLeft size={22} /></button>}
        <NyxMascot announce presence awaitingApproval={topic === 'food' && Boolean(food.draft && !food.draft.analysis.needs_clarification)} />
        <h1>Nyx</h1>
      </header>
      {!conversing ? <>
        <nav className="assistant-areas" aria-label="Your workspaces">
          {areas.map(({ title, description, path, icon: Icon, tone }) => (
            <Link className="assistant-area" key={path} to={workspaceDestination(session, workspaces.find(workspace => workspace.path === path))}>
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
        <nav className="assistant-topics" aria-label="Conversation topic">
          {topics.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={topic === id} onClick={() => selectTopic(id)}><Icon size={17} aria-hidden="true" />{label}</button>)}
        </nav>
        {topic === 'choose' && <div className="assistant-topic-empty"><p>What would you like to talk about?</p></div>}
        {topic === 'food' && <FoodConversation chat={food} />}
        {topic === 'finance' && (user?.isDemo ? <p className="assistant-chat-empty">Finance is unavailable in the demo.</p> : <div className="feature-finance assistant-finance-chat"><Suspense fallback={<p role="status">Loading conversation…</p>}><FinanceConversation embedded /></Suspense></div>)}
      </>}
    </main>
  )
}
