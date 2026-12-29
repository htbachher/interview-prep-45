import type { Slot } from './types.ts'

/**
 * Fixed daily routine (6 AM – 10 PM), four deep-work blocks:
 * Block 1 8:00–11:00, Block 2 11:30–1:30, Block 3 2:30–5:30, Block 4 6:30–8:30 (used only as long as the day needs).
 */
export interface LifeBlock { start: string; end: string; title: string; note?: string }

export const LIFE: LifeBlock[] = [
  { start: '06:00', end: '06:10', title: 'Wake up · 2 glasses of water · no phone', note: 'Read your goal sheet once.' },
  { start: '06:10', end: '06:50', title: 'Walk / exercise / yoga', note: 'Alternate: walk + stretching / yoga / strength.' },
  { start: '06:50', end: '07:20', title: 'Pooja + Inner Engineering practice', note: 'Quiet mind before deep work.' },
  { start: '07:20', end: '07:40', title: 'Breakfast', note: 'No bread, no cheese, no added sugar. Water.' },
  { start: '11:00', end: '11:30', title: 'Long break', note: 'Fruit, water, short walk. No phone.' },
  { start: '13:30', end: '14:30', title: 'Lunch + short rest', note: 'Away from screens. Water.' },
  { start: '17:30', end: '18:30', title: 'Evening walk + family time', note: 'Fruit and water. Real rest, not scrolling.' },
  { start: '20:30', end: '21:10', title: 'Dinner + family time', note: 'If a conversation gets heated, use STOP.' },
]
const DINNER_START = '20:30'
const DINNER_END = '21:10'
const BLOCK4_START = '18:30'

/** Reading, journal and lights out. Starts at 9:10 PM, or later when extra re-study runs after dinner. */
export function nightBlocks(start: string): LifeBlock[] {
  const t = Math.max(toMin(start), toMin(DINNER_END))
  return [
    { start: toHHMM(t), end: toHHMM(t + 20), title: 'Read a book (20 min)', note: 'Paper book, not phone.' },
    { start: toHHMM(t + 20), end: toHHMM(t + 30), title: 'Journal: went well / didn’t / one improvement, wins, mood, focus score' },
    { start: toHHMM(t + 30), end: toHHMM(t + 50), title: `Wind down — lights out by ${fmt12(toHHMM(t + 50))}`, note: 'No screens in bed. Wake-up stays at 6 AM.' },
  ]
}

/** Study windows: warm-up window (early slots only), then Blocks 1–4. */
export const WINDOWS: [string, string][] = [['07:40', '08:00'], ['08:00', '11:00'], ['11:30', '13:30'], ['14:30', '17:30'], [BLOCK4_START, '20:30']]
export const BLOCK_NAMES = ['Warm-up', 'Block 1', 'Block 2', 'Block 3', 'Block 4']

export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const toHHMM = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
export function fmt12(t: string) {
  const [hh, m] = t.split(':').map(Number)
  const h = hh % 24
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export interface Placed { index: number; start: string; end: string }

/**
 * Packs slots into the study windows in plan order. The first window takes only the warm-up (early) slot.
 * When the next slot does not fit in what is left of a window, a later slot that does fit is pulled forward.
 * Returns null if the day does not fit.
 */
export function packDay(slots: Slot[]): Placed[] | null {
  const order = slots.map((s, i) => ({ i, min: s.min, early: !!s.early }))
  const out: Placed[] = []
  const [warm, ...blocks] = WINDOWS
  let t = toMin(warm[0])
  for (const r of order.filter(r => r.early)) {
    if (t + r.min > toMin(warm[1])) return null
    out.push({ index: r.i, start: toHHMM(t), end: toHHMM(t + r.min) }); t += r.min
  }
  const rest = order.filter(r => !r.early)
  // First-fit with backtracking: each slot (in plan order: DSA, then design, then the rest) goes to the earliest block with room.
  const cap = blocks.map(([ws, we]) => toMin(we) - toMin(ws))
  const pick: number[] = []
  const place = (k: number): boolean => {
    if (k === rest.length) return true
    for (const b of cap.keys()) {
      if (rest[k].min <= cap[b]) {
        cap[b] -= rest[k].min; pick[k] = b
        if (place(k + 1)) return true
        cap[b] += rest[k].min
      }
    }
    return false
  }
  if (!place(0)) return null
  blocks.forEach(([ws], b) => {
    let t = toMin(ws)
    rest.forEach((r, k) => { if (pick[k] === b) { out.push({ index: r.i, start: toHHMM(t), end: toHHMM(t + r.min) }); t += r.min } })
  })
  return out
}

/** Focus/break split: 50 min focus + 10 min break per hour; 30-min blocks 25 + 5; 20-min warm-up has no break. */
export const focusSplit = (min: number) => (min >= 60 ? [50, 10] : min >= 30 ? [25, 5] : [min, 0])

export const BREAK_IDEAS = [
  'Drink a full glass of water',
  'Stand up, 10 neck & shoulder rolls',
  '20-20-20: look 20 ft away for 20 seconds',
  'Walk to the balcony, 10 slow breaths',
  'Refill your water bottle',
  'Stretch hamstrings and back for 2 minutes',
  'Box breathing: 4-4-4-4, five rounds',
]

/**
 * When today's extra time (re-study after failed quizzes, missed-day recovery) starts.
 * It uses what is left of Block 4 if it fits before dinner, otherwise it runs after dinner.
 */
export function extraStart(slots: Slot[], extraMin: number): string {
  const ends = (packDay(slots) ?? []).map(p => toMin(p.end)).filter(e => e > toMin(BLOCK4_START))
  const from = ends.length ? Math.max(...ends) : toMin(BLOCK4_START)
  return from + extraMin <= toMin(DINNER_START) ? toHHMM(from) : DINNER_END
}
