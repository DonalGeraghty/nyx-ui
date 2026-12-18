import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isWorkspaceEnabled, workspaces } from '../config/workspaces'

export default function WorkspaceSettings() {
  const { user, setWorkspaceEnabled } = useAuth()
  const [saving, setSaving] = useState(null)
  const [error, setError] = useState('')

  const toggle = async (id, enabled) => {
    setSaving(id)
    setError('')
    try {
      await setWorkspaceEnabled(id, enabled)
    } catch (requestError) {
      setError(requestError.message || 'Could not save your workspace settings.')
    } finally {
      setSaving(null)
    }
  }

  return <section className="account-section" aria-labelledby="workspace-settings-heading">
    <h2 id="workspace-settings-heading">Workspaces</h2>
    <p className="account-section-copy">Choose what appears in Nyx. Turning a workspace off keeps all its data.</p>
    <div className="workspace-preferences" aria-busy={Boolean(saving)}>
      {workspaces.map(({ id, label, icon: Icon, tone }) => <label className="workspace-preference" key={id}>
        <span className={`workspace-preference-icon is-${tone}`}><Icon size={20} aria-hidden="true" /></span>
        <span>{label}</span>
        <input type="checkbox" role="switch" aria-label={label} checked={isWorkspaceEnabled(user, id)}
          disabled={Boolean(saving)} onChange={event => toggle(id, event.target.checked)} />
      </label>)}
    </div>
    {saving && <p className="account-key-message" role="status">Saving…</p>}
    {error && <p className="account-key-message account-key-error" role="alert">{error}</p>}
    {user?.isDemo && <p className="account-section-copy">Demo choices last until you reload.</p>}
  </section>
}
