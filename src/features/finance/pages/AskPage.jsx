import { lazy, Suspense, useEffect, useRef } from 'react'
import { ArrowUp, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAskConversation } from '../hooks/useAskConversation.js'
import { isWorkbookConnectionError, useFinanceRefresh } from '../hooks/useFinanceRefresh.js'
import { FinanceRefreshNotice } from '../components/FinanceRefresh.jsx'
import { monthLabel } from '../lib/finance.js'
import './AskPage.css'

const ChatMarkdown = lazy(() => import('../components/ChatMarkdown.jsx'))

export default function FinanceConversation() {
  const refresh = useFinanceRefresh()
  const { messages, input, busy, error, errorCode, meta, blockedQuestion, setInput, ask, newConversation, retryQuestion } = useAskConversation(refresh.version)
  const readyToRetry = blockedQuestion && refresh.sync && refresh.version > blockedQuestion.refreshVersion
  const logRef = useRef(null)
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [messages, busy, error])

  return (
    <section className="page finance-page ask-page is-embedded">
      <section className="app-panel" aria-label="Finance chat">
        <div className="assistant-conversation-tools"><span>Finance · Read-only</span><button type="button" aria-label="New conversation" onClick={newConversation} disabled={!messages.length && !input}><RotateCcw size={17}/></button></div>
        <p id="finance-chat-privacy" className="settings-message assistant-finance-privacy">{meta?.privacy || 'Your question and the relevant financial results from your imported workbook are sent to your selected AI provider. Nyx can read your ledger; it cannot change it.'}</p>
        <div ref={logRef} className="chat-log" data-tab-scroll="chat" aria-live="polite">
          {messages.length === 0 && <p className="finance-empty">No questions yet. Try “How much did I spend on groceries last month?”</p>}
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble is-${m.role}`}><strong className="chat-speaker">{m.role === 'user' ? 'You' : 'Nyx'}</strong>{m.role === 'assistant' ? <Suspense fallback={<p>{m.content}</p>}><ChatMarkdown>{m.content}</ChatMarkdown></Suspense> : <p>{m.content}</p>}{m.meta?.sources?.length > 0 && <details className="chat-sources"><summary>Checked {m.meta.sources.length} {m.meta.sources.length === 1 ? 'source' : 'sources'}</summary><ul>{m.meta.sources.map((source, index) => <li key={index}>{source.label}{source.category && ` · ${source.category}`}{source.merchant && ` · ${source.merchant}`}{source.period?.start && ` · ${monthLabel(source.period.start)}${source.period.end !== source.period.start ? ` – ${monthLabel(source.period.end)}` : ''}`}{source.comparison_period && ` compared with ${monthLabel(source.comparison_period.start)} – ${monthLabel(source.comparison_period.end)}`}</li>)}</ul></details>}{m.meta && <small className="chat-answer-meta">Snapshot {m.meta.snapshot_id?.slice(0, 8)}… · rule set v{m.meta.rule_set_version} · {m.meta.provider}/{m.meta.model} · {m.meta.fetched_at}{m.meta.stale ? ' · stale' : ''}</small>}</div>
          ))}
          {busy && <div className="chat-bubble is-assistant"><strong className="chat-speaker">Nyx</strong><p>Checking your ledger…</p></div>}
        </div>
        <FinanceRefreshNotice state={refresh} hasData={Boolean(meta || refresh.sync)}
          needsData={Boolean(blockedQuestion && !readyToRetry)}
          connectionCode={readyToRetry ? undefined : errorCode} onRetryQuestion={readyToRetry ? retryQuestion : undefined} />
        {error && errorCode !== 'sync_required' && !isWorkbookConnectionError(errorCode) && (
          <p className="settings-message is-error" role="alert">
            {error}
            {errorCode === 'provider_key_required' && <> <Link to="/account">Connect your AI provider in Account.</Link></>}
          </p>
        )}
        <form onSubmit={ask} className="assistant-composer">
          <label htmlFor="chat-input" className="sr-only">Ask a finance question</label>
          <input id="chat-input" aria-describedby="finance-chat-privacy" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your finances…" maxLength={4000} disabled={busy} required />
          <button aria-label="Send finance message" type="submit" disabled={busy || refresh.phase === 'working' || !input.trim()}><ArrowUp size={21} /></button>
        </form>
      </section>
    </section>
  )
}

