import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { reduce, initialState, CAPACITY } from './games/story/expedition-state.js'
import { isValidState } from './games/story/expedition-store.js'
import { createExpedition } from './games/story/expedition.js'

const chapter = JSON.parse(readFileSync(new URL('./games/content/expedition.json', import.meta.url)))

// --- reducer unit tests ---

function s(overrides = {}) { return { ...initialState(), ...overrides } }
function ev(type, rest = {}) { return { type, ...rest } }

// initialState
{
  const st = initialState()
  assert.equal(st.phase, 'packing')
  assert.deepEqual(st.cargo, [])
  assert.equal(st.route, null)
  assert.equal(st.leg, 0)
  assert.equal(st.activeRun, null)
  assert.equal(st.lastApplied, null)
  assert.deepEqual(st.rewards, [])
  assert.equal(st.assisted, false)
  assert.equal(st.revision, 0)
}

// loadItem – basic
{
  let st = initialState()
  st = reduce(st, ev('loadItem', { item: 'lamp' }))
  assert.deepEqual(st.cargo, ['lamp'])
  assert.equal(st.revision, 1)
  // second item
  st = reduce(st, ev('loadItem', { item: 'cell' }))
  assert.deepEqual(st.cargo, ['lamp', 'cell'])
  // duplicate ignored
  const before = st
  st = reduce(st, ev('loadItem', { item: 'lamp' }))
  assert.equal(st, before)
  // capacity full – ignored
  st = reduce(st, ev('loadItem', { item: 'sail' }))
  assert.deepEqual(st.cargo, ['lamp', 'cell'])
}

// loadItem – wrong phase ignored
{
  const st = s({ phase: 'sailing', cargo: [], route: 'fog', leg: 0 })
  assert.equal(reduce(st, ev('loadItem', { item: 'lamp' })), st)
}

// unloadItem
{
  let st = s({ cargo: ['lamp', 'cell'] })
  st = reduce(st, ev('unloadItem', { item: 'lamp' }))
  assert.deepEqual(st.cargo, ['cell'])
  // missing item ignored
  const before = st
  assert.equal(reduce(st, ev('unloadItem', { item: 'sail' })), before)
}

// depart – valid
{
  let st = s({ cargo: ['lamp', 'cell'] })
  st = reduce(st, ev('depart', { route: 'fog' }))
  assert.equal(st.phase, 'sailing')
  assert.equal(st.route, 'fog')
  assert.equal(st.leg, 0)
}

// depart – already sailing ignored
{
  const st = s({ phase: 'sailing', route: 'fog', leg: 0 })
  assert.equal(reduce(st, ev('depart', { route: 'detour' })), st)
}

// startRun
{
  let st = s({ phase: 'sailing', route: 'fog', leg: 0 })
  st = reduce(st, ev('startRun', { runId: 'r1' }))
  assert.equal(st.activeRun, 'r1')
  // duplicate runId ignored
  const before = st
  assert.equal(reduce(st, ev('startRun', { runId: 'r1' })), before)
  // lastApplied runId also blocked
  const st2 = s({ phase: 'sailing', route: 'fog', leg: 0, lastApplied: 'r-prev' })
  assert.equal(reduce(st2, ev('startRun', { runId: 'r-prev' })), st2)
}

// startRun – wrong phase ignored
{
  const st = s({ phase: 'packing' })
  assert.equal(reduce(st, ev('startRun', { runId: 'r1' })), st)
}

// cancel
{
  let st = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: 'r1' })
  st = reduce(st, ev('cancel', { runId: 'r1' }))
  assert.equal(st.activeRun, null)
  // wrong runId ignored
  const st2 = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: 'r2' })
  assert.equal(reduce(st2, ev('cancel', { runId: 'r-other' })), st2)
  // no active run ignored
  const st3 = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: null })
  assert.equal(reduce(st3, ev('cancel', { runId: 'r1' })), st3)
}

