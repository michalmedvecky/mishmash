import assert from 'node:assert/strict'
import { initialState, reduce, ornament } from './games/story/state.js'

const run = (s, ...evs) => evs.reduce(reduce, s)
const ready = route => run(initialState(), { type: 'accept' }, { type: 'chooseRoute', route })

for (const [route, orn] of [['flight', 'windsock'], ['raft', 'mooring']]) {
  let s = run(ready(route), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1' })
  assert.equal(s.phase, 'lens'); assert.equal(s.lens, 1); assert.equal(s.lastApplied, 'r1'); assert.equal(s.assisted, false)
  s = run(s, { type: 'insertLens' })
  assert.equal(s.phase, 'home'); assert.equal(s.lens, 0); assert.equal(ornament(s), orn)
  assert.equal(run(s, { type: 'insertLens' }), s) // čočka se spotřebuje jednou
}

// dvojí odeslání: druhá čočka nevznikne, stav je stejný objekt
let s = run(ready('flight'), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1' })
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
assert.equal(reduce(s, { type: 'startRun', runId: 'r1' }), s)
const home = run(s, { type: 'insertLens' })
assert.equal(reduce(home, { type: 'complete', runId: 'r1' }).lens, 0)

// staré ID
s = run(ready('flight'), { type: 'startRun', runId: 'r1' }, { type: 'startRun', runId: 'r2' })
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
assert.equal(reduce(s, { type: 'complete', runId: 'nic' }), s)
assert.equal(reduce(ready('flight'), { type: 'complete', runId: 'r1' }).lens, 0) // bez aktivního běhu

// zrušení, přerušení a nový pokus
s = run(ready('flight'), { type: 'startRun', runId: 'r1' }, { type: 'cancel', runId: 'r1' })
assert.equal(s.activeRun, null); assert.equal(s.lens, 0)
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
s = run(s, { type: 'startRun', runId: 'r2' }, { type: 'interrupt' })
assert.equal(s.activeRun, null)
assert.equal(run(s, { type: 'startRun', runId: 'r3' }, { type: 'complete', runId: 'r3' }).lens, 1)
assert.equal(reduce(run(ready('flight'), { type: 'startRun', runId: 'a' }), { type: 'cancel', runId: 'b' }).activeRun, 'a')

// změna volby po chybě: starý běh je neplatný, ornament plyne z nové trasy
s = run(ready('flight'), { type: 'startRun', runId: 'r1' }, { type: 'switchRoute' })
assert.equal(s.phase, 'signal'); assert.equal(s.route, null); assert.equal(s.activeRun, null)
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s) // pozdní complete staré aktivity
assert.equal(s.lens, 0)
// návrat bez aktivního běhu
const back = run(ready('raft'), { type: 'switchRoute' })
assert.equal(back.phase, 'signal'); assert.equal(back.route, null)
assert.equal(reduce(back, { type: 'switchRoute' }), back)
assert.equal(reduce(initialState(), { type: 'switchRoute' }).phase, 'sleeping')
s = run(back, { type: 'chooseRoute', route: 'raft' })
assert.equal(s.route, 'raft')
s = run(s, { type: 'startRun', runId: 'r2' }, { type: 'complete', runId: 'r2' }, { type: 'insertLens' })
assert.equal(ornament(s), 'mooring')
assert.equal(reduce(ready('flight'), { type: 'chooseRoute', route: 'raft' }).route, 'flight') // změna jen přes switchRoute

// asistované dokončení
s = run(ready('raft'), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1', assisted: true })
assert.equal(s.assisted, true); assert.equal(s.lens, 1)

// neplatné události, čistota a revize
const i = initialState(), frozen = Object.freeze({ ...i })
assert.equal(reduce(frozen, { type: 'insertLens' }), frozen)
assert.equal(reduce(frozen, { type: 'chooseRoute', route: 'flight' }), frozen)
assert.equal(reduce(frozen, { type: 'startRun', runId: 'x' }), frozen)
assert.equal(reduce(frozen, { type: 'bogus' }), frozen)
assert.equal(reduce(frozen, null), frozen)
assert.equal(reduce(ready('flight'), { type: 'chooseRoute', route: 'air' }).route, 'flight')
assert.equal(run(i, { type: 'accept' }).revision, 1)
assert.equal(i.revision, 0)
// regresní testy k review PR #24
// pozdní complete staré aktivity po přepnutí a nové volbě stejné trasy nesmí přidat čočku
s = run(ready('flight'), { type: 'startRun', runId: 'r1' }, { type: 'switchRoute' }, { type: 'chooseRoute', route: 'flight' })
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
assert.equal(s.lens, 0)
// po přepnutí a odeslání nové aktivity projde jen nové ID
s = run(s, { type: 'startRun', runId: 'r2' })
assert.equal(reduce(s, { type: 'complete', runId: 'r1' }), s)
assert.equal(reduce(s, { type: 'complete', runId: 'r2' }).lens, 1)
// cancel a interrupt nechávají fázi route a trasu
for (const ev of [{ type: 'cancel', runId: 'r1' }, { type: 'interrupt' }]) {
  const t = run(ready('raft'), { type: 'startRun', runId: 'r1' }, ev)
  assert.equal(t.phase, 'route'); assert.equal(t.route, 'raft'); assert.equal(t.activeRun, null)
}
// switchRoute mimo route nic nemění (signal, lens, home)
const inLens = run(ready('raft'), { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1' })
assert.equal(reduce(inLens, { type: 'switchRoute' }), inLens)
const inHome = run(inLens, { type: 'insertLens' })
assert.equal(reduce(inHome, { type: 'switchRoute' }), inHome)
// ornament jen v home; staré názvy tras jsou neplatné
assert.equal(ornament(inLens), null)
assert.equal(ornament(ready('flight')), null)
assert.equal(run(initialState(), { type: 'accept' }, { type: 'chooseRoute', route: 'air' }).phase, 'signal')
// přepnutí trasy v průběhu aktivity a dokončení přes druhou větev
s = run(ready('flight'), { type: 'startRun', runId: 'r1' }, { type: 'switchRoute' }, { type: 'chooseRoute', route: 'raft' },
  { type: 'startRun', runId: 'r2' }, { type: 'complete', runId: 'r2' }, { type: 'insertLens' })
assert.equal(ornament(s), 'mooring'); assert.equal(s.lens, 0)
console.log('story state: OK')
