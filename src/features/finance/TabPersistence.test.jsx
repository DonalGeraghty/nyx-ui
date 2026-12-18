import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../../App.jsx'
import { Link } from 'react-router-dom'
import * as finance from './services/finance.js'
import { getFinanceConnection } from './services/financeConnection.js'
import * as rulesApi from './services/financeRules.js'
import { ApiError } from './services/request.js'
import { listMealsForPeriod } from '../../services/nutrition'
import { habitRequest } from '../habits/services/habitApi.js'

const { auth } = vi.hoisted(() => ({ auth: { user: { accountId: 'one' }, loading: false, logout: vi.fn() } }))
vi.mock('../../context/AuthContext.jsx', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => auth,
  localJanusDemoEnabled: false,
}))
vi.mock('../../services/nutrition', async (original) => ({ ...await original(), listMealsForPeriod: vi.fn() }))
vi.mock('../habits/services/habitApi.js', () => ({ habitRequest: vi.fn() }))
vi.mock('../../pages/AccountPage.jsx', () => ({ default: () => <><p>Account settings</p><Link to="/finance/sheets">Google Sheets</Link></> }))
vi.mock('./services/finance.js', async (original) => ({ ...await original(), financeChat: vi.fn(), getSummary: vi.fn(), getCashflow: vi.fn(), getSyncStatus: vi.fn(), getCashflowBreakdown: vi.fn(), getTransactions: vi.fn(), syncNow: vi.fn() }))
vi.mock('./services/financeConnection.js', async (original) => ({ ...await original(), getFinanceConnection: vi.fn() }))
vi.mock('./services/financeRules.js', async (original) => ({ ...await original(), listFinanceRules: vi.fn(), updateFinanceRule: vi.fn(), previewRulesImport: vi.fn(), commitRulesImport: vi.fn() }))
const META = { snapshot_id: 'snapshot-one', rule_set_version: 1, fetched_at: '2026-11-25T10:00:00Z', provider: 'openai', model: 'example', coverage: { months: ['2026-10', '2026-11'] }, warnings: [] }
const RULE = { rule_id: 'A1', name: 'Food', revision: 1, scope: 'janus', type: 'accounting', field: 'merchant', operator: 'equals', value: 'Shop', action: 'exclude', action_value: '', priority: 100, status: 'active' }
const nav = label => within(screen.getByRole('navigation', { name: 'Finance navigation' })).getByRole('link', { name: label })
const accountLink = () => screen.getByRole('link', { name: 'Account' })
async function goHome(user) {
  const back = screen.queryByRole('button', { name: 'Return to Nyx home' })
  if (back) await user.click(back)
  else if (!screen.queryByRole('navigation', { name: 'Your workspaces' })) await user.click(screen.getByRole('link', { name: 'Nyx home' }))
  await screen.findByRole('navigation', { name: 'Your workspaces' })
}
async function switchWorkspace(user, name) {
  await goHome(user)
  await user.click(within(screen.getByRole('navigation', { name: 'Your workspaces' })).getByRole('link', { name: new RegExp(name) }))
}
async function openAsk(user) {
  await goHome(user)
  await user.click(screen.getByRole('button', { name: 'Ask Nyx' }))
  await user.click(screen.getByRole('button', { name: 'Finance', exact: true }))
  await screen.findByLabelText('Ask a finance question')
}
async function openAccount(user) {
  await user.click(accountLink())
}
function open(path = '/?ask=finance') { window.history.replaceState({}, '', path); return render(<App />) }
function deferred() { let resolve; const promise = new Promise((done) => { resolve = done }); return { promise, resolve } }
beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  auth.user = { accountId: 'one' }
  listMealsForPeriod.mockResolvedValue({ entries: [], pagination: { truncated: false } })
  habitRequest.mockImplementation(async (path) => path.startsWith('/api/habit-checkins') ? { checkins: [] } : { habits: [], categories: [], groups: [], timezone: 'UTC', stats: {} })
  vi.spyOn(window, 'scrollTo').mockImplementation((_x, y) => { Object.defineProperty(window, 'scrollY', { configurable: true, value: y }) })
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  finance.financeChat.mockResolvedValue({ answer: 'Saved answer', meta: META })
  finance.getSummary.mockResolvedValue({ meta: META, summary: { adjusted_totals: { net: '200.00' }, period: { start: '2026-10', end: '2026-11' }, gaps: [] } })
  finance.getCashflow.mockResolvedValue({ meta: META, cashflow: [{ month: '2026-10', net: '-100.00' }, { month: '2026-11', net: '300.00' }] })
  finance.getSyncStatus.mockResolvedValue({ sync: { snapshot_id: META.snapshot_id } })
  getFinanceConnection.mockResolvedValue({ connection: { connected: false } })
  finance.getCashflowBreakdown.mockResolvedValue({ meta: META, cashflow: [{ month: '2026-10', items: [{ type: 'Expense', category: 'Food', amount_eur: '-100.00' }] }] })
  finance.getTransactions.mockImplementation(async ({ offset }) => ({ meta: META, total: 100, transactions: [{ row: offset, transaction_id: `T-${offset}`, description: 'Payment', derived: {} }] }))
  rulesApi.listFinanceRules.mockResolvedValue({ rules: [RULE], rule_set_version: 1 })
  rulesApi.updateFinanceRule.mockResolvedValue({})
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('uses home for workspace switching and keeps compact local page navigation', async () => {
  const user = userEvent.setup()
  open('/nutrition')
  await screen.findByRole('heading', { name: 'Food diary' })
  expect(screen.queryByRole('navigation', { name: 'Primary navigation' })).not.toBeInTheDocument()
  const header = screen.getByRole('link', { name: 'Nyx home' }).closest('header')
  expect(header).toHaveClass('is-compact', 'is-violet')
  expect(within(header).queryByText('Nutrition', { exact: true })).not.toBeInTheDocument()
  expect(within(header).queryByRole('link', { name: 'Nutrition' })).not.toBeInTheDocument()
  expect(within(header).queryByRole('link', { name: 'Finance' })).not.toBeInTheDocument()
  expect(within(header).queryByRole('link', { name: 'Habits' })).not.toBeInTheDocument()
  expect(within(header).getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/account')
  expect(screen.getByRole('link', { name: 'Nyx home' }).querySelector('[data-nyx-anchor="dock"]')).toBeInTheDocument()
  const tabs = within(screen.getByRole('navigation', { name: 'Nutrition navigation' }))
  expect(tabs.getAllByRole('link').map(link => link.textContent)).toEqual(['Diary', 'Week'])
  expect(tabs.getByRole('link', { name: 'Diary' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('navigation', { name: 'Nutrition navigation' }).closest('.workspace-header-main')).not.toBeNull()
  await user.click(tabs.getByRole('link', { name: 'Week' }))
  await waitFor(() => expect(within(screen.getByRole('navigation', { name: 'Nutrition navigation' })).getByRole('link', { name: 'Week' })).toHaveAttribute('aria-current', 'page'))
  expect(screen.queryByRole('link', { name: /Describe a meal to Nyx/ })).not.toBeInTheDocument()
  await switchWorkspace(user, 'Finance')
  expect(await screen.findByRole('navigation', { name: 'Finance navigation' })).toBeVisible()
  expect((await screen.findByRole('button', { name: 'Refresh data' })).closest('.finance-workspace-actions')).not.toBeNull()
  expect(accountLink()).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Finance navigation' }).closest('header')).toHaveClass('is-green')
  expect(screen.queryByRole('link', { name: 'Ask', exact: true })).not.toBeInTheDocument()
  await switchWorkspace(user, 'Habits')
  const habits = await screen.findByRole('navigation', { name: 'Habits navigation' })
  expect(habits.closest('header')).toHaveClass('is-blue')
  expect(within(habits).getAllByRole('link').map(link => link.textContent)).toEqual(['Today', 'Manage', 'Calendar'])
  expect(within(habits).getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
  expect(accountLink()).toBeVisible()
  expect(screen.getByRole('link', { name: 'Nyx home' }).querySelector('[data-nyx-anchor="dock"]')).toBeInTheDocument()
  await goHome(user)
  expect(accountLink()).toHaveAttribute('href', '/account')
})

it.each(['/finance/ask', '/ask'])('redirects retired finance chat URL %s to the home conversation', async path => {
  open(path)
  await screen.findByLabelText('Ask a finance question')
  expect(window.location.pathname + window.location.search).toBe('/?ask=finance')
  expect(accountLink()).toBeVisible()
  expect(document.querySelectorAll('[data-nyx-anchor]')).toHaveLength(1)
  expect(screen.queryByRole('navigation', { name: 'Finance navigation' })).not.toBeInTheDocument()
})

it('redirects the old recommendations URL to home food chat', async () => {
  open('/recommendations')
  expect(await screen.findByLabelText('Message Nyx about food')).toBeVisible()
  expect(window.location.pathname + window.location.search).toBe('/?ask=food')
})

it.each(['/finance/guide', '/instructions'])('redirects retired finance guide URL %s to Overview', async path => {
  open(path)
  await screen.findByRole('heading', { name: 'Cash flow' })
  expect(window.location.pathname).toBe('/finance')
  expect(screen.queryByRole('link', { name: 'Guide' })).not.toBeInTheDocument()
})

it('keeps three essential Finance tabs and opens Sheets through Settings', async () => {
  const user = userEvent.setup()
  open('/finance')
  const financeLinks = within(screen.getByRole('navigation', { name: 'Finance navigation' })).getAllByRole('link')
  expect(financeLinks.map(link => link.textContent)).toEqual(['Overview', 'Ledger', 'Rules'])
  expect(accountLink()).toHaveAttribute('href', '/account')
  await openAccount(user)
  await user.click(await screen.findByRole('link', { name: 'Google Sheets' }))
  expect(await screen.findByRole('heading', { name: 'Google Sheets' })).toBeVisible()
  expect(screen.queryByRole('navigation', { name: 'Finance navigation' })).not.toBeInTheDocument()
  await waitFor(() => expect(getFinanceConnection).toHaveBeenCalledOnce())
  await user.click(accountLink())
  await screen.findByText('Account settings')
  await switchWorkspace(user, 'Finance')
  expect(window.location.pathname).toBe('/finance')
})

it('keeps Dashboard data visible through refresh, a view reload, and a failed refresh', async () => {
  const user = userEvent.setup()
  open('/finance')
  const chart = () => screen.getByRole('group', { name: 'Monthly net cash flow waterfall' })
  await screen.findByRole('group', { name: 'Monthly net cash flow waterfall' })
  const syncing = deferred()
  finance.syncNow.mockReturnValueOnce(syncing.promise)
  await user.click(screen.getByRole('button', { name: 'Refresh data' }))
  await screen.findByText('Refreshing from Google Sheets…')
  expect(chart()).toBeVisible()
  const disabledRefresh = screen.getByRole('button', { name: 'Refreshing finance data' })
  await user.click(disabledRefresh)
  expect(finance.syncNow).toHaveBeenCalledOnce()

  const loading = deferred()
  const next = { ...META, snapshot_id: 'snapshot-two' }
  finance.getSummary.mockReturnValueOnce(loading.promise)
  finance.getCashflow.mockResolvedValue({ meta: next, cashflow: [{ month: '2026-11', net: '400.00' }] })
  finance.getSyncStatus.mockResolvedValue({ sync: { snapshot_id: next.snapshot_id } })
  await act(async () => syncing.resolve({ sync: next }))
  await screen.findByText('Updating this view…')
  expect(chart()).toBeVisible()
  await act(async () => loading.resolve({ meta: next, summary: { adjusted_totals: { net: '400.00' }, gaps: [] } }))
  expect(screen.getByRole('heading', { name: /400\.00/ })).toBeVisible()
  expect(screen.queryByText('Updating this view…')).not.toBeInTheDocument()

  finance.syncNow.mockRejectedValueOnce(new ApiError('Workbook unavailable', 502, 'sheets_unavailable'))
  await user.click(screen.getByRole('button', { name: 'Refresh data' }))
  expect(await screen.findByText('Refresh failed. Showing your last import.')).toBeVisible()
  expect(screen.getByRole('heading', { name: /400\.00/ })).toBeVisible()
})

it('refreshes an empty Ledger in place and offers connection setup for a disconnected workbook', async () => {
  const user = userEvent.setup()
  finance.getTransactions.mockRejectedValueOnce(new ApiError('Server sync instructions', 409, 'sync_required'))
  open('/finance/ledger')
  const getData = await screen.findByRole('button', { name: 'Get data' })
  expect(screen.queryByText('Server sync instructions')).not.toBeInTheDocument()
  finance.syncNow.mockResolvedValueOnce({ sync: META })
  await user.click(getData)
  expect(await screen.findByText('T-0')).toBeVisible()
  finance.syncNow.mockRejectedValueOnce(new ApiError('Connect first', 403, 'finance_not_connected'))
  await user.click(screen.getByRole('button', { name: 'Refresh data' }))
  expect(await screen.findByRole('link', { name: 'Connect Google Sheet' })).toHaveAttribute('href', '/finance/sheets')
})

it('retains a conversation and unfinished question across tab changes', async () => {
  const user = userEvent.setup()
  open()
  await user.type(await screen.findByLabelText('Ask a finance question'), 'First question')
  await user.click(screen.getByRole('button', { name: 'Send finance message' }))
  await screen.findByText('Saved answer')
  await user.type(await screen.findByLabelText('Ask a finance question'), 'Draft question')
  await switchWorkspace(user, 'Nutrition')
  await screen.findByRole('heading', { name: 'Food diary' })
  await openAsk(user)
  await screen.findByLabelText('Ask a finance question')
  expect(screen.getByText('First question')).toBeInTheDocument()
  expect(screen.getByText('Saved answer')).toBeInTheDocument()
  expect(screen.getByLabelText('Ask a finance question')).toHaveValue('Draft question')
  await user.click(screen.getByRole('button', { name: 'Send finance message' }))
  await waitFor(() => expect(finance.financeChat).toHaveBeenLastCalledWith('Draft question', [{ role: 'user', content: 'First question' }, { role: 'assistant', content: 'Saved answer' }], expect.any(AbortSignal)))
})

it('finishes an answer while away, without sending a duplicate request', async () => {
  const pending = deferred()
  finance.financeChat.mockReturnValueOnce(pending.promise)
  const user = userEvent.setup()
  open()
  await user.type(await screen.findByLabelText('Ask a finance question'), 'Question')
  await user.click(screen.getByRole('button', { name: 'Send finance message' }))
  await switchWorkspace(user, 'Finance')
  await user.click(nav('Ledger'))
  await act(async () => pending.resolve({ answer: 'Background answer', meta: META }))
  await openAsk(user)
  expect(screen.getByText('Background answer')).toBeInTheDocument()
  expect(finance.financeChat).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Send finance message' })).toBeDisabled()
})

it('retains pending and failed Ask status when returning to the tab', async () => {
  const pending = deferred()
  finance.financeChat.mockReturnValueOnce(pending.promise)
  const user = userEvent.setup()
  open()
  await user.type(await screen.findByLabelText('Ask a finance question'), 'Pending question')
  await user.click(screen.getByRole('button', { name: 'Send finance message' }))
  await openAccount(user)
  await openAsk(user)
  expect(screen.getByText('Checking your ledger…')).toBeInTheDocument()
  expect(screen.getByLabelText('Ask a finance question')).toBeDisabled()
  expect(finance.financeChat).toHaveBeenCalledTimes(1)
  await act(async () => pending.resolve(Promise.reject(new Error('Provider unavailable'))))
  expect(await screen.findByRole('alert')).toHaveTextContent('Provider unavailable')
  await openAccount(user)
  await openAsk(user)
  expect(screen.getByRole('alert')).toHaveTextContent('Provider unavailable')
  expect(screen.getByText('Pending question')).toBeInTheDocument()
})

it('aborts and ignores a cleared conversation’s late answer', async () => {
  const pending = deferred()
  finance.financeChat.mockReturnValueOnce(pending.promise)
  const user = userEvent.setup()
  open()
  await user.type(await screen.findByLabelText('Ask a finance question'), 'Old question')
  await user.click(screen.getByRole('button', { name: 'Send finance message' }))
  const signal = finance.financeChat.mock.calls[0][2]
  await user.click(screen.getByRole('button', { name: 'New conversation' }))
  expect(signal.aborted).toBe(true)
  await act(async () => pending.resolve({ answer: 'Old answer', meta: META }))
  expect(screen.queryByText('Old answer')).not.toBeInTheDocument()
  expect(screen.queryByText('Old question')).not.toBeInTheDocument()
})

it.each(['change account', 'sign out'])('clears state and pending requests on %s', async (action) => {
  const pending = deferred()
  finance.financeChat.mockReturnValueOnce(pending.promise)
  const user = userEvent.setup()
  const view = open()
  await user.type(await screen.findByLabelText('Ask a finance question'), 'Private question')
  await user.click(screen.getByRole('button', { name: 'Send finance message' }))
  const signal = finance.financeChat.mock.calls[0][2]
  auth.user = action === 'sign out' ? null : { accountId: 'two' }
  view.rerender(<App />)
  expect(signal.aborted).toBe(true)
  if (!auth.user) { auth.user = { accountId: 'one' }; view.rerender(<App />) }
  await act(async () => pending.resolve({ answer: 'Private answer', meta: META }))
  expect(screen.queryByText('Private question')).not.toBeInTheDocument()
  expect(screen.queryByText('Private answer')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Ask a finance question')).toHaveValue('')
})

it('preserves Ledger filters, sorting and page while fetching current results on return', async () => {
  const user = userEvent.setup()
  open('/finance/ledger')
  await screen.findByText('T-0')
  await user.type(screen.getByLabelText('Merchant'), 'Shop')
  await user.selectOptions(screen.getByLabelText('Sort'), 'amount_eur:asc')
  await user.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByText('T-50')
  await openAsk(user)
  const count = finance.getTransactions.mock.calls.length
  await switchWorkspace(user, 'Finance')
  await user.click(nav('Ledger'))
  await screen.findByText('T-50')
  expect(screen.getByLabelText('Merchant')).toHaveValue('Shop')
  expect(screen.getByLabelText('Sort')).toHaveValue('amount_eur:asc')
  expect(finance.getTransactions.mock.calls.length).toBeGreaterThan(count)
  expect(finance.getTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ merchant: 'Shop', sort: 'amount_eur', order: 'asc', offset: 50 }), expect.any(AbortSignal))
})

it('restores the Dashboard period and category drilldown after navigation', async () => {
  const user = userEvent.setup()
  open('/finance')
  await screen.findByRole('group', { name: 'Monthly net cash flow waterfall' })
  await user.selectOptions(screen.getByLabelText('Period'), 'custom')
  await screen.findByRole('group', { name: 'Monthly net cash flow waterfall' })
  await user.click(screen.getByRole('button', { name: /^Oct 2026:/ }))
  await screen.findByRole('group', { name: 'Oct 2026 category cash flow waterfall' })
  const chart = screen.getByRole('region', { name: /Cash flow waterfall/ })
  chart.scrollLeft = 100
  fireEvent.scroll(chart)
  await openAsk(user)
  await switchWorkspace(user, 'Finance')
  await user.click(nav('Overview'))
  await screen.findByRole('group', { name: 'Oct 2026 category cash flow waterfall' })
  expect(screen.getByLabelText('Period')).toHaveValue('custom')
  expect(screen.getByLabelText('From (YYYY-MM)')).toHaveValue('2026-10')
  expect(finance.getCashflowBreakdown).toHaveBeenCalledTimes(2)
  await waitFor(() => expect(screen.getByRole('region', { name: /Cash flow waterfall/ }).scrollLeft).toBe(100))
})

it('requires a fresh CSV preview after rules change while away', async () => {
  const preview = { changes: [], held: [], conflicts: [], rule_set_version: 1, would_be_version: 2 }
  rulesApi.previewRulesImport.mockResolvedValueOnce(preview).mockResolvedValueOnce({ ...preview, rule_set_version: 2, would_be_version: 3 })
  const user = userEvent.setup()
  open('/finance/rules')
  await screen.findByText('A1')
  await user.upload(screen.getByLabelText('Import rules CSV file'), new File(['rule_id,scope\nA1,janus'], 'rules.csv', { type: 'text/csv' }))
  await screen.findByRole('button', { name: 'Commit import' })
  await openAsk(user)
  rulesApi.listFinanceRules.mockResolvedValue({ rules: [RULE], rule_set_version: 2 })
  await switchWorkspace(user, 'Finance')
  await user.click(nav('Rules'))
  await screen.findByText(/The rule set has changed since this preview/)
  expect(screen.getByRole('button', { name: 'Commit import' })).toBeDisabled()
  expect(rulesApi.commitRulesImport).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Review saved CSV again' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Commit import' })).toBeEnabled())
})

