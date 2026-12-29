/**
 * Three-way merge of the saved progress.
 * base   = what both devices last agreed on
 * local  = this device now, remote = the server now
 * Changes made on only one side always win. If both sides changed the same value, this device wins.
 */
type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x)

/** JSON with sorted keys: Postgres jsonb does not keep key order, so plain JSON.stringify would see false changes. */
export function stable(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(stable).join(',')}]`
  if (isObj(x)) return `{${Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${stable(x[k])}`).join(',')}}`
  return JSON.stringify(x) ?? 'null'
}
export const same = (a: unknown, b: unknown) => stable(a) === stable(b)

const itemKey = (x: unknown) => (isObj(x) && typeof x.id === 'string' ? x.id : stable(x))
const time = (x: unknown) => (isObj(x) ? String(x.ts ?? x.createdAt ?? '') : '')

/** Event lists (XP, quizzes, re-study blocks): merged item by item, then put back in time order. */
function mergeList(base: unknown[], local: unknown[], remote: unknown[]): unknown[] {
  const map = (a: unknown[]) => new Map(a.map(x => [itemKey(x), x]))
  const b = map(base), l = map(local), r = map(remote)
  const out: unknown[] = []
  for (const k of new Set([...b.keys(), ...r.keys(), ...l.keys()])) {
    const v = merge3(b.get(k), l.get(k), r.get(k))
    if (v !== undefined) out.push(v)
  }
  return out.map((v, i) => ({ v, i })).sort((x, y) => time(x.v).localeCompare(time(y.v)) || x.i - y.i).map(x => x.v)
}

export function merge3(base: unknown, local: unknown, remote: unknown): unknown {
  if (same(local, remote) || same(remote, base)) return local
  if (same(local, base)) return remote
  if (Array.isArray(local) && Array.isArray(remote)) return mergeList(Array.isArray(base) ? base : [], local, remote)
  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {}
    const out: Obj = {}
    for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      const v = merge3(b[k], local[k], remote[k])
      if (v !== undefined) out[k] = v
    }
    return out
  }
  // One side deleted it, the other changed it: keep the change
  return local === undefined ? remote : local
}
