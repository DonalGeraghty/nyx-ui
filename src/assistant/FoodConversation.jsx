import { ArrowUp, Camera, Check, ImagePlus, SquarePen, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getAISettings } from '../services/aiSettings'
import { MAX_MEAL_IMAGES, MEAL_IMAGE_ACCEPT, prepareMealImage } from '../utils/mealImages'

function MealDraft({ analysis, chat, inputRef, hasAttachments }) {
  return <section className="assistant-meal-draft" aria-label="Current meal draft">
    <div className="assistant-draft-heading"><small>Meal estimate</small><small>Not saved</small></div>
    <strong className="assistant-draft-title">{analysis.items.length === 1 ? analysis.items[0].food : "Review meal"}</strong>
    <div className="assistant-draft-totals"><div><small>Estimated calories</small><strong>{analysis.total_calories.toLocaleString()} kcal</strong></div><div><small>Estimated protein</small><strong>{analysis.total_protein_g} g</strong></div></div>
    <ul>{analysis.items.map((item, index) => <li key={index}><span>{item.food}<small>{item.portion}</small></span><span>{item.calories} kcal<small>{item.protein_g} g protein</small></span></li>)}</ul>
    {analysis.assumptions?.length > 0 && <details><summary>Assumptions · {analysis.confidence} confidence</summary><ul>{analysis.assumptions.map((value, i) => <li key={i}>{value}</li>)}</ul></details>}
    <div className="assistant-draft-actions">
      <button type="button" className="assistant-primary" disabled={hasAttachments || chat.failedPhotos || Boolean(chat.busy) || analysis.needs_clarification || (Boolean(chat.error && chat.input) && !chat.savePending)} onClick={chat.accept}><Check size={17} /> {chat.busy === 'save' ? 'Logging…' : chat.savePending ? 'Retry logging' : 'Save meal'}</button>
      {!chat.savePending && <button type="button" className="assistant-refine" disabled={Boolean(chat.busy)} onClick={() => inputRef.current?.focus()}>Refine</button>}
      {!chat.savePending && <button type="button" className="assistant-discard" disabled={Boolean(chat.busy)} onClick={chat.discard}>Discard</button>}
    </div>
  </section>
}