// interrupt
{
  let st = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: 'r1' })
  st = reduce(st, ev('interrupt'))
  assert.equal(st.activeRun, null)
  // no active run ignored
  const st2 = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: null })
  assert.equal(reduce(st2, ev('interrupt')), st2)
}

// nextLeg
{
  let st = s({ phase: 'sailing', route: 'detour', leg: 0, activeRun: 'r1' })
  st = reduce(st, ev('nextLeg', { runId: 'r1', assisted: false }))
  assert.equal(st.leg, 1)
  assert.equal(st.activeRun, null)
  assert.equal(st.lastApplied, 'r1')
  assert.equal(st.phase, 'sailing')
  // wrong runId ignored
  const st2 = s({ phase: 'sailing', route: 'detour', leg: 0, activeRun: 'r2' })
  assert.equal(reduce(st2, ev('nextLeg', { runId: 'r-other' })), st2)
}

// finishRoute – adds reward, returns to packing
{
  let st = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: 'r1' })
  st = reduce(st, ev('finishRoute', { runId: 'r1', assisted: false, rewardId: 'rubbing' }))
  assert.equal(st.phase, 'packing')
  assert.equal(st.route, null)
  assert.equal(st.leg, 0)
  assert.equal(st.activeRun, null)
  assert.equal(st.lastApplied, 'r1')
  assert.deepEqual(st.rewards, ['rubbing'])
  // duplicate rewardId not added again
  const st2 = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: 'r2', rewards: ['rubbing'] })
  const st3 = reduce(st2, ev('finishRoute', { runId: 'r2', assisted: false, rewardId: 'rubbing' }))
  assert.deepEqual(st3.rewards, ['rubbing'])
}

// returnHome
{
  let st = s({ phase: 'sailing', route: 'fog', leg: 0, activeRun: 'r1', rewards: ['rubbing'] })
  st = reduce(st, ev('returnHome'))
  assert.equal(st.phase, 'packing')
  assert.equal(st.route, null)
  assert.equal(st.leg, 0)
  assert.equal(st.activeRun, null)
  assert.deepEqual(st.rewards, ['rubbing'])  // rewards preserved
  // packing phase ignored
  const st2 = s({ phase: 'packing' })
  assert.equal(reduce(st2, ev('returnHome')), st2)
}

// --- Full voyage: fog route (1 leg) ---
{
  let st = initialState()
  st = reduce(st, ev('loadItem', { item: 'lamp' }))
  st = reduce(st, ev('loadItem', { item: 'cell' }))
  st = reduce(st, ev('depart', { route: 'fog' }))
  assert.equal(st.phase, 'sailing')
  assert.equal(st.leg, 0)
  st = reduce(st, ev('startRun', { runId: 'run-fog-1' }))
  assert.equal(st.activeRun, 'run-fog-1')
  // fog has 1 leg → finishRoute, not nextLeg
  st = reduce(st, ev('finishRoute', { runId: 'run-fog-1', assisted: false, rewardId: 'rubbing' }))
  assert.equal(st.phase, 'packing')
  assert.deepEqual(st.rewards, ['rubbing'])
  assert.deepEqual(st.cargo, ['lamp', 'cell'])  // cargo preserved for second voyage
}

// --- Full voyage: detour route (2 legs) ---
{
  let st = initialState()
  st = reduce(st, ev('loadItem', { item: 'sail' }))
  st = reduce(st, ev('loadItem', { item: 'kit' }))
  st = reduce(st, ev('depart', { route: 'detour' }))
  assert.equal(st.leg, 0)
  st = reduce(st, ev('startRun', { runId: 'run-det-1' }))
  st = reduce(st, ev('nextLeg', { runId: 'run-det-1', assisted: false }))
  assert.equal(st.leg, 1)
  assert.equal(st.phase, 'sailing')
  st = reduce(st, ev('startRun', { runId: 'run-det-2' }))
  st = reduce(st, ev('finishRoute', { runId: 'run-det-2', assisted: false, rewardId: 'stall' }))
  assert.equal(st.phase, 'packing')
  assert.deepEqual(st.rewards, ['stall'])
}