it('retains rule drafts and their original revision across newer server data', async () => {
  const user = userEvent.setup()
  open('/finance/rules')
  await screen.findByText('A1')
  await user.type(screen.getByLabelText('Search'), 'Food')
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  await user.clear(screen.getByLabelText('Name'))
  await user.type(screen.getByLabelText('Name'), 'My draft')
  // Browser navigation can leave a modal without discarding the edit.
  act(() => { window.history.pushState({}, '', '/?ask=finance'); window.dispatchEvent(new PopStateEvent('popstate')) })
  rulesApi.listFinanceRules.mockResolvedValue({ rules: [{ ...RULE, revision: 2 }], rule_set_version: 2 })
  await switchWorkspace(user, 'Finance')
  await user.click(nav('Rules'))
  expect(screen.getByLabelText('Name')).toHaveValue('My draft')
  await screen.findByText(/revision 2/)
  await user.click(screen.getByRole('button', { name: 'Save rule' }))
  await waitFor(() => expect(rulesApi.updateFinanceRule).toHaveBeenCalledWith('A1', expect.objectContaining({ name: 'My draft', revision: 1 })))
  expect(screen.getByLabelText('Search')).toHaveValue('Food')
})

it('restores the saved page and inner scroll positions', async () => {
  const user = userEvent.setup()
  open('/finance/ledger')
  await screen.findByText('T-0')
  await waitFor(() => expect(screen.getByRole('region', { name: /Ledger transactions/ })).toBeInTheDocument())
  await act(() => new Promise(requestAnimationFrame))
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 250 })
  const table = screen.getByRole('region', { name: /Ledger transactions/ })
  table.scrollLeft = 90
  fireEvent.scroll(table)
  await openAsk(user)
  await waitFor(() => expect(window.scrollY).toBe(0))
  await switchWorkspace(user, 'Finance')
  await user.click(nav('Ledger'))
  await screen.findByText('T-0')
  await waitFor(() => expect(window.scrollY).toBe(250))
  expect(screen.getByRole('region', { name: /Ledger transactions/ }).scrollLeft).toBe(90)
})

