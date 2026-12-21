import assert from 'node:assert/strict'
import { createStore, PREFIX } from './games/story/store.js'
import { initialState, reduce } from './games/story/state.js'

// Sdílené úložiště a událost storage jako mezi dvěma kartami prohlížeče (syntetická data).
function fakeStorage() {
  const m = new Map(), tabs = []
  const fire = (from, key, newValue) => { for (const t of tabs) if (t !== from) t.dispatch({ key, newValue }) }
  const tab = () => {
    const ls = new Set()
    const t = { dispatch: (e) => ls.forEach((f) => f(e)), addEventListener: (_, f) => ls.add(f) }
    tabs.push(t)
    const st = {
      broken: false, full: false,
      get length() { if (st.broken) throw new Error('SecurityError'); return m.size },
      key: (i) => [...m.keys()][i] ?? null,
      getItem(k) { if (st.broken) throw new Error('SecurityError'); return m.has(k) ? m.get(k) : null },
      setItem(k, v) { if (st.broken || st.full) throw new Error('QuotaExceeded'); m.set(k, String(v)); fire(t, k, String(v)) },
      removeItem(k) { if (st.broken) throw new Error('SecurityError'); m.delete(k); fire(t, k, null) },
    }
    return { storage: st, target: t }
  }
  return { m, tab, fire }
}
const play = (s, ...evs) => evs.reduce(reduce, s)
const lit = (route) => play(initialState(), { type: 'accept' }, { type: 'chooseRoute', route },
  { type: 'startRun', runId: 'r1' }, { type: 'complete', runId: 'r1' }, { type: 'insertLens' })

// Obnova: po znovuotevření najde tentýž domov, bez nové odměny.
{
  const shared = fakeStorage()
  const a = createStore(shared.tab())
  assert.equal(a.load(1).status, 'new')
  const home = lit('raft')
  assert.deepEqual(a.save(1, home), { saved: true, status: 'saved' })
  assert.equal(a.save(1, home).status, 'unchanged')
  const again = createStore(shared.tab()).load(1)
  assert.equal(again.status, 'stored'); assert.deepEqual(again.state, home)
  assert.equal(again.state.lens, 0); assert.equal(again.state.phase, 'home')
  assert.deepEqual(Object.keys(JSON.parse(shared.m.get(PREFIX + 1))).sort(), Object.keys(home).sort())

  // Nová série otevře nový domov, stará zůstane.
  const second = a.load(2)
  assert.equal(second.status, 'new'); assert.equal(second.state.phase, 'sleeping')
  a.save(2, play(second.state, { type: 'accept' }))
  assert.equal(a.load(1).state.phase, 'home'); assert.equal(a.load(2).state.phase, 'signal')
  assert.throws(() => a.load(0)); assert.throws(() => a.load('1'))
  assert.equal(a.save(3, { ...home, lens: 7 }).status, 'invalid')
}

// Druhá karta: změnu vidí a starý stav nepřepíše.
{
  const shared = fakeStorage(), A = shared.tab(), B = shared.tab()
  const a = createStore(A), b = createStore(B), seen = []
  b.watch((c) => seen.push(c))
  const s0 = a.load(1).state; b.load(1)
  const s1 = play(s0, { type: 'accept' })
  assert.equal(a.save(1, s1).status, 'saved')
  assert.deepEqual(seen, [{ type: 'changed', batch: 1 }])
  // B neví o změně z A: jeho souběžný zápis se odmítne
  assert.equal(b.save(1, play(s0, { type: 'accept' })).status, 'conflict')
  assert.deepEqual(JSON.parse(shared.m.get(PREFIX + 1)), s1)
  // B svůj postup neztratí, dokud nezvolí; po převzetí pokračuje z aktuálního stavu
  assert.equal(b.load(1).status, 'conflict')
  const fresh = b.resolve(1, 'stored').state
  assert.deepEqual(fresh, s1)
  assert.equal(b.save(1, play(fresh, { type: 'chooseRoute', route: 'flight' })).status, 'saved')
  // A má teď zastaralou revizi
  assert.equal(a.save(1, play(s1, { type: 'chooseRoute', route: 'raft' })).status, 'conflict')
  const clash = a.load(1)
  assert.equal(clash.status, 'conflict'); assert.equal(clash.state.route, 'raft'); assert.equal(clash.stored.route, 'flight')
  assert.equal(a.resolve(1, 'stored').state.route, 'flight')
  // změna série v jiné kartě
  shared.fire(null, 'mishmash.play.v1', '{"batch":2,"events":[]}')
  assert.deepEqual(seen.at(-1), { type: 'series' })
  // save bez předchozího load nic nepřepíše
  assert.equal(createStore(shared.tab()).save(1, lit('raft')).status, 'conflict')
}