// --- Both voyages ---
{
  let st = initialState()
  // First: fog
  st = reduce(st, ev('loadItem', { item: 'lamp' }))
  st = reduce(st, ev('loadItem', { item: 'cell' }))
  st = reduce(st, ev('depart', { route: 'fog' }))
  st = reduce(st, ev('startRun', { runId: 'r-fog' }))
  st = reduce(st, ev('finishRoute', { runId: 'r-fog', assisted: false, rewardId: 'rubbing' }))
  assert.deepEqual(st.rewards, ['rubbing'])
  // Repack for second voyage
  st = reduce(st, ev('unloadItem', { item: 'lamp' }))
  st = reduce(st, ev('unloadItem', { item: 'cell' }))
  st = reduce(st, ev('loadItem', { item: 'sail' }))
  st = reduce(st, ev('loadItem', { item: 'kit' }))
  // Second: detour
  st = reduce(st, ev('depart', { route: 'detour' }))
  st = reduce(st, ev('startRun', { runId: 'r-det-1' }))
  st = reduce(st, ev('nextLeg', { runId: 'r-det-1' }))
  st = reduce(st, ev('startRun', { runId: 'r-det-2' }))
  st = reduce(st, ev('finishRoute', { runId: 'r-det-2', assisted: false, rewardId: 'stall' }))
  assert.deepEqual(st.rewards, ['rubbing', 'stall'])
}

// --- Interruption and resume ---
{
  let st = s({ phase: 'sailing', route: 'fog', leg: 0 })
  st = reduce(st, ev('startRun', { runId: 'r1' }))
  st = reduce(st, ev('interrupt'))
  assert.equal(st.activeRun, null)
  assert.equal(st.phase, 'sailing')  // still sailing after interrupt
  // Can start a new run after interrupt
  st = reduce(st, ev('startRun', { runId: 'r2' }))
  assert.equal(st.activeRun, 'r2')
}

// --- Return from mid-voyage ---
{
  let st = s({ phase: 'sailing', route: 'detour', leg: 1, rewards: ['rubbing'] })
  st = reduce(st, ev('returnHome'))
  assert.equal(st.phase, 'packing')
  assert.equal(st.route, null)
  assert.equal(st.leg, 0)
  assert.deepEqual(st.rewards, ['rubbing'])  // reward from first voyage preserved
}

// --- capacity constant matches chapter ---
assert.equal(CAPACITY, chapter.capacity)

// --- expedition client integration ---
// Minimal in-memory store for testing
function makeStore(initial) {
  let stored = initial ?? null
  let mem = initial ?? null
  return {
    load() {
      return stored ? { state: stored, status: 'stored' } : { state: initialState(), status: 'new' }
    },
    save(batch, state) {
      stored = state
      mem = state
      return { saved: true, status: 'saved' }
    },
    resolve() {},
  }
}

// Test: loadItem validates against chapter.items
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  assert.equal(exp.loadItem('lamp'), true)
  assert.equal(exp.loadItem('nonexistent'), false)
  assert.deepEqual(exp.state.cargo, ['lamp'])
}

// Test: depart refused with wrong cargo
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('sail')   // wrong combo – neither route satisfied
  assert.equal(exp.depart('fog'), false)    // fog needs lamp+cell
  assert.equal(exp.depart('detour'), false) // detour needs sail+kit
  assert.equal(exp.state.phase, 'packing')
}

// Test: depart succeeds with correct cargo
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  assert.equal(exp.depart('fog'), true)
  assert.equal(exp.state.phase, 'sailing')
  assert.equal(exp.state.route, 'fog')
}

// Test: start() returns validated request with expedition game
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  exp.depart('fog')
  const req = exp.start()
  assert.ok(req)
  assert.equal(req.game, 'expedition')
  assert.equal(req.variant, 'fog-beam')
  assert.equal(req.questId, chapter.id)
  assert.equal(req.mode, 'story')
}

