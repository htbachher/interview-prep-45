import { useState } from 'react'
import { MODULES, PLAN, TRACKS, dayOf, slotKey } from '../data/index.ts'
import type { Slot, Track } from '../data/types.ts'
import { asChoice, isTopicBlock, setTopic } from '../lib/game.ts'
import { useStore } from '../lib/store.ts'

/** Every suggestion in the plan, once each. */
const IDEAS: Slot[] = [...new Map(PLAN.flatMap(d => d.slots).filter(x => isTopicBlock(x) && !x.own).map(x => [x.title + x.tasks.join(), x])).values()]
const problems = (x: Slot) => x.tasks.filter(t => t.startsWith('Solve: ')).map(t => t.slice(7).replace(/ \(LC.*$/, '')).join(', ')
const label = (x: Slot) => (x.track === 'dsa' && problems(x) ? `${x.title.replace('DSA: ', '')} — ${problems(x)}` : x.title)

export function TopicModal({ day, index, onClose }: { day: number; index: number; onClose: () => void }) {
  const s = useStore()
  const raw = dayOf(day)!.slots[index]
  const current = s.topics[slotKey(day, index)]
  const [title, setTitle] = useState(current?.title ?? '')
  const [m, setM] = useState(current?.m ?? '')
  const [goals, setGoals] = useState(current?.goals?.join('\n') ?? '')
  const [prompt, setPrompt] = useState(current?.prompt)
  const used = new Set(Object.values(s.topics).map(t => t.title + (t.goals ?? []).join()))

  // This block's subject comes first in both lists
  const bySubject = (a: Track, b: Track) => Number(b === raw.track) - Number(a === raw.track)
  const tracks = (Object.keys(TRACKS) as Track[]).filter(t => Object.values(MODULES).some(x => x.track === t)).sort(bySubject)
  const ideaTracks = [...new Set(IDEAS.map(x => x.track))].sort(bySubject)

  const pick = (i: string) => {
    if (i === '') return
    const c = asChoice(IDEAS[Number(i)])
    setTitle(c.title); setM(c.m ?? ''); setGoals((c.goals ?? []).join('\n')); setPrompt(c.prompt)
  }
  const save = () => {
    const list = goals.split('\n').map(g => g.trim()).filter(Boolean)
    setTopic(day, index, { title: title.trim(), ...(m ? { m } : {}), ...(list.length ? { goals: list } : {}), ...(prompt && !m ? { prompt } : {}) })
    onClose()
  }
  return (
    <div className="modal"><div className="card">
      <h3>{current ? 'Change topic' : 'Set your topic'} <span className="muted small">{TRACKS[raw.track].label} · {raw.min} min</span></h3>
      <label>What will you study?
        <input type="text" value={title} maxLength={120} placeholder="e.g. Two pointers: 3Sum" onChange={e => { setTitle(e.target.value); setPrompt(undefined) }} />
      </label>
      <label>What will you cover? <span className="muted small">(optional, one per line)</span>
        <textarea rows={4} value={goals} onChange={e => setGoals(e.target.value)} />
      </label>
      <label>Quiz me from
        <select value={m} onChange={e => setM(e.target.value)}>
          <option value="">No quiz — I will write a summary instead</option>
          {tracks.map(t => (
            <optgroup key={t} label={TRACKS[t].label}>
              {Object.values(MODULES).filter(x => x.track === t).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
              <option value={`mix:${t}`}>Mixed: all of {TRACKS[t].label}</option>
            </optgroup>
          ))}
        </select>
      </label>
      <label className="muted">Need an idea? Fill this in from the suggestions
        <select value="" onChange={e => pick(e.target.value)}>
          <option value="">Browse suggestions…</option>
          {ideaTracks.map(t => (
            <optgroup key={t} label={TRACKS[t].label}>
              {IDEAS.map((x, i) => x.track === t && <option key={i} value={i}>{used.has(x.title + x.tasks.join()) ? '✓ ' : ''}{label(x)}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="actions">
        <button className="primary" disabled={title.trim().length < 3} onClick={save}>Save topic</button>
        {current && <button onClick={() => { setTopic(day, index, null); onClose() }}>Clear topic</button>}
        <button onClick={onClose}>Cancel</button>
      </div>
    </div></div>
  )
}
