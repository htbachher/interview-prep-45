import { useSyncExternalStore } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './sync-config.ts'
import { empty, getState, replaceState, subscribe, type State } from './store.ts'
import { merge3, same } from './merge.ts'

/**
 * Local-first sync. The browser copy is always used and works offline.
 * The server holds one row per user with a revision number; a write only succeeds if nobody wrote in between,
 * otherwise we fetch, merge and try again.
 */
export type SyncStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error'
interface Info { status: SyncStatus; email?: string; message?: string }
/** What this browser and the server last agreed on. */
interface Base { userId: string; rev: number; data: State }

const TABLE = 'prep_state'
const BASE_KEY = 'interviewprep45.sync-base'
export const syncConfigured = !!(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY)

let client: SupabaseClient | null = null
let userId: string | null = null
let info: Info = { status: syncConfigured ? 'signed-out' : 'off' }
const listeners = new Set<() => void>()
const setInfo = (patch: Partial<Info>) => { info = { ...info, ...patch }; listeners.forEach(l => l()) }
export const useSync = () => useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => info)

function readBase(): Base | null {
  try {
    const b = JSON.parse(localStorage.getItem(BASE_KEY) ?? 'null') as Base | null
    return b && b.userId === userId ? b : null
  } catch { return null }
}
const writeBase = (b: Base) => localStorage.setItem(BASE_KEY, JSON.stringify(b))

let running = false
let again = false
let timer: ReturnType<typeof setTimeout> | undefined
const schedule = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => void syncNow(), ms) }

export async function syncNow(): Promise<void> {
  if (!client || !userId) return
  if (running) { again = true; return }
  running = true
  setInfo({ status: 'syncing', message: undefined })
  try {
    let settled = false
    for (let i = 0; i < 5 && !settled; i++) settled = await attempt(client, userId)
    if (!settled) again = true
    if (userId) setInfo({ status: 'synced' })
  } catch (e) {
    if (userId) setInfo(navigator.onLine ? { status: 'error', message: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e) } : { status: 'offline' })
  } finally {
    running = false
    if (again) { again = false; schedule(1500) }
  }
}

/** One fetch → merge → write round. Returns false if another device wrote in between. */
async function attempt(db: SupabaseClient, uid: string): Promise<boolean> {
  const { data: row, error } = await db.from(TABLE).select('rev, data').eq('user_id', uid).maybeSingle()
  if (error) throw error
  if (row) {
    const remote = { ...empty(), ...(row.data as Partial<State>) }
    const merged = merge3(readBase()?.data ?? empty(), getState(), remote) as State
    if (!same(merged, getState())) replaceState(merged)
    writeBase({ userId: uid, rev: row.rev, data: remote })
    if (same(merged, remote)) return true
  }
  const payload = getState()
  const rev = (row?.rev ?? 0) + 1
  const write = row
    ? await db.from(TABLE).update({ data: payload, rev }).eq('user_id', uid).eq('rev', row.rev).select('rev')
    : await db.from(TABLE).insert({ user_id: uid, data: payload, rev }).select('rev')
  if (write.error) {
    if (write.error.code === '23505') return false // the other device created the row first
    throw write.error
  }
  if (!write.data?.length) return false
  writeBase({ userId: uid, rev, data: payload })
  return true
}

export async function signIn(email: string, password: string): Promise<string | null> {
  if (!client) return 'Sync is still loading. Try again in a moment.'
  const { error } = await client.auth.signInWithPassword({ email, password })
  return error?.message ?? null
}
export async function signOut() {
  await syncNow()
  await client?.auth.signOut({ scope: 'local' })
}

export async function startSync() {
  if (!syncConfigured || client) return
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  client.auth.onAuthStateChange((_event, session) => {
    const next = session?.user.id ?? null
    if (next === userId) return
    userId = next
    setInfo(next ? { email: session?.user.email } : { status: 'signed-out', email: undefined, message: undefined })
    if (next) schedule(0) // not inside the callback: supabase-js holds its auth lock here
  })
  subscribe(() => { if (userId) schedule(1500) })
  window.addEventListener('online', () => schedule(0))
  window.addEventListener('focus', () => schedule(0))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void syncNow() // push before the iPad suspends the tab
    else schedule(0)
  })
  setInterval(() => { if (document.visibilityState === 'visible') schedule(0) }, 60_000)
}