// Úplný výmaz: všechny série a rozpracované běhy, pilot a poklady zůstanou; jiná karta je nevzkřísí.
{
  const shared = fakeStorage(), A = shared.tab(), B = shared.tab()
  const a = createStore(A), b = createStore(B), seen = []
  b.watch((c) => seen.push(c))
  shared.m.set('mishmash.play.v1', '{"batch":2,"events":[]}')
  shared.m.set('mishmash.treasures.v1', '{"batch":2,"found":[]}')
  a.load(1); a.save(1, lit('flight'))
  const running = play(initialState(), { type: 'accept' }, { type: 'chooseRoute', route: 'raft' }, { type: 'startRun', runId: 'r9' })
  a.load(2); a.save(2, running)
  const stale = b.load(2).state
  shared.m.set(PREFIX + 3, '{rozbité')
  assert.deepEqual(a.clearAll(), { cleared: true })
  assert.deepEqual([...shared.m.keys()].sort(), ['mishmash.play.v1', 'mishmash.treasures.v1'])
  assert.ok(seen.some((c) => c.type === 'removed' && c.batch === 2))
  assert.equal(b.save(2, play(stale, { type: 'interrupt' })).status, 'conflict')
  assert.equal(shared.m.has(PREFIX + 2), false)
  const after = a.load(2)
  assert.equal(after.status, 'new'); assert.equal(after.state.activeRun, null)
  // localStorage.clear() v jiné kartě
  b.load(1); shared.fire(null, null, null)
  assert.deepEqual(seen.at(-1), { type: 'cleared' })
}

// Výpadek úložiště: hra běží v paměti a ohlásí to.
{
  const shared = fakeStorage(), A = shared.tab(), s = createStore(A)
  A.storage.broken = true
  const r = s.load(1)
  assert.equal(r.status, 'memory'); assert.equal(s.persistent, false)
  const home = lit('raft')
  assert.equal(s.save(1, home).status, 'memory')
  assert.deepEqual(s.load(1).state, home) // v paměti přežije
  assert.equal(shared.m.size, 0)
  assert.deepEqual(s.clearAll(), { cleared: false })
  // plné úložiště při zápisu
  A.storage.broken = false; A.storage.full = true
  s.load(1)
  assert.equal(s.save(1, home).status, 'memory'); assert.equal(s.persistent, false)
  A.storage.full = false
  assert.equal(s.save(1, home).status, 'saved'); assert.equal(s.persistent, true)
  // bez úložiště vůbec (null)
  const none = createStore({ storage: null, target: null })
  assert.equal(none.load(1).status, 'memory')
}

// Poškozený záznam a novější verze: žádné tiché přepsání.
for (const [raw, status] of [
  ['{rozbité', 'corrupt'],
  ['[]', 'corrupt'],
  [JSON.stringify({ ...initialState(), phase: 'home' }), 'corrupt'], // home bez trasy
  [JSON.stringify({ ...initialState(), revision: -1 }), 'corrupt'],
  [JSON.stringify({ version: 2, revision: 9, novinka: true }), 'newer'],
]) {
  const shared = fakeStorage(), s = createStore(shared.tab())
  shared.m.set(PREFIX + 4, raw)
  const r = s.load(4)
  assert.equal(r.status, status, raw); assert.equal(r.state.phase, 'sleeping')
  const moved = play(r.state, { type: 'accept' })
  assert.equal(s.save(4, moved).status, 'protected')
  assert.equal(shared.m.get(PREFIX + 4), raw)
  assert.deepEqual(s.load(4).state, moved) // pokračuje v paměti
  assert.equal(s.load(4).status, status)
  // jiná série zůstane funkční
  s.load(5); assert.equal(s.save(5, moved).status, 'saved')
  // záznam poškozený až po načtení
  s.load(6); shared.m.set(PREFIX + 6, raw)
  assert.equal(s.save(6, moved).status, 'protected'); assert.equal(shared.m.get(PREFIX + 6), raw)
  // úplný výmaz je výslovná volba rodiče a odstraní i tyto záznamy
  s.clearAll(); assert.equal(s.load(4).status, 'new')
}

