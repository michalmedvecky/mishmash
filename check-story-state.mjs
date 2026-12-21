import assert from 'node:assert/strict'
import { initialState, reduce, ornament } from './games/story/state.js'

const run = (s, ...evs) => evs.reduce(reduce, s)
const ready = route => run(initialState(), { type: 'accept' }, { type: 'chooseRoute', route })

for (const [route, orn] of [['air', 'windsock'], ['raft', 'tether']]) {
  let s = run(ready(route), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1' })
  assert.equal(s.phase, 'lens'); assert.equal(s.lens, 1); assert.equal(s.lastApplied, 'r1'); assert.equal(s.assisted, false)
  s = run(s, { type: 'insertLens' })
  assert.equal(s.phase, 'home'); assert.equal(s.lens, 0); assert.equal(ornament(s), orn)
  assert.equal(run(s, { type: 'insertLens' }), s) // čočka se spotřebuje jednou
}

// dvojí odeslání: druhá čočka nevznikne, stav je stejný objekt
let s = run(ready('air'), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1' })
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
assert.equal(reduce(s, { type: 'startRun', runId: 'r1' }), s)
const home = run(s, { type: 'insertLens' })
assert.equal(reduce(home, { type: 'complete', runId: 'r1' }).lens, 0)

// staré ID
s = run(ready('air'), { type: 'startRun', runId: 'r1' }, { type: 'startRun', runId: 'r2' })
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
assert.equal(reduce(s, { type: 'complete', runId: 'nic' }), s)
assert.equal(reduce(ready('air'), { type: 'complete', runId: 'r1' }).lens, 0) // bez aktivního běhu

// zrušení, přerušení a nový pokus
s = run(ready('air'), { type: 'startRun', runId: 'r1' }, { type: 'cancel', runId: 'r1' })
assert.equal(s.activeRun, null); assert.equal(s.lens, 0)
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
s = run(s, { type: 'startRun', runId: 'r2' }, { type: 'interrupt' })
assert.equal(s.activeRun, null)
assert.equal(run(s, { type: 'startRun', runId: 'r3' }, { type: 'complete', runId: 'r3' }).lens, 1)
assert.equal(reduce(run(ready('air'), { type: 'startRun', runId: 'a' }), { type: 'cancel', runId: 'b' }).activeRun, 'a')

// změna volby po chybě: starý běh je neplatný, ornament plyne z nové trasy
s = run(ready('air'), { type: 'startRun', runId: 'r1' }, { type: 'chooseRoute', route: 'raft' })
assert.equal(s.route, 'raft'); assert.equal(s.activeRun, null)
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
s = run(s, { type: 'startRun', runId: 'r2' }, { type: 'complete', runId: 'r2' }, { type: 'insertLens' })
assert.equal(ornament(s), 'tether')
assert.equal(reduce(ready('air'), { type: 'chooseRoute', route: 'air' }).revision, ready('air').revision)

// asistované dokončení
s = run(ready('raft'), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1', assisted: true })
assert.equal(s.assisted, true); assert.equal(s.lens, 1)

// neplatné události, čistota a revize
const i = initialState(), frozen = Object.freeze({ ...i })
assert.equal(reduce(frozen, { type: 'insertLens' }), frozen)
assert.equal(reduce(frozen, { type: 'chooseRoute', route: 'air' }), frozen)
assert.equal(reduce(frozen, { type: 'startRun', runId: 'x' }), frozen)
assert.equal(reduce(frozen, { type: 'bogus' }), frozen)
assert.equal(reduce(frozen, null), frozen)
assert.equal(reduce(ready('air'), { type: 'chooseRoute', route: 'bike' }).route, 'air')
assert.equal(run(i, { type: 'accept' }).revision, 1)
assert.equal(i.revision, 0)
console.log('story state: OK')
