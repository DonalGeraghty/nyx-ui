import { ArrowUp, Check, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function MealDraft({ analysis, chat, inputRef }) {
  return <section className="assistant-meal-draft" aria-label="Current meal draft">
    <div className="assistant-draft-heading"><strong>Meal draft</strong><small>Not saved</small></div>
    <div className="assistant-draft-totals"><div><small>Calories</small><strong>{analysis.total_calories.toLocaleString()} kcal</strong></div><div><small>Protein</small><strong>{analysis.total_protein_g} g</strong></div></div>
    <ul>{analysis.items.map((item, index) => <li key={index}><span>{item.food}<small>{item.portion}</small></span><span>{item.calories} kcal<small>{item.protein_g} g protein</small></span></li>)}</ul>
    {analysis.assumptions?.length > 0 && <details><summary>Assumptions · {analysis.confidence} confidence</summary><ul>{analysis.assumptions.map((value, i) => <li key={i}>{value}</li>)}</ul></details>}
    <div className="assistant-draft-actions">
      <button type="button" className="assistant-primary" disabled={Boolean(chat.busy) || analysis.needs_clarification || (Boolean(chat.error && chat.input) && !chat.savePending)} onClick={chat.accept}><Check size={17} /> {chat.busy === 'save' ? 'Logging…' : chat.savePending ? 'Retry logging' : 'Accept & log'}</button>
      {!chat.savePending && <button type="button" disabled={Boolean(chat.busy)} onClick={() => inputRef.current?.focus()}>Refine</button>}
    </div>
    {!chat.savePending && <button type="button" className="assistant-discard" disabled={Boolean(chat.busy)} onClick={chat.discard}>Discard entry</button>}
  </section>
}

export default function FoodConversation({ chat }) {
  const { user } = useAuth()
  const inputRef = useRef(null)
  const logRef = useRef(null)
  const demo = user?.isDemo || user?.isJanusDemo
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [chat.messages, chat.draft, chat.busy, chat.error])
  return <section className="assistant-conversation" aria-label="Food conversation">
    <div className="assistant-conversation-tools"><span>Food · Meal logging</span><button type="button" aria-label="New food conversation" disabled={chat.savePending || Boolean(chat.draft) || chat.history.length > 0 || (!chat.messages.length && !chat.input)} onClick={chat.reset}><RotateCcw size={17} /></button></div>
    <div className="assistant-conversation-log" ref={logRef} role="log" aria-live="polite">
      {!chat.messages.length && <p className="assistant-chat-empty">Tell me what you ate. We can work out the details together.</p>}
      {chat.messages.map((message, index) => <div key={index} className={`assistant-bubble is-${message.role}`}>
        {message.role === 'assistant' && <small>Nyx</small>}<p>{message.content}</p>
        {message.receipt && <p className="assistant-meal-receipt">{message.receipt.total_calories} kcal · {message.receipt.total_protein_g} g protein</p>}
      </div>)}
      {chat.busy === 'analyze' && <p className="assistant-chat-empty" role="status">Nyx is thinking…</p>}
      {chat.draft && chat.busy !== 'analyze' && <MealDraft analysis={chat.draft.analysis} chat={chat} inputRef={inputRef} />}
      {!chat.draft && chat.history.length > 0 && !chat.busy && <button type="button" className="assistant-discard" onClick={chat.discard}>Discard meal</button>}
      {chat.error && <p className="assistant-chat-error" role="alert">{chat.error}{chat.showAccountLink && <> <Link to="/account">Open Account</Link></>}</p>}
    </div>
    {demo ? <p className="assistant-chat-empty">Meal analysis is unavailable in the demo.</p> : <form className="assistant-composer" onSubmit={chat.send}>
      <label className="visually-hidden" htmlFor="assistant-food-input">Message Nyx about food</label>
      <input id="assistant-food-input" ref={inputRef} value={chat.input} onChange={event => chat.setInput(event.target.value)} maxLength={2000} placeholder="Message Nyx about food…" disabled={Boolean(chat.busy) || chat.savePending}/>
      <button type="submit" aria-label="Send food message" disabled={!chat.input.trim() || Boolean(chat.busy) || chat.savePending}><ArrowUp size={21}/></button>
    </form>}
  </section>
}
