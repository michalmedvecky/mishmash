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
  // po načtení B pokračuje z aktuálního stavu
  const fresh = b.load(1).state
  assert.deepEqual(fresh, s1)
  assert.equal(b.save(1, play(fresh, { type: 'chooseRoute', route: 'flight' })).status, 'saved')
  // A má teď zastaralou revizi
  assert.equal(a.save(1, play(s1, { type: 'chooseRoute', route: 'raft' })).status, 'conflict')
  assert.equal(a.load(1).state.route, 'flight')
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

console.log('check-story-store: ok')