export default function FoodConversation({ chat }) {
  const { user } = useAuth()
  const inputRef = useRef(null)
  const logRef = useRef(null)
  const demo = user?.isDemo || user?.isJanusDemo
  const pickerRef = useRef(null)
  const cameraRef = useRef(null)
  const generation = useRef(0)
  const [images, setImages] = useState([])
  const [preparing, setPreparing] = useState(false)
  const [imageError, setImageError] = useState('')
  const [vision, setVision] = useState('loading')
  useEffect(() => {
    if (demo) return
    let active = true
    getAISettings().then(({ providers, selection }) => {
      const model = providers.find(p => p.id === selection.provider)?.models?.find(m => m.id === selection.model)
      if (active) setVision(model?.capabilities?.vision === true ? 'supported' : 'unsupported')
    }).catch(() => { if (active) setVision('unavailable') })
    return () => { active = false }
  }, [demo])
  useEffect(() => () => { generation.current++ }, [])
  const clearImages = () => {
    generation.current++
    setImages([])
    setPreparing(false)
    setImageError('')
  }
  const pickImages = async event => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length || preparing || chat.busy || vision !== 'supported') return
    if (images.length + files.length > MAX_MEAL_IMAGES) {
      setImageError('Attach up to three images.')
      return
    }
    const version = ++generation.current
    setPreparing(true)
    setImageError('')
    try {
      const prepared = []
      for (const file of files) {
        prepared.push(await prepareMealImage(file))
        if (generation.current !== version) return
      }
      setImages(current => [...current, ...prepared])
    } catch (error) {
      if (generation.current === version) setImageError(error.message)
    } finally {
      if (generation.current === version) setPreparing(false)
    }
  }
  const submit = event => {
    event.preventDefault()
    if (preparing || chat.busy || chat.savePending || (!chat.input.trim() && !images.length)) return
    const attachments = images.map(image => image.attachment)
    const thumbnails = images.map(image => image.thumbnail)
    clearImages()
    // Only the reduced display copies enter the in-memory message thread;
    // neither they nor the upload bytes are included in model history.
    chat.send(event, attachments, thumbnails)
  }
  const imageDisabled = vision !== 'supported' || preparing || Boolean(chat.busy) || chat.savePending || images.length >= MAX_MEAL_IMAGES
  const imageTitle = vision === 'unsupported' ? 'Choose a vision-capable model in Account to attach photos.' : vision === 'unavailable' ? 'Image support could not be checked. Reopen this chat to retry.' : 'Attach up to three photos.'
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [chat.messages, chat.draft, chat.busy, chat.error])
  return <section className="assistant-conversation" aria-label="Food conversation">
    <div className="assistant-conversation-tools"><button type="button" aria-label="New food conversation" disabled={Boolean(chat.busy) || chat.savePending || Boolean(chat.draft) || chat.history.length > 0 || (!chat.messages.length && !chat.input && !images.length && !preparing)} onClick={() => { clearImages(); chat.reset() }}><SquarePen size={19} /></button></div>
    <div className="assistant-conversation-log" ref={logRef} role="log" aria-live="polite">
      {!chat.messages.length && <div className="assistant-chat-starters"><h2>What did you eat?</h2><p>Tell me about your meal and we’ll work out the details together.</p></div>}
      {chat.messages.map((message, index) => <div key={index} className={`assistant-bubble is-${message.role}${message.photos?.length ? " has-photos" : ""}`}>
        {message.receipt ? <p className="assistant-meal-receipt"><Check size={17} aria-hidden="true" /> <strong>Meal saved</strong> · {message.receipt.total_calories} kcal · {message.receipt.total_protein_g} g protein</p> : <>
          {message.photos?.length > 0 && <div className="assistant-sent-photos">
            <div className="assistant-sent-photo-grid">{message.photos.map((src, photoIndex) => <img key={photoIndex} src={src} alt={`Meal photo ${photoIndex + 1}`} />)}</div>
            <span className="assistant-photo-status">{message.photoStatus === 'sent' ? <><Check size={14} aria-hidden="true" />{message.photos.length === 1 ? 'Photo sent' : `${message.photos.length} photos sent`}</> : <>{message.photos.length === 1 ? 'Sending photo…' : `Sending ${message.photos.length} photos…`}</>}</span>
          </div>}
          {message.content && <p>{message.content}</p>}
        </>}
      </div>)}
      {chat.busy === 'analyze' && <p className="assistant-chat-empty" role="status">Nyx is thinking…</p>}
      {chat.draft && chat.busy !== 'analyze' && <MealDraft analysis={chat.draft.analysis} chat={{ ...chat, discard: () => { clearImages(); chat.discard() } }} inputRef={inputRef} hasAttachments={images.length > 0 || preparing} />}
      {!chat.draft && chat.history.length > 0 && !chat.busy && <button type="button" className="assistant-discard" onClick={() => { clearImages(); chat.discard() }}>Discard meal</button>}
      {chat.error && <p className="assistant-chat-error" role="alert">{chat.error}{chat.showAccountLink && <> <Link to="/account">Open Account</Link></>}</p>}
    </div>
    {demo ? <p className="assistant-chat-empty">Meal analysis is unavailable in the demo.</p> : <><div className="assistant-photo-area">
      {images.length > 0 && <div className="assistant-photo-preview">{images.map((image, index) => <div key={index} className="assistant-photo">
        <img src={image.thumbnail} alt={`Attached photo ${index + 1}`} />
        <button type="button" aria-label={`Remove photo ${index + 1}`} disabled={preparing} onClick={() => setImages(current => current.filter((_, i) => i !== index))}><X size={15}/></button>
      </div>)}</div>}
      {images.length > 0 && !preparing && <p className="assistant-photo-hint">Ready to send. A message is optional.</p>}
      {imageError && <p className="assistant-chat-error" role="alert">{imageError}</p>}
      {preparing && <p className="assistant-chat-empty" role="status">Preparing photos…</p>}
      {vision === 'unsupported' && <p className="assistant-photo-hint">Photos require a <Link to="/account">vision-capable model</Link>.</p>}
      {vision === 'unavailable' && <p className="assistant-photo-hint">Photo support unavailable. Reopen this chat to retry.</p>}
    </div><form className="assistant-composer" onSubmit={submit}>
      <input ref={pickerRef} hidden type="file" aria-label="Choose food photos" accept={MEAL_IMAGE_ACCEPT} multiple onChange={pickImages} disabled={imageDisabled} />
      <input ref={cameraRef} hidden type="file" aria-label="Capture food photo" accept={MEAL_IMAGE_ACCEPT} capture="environment" onChange={pickImages} disabled={imageDisabled} />
      <button type="button" className="assistant-photo-button" title={imageTitle} aria-label="Attach food photos" disabled={imageDisabled} onClick={() => pickerRef.current?.click()}><ImagePlus size={20}/></button>
      <button type="button" className="assistant-photo-button" title={imageTitle} aria-label="Take food photo" disabled={imageDisabled} onClick={() => cameraRef.current?.click()}><Camera size={20}/></button>
      <label className="visually-hidden" htmlFor="assistant-food-input">Message Nyx about food</label>
      <input id="assistant-food-input" ref={inputRef} value={chat.input} onChange={event => chat.setInput(event.target.value)} maxLength={2000} placeholder={images.length ? "Message (optional)…" : "Message or photo…"} disabled={Boolean(chat.busy) || chat.savePending}/>
      <button type="submit" aria-label="Send food message" disabled={(!chat.input.trim() && !images.length) || preparing || Boolean(chat.busy) || chat.savePending}><ArrowUp size={21}/></button>
    </form></>}
  </section>
}
