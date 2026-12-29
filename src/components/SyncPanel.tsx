import { useState } from 'react'
import { signIn, signOut, syncNow, useSync, type SyncStatus } from '../lib/sync.ts'

const LABEL: Record<SyncStatus, string> = {
  off: 'This device only', 'signed-out': 'Sign in to sync', syncing: 'Syncing…', synced: 'Synced', offline: 'Offline', error: 'Sync problem',
}

export function SyncBadge({ onOpen }: { onOpen: () => void }) {
  const { status } = useSync()
  return <button className={`syncbadge ${status}`} onClick={onOpen}>{LABEL[status]}</button>
}

export function SyncPanel() {
  const { status, email, message } = useSync()
  const [mail, setMail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (status === 'off') return <p className="panel">Sync is not set up yet, so progress stays on this device. Follow <b>docs/SYNC-SETUP.md</b> to turn it on.</p>
  if (status === 'signed-out') return (
    <form className="panel syncform" onSubmit={async e => {
      e.preventDefault(); setBusy(true)
      const problem = await signIn(mail.trim(), pw)
      setErr(problem); setBusy(false); if (!problem) setPw('')
    }}>
      <b>Sign in to sync your MacBook and iPad</b>
      <label>Email <input type="email" autoComplete="username" required value={mail} onChange={e => setMail(e.target.value)} /></label>
      <label>Password <input type="password" autoComplete="current-password" required value={pw} onChange={e => setPw(e.target.value)} /></label>
      {err && <div className="formerr" role="alert">{err}</div>}
      <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
  return (
    <div className="panel">
      <b>{LABEL[status]}</b> <span className="muted small">{email}</span>
      {status === 'offline' && <p className="muted small">Your progress is saved here and will sync when you are back online.</p>}
      {message && <div className="formerr" role="alert">{message}</div>}
      <div className="actions"><button onClick={() => void syncNow()}>Sync now</button><button onClick={() => void signOut()}>Sign out</button></div>
    </div>
  )
}
