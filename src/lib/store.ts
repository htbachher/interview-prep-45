import { useSyncExternalStore } from 'react'

export interface SlotState { status: 'done' | 'failed'; attempts: number; passedAt?: string; text?: string; late?: boolean }
export interface Stretch { id: string; slotKey: string; day: number; status: 'open' | 'done'; createdAt: string }
export interface QuizRecord { ts: string; day: number; key: string; qids: string[]; correct: boolean[]; passed: boolean }
export interface TestItem { qid: string; chosen: number; correct: boolean }
export interface TestResult { ts: string; items: TestItem[]; score: number }
export interface XpEvent { ts: string; day: number; amount: number; reason: string }
export interface HabitDay { water: number; [habit: string]: number | boolean }
export interface JournalDay { focus?: number; mood?: number; wins?: string; anger?: string; tomorrow?: string; wentWell?: string; didnt?: string; improve?: string }
/** The topic the user chose for a block. m = question bank (none → written summary), goals = what to cover. */
export interface TopicChoice { title: string; m?: string; goals?: string[]; prompt?: string }
export interface RecoveryState { status: 'done' | 'failed'; attempts: number }

export interface State {
  version: 2
  slots: Record<string, SlotState>
  stretches: Stretch[]
  quizzes: QuizRecord[]
  tests: Record<string, TestResult> // key: "w1".."w6", "final"
  xp: XpEvent[]
  habits: Record<number, HabitDay>
  journal: Record<number, JournalDay>
  focusDone: number
  badges: Record<string, string> // id → unlocked at
  /** next-day recovery blocks, keyed by the day they appear on */
  recovery: Record<number, RecoveryState>
  /** own topics, keyed by slot */
  topics: Record<string, TopicChoice>
}

// Own key and version, so progress from the older 50-day plan is never mixed in.
const KEY = 'interviewprep45.v2'
export const empty = (): State => ({ version: 2, slots: {}, stretches: [], quizzes: [], tests: {}, xp: [], habits: {}, journal: {}, focusDone: 0, badges: {}, recovery: {}, topics: {} })

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty()
  } catch { return empty() }
}

let state = load()
const listeners = new Set<() => void>()

export function getState() { return state }
export function setState(fn: (s: State) => State) {
  state = fn(state)
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach(l => l())
}
/** Used by sync to swap in merged progress. */
export const replaceState = (next: State) => setState(() => next)
export function subscribe(cb: () => void) { listeners.add(cb); return () => { listeners.delete(cb) } }
export function useStore(): State {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => state)
}

export function exportJson(): string { return JSON.stringify(state, null, 2) }
export function importJson(text: string) {
  const parsed = JSON.parse(text)
  if (parsed?.version !== 2) throw new Error('This is not a backup of the 45-day plan')
  setState(() => ({ ...empty(), ...parsed }))
}
export function resetAll() { setState(() => empty()) }

export const now = () => new Date().toISOString()