// Plná kvóta při čitelném úložišti: neuložený postup se neztratí (review PR #31).
for (const older of [null, 'raft']) {
  const shared = fakeStorage(), A = shared.tab(), s = createStore(A)
  let base = initialState()
  if (older) { // starší uložená série: signál uložen, další postup ne
    base = play(base, { type: 'accept' })
    s.load(1); assert.equal(s.save(1, base).status, 'saved')
  }
  const before = shared.m.get(PREFIX + 1) ?? null
  s.load(1)
  A.storage.full = true
  const moved = older ? play(base, { type: 'chooseRoute', route: older }) : play(base, { type: 'accept' })
  assert.equal(s.save(1, moved).status, 'memory')
  assert.equal(s.persistent, false)
  for (let i = 0; i < 3; i++) { // opakovaný load
    const r = s.load(1)
    assert.equal(r.status, 'memory'); assert.deepEqual(r.state, moved); assert.equal(s.persistent, false)
  }
  assert.equal(shared.m.get(PREFIX + 1) ?? null, before)
  // další tah během plné kvóty
  const further = older ? play(moved, { type: 'startRun', runId: 'q1' }) : play(moved, { type: 'chooseRoute', route: 'flight' })
  assert.equal(s.save(1, further).status, 'memory')
  assert.deepEqual(s.load(1).state, further)
  A.storage.full = false // návrat kvóty
  assert.equal(s.load(1).status, 'memory')
  assert.equal(s.save(1, further).status, 'saved'); assert.equal(s.persistent, true)
  assert.deepEqual(createStore(shared.tab()).load(1).state, further)
  assert.equal(s.load(1).status, 'stored')
}

// Neuložený postup a jiná karta: změna = konflikt s výslovnou volbou, výmaz = konec postupu.
{
  const shared = fakeStorage(), A = shared.tab(), B = shared.tab()
  const a = createStore(A), b = createStore(B)
  const s1 = play(initialState(), { type: 'accept' })
  a.load(1); a.save(1, s1); b.load(1)
  A.storage.full = true
  const mine = play(s1, { type: 'chooseRoute', route: 'raft' })
  assert.equal(a.save(1, mine).status, 'memory')
  const theirs = play(s1, { type: 'chooseRoute', route: 'flight' })
  assert.equal(b.save(1, theirs).status, 'saved')
  A.storage.full = false
  let r = a.load(1)
  assert.equal(r.status, 'conflict'); assert.deepEqual(r.state, mine); assert.deepEqual(r.stored, theirs)
  assert.equal(a.save(1, mine).status, 'conflict'); assert.equal(a.persistent, false)
  assert.equal(a.load(1).status, 'conflict')
  r = a.resolve(1, 'mine')
  assert.equal(r.status, 'stored'); assert.equal(r.state.route, 'raft'); assert.ok(r.state.revision > theirs.revision)
  assert.deepEqual(JSON.parse(shared.m.get(PREFIX + 1)), r.state); assert.equal(a.persistent, true)
  // druhá možnost: převzít uložený stav
  A.storage.full = true; a.save(1, play(r.state, { type: 'startRun', runId: 'x' })); A.storage.full = false
  b.load(1); b.save(1, play(b.load(1).state, { type: 'switchRoute' }))
  assert.equal(a.load(1).status, 'conflict')
  r = a.resolve(1, 'stored')
  assert.equal(r.status, 'stored'); assert.equal(r.state.phase, 'signal'); assert.equal(a.persistent, true)

  // výmaz z jiné karty ruší neuložený postup prázdné i uložené série
  A.storage.full = true
  a.load(2); a.save(2, play(initialState(), { type: 'accept' }))  // prázdná série, žádný záznam
  a.save(1, play(r.state, { type: 'chooseRoute', route: 'flight' }))
  assert.equal(a.persistent, false)
  shared.m.delete('mishmash.play.v1')
  b.clearAll(); shared.fire(B.target, 'mishmash.play.v1', null) // metrics.erase() v kartě B
  A.storage.full = false
  assert.equal(a.load(1).status, 'new'); assert.equal(a.load(2).status, 'new'); assert.equal(a.persistent, true)
  assert.equal(shared.m.size, 0)
}

// Neprovedený výmaz se ohlásí.
{
  const shared = fakeStorage(), A = shared.tab(), s = createStore(A)
  A.storage.broken = true
  assert.deepEqual(s.clearAll(), { cleared: false })
  assert.deepEqual(createStore({ storage: null, target: null }).clearAll(), { cleared: true }) // není co mazat
  const blocked = createStore({ storage: { get length() { throw new Error('SecurityError') } }, target: null })
  assert.deepEqual(blocked.clearAll(), { cleared: false })
}

console.log('check-story-store: ok')