// Test: start() returns null in packing phase (not sailing yet)
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  assert.equal(exp.start(), null)
}

// Test: unavailable result – sailing phase preserved, no reward, can retry and return
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  exp.depart('fog')
  const req = exp.start()
  assert.ok(req)
  // Activity cannot run (unavailable)
  const r = exp.receive({ version: 1, runId: req.runId, game: 'expedition', status: 'unavailable', attempts: 0, help: 'none' })
  assert.ok(r)
  assert.equal(r.status, 'unavailable')
  assert.equal(exp.state.phase, 'sailing')     // still sailing
  assert.equal(exp.state.activeRun, null)       // run cleared
  assert.equal(exp.state.leg, 0)                // no progress
  assert.deepEqual(exp.state.rewards, [])       // no reward
  // Can start a new run after unavailable
  const req2 = exp.start()
  assert.ok(req2)
  assert.notEqual(req2.runId, req.runId)
  // Late duplicate of original result ignored
  assert.equal(exp.receive({ version: 1, runId: req.runId, game: 'expedition', status: 'unavailable', attempts: 0, help: 'none' }), null)
  // Can return home after unavailable
  exp.cancel()
  exp.returnHome()
  assert.equal(exp.state.phase, 'packing')
}

// Test: receive() with solved result for 1-leg route → packing with reward
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  exp.depart('fog')
  const req = exp.start()
  const result = { version: 1, runId: req.runId, game: 'expedition', status: 'solved', attempts: 1, help: 'none' }
  const r = exp.receive(result)
  assert.ok(r)
  assert.equal(r.status, 'solved')
  assert.equal(exp.state.phase, 'packing')
  assert.ok(exp.state.rewards.includes('rubbing'))
}

// Test: receive() with retry keeps sailing
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  exp.depart('fog')
  const req = exp.start()
  const result = { version: 1, runId: req.runId, game: 'expedition', status: 'retry', attempts: 1, help: 'none' }
  exp.receive(result)
  assert.equal(exp.state.phase, 'sailing')
  assert.equal(exp.state.leg, 0)
}

// Test: receive() with solved for 2-leg route first leg → still sailing, leg 1
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('sail')
  exp.loadItem('kit')
  exp.depart('detour')
  const req = exp.start()
  const result = { version: 1, runId: req.runId, game: 'expedition', status: 'solved', attempts: 1, help: 'none' }
  exp.receive(result)
  assert.equal(exp.state.phase, 'sailing')
  assert.equal(exp.state.leg, 1)
  assert.equal(exp.state.route, 'detour')
}

// Test: returnHome preserves rewards
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  exp.depart('fog')
  const req = exp.start()
  exp.receive({ version: 1, runId: req.runId, game: 'expedition', status: 'solved', attempts: 1, help: 'none' })
  // Now in packing with rubbing. Load detour cargo and sail.
  exp.unloadItem('lamp')
  exp.unloadItem('cell')
  exp.loadItem('sail')
  exp.loadItem('kit')
  exp.depart('detour')
  exp.returnHome()
  assert.equal(exp.state.phase, 'packing')
  assert.ok(exp.state.rewards.includes('rubbing'))
}

// Test: interrupted flag
{
  const store = makeStore()
  const exp = createExpedition({ chapter, batch: 'test', store })
  exp.loadItem('lamp')
  exp.loadItem('cell')
  exp.depart('fog')
  exp.start()
  exp.returnHome()          // returnHome clears active tracking
  exp.depart('fog')
  const req = exp.start()
  // Simulate interrupt at store level by reloading with activeRun set
  const stWithRun = { ...exp.state, activeRun: req.runId }
  const exp2 = createExpedition({
    chapter, batch: 'test',
    store: makeStore(stWithRun),
  })
  assert.equal(exp2.interrupted, true)
}

