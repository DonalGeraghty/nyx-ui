import { ArrowUpRight, ChartNoAxesCombined, ListChecks, MessageCircle, Utensils } from 'lucide-react'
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
  return (
    <main className="assistant-home">
      <header className="assistant-identity">
        <NyxMascot announce />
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
      <details className="assistant-ask">
        <summary><MessageCircle size={20} aria-hidden="true" /><span>Ask Nyx</span><ArrowUpRight size={18} aria-hidden="true" /></summary>
        <div className="assistant-ask-options">
          <Link to="/nutrition">Analyze a meal <ArrowUpRight size={16} aria-hidden="true" /></Link>
          <Link to="/finance/ask">Ask about your finances <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </details>
    </main>
  )
}
