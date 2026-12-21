// Trvalost příběhového domova po sériích (issue #5). Klíč mishmash.story.v1.<batch>.
// Nikdy nezapisuje do pilotních metrik (mishmash.play.v1). Tvar viz docs/DATA_MODEL.md.
import { VERSION, ROUTES, PHASES, initialState } from './state.js'

export const PREFIX = 'mishmash.story.v1.'
const SERIES_KEY = 'mishmash.play.v1'

export const validBatch = (batch) => Number.isSafeInteger(batch) && batch > 0
const text = (v) => v === null || (typeof v === 'string' && v.length > 0)

// Úplný a vnitřně konzistentní stav verze 1.
export function isValidState(s) {
  return !!s && typeof s === 'object' && !Array.isArray(s) &&
    s.version === VERSION && Number.isSafeInteger(s.revision) && s.revision >= 0 &&
    s.quest === 'beacon' && PHASES.includes(s.phase) &&
    (s.route === null || ROUTES.includes(s.route)) &&
    (s.lens === 0 || s.lens === 1) && text(s.activeRun) && text(s.lastApplied) &&
    typeof s.assisted === 'boolean' &&
    (s.route !== null) === ['route', 'lens', 'home'].includes(s.phase) &&
    (s.activeRun === null || s.phase === 'route') &&
    (s.lens === 1) === (s.phase === 'lens')
}

const pick = (s) => ({ version: s.version, revision: s.revision, quest: s.quest, phase: s.phase,
  route: s.route, activeRun: s.activeRun, lens: s.lens, lastApplied: s.lastApplied, assisted: s.assisted })

/**
 * Úložiště jedné karty. storage a target lze nahradit v testech (dvě karty = dva store nad
 * stejným storage a target). Bez dostupného úložiště běží v paměti.
 *
 * load(batch)          -> { state, status, stored? }
 *                         status: stored | new | memory | conflict | corrupt | newer
 * save(batch, state)   -> { saved, status }
 *                         status: saved | unchanged | memory | conflict | protected | invalid
 * resolve(batch, keep) -> po konfliktu: keep 'mine' uloží neuložený stav, 'stored' ho zahodí
 * clearAll()           -> { cleared }   smaže všechny série příběhu včetně rozpracovaných běhů
 * watch(fn)            -> zrušení odběru; fn({ type: changed | removed | cleared | series, batch? })
 * persistent           -> false, dokud existuje neuložený postup nebo úložiště nejde číst
 *
 * Neuložený postup (memory, conflict) drží store, dokud se ho nepodaří zapsat, dokud ho
 * volající výslovně nevyřeší přes resolve, nebo dokud nepřijde úplný výmaz.
 * corrupt/newer: záznam se nepřepíše, hra pokračuje v paměti až do úplného výmazu.
 */