// --- isValidState checks ---
{
  const st = initialState()
  assert.ok(isValidState(st), 'initialState musí projít')
  assert.ok(!isValidState(null))
  assert.ok(!isValidState({ ...st, quest: 'beacon' }))
  assert.ok(!isValidState({ ...st, phase: 'sleeping' }))
  assert.ok(!isValidState({ ...st, cargo: ['lamp', 'cell', 'sail'] }))  // nad capacity
  assert.ok(!isValidState({ ...st, phase: 'sailing', route: null }))    // sailing bez trasy
  assert.ok(!isValidState({ ...st, phase: 'packing', route: 'fog' }))   // packing s trasou
  // Sailing state passes
  const sailing = { ...st, phase: 'sailing', route: 'fog', leg: 0 }
  assert.ok(isValidState(sailing))
  // With cargo and rewards
  const rich = { ...sailing, cargo: ['lamp', 'cell'], rewards: ['rubbing'] }
  assert.ok(isValidState(rich))
}

// --- expedition store: round-trip přes createExpeditionStore ---
{
  const { createExpeditionStore } = await import('./games/story/expedition-store.js')
  const storage = new Map()
  const mockStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: k => storage.delete(k),
    get length() { return storage.size },
    key: i => [...storage.keys()][i] ?? null,
  }
  const store = createExpeditionStore({ storage: mockStorage })
  const exp = createExpedition({ chapter, batch: 1, store })

  // Počáteční stav je nový prázdný stav expedice
  assert.equal(exp.state.quest, 'expedition')
  assert.equal(exp.state.phase, 'packing')
  assert.deepEqual(exp.state.cargo, [])

  // loadItem funguje
  assert.equal(exp.loadItem('lamp'), true)
  assert.deepEqual(exp.state.cargo, ['lamp'])

  // availableRoutes nehavaruje
  const avail = exp.availableRoutes()
  assert.equal(avail.length, 0)  // lamp alone matches no route

  // Obnovení klienta nad stejnými daty
  const exp2 = createExpedition({ chapter, batch: 1, store })
  assert.deepEqual(exp2.state.cargo, ['lamp'])  // přetrvalo

  // Maják (store.js) není dotčen – klíče jsou různé
  assert.ok([...storage.keys()].every(k => k.startsWith('mishmash.expedition.v1.')))
}

// --- clearAll maže náklad, odměny i rozpracovanou plavbu napříč sériemi ---
{
  const { createExpeditionStore } = await import('./games/story/expedition-store.js')
  const storage = new Map()
  const mockStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: k => storage.delete(k),
    get length() { return storage.size },
    key: i => [...storage.keys()][i] ?? null,
  }
  const store = createExpeditionStore({ storage: mockStorage })

  // Série A: naložit lampu
  const expA = createExpedition({ chapter, batch: 10, store })
  assert.ok(expA.loadItem('lamp'))
  assert.deepEqual(expA.state.cargo, ['lamp'])

  // Série B: naložit plachtu + soupravu, odjet
  const expB = createExpedition({ chapter, batch: 20, store })
  assert.ok(expB.loadItem('sail'))
  assert.ok(expB.loadItem('kit'))
  assert.ok(expB.depart('detour'))  // přejít do plavby

  assert.ok(storage.size >= 2, 'obě série musí být v úložišti')

  // clearAll smaže vše
  const result = store.clearAll()
  assert.ok(result.cleared, 'clearAll musí vrátit cleared:true')
  assert.equal(storage.size, 0, 'úložiště musí být prázdné')

  // Nová série po clearAll začíná s prázdným stavem
  const expC = createExpedition({ chapter, batch: 10, store })
  assert.deepEqual(expC.state.cargo, [], 'cargo musí být prázdné po smazání')
  assert.deepEqual(expC.state.rewards, [], 'odměny musí být prázdné po smazání')
  assert.equal(expC.state.phase, 'packing', 'fáze musí být packing po smazání')
}

console.log('Expedice-state OK · reducer, klient, obě trasy, chybná výbava, unavailable+retry+pozdní výsledek, přerušení, store round-trip, isValidState, clearAll')
