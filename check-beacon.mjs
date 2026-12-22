import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createBeacon } from './games/story/lighthouse.js'
import { createStore, PREFIX } from './games/story/store.js'
import { ornament } from './games/story/state.js'
import { validateChapter } from './games/story/content.js'

const chapter = JSON.parse(readFileSync(new URL('./games/content/lighthouse.json', import.meta.url), 'utf8'))
assert.ok(validateChapter(chapter).ok)

const pilot = 'mishmash.play.v1'
const treasures = 'mishmash.treasures.v1'
const entries = new Map([[pilot, '{"batch":1,"events":[]}'], [treasures, '{"1":["test"]}']])
let blocked = false
const readable = () => { if (blocked) throw new Error('Storage disabled') }
const storage = {
  get length() { readable(); return entries.size },
  key(i) { readable(); return [...entries.keys()][i] ?? null },
  getItem(key) { readable(); return entries.get(key) ?? null },
  setItem(key, value) { readable(); entries.set(key, value) },
  removeItem(key) { readable(); entries.delete(key) },
}
const otherData = [entries.get(pilot), entries.get(treasures)]
let sequence = 0
const open = (batch, store = createStore({ storage })) =>
  createBeacon({ chapter, batch, store, runId: () => `test-${++sequence}` })
const result = (run, extra = {}) => ({
  version: run.version, runId: run.runId, game: run.game, status: 'solved', attempts: 1, help: 'none', ...extra,
})

for (const [batch, route, decoration] of [[1, 'raft', 'mooring'], [2, 'flight', 'windsock']]) {
  const start = open(batch)
  assert.equal(start.state.phase, 'sleeping')
  start.accept()
  start.chooseRoute(route === 'flight' ? 'raft' : 'flight')
  const original = start.start()
  assert.equal(start.start(), null, 'dvojí spuštění')
  assert.equal(start.receive(result(original, { status: 'retry' })).status, 'retry')
  assert.equal(start.state.lens, 0)
  start.switchRoute()
  assert.equal(start.state.phase, 'signal')
  assert.equal(start.receive(result(original)), null, 'pozdní výsledek po přepnutí')
  start.chooseRoute(route)
  const beforeReload = start.start()
  const afterReload = open(batch)
  assert.equal(afterReload.state.route, route)
  assert.equal(afterReload.interrupted, true)
  assert.equal(afterReload.receive(result(beforeReload)), null, 'výsledek po obnovení')
  const abandoned = afterReload.start()
  assert.notEqual(abandoned.runId, beforeReload.runId)
  afterReload.cancel()
  assert.equal(afterReload.state.activeRun, null)
  assert.equal(afterReload.receive(result(abandoned)), null, 'pozdní výsledek po odchodu')
  const run = afterReload.start()
  assert.equal(run.mode, 'story')
  assert.equal(run.variant, 'lens-1')
  assert.equal(afterReload.receive(result(run, { game: original.game })), null, 'cizí hra')
  assert.equal(afterReload.receive(result(run, { attempts: 0 })), null, 'výsledek bez pokusu')
  assert.equal(afterReload.receive(result(run, { status: 'unavailable', attempts: 0 })).status, 'unavailable')
  assert.equal(afterReload.state.route, route)
  const finalRun = afterReload.start()
  const solved = result(finalRun, { help: route === 'raft' ? 'together' : 'hint' })
  afterReload.receive(solved)
  assert.equal(afterReload.state.lens, 1)
  assert.equal(afterReload.state.lastApplied, finalRun.runId)
  assert.equal(afterReload.state.assisted, route === 'raft')
  const lens = open(batch)
  assert.equal(lens.state.lens, 1)
  assert.equal(lens.receive(solved), null, 'odměna po obnovení')
  lens.insertLens()
  assert.equal(lens.insertLens(), false, 'čočka se zasadí právě jednou')
  const home = open(batch)
  assert.equal(home.state.phase, 'home')
  assert.equal(home.state.lens, 0)
  assert.equal(ornament(home.state), decoration)
}

const first = open(3)
first.accept()
first.chooseRoute('flight')
const oldRun = first.start()
const second = open(3)
second.switchRoute()
second.chooseRoute('raft')
const latestRun = second.start()
first.receive(result(oldRun))
assert.equal(first.status, 'conflict')
assert.equal(JSON.parse(entries.get(PREFIX + 3)).activeRun, latestRun.runId)
first.restore()
assert.equal(first.state.activeRun, latestRun.runId)
assert.equal(first.receive(result(oldRun)), null)

const parent = createStore({ storage })
parent.clearAll()
first.reload()
assert.equal(first.state.phase, 'sleeping')
assert.equal(first.receive(result(oldRun)), null)
assert.ok([...entries.keys()].every(key => !key.startsWith(PREFIX)))
assert.deepEqual([entries.get(pilot), entries.get(treasures)], otherData)

blocked = true
const inMemory = open(1)
inMemory.accept()
inMemory.chooseRoute('raft')
inMemory.receive(result(inMemory.start()))
inMemory.insertLens()
assert.equal(inMemory.state.phase, 'home')
assert.equal(inMemory.status, 'memory')
blocked = false
assert.equal(open(1).state.phase, 'sleeping')

console.log('Maják: obě trasy, změna, odchod, obnovení, odměna, souběh, výmaz a výpadek úložiště OK')
