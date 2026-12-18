import { ArrowUpRight, ChartNoAxesCombined, ChevronRight, ListChecks, MessageCircle, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'

const areas = [
  { title: 'Nutrition', description: 'Food diary and weekly analysis', path: '/nutrition/data', icon: Utensils, tone: 'violet' },
  { title: 'Finance', description: 'Spending, budgets and savings', path: '/finance', icon: ChartNoAxesCombined, tone: 'green' },
  { title: 'Habits', description: 'Daily routines and progress', path: '/habits', icon: ListChecks, tone: 'blue' },
]

export default function AssistantHome() {
  return (
    <main className="assistant-home">
      <header className="assistant-identity">
        <img src="/icons/nyx-512.png" alt="" width="144" height="144" />
        <h1>Nyx</h1>
      </header>
      <nav className="assistant-areas" aria-label="Your workspaces">
        {areas.map(({ title, description, path, icon: Icon, tone }) => (
          <Link className="assistant-area" key={path} to={path}>
            <span className={`assistant-area-icon is-${tone}`}><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></span>
            <span className="assistant-area-copy"><strong>{title}</strong><small>{description}</small></span>
            <ChevronRight className="assistant-area-arrow" size={18} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <details className="assistant-ask">
        <summary><MessageCircle size={20} aria-hidden="true" /><span>Ask Nyx</span><ChevronRight size={18} aria-hidden="true" /></summary>
        <div className="assistant-ask-options">
          <Link to="/nutrition">Analyze a meal <ArrowUpRight size={16} aria-hidden="true" /></Link>
          <Link to="/finance/ask">Ask about your finances <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </details>
    </main>
  )
}
