// Trvalost příběhového domova po sériích (issue #5). Klíč mishmash.story.v1.<batch>.
// Nikdy nezapisuje do pilotních metrik (mishmash.play.v1). Tvar viz docs/DATA_MODEL.md.
import { VERSION, ROUTES, PHASES, initialState } from './state.js'

export const PREFIX = 'mishmash.story.v1.'
const SERIES_KEY = 'mishmash.play.v1'

const validBatch = (batch) => Number.isSafeInteger(batch) && batch > 0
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
 * load(batch)        -> { state, status }   status: stored | new | memory | corrupt | newer
 * save(batch, state) -> { saved, status }   status: saved | unchanged | memory | conflict | protected | invalid
 * clearAll()         -> { cleared }         smaže všechny série příběhu včetně rozpracovaných běhů
 * watch(fn)          -> zrušení odběru      fn({ type: changed | removed | cleared | series, batch? })
 *
 * corrupt/newer: záznam se nepřepíše, hra pokračuje v paměti, dokud rodič nezvolí úplný výmaz.
 * conflict: jiná karta změnila nebo smazala záznam; volající má znovu zavolat load.
 */
export function createStore({ storage, target } = {}) {
  const getStorage = () => {
    if (storage !== undefined) return storage
    try { return globalThis.localStorage ?? null } catch { return null }
  }
  const memory = new Map()   // batch -> poslední známý stav (i neuložený)
  const known = new Map()    // batch -> revize v úložišti při posledním čtení/zápisu (null = bez záznamu)
  const locked = new Map()   // batch -> 'corrupt' | 'newer'
  let persistent = true

  function read(batch) {
    const st = getStorage()
    if (!st) throw new Error('unavailable')
    const raw = st.getItem(PREFIX + batch)
    if (raw === null) return { kind: 'missing' }
    let rec
    try { rec = JSON.parse(raw) } catch { return { kind: 'corrupt' } }
    if (rec && typeof rec === 'object' && Number.isSafeInteger(rec.version) && rec.version > VERSION)
      return { kind: 'newer', revision: rec.revision }
    if (!isValidState(rec)) return { kind: 'corrupt' }
    return { kind: 'ok', state: pick(rec) }
  }

  function load(batch) {
    if (!validBatch(batch)) throw new TypeError('batch musí být kladné celé číslo')
    let found
    try { found = read(batch) } catch {
      persistent = false
      if (!memory.has(batch)) memory.set(batch, initialState())
      return { state: memory.get(batch), status: 'memory' }
    }
    persistent = true
    if (found.kind === 'corrupt' || found.kind === 'newer') {
      locked.set(batch, found.kind)
      known.delete(batch)
      if (!memory.has(batch)) memory.set(batch, initialState())
      return { state: memory.get(batch), status: found.kind }
    }
    locked.delete(batch)
    const state = found.kind === 'ok' ? found.state : initialState()
    known.set(batch, found.kind === 'ok' ? state.revision : null)
    memory.set(batch, state)
    return { state, status: found.kind === 'ok' ? 'stored' : 'new' }
  }

  function save(batch, state) {
    if (!validBatch(batch) || !isValidState(state)) return { saved: false, status: 'invalid' }
    memory.set(batch, state)
    if (locked.has(batch)) return { saved: false, status: 'protected' }
    let found
    try { found = read(batch) } catch { persistent = false; return { saved: false, status: 'memory' } }
    if (found.kind === 'corrupt' || found.kind === 'newer') {
      locked.set(batch, found.kind)
      return { saved: false, status: 'protected' }
    }
    const stored = found.kind === 'ok' ? found.state.revision : null
    // Bez předchozího load nebo po změně v jiné kartě nic nepřepisuj.
    if (!known.has(batch) || known.get(batch) !== stored) return { saved: false, status: 'conflict' }
    if (stored !== null && state.revision <= stored)
      return state.revision === stored ? { saved: false, status: 'unchanged' } : { saved: false, status: 'conflict' }
    try {
      getStorage().setItem(PREFIX + batch, JSON.stringify(pick(state)))
    } catch {
      persistent = false
      return { saved: false, status: 'memory' }
    }
    persistent = true
    known.set(batch, state.revision)
    return { saved: true, status: 'saved' }
  }

  function clearAll() {
    memory.clear(); known.clear(); locked.clear()
    const st = getStorage()
    if (!st) { persistent = false; return { cleared: false } }
    try {
      const keys = []
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i)
        if (k && k.startsWith(PREFIX)) keys.push(k)
      }
      for (const k of keys) st.removeItem(k)
      persistent = true
      return { cleared: true }
    } catch {
      persistent = false
      return { cleared: false }
    }
  }

  const listeners = new Set()
  function onStorage(e) {
    let change
    if (e.key === null) {
      memory.clear(); known.clear(); locked.clear()
      change = { type: 'cleared' }
    } else if (e.key.startsWith(PREFIX)) {
      const batch = Number(e.key.slice(PREFIX.length))
      if (!validBatch(batch)) return
      memory.delete(batch); known.delete(batch); locked.delete(batch)
      change = { type: e.newValue === null ? 'removed' : 'changed', batch }
    } else if (e.key === SERIES_KEY) {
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

  return { load, save, clearAll, watch, get persistent() { return persistent } }
}

let shared
const store = () => (shared ??= createStore())
export const load = (batch) => store().load(batch)
export const save = (batch, state) => store().save(batch, state)
export const clearAll = () => store().clearAll()
export const watch = (fn) => store().watch(fn)
export const isPersistent = () => store().persistent
