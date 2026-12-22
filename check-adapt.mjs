// Difficulty inside missions (issue #17): catalog, suggestion, missing data, no server, two skills.
import assert from 'node:assert/strict'
import { SKILLS, createModel } from './games/adapt/skills.js'
import { CATALOG, START, STEPS, levelAt, skillOf, stepOf, steps } from './games/adapt/catalog.js'
import { recommend, missionObservation } from './games/adapt/mission.js'
import { KEY, createAdaptStore } from './games/adapt/store.js'
import { levelCount } from './games/flight.js'
import { SOLUTIONS, PILOT_LEVEL } from './games/story/activities/raft.js'
import { DEFAULT_LEVEL, solution } from './games/story/activities/flight.js'
import { levels } from './games/progress.js'

let count = 0
const test = (name, body) => {
  try { body(); count++ } catch (e) { console.error(`FAIL ${name}`); throw e }
}

test('all six skills map to verified tasks', () => {
  assert.deepEqual(Object.keys(CATALOG).sort(), [...SKILLS].sort())
  assert.equal(levelCount, levels.length)
  const games = Object.values(CATALOG).flatMap(Object.keys)
  assert.equal(new Set(games).size, games.length, 'one main skill per game')
  for (const game of games) {
    const ladder = Array.from({ length: steps(game) }, (_, i) => levelAt(game, i + 1))
    assert.ok(ladder.length === STEPS && STEPS <= createModel().rules.maxLevel, game)
    assert.ok(ladder.every((l, i) => levels.includes(l) && (!i || l > ladder[i - 1])), game)
    ladder.forEach((level, i) => assert.equal(stepOf(game, level), i + 1, game))
  }
  assert.equal(skillOf('colors'), null)
})

test('mission steps have verified solutions and start at the original task', () => {
  for (let step = 1; step <= steps('flight'); step++) assert.ok(solution(levelAt('flight', step)), `flight ${step}`)
  for (let step = 1; step <= steps('raft'); step++) assert.ok(SOLUTIONS[levelAt('raft', step)], `raft ${step}`)
  assert.equal(levelAt('flight', START), DEFAULT_LEVEL)
  assert.equal(levelAt('raft', START), PILOT_LEVEL + 1)
})

const pilot = (game, level, success, extra = {}) => ({ type: 'attempt', batch: 1, edition: 2, game, level, success, hinted: false, ...extra })
const flight = (events, mission, batch = 1) => recommend({ game: 'flight', batch, events, mission })
const raft = (events, mission) => recommend({ game: 'raft', batch: 1, events, mission })

test('missing measurements give the original task', () => {
  for (const r of [recommend({ game: 'flight', batch: 1 }), flight([], []), flight([{ type: 'open', batch: 1, game: 'flight' }], [])])
    assert.deepEqual(r, { step: 2, max: 3, level: 2, measured: false })
  // Other series, older editions, hinted attempts and broken records are not evidence.
  const noise = [pilot('flight', 2, false, { batch: 2 }), pilot('flight', 3, false, { edition: undefined }),
    pilot('flight', 2, false, { hinted: true }), pilot('flight', 3, false, { hinted: true })]
  assert.deepEqual(flight(noise, [null, { batch: 1 }, { batch: 1, after: 0, observation: { junk: true } }]).step, 2)
})

test('two skills of different difficulty move independently', () => {
  const events = [pilot('flight', 1, true), pilot('flight', 2, true), pilot('flight', 4, true),
    pilot('raft', 1, true), pilot('raft', 2, false), pilot('raft', 2, true), pilot('raft', 3, false)]
  assert.deepEqual(flight(events, []), { step: 3, max: 3, level: 4, measured: true })
  assert.deepEqual(raft(events, []), { step: 1, max: 3, level: 1, measured: true })
  // Another context of the same skill counts, an unrelated game does not.
  assert.equal(flight([pilot('marble', 7, true)], []).step, 3)
  assert.equal(flight([pilot('echo', 13, true)], []).step, 2)
})

test('repeated success at the top stays on a step that exists', () => {
  const events = [4, 5, 6, 7, 8, 9].map((level) => pilot('flight', level, true))
  assert.equal(flight(events, []).step, 3)
  assert.equal(flight([...events, pilot('flight', 10, false), pilot('flight', 11, false)], []).step, 2)
})

const run = (game, level, runId, status, attempts, after) => {
  const request = { runId, game, mode: 'story', difficulty: { level } }
  return { batch: 1, after, observation: missionObservation(request, { runId, status, attempts, help: 'none' }) }
}

test('mission results adjust the next suggestion in the order they happened', () => {
  assert.equal(flight([], [run('flight', 4, 'm1', 'solved', 1, 0)]).step, 3)
  const down = [run('flight', 2, 'm2', 'retry', 1, 0)]
  assert.equal(flight([pilot('flight', 3, false)], down).step, 1)
  // The other order gives the same two failures; an earlier harder success is not undone by them.
  assert.equal(flight([pilot('flight', 4, true), pilot('flight', 2, false)], down).step, 3)
  assert.equal(missionObservation({ runId: 'x', game: 'flight', mode: 'story', difficulty: {} }, { runId: 'x', status: 'solved', attempts: 1, help: 'none' }), null)
  assert.equal(missionObservation({ runId: 'x', game: 'flight', mode: 'story', difficulty: { level: 2 } }, { runId: 'x', status: 'unavailable', attempts: 0, help: 'none' }), null)
})

test('no server is needed', () => {
  const fetch = globalThis.fetch
  globalThis.fetch = () => { throw new Error('offline') }
  try { assert.equal(flight([pilot('flight', 4, true)], []).step, 3) } finally { globalThis.fetch = fetch }
})

const memoryStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial))
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) }
}

test('store keeps records, protects unknown data and survives blocked storage', () => {
  const storage = memoryStorage()
  assert.equal(createAdaptStore({ storage }).add({ batch: 1 }), true)
  assert.deepEqual(createAdaptStore({ storage }).records(), [{ batch: 1 }])
  assert.equal(createAdaptStore({ storage }).clear(), true)
  assert.equal(storage.data.size, 0)
  for (const raw of ['{', '{"version":2,"records":[]}']) {
    const bad = memoryStorage({ [KEY]: raw })
    const store = createAdaptStore({ storage: bad })
    assert.equal(store.add({ batch: 1 }), false)
    assert.deepEqual(store.records(), [{ batch: 1 }])
    assert.equal(bad.data.get(KEY), raw)
  }
  const fail = () => { throw new Error('blocked') }
  for (const blocked of [null, { getItem: fail, setItem: fail, removeItem: fail }]) {
    const store = createAdaptStore({ storage: blocked })
    assert.equal(store.add({ batch: 1 }), false)
    assert.deepEqual(store.records(), [{ batch: 1 }])
  }
})

console.log(`check-adapt: ${count} tests passed`)