export function createStore({ storage, target } = {}) {
  // null = úložiště v prostředí není; výjimka = je, ale je blokované.
  const getStorage = () => storage !== undefined ? storage : (globalThis.localStorage ?? null)
  const memory = new Map()   // batch -> poslední známý stav
  const pending = new Map()  // batch -> stav, který se nepodařilo zapsat
  const known = new Map()    // batch -> revize v úložišti při posledním čtení/zápisu (null = bez záznamu)
  const locked = new Map()   // batch -> 'corrupt' | 'newer'
  let unavailable = false

  function read(batch) {
    const st = getStorage()
    if (!st) throw new Error('unavailable')
    const raw = st.getItem(PREFIX + batch)
    if (raw === null) return { kind: 'missing', revision: null }
    let rec
    try { rec = JSON.parse(raw) } catch { return { kind: 'corrupt' } }
    if (rec && typeof rec === 'object' && Number.isSafeInteger(rec.version) && rec.version > VERSION)
      return { kind: 'newer' }
    if (!isValidState(rec)) return { kind: 'corrupt' }
    const state = pick(rec)
    return { kind: 'ok', state, revision: state.revision }
  }

  function forget(batch) {
    memory.delete(batch); pending.delete(batch); known.delete(batch); locked.delete(batch)
  }
  function forgetAll() {
    memory.clear(); pending.clear(); known.clear(); locked.clear()
  }
  function keep(batch, state) {
    memory.set(batch, state)
    pending.set(batch, state)
  }

  function load(batch) {
    if (!validBatch(batch)) throw new TypeError('batch musí být kladné celé číslo')
    let found
    try { found = read(batch) } catch {
      unavailable = true
      if (!memory.has(batch)) memory.set(batch, initialState())
      return { state: memory.get(batch), status: 'memory' }
    }
    unavailable = false
    if (found.kind === 'corrupt' || found.kind === 'newer') {
      locked.set(batch, found.kind)
      if (!memory.has(batch)) memory.set(batch, initialState())
      return { state: memory.get(batch), status: found.kind }
    }
    locked.delete(batch)
    if (pending.has(batch)) {
      const state = pending.get(batch)
      // Postup vznikl bez přístupu k úložišti a záznam stále není: nic se nepřepíše.
      if (!known.has(batch) && found.revision === null) known.set(batch, null)
      // Úložiště se od posledního čtení nezměnilo: postup čeká na další pokus o zápis.
      if (known.has(batch) && known.get(batch) === found.revision) return { state, status: 'memory' }
      return { state, status: 'conflict', stored: found.kind === 'ok' ? found.state : null }
    }
    const state = found.kind === 'ok' ? found.state : initialState()
    known.set(batch, found.revision)
    memory.set(batch, state)
    return { state, status: found.kind === 'ok' ? 'stored' : 'new' }
  }

  function save(batch, state) {
    if (!validBatch(batch) || !isValidState(state)) return { saved: false, status: 'invalid' }
    if (locked.has(batch)) { memory.set(batch, state); return { saved: false, status: 'protected' } }
    let found
    try { found = read(batch) } catch {
      unavailable = true
      keep(batch, state)
      return { saved: false, status: 'memory' }
    }
    unavailable = false
    if (found.kind === 'corrupt' || found.kind === 'newer') {
      locked.set(batch, found.kind)
      memory.set(batch, state); pending.delete(batch)
      return { saved: false, status: 'protected' }
    }
    // Bez předchozího load nebo po změně v jiné kartě nic nepřepisuj.
    if (!known.has(batch) || known.get(batch) !== found.revision) {
      keep(batch, state)
      return { saved: false, status: 'conflict' }
    }
    if (found.revision !== null && state.revision <= found.revision) {
      if (state.revision === found.revision && !pending.has(batch)) return { saved: false, status: 'unchanged' }
      keep(batch, state)
      return { saved: false, status: 'conflict' }
    }
    try {
      getStorage().setItem(PREFIX + batch, JSON.stringify(pick(state)))
    } catch {
      keep(batch, state)
      return { saved: false, status: 'memory' }
    }
    memory.set(batch, state); pending.delete(batch)
    known.set(batch, state.revision)
    return { saved: true, status: 'saved' }
  }

  // Výslovné řešení konfliktu: 'mine' přepíše uložený stav neuloženým postupem, 'stored' ho zahodí.
  function resolve(batch, choice) {
    if (!pending.has(batch)) return load(batch)
    if (choice === 'stored') {
      forget(batch)
      return load(batch)
    }
    if (choice !== 'mine') throw new TypeError("volba je 'mine' nebo 'stored'")
    let found
    try { found = read(batch) } catch {
      unavailable = true
      return { state: pending.get(batch), status: 'memory' }
    }
    if (found.kind === 'corrupt' || found.kind === 'newer') return load(batch)
    const mine = pending.get(batch)
    const state = { ...mine, revision: Math.max(mine.revision, (found.revision ?? -1) + 1) }
    known.set(batch, found.revision)
    const r = save(batch, state)
    return { state, status: r.saved ? 'stored' : r.status }
  }

  function clearAll() {
    forgetAll()
    let st
    try { st = getStorage() } catch { unavailable = true; return { cleared: false } }
    if (!st) return { cleared: true }
    try {
      const keys = []
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i)
        if (k && k.startsWith(PREFIX)) keys.push(k)
      }
      for (const k of keys) st.removeItem(k)
      unavailable = false
      return { cleared: true }
    } catch {
      unavailable = true
      return { cleared: false }
    }
  }

  const listeners = new Set()
  function onStorage(e) {
    let change
    if (e.key === null) {
      forgetAll()
      change = { type: 'cleared' }
    } else if (e.key.startsWith(PREFIX)) {
      const batch = Number(e.key.slice(PREFIX.length))
      if (!validBatch(batch)) return
      // Smazání je výmaz a ruší i neuložený postup. Změnu ohlásí další load jako conflict.
      if (e.newValue === null) forget(batch)
      else if (!pending.has(batch)) { memory.delete(batch); known.delete(batch); locked.delete(batch) }
      change = { type: e.newValue === null ? 'removed' : 'changed', batch }
    } else if (e.key === SERIES_KEY) {
      // Úplný výmaz v jiné kartě smaže i pilot; neuložené série bez záznamu jinak nic neohlásí.
      if (e.newValue === null) forgetAll()
      change = { type: 'series' }
    } else return
    for (const fn of listeners) fn(change)
  }
  const events = target !== undefined ? target : globalThis.window
  if (events && typeof events.addEventListener === 'function') events.addEventListener('storage', onStorage)

  function watch(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }

  return { load, save, resolve, clearAll, watch,
    get persistent() { return !unavailable && pending.size === 0 } }
}

let shared
const store = () => (shared ??= createStore())
export const load = (batch) => store().load(batch)
export const save = (batch, state) => store().save(batch, state)
export const resolve = (batch, keep) => store().resolve(batch, keep)
export const clearAll = () => store().clearAll()
export const watch = (fn) => store().watch(fn)
export const isPersistent = () => store().persistent
