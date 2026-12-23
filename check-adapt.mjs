// Difficulty inside missions (issue #17): catalog, suggestion, missing data, no server, two skills.
import assert from 'node:assert/strict'
import { RULES, SKILLS, createModel } from './games/adapt/skills.js'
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

test('the middle step of every game holds enough different tasks to be promoted', () => {
  for (const game of Object.values(CATALOG).flatMap(Object.keys))
    assert.ok(levelAt(game, 3) - levelAt(game, 2) >= RULES.promote, game)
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
  const events = [pilot('flight', 1, true), pilot('flight', 2, true), pilot('flight', 6, true),
    pilot('raft', 1, true), pilot('raft', 2, false), pilot('raft', 2, true), pilot('raft', 3, false)]
  assert.deepEqual(flight(events, []), { step: 3, max: 3, level: 6, measured: true })
  assert.deepEqual(raft(events, []), { step: 1, max: 3, level: 1, measured: true })
  // Another context of the same skill counts, an unrelated game does not.
  assert.equal(flight([pilot('marble', 9, true)], []).step, 3)
  assert.equal(flight([pilot('echo', 13, true)], []).step, 2)
})

test('repeated success at the top stays on a step that exists', () => {
  const events = [6, 7, 8, 9, 10, 11].map((level) => pilot('flight', level, true))
  assert.equal(flight(events, []).step, 3)
  assert.equal(flight([...events, pilot('flight', 12, false), pilot('flight', 13, false)], []).step, 2)
})

const run = (game, level, runId, status, attempts, after) => {
  const request = { runId, game, mode: 'story', difficulty: { level } }
  return { batch: 1, after, observation: missionObservation(request, { runId, status, attempts, help: 'none' }) }
}

test('mission results adjust the next suggestion in the order they happened', () => {
  assert.equal(flight([], [run('flight', 6, 'm1', 'solved', 1, 0)]).step, 3)
  const down = [run('flight', 2, 'm2', 'retry', 1, 0)]
  assert.equal(flight([pilot('flight', 3, false)], down).step, 1)
  // The other order gives the same two failures; an earlier harder success is not undone by them.
  assert.equal(flight([pilot('flight', 6, true), pilot('flight', 2, false)], down).step, 3)
  assert.equal(missionObservation({ runId: 'x', game: 'flight', mode: 'story', difficulty: {} }, { runId: 'x', status: 'solved', attempts: 1, help: 'none' }), null)
  assert.equal(missionObservation({ runId: 'x', game: 'flight', mode: 'story', difficulty: { level: 2 } }, { runId: 'x', status: 'unavailable', attempts: 0, help: 'none' }), null)
})

// Every game of all six areas, played level by level as the pilot unlocks them.
const passage = (game) => {
  const [second, third] = [levelAt(game, 2), levelAt(game, 3)]
  const events = []
  const step = () => recommend({ game, batch: 1, events }).step
  const play = (level, success, extra) => { events.push(pilot(game, level, success, extra)); return step() }
  return { second, third, events, step, play, range: (from, n) => Array.from({ length: n }, (_, i) => from + i) }
}

for (const [skill, ladders] of Object.entries(CATALOG)) for (const game of Object.keys(ladders)) {
  test(`${skill}/${game}: up by four tasks of the middle step`, () => {
    const p = passage(game)
    for (let level = 1; level < p.second; level++) assert.equal(p.play(level, true), START)
    const four = p.range(p.second, RULES.promote)
    assert.deepEqual(four.map((level) => p.play(level, true)), [2, 2, 2, 3])
    assert.ok(four.every((level) => level < p.third), 'no jump to a harder step')
  })

  test(`${skill}/${game}: down, and back from step 1`, () => {
    const p = passage(game)
    for (let level = 1; level < p.second; level++) p.play(level, true)
    assert.equal(p.play(p.second, false), 2)
    assert.equal(p.play(p.second + 1, false), 1)
    // Easier tasks are already used up, so the way back is the next unlocked task, solved alone.
    assert.equal(p.play(p.second, true), 1, 'repeating a failed task')
    for (let level = 1; level < p.second; level++) assert.equal(p.play(level, true), 1, 'repeating an easy task')
    assert.equal(p.play(p.second + 2, true, { hinted: true }), 1, 'hint')
    assert.equal(p.play(p.second + 3, true), 2)
  })

  test(`${skill}/${game}: hints and repeats are not evidence`, () => {
    const hinted = passage(game)
    for (const level of hinted.range(hinted.second, hinted.third - hinted.second)) assert.equal(hinted.play(level, true, { hinted: true }), 2)
    for (const level of hinted.range(hinted.second, 2)) assert.equal(hinted.play(level, false), 2)
    const repeated = passage(game)
    for (let i = 0; i < 2 * RULES.window; i++) assert.equal(repeated.play(repeated.second, true), 2)
    for (let i = 0; i < 3; i++) assert.equal(repeated.play(repeated.second, false), 2)
  })

  test(`${skill}/${game}: recovery from step 1 on easy tasks not yet played`, () => {
    // Possible when the failures came from another context or a mission before these tasks were played.
    const p = passage(game)
    p.play(p.second, false)
    assert.equal(p.play(p.second + 1, false), 1)
    const easy = p.range(1, p.second - 1)
    const got = easy.map((level) => p.play(level, true))
    assert.deepEqual(got, easy.map((_, i) => (i + 1 >= RULES.promote ? 2 : 1)))
  })
}

test('no server is needed', () => {
  const fetch = globalThis.fetch
  globalThis.fetch = () => { throw new Error('offline') }
  try { assert.equal(flight([pilot('flight', 6, true)], []).step, 3) } finally { globalThis.fetch = fetch }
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
