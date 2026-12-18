import { lazy, Suspense, useEffect, useRef } from 'react'
import { ArrowUp, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import NyxMascot from '../../../components/NyxMascot'
import { useTabScroll } from '../context/TabSessionContext.jsx'
import { useAskConversation } from '../hooks/useAskConversation.js'
import { isWorkbookConnectionError, useFinanceRefresh } from '../hooks/useFinanceRefresh.js'
import { FinanceRefreshNotice } from '../components/FinanceRefresh.jsx'
import { monthLabel } from '../lib/finance.js'
import './AskPage.css'

const ChatMarkdown = lazy(() => import('../components/ChatMarkdown.jsx'))

export default function AskPage({ embedded = false }) {
  const refresh = useFinanceRefresh()
  const { messages, input, busy, error, errorCode, meta, blockedQuestion, setInput, ask, newConversation, retryQuestion } = useAskConversation(refresh.version)
  const readyToRetry = blockedQuestion && refresh.sync && refresh.version > blockedQuestion.refreshVersion
  useTabScroll('ask', !embedded)
  const logRef = useRef(null)
  useEffect(() => { if (embedded && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [embedded, messages, busy, error])
  const Wrapper = embedded ? 'section' : 'main'

  return (
    <Wrapper className={`page finance-page ask-page${embedded ? ' is-embedded' : ''}`}>

      {!embedded && <section className="page-hero">
        <p className="eyebrow">Your finance agent · Read-only</p>
        <div className="nyx-mascot-heading"><NyxMascot size={48} /><h1>Ask Nyx.</h1></div>
        <p>A question is enough. Nyx checks the relevant dates, categories and transactions to find your answer. Your conversation stays here as you move between tabs and clears on refresh or sign-out.</p>
      </section>}
      <section className="app-panel" aria-label="Finance chat">
        {embedded ? <div className="assistant-conversation-tools"><span>Finance · Read-only</span><button type="button" aria-label="New conversation" onClick={newConversation} disabled={!messages.length && !input}><RotateCcw size={17}/></button></div> : <button className="secondary-button" type="button" onClick={newConversation} disabled={!messages.length && !input}>New conversation</button>}
        <p id="finance-chat-privacy" className={`settings-message${embedded ? ' assistant-finance-privacy' : ''}`}>{meta?.privacy || 'Your question and the relevant financial results from your imported workbook are sent to your selected AI provider. Nyx can read your ledger; it cannot change it.'}</p>
        {meta && !embedded && <p className="finance-meta">Snapshot {meta.snapshot_id?.slice(0, 8)}… · rule set v{meta.rule_set_version} · {meta.provider}/{meta.model} · synced {new Date(meta.fetched_at).toLocaleString()}{meta.stale ? ' · stale' : ''} · coverage {meta.coverage?.first_month || '—'} to {meta.coverage?.last_month || '—'}</p>}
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
        <form onSubmit={ask} className={embedded ? "assistant-composer" : "chat-form"}>
          <label htmlFor="chat-input" className="sr-only">Ask a finance question</label>
          <input id="chat-input" aria-describedby="finance-chat-privacy" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your finances…" maxLength={4000} disabled={busy} required />
          <button className={embedded ? undefined : 'primary-button'} aria-label={embedded ? 'Send finance message' : undefined} type="submit" disabled={busy || refresh.phase === 'working' || !input.trim()}>{embedded ? <ArrowUp size={21} /> : busy ? 'Asking…' : 'Ask'}</button>
        </form>
      </section>
    </Wrapper>
  )
}

