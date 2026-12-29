import type { Question, Track, Day } from './types.ts'
import { DSA } from './q-dsa.ts'
import { SD, LLD } from './q-design.ts'
import { NET, AZ } from './q-stack.ts'
import { MS } from './q-ms.ts'
import { AI, BEH } from './q-ai-soft.ts'
import { PAT, AI_NEW } from './q-new.ts'
import { SD2, LLD2, PAT2, DSA2 } from './q-45.ts'
import { PLAN, START_DATE, SUNDAYS, FINAL_DAY, REVIEW_DAYS } from './plan.ts'

export { PLAN, START_DATE, SUNDAYS, FINAL_DAY, REVIEW_DAYS }

export interface Module { id: string; track: Track; name: string; qs: Question[] }

const groups: [Track, Record<string, { name: string; qs: Question[] }>][] = [
  ['dsa', DSA], ['dsa', DSA2], ['sd', SD], ['sd', SD2], ['lld', LLD], ['lld', LLD2], ['pat', PAT], ['pat', PAT2], ['net', NET], ['az', AZ], ['ms', MS], ['ai', AI], ['ai', AI_NEW], ['beh', BEH],
]

export const MODULES: Record<string, Module> = {}
for (const [track, bank] of groups) {
  for (const [id, b] of Object.entries(bank)) {
    const t: Track = id === 'eng-communication' ? 'eng' : id === 'eq-resilience' ? 'eq' : track
    MODULES[id] = { id, track: t, name: b.name, qs: b.qs }
  }
}

export const TRACKS: Record<Track, { label: string; color: string }> = {
  dsa: { label: 'DSA (C#)', color: '#4f7cff' },
  sd: { label: 'System Design', color: '#9b5cff' },
  lld: { label: 'LLD', color: '#c34fd6' },
  pat: { label: 'Principles & Patterns', color: '#a34fb0' },
  net: { label: '.NET', color: '#5b8def' },
  az: { label: 'Azure', color: '#0aa5d8' },
  ms: { label: 'Microservices', color: '#18a08f' },
  own: { label: 'Open block', color: '#b0651d' },
  ai: { label: 'AI / Agents / MCP', color: '#e0812b' },
  beh: { label: 'Behavioral', color: '#d4a017' },
  eng: { label: 'English', color: '#6c9a3b' },
  eq: { label: 'EQ & Resilience', color: '#d9577a' },
  warm: { label: 'Daily warm-up', color: '#3b9a8f' },
  proj: { label: 'Courses & Projects', color: '#8a6d3b' },
  plan: { label: 'Planning', color: '#7a7f8c' },
  review: { label: 'Spaced Review', color: '#2f9e5b' },
  test: { label: 'Tests', color: '#e04848' },
}

/** Modules a quiz key refers to ("mix:dsa" → every DSA module). */
export function modulesFor(m: string): string[] {
  if (m.startsWith('mix:')) {
    const t = m.slice(4) as Track
    return Object.values(MODULES).filter(x => x.track === t).map(x => x.id)
  }
  return [m]
}

export const qid = (module: string, i: number) => `${module}#${i}`
export function getQuestion(id: string): { module: Module; q: Question } {
  const [m, i] = id.split('#')
  const module = MODULES[m]
  return { module, q: module.qs[Number(i)] }
}

export const dayOf = (n: number): Day | undefined => PLAN.find(d => d.day === n)
export const slotKey = (day: number, i: number) => `${day}-${i}`
/** Weeks end on the Sunday test days (5, 12, 19, 26, 33, 40): week 1 = Days 1–5, week 2 = 6–12, … week 7 = 41–45. */
export const weekOf = (day: number) => Math.ceil((day + 2) / 7)
/** Number of days in the plan (45). */
export const LAST_DAY = PLAN.length
/** Number of weekly surprise tests. */
export const TEST_WEEKS = SUNDAYS.length
