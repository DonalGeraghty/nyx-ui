import { ArrowUpRight, ChartNoAxesCombined, ListChecks, MessageCircle, Utensils, X } from 'lucide-react'
import { useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import NyxMascot from '../components/NyxMascot'
import { useTabSession } from '../features/finance/context/TabSessionContext'
import { workspaces, workspaceDestination } from '../config/workspaces'

const areas = [
  { title: 'Nutrition', description: 'Food diary and weekly analysis', path: '/nutrition', icon: Utensils, tone: 'violet' },
  { title: 'Finance', description: 'Spending, budgets and savings', path: '/finance', icon: ChartNoAxesCombined, tone: 'green' },
  { title: 'Habits', description: 'Daily routines and progress', path: '/habits', icon: ListChecks, tone: 'blue' },
]

export default function AssistantHome() {
  const session = useTabSession()
  const askDialog = useRef(null)
  const askTrigger = useRef(null)
  const askTitle = useId()
  const closeAsk = () => askDialog.current?.close()

  return (
    <main className="assistant-home">
      <header className="assistant-identity">
        <NyxMascot announce presence />
        <h1>Nyx</h1>
      </header>
      <nav className="assistant-areas" aria-label="Your workspaces">
        {areas.map(({ title, description, path, icon: Icon, tone }) => (
          <Link className="assistant-area" key={path} to={workspaceDestination(session, workspaces.find(workspace => workspace.path === path))}>
            <span className={`assistant-area-icon is-${tone}`}><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></span>
            <span className="assistant-area-copy"><strong>{title}</strong><small>{description}</small></span>
          </Link>
        ))}
      </nav>
      <div className="assistant-ask">
        <button ref={askTrigger} type="button" className="assistant-ask-trigger" aria-haspopup="dialog" onClick={() => askDialog.current?.showModal()}>
          <MessageCircle size={20} aria-hidden="true" /><span>Ask Nyx</span><ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </div>
      <dialog ref={askDialog} className="assistant-ask-dialog" aria-labelledby={askTitle}
        onClose={() => askTrigger.current?.focus()}
        onClick={event => { if (event.target === event.currentTarget) closeAsk() }}>
        <div className="assistant-ask-sheet">
          <header className="assistant-ask-heading">
            <h2 id={askTitle}>Ask Nyx</h2>
            <button type="button" aria-label="Close Ask Nyx" onClick={closeAsk}><X size={21} aria-hidden="true" /></button>
          </header>
          <nav className="assistant-ask-options" aria-label="Ask Nyx actions">
            <Link to="/nutrition" onClick={closeAsk}><Utensils size={21} aria-hidden="true" /><span>Analyze a meal</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
            <Link to="/finance/ask" onClick={closeAsk}><ChartNoAxesCombined size={21} aria-hidden="true" /><span>Ask about your finances</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
          </nav>
        </div>
      </dialog>
    </main>
  )
}
