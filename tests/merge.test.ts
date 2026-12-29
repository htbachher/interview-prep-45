import test from 'node:test'
import assert from 'node:assert/strict'
import { merge3, same } from '../src/lib/merge.ts'

const xp = (ts: string, amount: number) => ({ ts, day: 1, amount, reason: 'x' })

test('changes on different devices are both kept', () => {
  const base = { slots: { '1-0': { status: 'done' } }, xp: [xp('1', 5)] }
  const mac = { slots: { ...base.slots, '1-1': { status: 'done' } }, xp: [xp('1', 5), xp('3', 50)] }
  const ipad = { slots: { ...base.slots, '1-2': { status: 'failed' } }, xp: [xp('1', 5), xp('2', 10)] }
  assert.deepEqual(merge3(base, mac, ipad), {
    slots: { '1-0': { status: 'done' }, '1-1': { status: 'done' }, '1-2': { status: 'failed' } },
    xp: [xp('1', 5), xp('2', 10), xp('3', 50)],
  })
})
test('an untick or reset is not undone by an unchanged server copy', () => {
  const base = { slots: { a: 1, b: 2 }, xp: [xp('1', 5)] }
  assert.deepEqual(merge3(base, { slots: { a: 1 }, xp: [] }, base), { slots: { a: 1 }, xp: [] })
})
test('a re-study block closed on one device is closed, not duplicated', () => {
  const open = { id: '1-0-1', status: 'open', createdAt: '1' }
  const other = { id: '1-3-1', status: 'open', createdAt: '2' }
  assert.deepEqual(merge3([open], [{ ...open, status: 'done' }], [open, other]), [{ ...open, status: 'done' }, other])
})
test('same value changed on both sides: this device wins', () => {
  assert.deepEqual(merge3({ m: 1 }, { m: 2 }, { m: 3 }), { m: 2 })
})
test('a new device takes everything from the server', () => {
  assert.deepEqual(merge3({ slots: {} }, { slots: {} }, { slots: { a: 1 } }), { slots: { a: 1 } })
})
test('key order from the database does not count as a change', () => {
  assert.ok(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }))
})
