import { fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AssistantHome from './AssistantHome'
import { TabSessionProvider } from '../context/TabSessionContext.jsx'
import { converseMeal, logMeal } from '../services/nutrition'
import { getAISettings } from '../services/aiSettings'
import { prepareMealImage } from '../utils/mealImages'
import { financeChat } from '../features/finance/services/finance'

const auth = vi.hoisted(() => ({ user: {} }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: auth.user, logout: vi.fn() }) }))
vi.mock('../services/aiSettings', () => ({ getAISettings: vi.fn() }))
vi.mock('../utils/mealImages', async importOriginal => ({ ...await importOriginal(), prepareMealImage: vi.fn() }))
vi.mock('../services/nutrition', () => ({ converseMeal: vi.fn(), logMeal: vi.fn() }))
vi.mock('../features/finance/services/finance', () => ({ financeChat: vi.fn(), syncNow: vi.fn() }))
const meal = { items: [{ food: 'Dal', portion: '300g', calories: 300, protein_g: 20 }], total_calories: 300, total_protein_g: 20, confidence: 'medium', assumptions: [], needs_clarification: false }
function renderHome() { return render(<MemoryRouter><TabSessionProvider><AssistantHome /></TabSessionProvider></MemoryRouter>) }
function openTopic(topic) { fireEvent.click(screen.getByRole('button', { name: 'Ask Nyx' })); fireEvent.click(screen.getByRole('button', { name: topic })) }
function foodMessage(text) {
  fireEvent.change(screen.getByLabelText('Message Nyx about food'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Send food message' }))
}

beforeEach(() => { auth.user = {}; vi.clearAllMocks(); getAISettings.mockResolvedValue({ selection: { provider: 'openai', model: 'vision-model' }, providers: [{ id: 'openai', models: [{ id: 'vision-model', capabilities: { vision: true } }] }] }); vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); converseMeal.mockResolvedValue(meal); logMeal.mockResolvedValue({ id: 'one' }) })
describe('Nyx assistant home', () => {
  it('keeps one model-independent identity and links to all existing workspaces', () => {
    const { container } = renderHome()
    expect(screen.getByRole('heading', { name: 'Nyx' })).toBeVisible()
    expect(container.querySelector('.nyx-mascot--presence')).toHaveAttribute('data-nyx-state', 'idle')
    const workspaces = screen.getByRole('navigation', { name: 'Your workspaces' })
    expect(within(workspaces).getByRole('link', { name: /Nutrition/ })).toHaveAttribute('href', '/nutrition/data')
    expect(within(workspaces).getByRole('link', { name: /Finance/ })).toHaveAttribute('href', '/finance')
    expect(within(workspaces).getByRole('link', { name: /Habits/ })).toHaveAttribute('href', '/habits')
  })

  it('shows only Nutrition and Food with the new account defaults', () => {
    auth.user = { workspacePreferences: { nutrition: true, finance: false, habits: false } }
    renderHome()
    const workspaces = screen.getByRole('navigation', { name: 'Your workspaces' })
    expect(within(workspaces).getAllByRole('link')).toHaveLength(1)
    expect(within(workspaces).getByRole('link', { name: /Nutrition/ })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Ask Nyx' }))
    expect(screen.getByRole('button', { name: 'Food' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Finance' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Account' })).toBeVisible()
  })

  it.each([
    { enabled: ['finance'], labels: ['Finance'], topics: ['Finance'] },
    { enabled: ['habits'], labels: ['Habits'], topics: [] },
    { enabled: ['nutrition', 'habits'], labels: ['Nutrition', 'Habits'], topics: ['Food'] },
    { enabled: ['finance', 'habits'], labels: ['Finance', 'Habits'], topics: ['Finance'] },
    { enabled: ['nutrition', 'finance'], labels: ['Nutrition', 'Finance'], topics: ['Food', 'Finance'] },
    { enabled: ['nutrition', 'finance', 'habits'], labels: ['Nutrition', 'Finance', 'Habits'], topics: ['Food', 'Finance'] },
  ])('renders only the available choices for $enabled', ({ enabled, labels, topics }) => {
    auth.user = { workspacePreferences: Object.fromEntries(['nutrition', 'finance', 'habits'].map(id => [id, enabled.includes(id)])) }
    renderHome()
    const workspaces = screen.getByRole('navigation', { name: 'Your workspaces' })
    expect(within(workspaces).getAllByRole('link')).toHaveLength(labels.length)
    for (const label of labels) expect(within(workspaces).getByRole('link', { name: new RegExp(label) })).toBeVisible()
    if (topics.length === 0) {
      expect(screen.queryByRole('button', { name: 'Ask Nyx' })).not.toBeInTheDocument()
    } else {
      fireEvent.click(screen.getByRole('button', { name: 'Ask Nyx' }))
      const choices = screen.getByRole('navigation', { name: 'Conversation topic' })
      expect(within(choices).getAllByRole('button')).toHaveLength(topics.length)
      for (const label of topics) expect(within(choices).getByRole('button', { name: label })).toBeVisible()
    }
  })

  it('hides disabled workspaces and their conversation topics', () => {
    auth.user = { workspacePreferences: { nutrition: false, habits: false } }
    renderHome()
    expect(screen.queryByRole('link', { name: /Nutrition/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Habits/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Finance/ })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Ask Nyx' }))
    expect(screen.queryByRole('button', { name: 'Food' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finance' })).toBeVisible()
  })

  it('keeps Settings accessible with all workspaces off', () => {
    auth.user = { workspacePreferences: { nutrition: false, finance: false, habits: false } }
    renderHome()
    expect(screen.queryByRole('button', { name: 'Ask Nyx' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Choose workspaces in Settings' })).toHaveAttribute('href', '/account')
  })

  it('opens conversation mode on home, hides workspaces, and restores them on return', () => {
    const { container } = renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'Ask Nyx' }))
    expect(container.querySelector('main')).toHaveClass('is-conversing')
    expect(screen.queryByRole('navigation', { name: 'Your workspaces' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Food' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Finance' })).toBeVisible()
    expect(screen.getByRole('heading', { name: "What's on your mind?" })).toBeVisible()
    expect(container.querySelector('.nyx-mascot--presence')).toHaveAttribute('data-nyx-state', 'choosing')
    const home = screen.getByRole('button', { name: 'Return to Nyx home' })
    expect(home.closest('.nyx-mascot--presence')).toBe(container.querySelector('.nyx-mascot--presence'))
    expect(home).toHaveFocus()
    fireEvent.click(home)
    expect(screen.getByRole('navigation', { name: 'Your workspaces' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ask Nyx' })).toHaveFocus()
  })

  it.each([['Food', 'Message Nyx about food'], ['Finance', 'Ask a finance question']])('uses the mascot as the only home control in %s chat', async (topic, composer) => {
    const { container } = renderHome()
    openTopic(topic)
    await screen.findByLabelText(composer)
    const home = screen.getByRole('button', { name: 'Return to Nyx home' })
    expect(home.closest('[data-nyx-anchor="home"]')).toBe(container.querySelector('.nyx-mascot--presence'))
    expect(container.querySelector('.assistant-home-back')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Say hello to Nyx' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Account' })).toBeVisible()
    fireEvent.click(home)
    expect(screen.getByRole('navigation', { name: 'Your workspaces' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Say hello to Nyx' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ask Nyx' })).toHaveFocus()
  })

  it('shows image-only sending status then retains only the thumbnail after success', async () => {
    const attachment = { type: 'image', mime_type: 'image/jpeg', data: 'cGljdHVyZQ==' }
    const thumbnail = 'data:image/jpeg;base64,dGh1bWJuYWls'
    prepareMealImage.mockResolvedValueOnce({ attachment, thumbnail })
    let resolve
    converseMeal.mockReturnValueOnce(new Promise(done => { resolve = done }))
    renderHome()
    openTopic('Food')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Attach food photos' })).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Choose food photos'), { target: { files: [new File(['test'], 'meal.jpg', { type: 'image/jpeg' })] } })
    await screen.findByAltText('Attached photo 1')
    expect(screen.getByText('Ready to send. A message is optional.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Send food message' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Send food message' }))
    expect(converseMeal).toHaveBeenLastCalledWith('Estimate the calories and protein from the attached images.', [], expect.any(AbortSignal), [attachment])
    expect(screen.queryByAltText('Attached photo 1')).not.toBeInTheDocument()
    expect(screen.getByAltText('Meal photo 1')).toHaveAttribute('src', thumbnail)
    expect(screen.getByText('Sending photo…')).toBeVisible()
    expect(screen.queryByText('Photo sent')).not.toBeInTheDocument()
    expect(screen.queryByText('Estimate the calories and protein from the attached images.')).not.toBeInTheDocument()
    resolve(meal)
    await screen.findByRole('button', { name: 'Save meal' })
    expect(screen.getByText('Photo sent')).toBeVisible()
    expect(screen.getByAltText('Meal photo 1')).toHaveAttribute('src', thumbnail)
    fireEvent.click(screen.getByRole('button', { name: 'Return to Nyx home' }))
    openTopic('Food')
    expect(screen.getByAltText('Meal photo 1')).toHaveAttribute('src', thumbnail)
    foodMessage('Actually 150g')
    expect(converseMeal).toHaveBeenLastCalledWith('Actually 150g', [
      { role: 'user', content: 'Estimate the calories and protein from the attached images.' },
      { role: 'assistant', content: expect.stringContaining('300g') },
    ], expect.any(AbortSignal))
    await screen.findByRole('button', { name: 'Save meal' })
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    fireEvent.click(screen.getByRole('button', { name: 'New food conversation' }))
    expect(screen.queryByAltText('Meal photo 1')).not.toBeInTheDocument()
  })

  it('shows multiple photos together with optional user text', async () => {
    const attachment = { type: 'image', mime_type: 'image/jpeg', data: 'cGljdHVyZQ==' }
    prepareMealImage.mockResolvedValue({ attachment, thumbnail: 'data:image/jpeg;base64,dGh1bWJuYWls' })
    renderHome()
    openTopic('Food')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Attach food photos' })).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Choose food photos'), { target: { files: [new File(['test'], 'one.jpg', { type: 'image/jpeg' }), new File(['test'], 'two.jpg', { type: 'image/jpeg' })] } })
    await screen.findByAltText('Attached photo 2')
    foodMessage('I ate both')
    await screen.findByText('2 photos sent')
    expect(screen.getByAltText('Meal photo 1')).toBeVisible()
    expect(screen.getByAltText('Meal photo 2')).toBeVisible()
    expect(screen.getByText('I ate both')).toBeVisible()
    expect(converseMeal).toHaveBeenLastCalledWith('I ate both', [], expect.any(AbortSignal), [attachment, attachment])
  })

  it('disables attachments for an unverified vision model but permits text', async () => {
    getAISettings.mockResolvedValueOnce({ selection: { provider: 'openai', model: 'custom' }, providers: [] })
    renderHome()
    openTopic('Food')
    await screen.findByText(/Photos require a/)
    expect(screen.getByRole('button', { name: 'Attach food photos' })).toBeDisabled()
    foodMessage('An apple')
    expect(converseMeal).toHaveBeenLastCalledWith('An apple', [], expect.any(AbortSignal))
  })

  it('discards unsent and failed photos without persisting them', async () => {
    const attachment = { type: 'image', mime_type: 'image/jpeg', data: 'cGljdHVyZQ==' }
    prepareMealImage.mockResolvedValue({ attachment, thumbnail: 'data:image/jpeg;base64,dGh1bWJuYWls' })
    renderHome()
    openTopic('Food')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Attach food photos' })).toBeEnabled())
    const file = new File(['test'], 'meal.jpg', { type: 'image/jpeg' })
    fireEvent.change(screen.getByLabelText('Choose food photos'), { target: { files: [file] } })
    await screen.findByAltText('Attached photo 1')
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }))
    expect(screen.queryByAltText('Attached photo 1')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send food message' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Capture food photo'), { target: { files: [file] } })
    await screen.findByAltText('Attached photo 1')
    converseMeal.mockRejectedValueOnce(new Error('Network failed'))
    fireEvent.click(screen.getByRole('button', { name: 'Send food message' }))
    await screen.findByText(/Reattach the images to try again/)
    expect(screen.queryByAltText('Attached photo 1')).not.toBeInTheDocument()
    expect(screen.queryByAltText('Meal photo 1')).not.toBeInTheDocument()
    expect(screen.queryByText('Photo sent')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send food message' })).toBeDisabled()
  })

  it('refines the full meal across turns and saves only the latest approved draft', async () => {
    const updated = { ...meal, items: [{ ...meal.items[0], portion: '150g', calories: 150, protein_g: 10 }], total_calories: 150, total_protein_g: 10 }
    converseMeal.mockResolvedValueOnce(meal).mockResolvedValueOnce(updated)
    renderHome(); openTopic('Food'); foodMessage('A bowl of dal')
    await screen.findByRole('region', { name: 'Current meal draft' })
    expect(logMeal).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Refine' }))
    expect(screen.getByLabelText('Message Nyx about food')).toHaveFocus()
    foodMessage('Actually 150g')
    await waitFor(() => expect(screen.getByRole('region', { name: 'Current meal draft' })).toHaveTextContent('150g'))
    expect(converseMeal).toHaveBeenLastCalledWith('Actually 150g', [ { role: 'user', content: 'A bowl of dal' }, { role: 'assistant', content: expect.stringContaining('300g') } ], expect.any(AbortSignal))
    expect(logMeal).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Save meal' }))
    await screen.findByText('Meal saved', { selector: 'strong' })
    expect(document.querySelector('[data-nyx-state]')).toHaveAttribute('data-nyx-state', 'saved')
    expect(logMeal).toHaveBeenCalledOnce()
    expect(logMeal).toHaveBeenCalledWith(updated.items, 'A bowl of dal\nActually 150g', expect.objectContaining({ clientRequestId: expect.any(String), eatenAt: expect.any(String) }))
    expect(screen.queryByRole('region', { name: 'Current meal draft' })).not.toBeInTheDocument()
  })

  it('retains a draft while switching topics and discards without saving', async () => {
    renderHome(); openTopic('Food'); foodMessage('Dal')
    await screen.findByRole('region', { name: 'Current meal draft' })
    fireEvent.click(screen.getByLabelText('Change conversation topic: Food'))
    fireEvent.click(screen.getByRole('button', { name: 'Finance' }))
    await screen.findByLabelText('Ask a finance question')
    fireEvent.click(screen.getByLabelText('Change conversation topic: Finance'))
    fireEvent.click(screen.getByRole('button', { name: 'Food' }))
    expect(screen.getByRole('region', { name: 'Current meal draft' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByText('Draft discarded. Nothing was saved.')).toBeVisible()
    expect(logMeal).not.toHaveBeenCalled()
    foodMessage('An apple')
    await screen.findByRole('region', { name: 'Current meal draft' })
    expect(converseMeal).toHaveBeenLastCalledWith('An apple', [], expect.any(AbortSignal))
  })

  it('retries an uncertain save with the same idempotency key and timestamp', async () => {
    logMeal.mockRejectedValueOnce(new Error('Network failed')).mockResolvedValueOnce({ id: 'one' })
    renderHome(); openTopic('Food'); foodMessage('Dal')
    await screen.findByRole('region', { name: 'Current meal draft' })
    fireEvent.click(screen.getByRole('button', { name: 'Save meal' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Message Nyx about food')).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Retry logging' }))
    await screen.findByText('Meal saved', { selector: 'strong' })
    expect(logMeal.mock.calls[0]).toEqual(logMeal.mock.calls[1])
  })

  it('names an unavailable provider and keeps the failed meal ready for retry', async () => {
    converseMeal.mockRejectedValueOnce({ code: 'provider_unavailable', provider: { id: 'mistral', name: 'Mistral AI' } })
    renderHome(); openTopic('Food'); foodMessage('A bowl of porridge')
    expect(await screen.findByRole('alert')).toHaveTextContent('Mistral AI is temporarily unavailable. Try again later.')
    expect(screen.getByLabelText('Message Nyx about food')).toHaveValue('A bowl of porridge')
    expect(screen.queryByRole('link', { name: 'Open Account' })).not.toBeInTheDocument()
  })

  it('links to Account when the selected provider needs a key', async () => {
    converseMeal.mockRejectedValueOnce({ code: 'provider_key_required', provider: 'mistral' })
    renderHome(); openTopic('Food'); foodMessage('An apple')
    expect(await screen.findByRole('alert')).toHaveTextContent('Add an API key for Mistral AI in Account before analyzing food.')
    expect(screen.getByRole('link', { name: 'Open Account' })).toHaveAttribute('href', '/account')
  })

  it('reflects actual meal analysis activity in the home conversation', async () => {
    let resolve
    converseMeal.mockReturnValueOnce(new Promise(done => { resolve = done }))
    const { container } = renderHome(); openTopic('Food')
    const mascot = () => container.querySelector('[data-nyx-state]')
    expect(mascot()).toHaveAttribute('data-nyx-state', 'idle')
    foodMessage('An apple')
    expect(mascot()).toHaveAttribute('data-nyx-state', 'thinking')
    resolve(meal)
    await screen.findByRole('region', { name: 'Current meal draft' })
    expect(mascot()).toHaveAttribute('data-nyx-state', 'responding')
  })

  it('offers finance starters that fill the composer without sending or replacing a draft', async () => {
    financeChat.mockResolvedValueOnce({ answer: 'First answer' })
    renderHome(); openTopic('Finance')
    const suggestion = await screen.findByRole('button', { name: 'Where could I save more?' })
    expect(screen.queryByRole('navigation', { name: 'Conversation topic' })).not.toBeInTheDocument()
    fireEvent.click(suggestion)
    expect(screen.getByLabelText('Ask a finance question')).toHaveValue('Where could I save more?')
    expect(financeChat).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Send finance message' }))
    await screen.findByText('First answer')
    expect(screen.queryByRole('button', { name: 'Where could I save more?' })).not.toBeInTheDocument()
  })

  it('uses the existing read-only finance chat with previous turns', async () => {
    financeChat.mockResolvedValueOnce({ answer: 'First answer' }).mockResolvedValueOnce({ answer: 'Follow-up answer' })
    renderHome(); openTopic('Finance')
    fireEvent.change(await screen.findByLabelText('Ask a finance question'), { target: { value: 'How much did I spend?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send finance message' }))
    await screen.findByText('First answer')
    fireEvent.change(screen.getByLabelText('Ask a finance question'), { target: { value: 'And last week?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send finance message' }))
    await screen.findByText('Follow-up answer')
    expect(financeChat).toHaveBeenLastCalledWith('And last week?', [{ role: 'user', content: 'How much did I spend?' }, { role: 'assistant', content: 'First answer' }], expect.any(AbortSignal))
    expect(screen.queryByRole('button', { name: 'Save meal' })).not.toBeInTheDocument()
  })
})
