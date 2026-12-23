// Trvalost stavu expedice po sériích (issue #14). Klíč mishmash.expedition.v1.<batch>.
// Odděleno od majáku (mishmash.story.v1.*); obě série fungují nezávisle.
import { VERSION, CAPACITY, initialState } from './expedition-state.js'
import { validBatch } from './store.js'

export const PREFIX = 'mishmash.expedition.v1.'

const text = (v) => v === null || (typeof v === 'string' && v.length > 0)
const strArr = (v) => Array.isArray(v) && v.every(s => typeof s === 'string' && s.length > 0)

// Záznam z doby před Tikem pole tik nemá a zůstává platný; read() ho doplní.
const validTik = (t, cargo) => t === undefined || (!!t && typeof t === 'object' &&
  text(t.job) && strArr(t.drawings) && new Set(t.drawings).size === t.drawings.length &&
  (t.job === null || (!cargo.includes(t.job) && !t.drawings.includes(t.job))))

export function isValidState(s) {
  return !!s && typeof s === 'object' && !Array.isArray(s) &&
    s.version === VERSION &&
    Number.isSafeInteger(s.revision) && s.revision >= 0 &&
    s.quest === 'expedition' &&
    (s.phase === 'packing' || s.phase === 'sailing') &&
    strArr(s.cargo) && s.cargo.length <= CAPACITY &&
    (s.route === null || (typeof s.route === 'string' && s.route.length > 0)) &&
    Number.isSafeInteger(s.leg) && s.leg >= 0 &&
    text(s.activeRun) && text(s.lastApplied) &&
    strArr(s.rewards) &&
    typeof s.assisted === 'boolean' &&
    validTik(s.tik, s.cargo) &&
    (s.phase === 'sailing') === (s.route !== null) &&
    (s.activeRun === null || s.phase === 'sailing')
}

const pick = (s) => ({
  version: s.version, revision: s.revision, quest: s.quest,
  phase: s.phase, cargo: [...s.cargo], route: s.route, leg: s.leg,
  activeRun: s.activeRun, lastApplied: s.lastApplied,
  rewards: [...s.rewards], assisted: s.assisted,
  tik: { job: s.tik?.job ?? null, drawings: [...(s.tik?.drawings ?? [])] },
})

export function createExpeditionStore({ storage, target } = {}) {
  const getStorage = () => storage !== undefined ? storage : (globalThis.localStorage ?? null)
  const memory = new Map()
  const pending = new Map()
  const known = new Map()
  const locked = new Map()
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
      if (!known.has(batch) && found.revision === null) known.set(batch, null)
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

  function resolve(batch, choice) {
    if (!pending.has(batch)) return load(batch)
    if (choice === 'stored') { forget(batch); return load(batch) }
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
      forgetAll(); change = { type: 'cleared' }
    } else if (e.key.startsWith(PREFIX)) {
      const batch = Number(e.key.slice(PREFIX.length))
      if (!validBatch(batch)) return
      if (e.newValue === null) forget(batch)
      else if (!pending.has(batch)) { memory.delete(batch); known.delete(batch); locked.delete(batch) }
      change = { type: e.newValue === null ? 'removed' : 'changed', batch }
    } else return
    for (const fn of listeners) fn(change)
  }
  const events = target !== undefined ? target : globalThis.window
  if (events && typeof events.addEventListener === 'function') events.addEventListener('storage', onStorage)

  function watch(fn) {
    listeners.add(fn); return () => listeners.delete(fn)
  }

  return { load, save, resolve, clearAll, watch,
    get persistent() { return !unavailable && pending.size === 0 } }
}

let shared
const store = () => (shared ??= createExpeditionStore())
export const load = (batch) => store().load(batch)
export const save = (batch, state) => store().save(batch, state)
export const resolve = (batch, keep) => store().resolve(batch, keep)
export const clearAll = () => store().clearAll()
export const watch = (fn) => store().watch(fn)
export const isPersistent = () => store().persistent
