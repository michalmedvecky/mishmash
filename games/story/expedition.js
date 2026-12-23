import { reduce } from './expedition-state.js'
import { acceptResult, advances, validateRequest, VERSION } from './activities/contract.js'
import { load as defaultLoad, save as defaultSave, resolve as defaultResolve } from './expedition-store.js'

// store musí být expedition-specifický (createExpeditionStore z expedition-store.js);
// výchozí hodnota používá sdílené expedition úložiště oddělené od majáku.
const CLAIM_KEY = 'mishmash.expedition.v1.run'
let ss = null
try { ss = sessionStorage } catch {}
const getClaim = () => { try { return ss?.getItem(CLAIM_KEY) ?? null } catch { return null } }
const setClaim = id => { try { ss?.setItem(CLAIM_KEY, id) } catch {} }
const clearClaim = () => { try { ss?.removeItem(CLAIM_KEY) } catch {} }

// BroadcastChannel ownership: vlastník pluje a odpovídá na dotazy ostatních záložek.
// Funguje nezávisle na navigation type (navigate i back_forward).
const OWNER_CH_NAME = 'mishmash.expedition.v1.owner'
let _ownerCh = null
let _ownedId = null

function _claimCh(id) {
  if (typeof window === 'undefined') return  // není prohlížeč (Node.js testy)
  let BC; try { BC = BroadcastChannel } catch {}
  if (!BC) return
  _ownedId = id
  if (_ownerCh) return
  try {
    _ownerCh = new BC(OWNER_CH_NAME)
    _ownerCh.onmessage = ({ data }) => {
      if (data?.type === 'query' && data.runId === _ownedId)
        try { _ownerCh?.postMessage({ type: 'ack', runId: _ownedId }) } catch {}
    }
  } catch {}
}

function _releaseCh() {
  _ownedId = null
  try { _ownerCh?.close() } catch {}
  _ownerCh = null
}

// Ptá se přes BroadcastChannel, zda daný run vlastní jiná záložka.
// responded=true: jiná záložka potvrdila vlastnictví.
// available=false: BroadcastChannel není dostupný (starší prohlížeč / sandbox).
export async function queryOwnership(runId, timeoutMs = 80) {
  if (typeof window === 'undefined') return { responded: false, available: false }
  let BC
  try { BC = BroadcastChannel } catch {}
  if (!BC) return { responded: false, available: false }
  return new Promise(resolve => {
    let ch = null, timer = null
    const cleanup = responded => {
      clearTimeout(timer); try { ch?.close() } catch {}
      resolve({ responded, available: true })
    }
    try {
      ch = new BC(OWNER_CH_NAME)
      timer = setTimeout(() => cleanup(false), timeoutMs)
      ch.onmessage = ({ data }) => { if (data?.type === 'ack' && data.runId === runId) cleanup(true) }
      ch.postMessage({ type: 'query', runId })
    } catch { resolve({ responded: false, available: false }) }
  })
}

export function createExpedition({ chapter, batch, store = { load: defaultLoad, save: defaultSave, resolve: defaultResolve }, runId = () => `exp-${crypto.getRandomValues(new Uint32Array(4)).join('-')}` }) {
  let loaded = store.load(batch)
  let active = null

  const routeMap = new Map(chapter.routes.map(r => [r.id, r]))
  const itemIds = new Set(Object.keys(chapter.items))

  function apply(event) {
    const state = reduce(loaded.state, event)
    if (state === loaded.state) return false
    const result = store.save(batch, state)
    const status = result.saved ? 'stored' : result.status
    loaded = { state, status }
    return true
  }

  // Vrátí trasy dostupné s aktuálním nákladem.
  function availableRoutes() {
    const cargo = loaded.state.cargo
    return chapter.routes.filter(r => r.requires.every(item => cargo.includes(item)))
  }

  // Přidá předmět na vor (packing fáze, musí být platný, kapacita nesmí být plná).
  function loadItem(item) {
    if (!itemIds.has(item)) return false
    return apply({ type: 'loadItem', item })
  }

  // Odebere předmět z voru (packing fáze).
  function unloadItem(item) {
    return apply({ type: 'unloadItem', item })
  }

  // Půjčí věc Tikovi. Ve hře chybí, dokud herní den neskončí nebo si ji hráč nevezme zpátky.
  function delegate(item) {
    if (!itemIds.has(item)) return false
    return apply({ type: 'delegate', item })
  }

  // Sestaví validovaný request pro aktuální stav sailing.
  function buildRequest(id) {
    const route = routeMap.get(loaded.state.route)
    const leg = route?.legs[loaded.state.leg]
    if (!route || !leg) return null
    const checked = validateRequest({
      version: VERSION,
      runId: id,
      questId: chapter.id,
      stepId: `${route.id}-${leg.id}`,
      game: 'expedition',
      variant: `${route.id}-${leg.id}`,
      mode: 'story',
      difficulty: {},
      seed: loaded.state.revision,
    })
    return checked.ok ? checked.value : null
  }

  // Vypluje na zadané trase a atomicky zahájí první běh (jediný zápis do úložiště).
  function depart(routeId) {
    const route = routeMap.get(routeId)
    if (!route) return false
    if (!route.requires.every(item => loaded.state.cargo.includes(item))) return false
    const id = runId()
    if (!apply({ type: 'depart', route: routeId, runId: id })) return false
    const req = buildRequest(id)
    if (!req) { apply({ type: 'returnHome' }); return false }
    active = req
    setClaim(id)
    _claimCh(id)
    return true
  }

  // Vrátí validovaný request pro aktuální úsek, nebo null pokud nelze zahájit.
  // Zahajuje jen přerušený run tohoto okna (sessionStorage claim); cizí runy ignoruje.
  // force=true přeskočí kontrolu claimu – používá se při explicitním převzetí plavby.
  function start(force = false) {
    if (loaded.state.phase !== 'sailing') return null
    // Atomic depart already set active — return it if it matches state
    if (active) return active.runId === loaded.state.activeRun ? active : null
    // No local active; check if we can claim the run
    if (!force && loaded.state.activeRun !== null) {
      // Vlastní přerušený run (záložka obnovena): sessionStorage claim musí souhlasit
      if (getClaim() !== loaded.state.activeRun) return null
      // Pokračujeme – startRun přepíše stale activeRun novým id
    }
    const id = runId()
    const req = buildRequest(id)
    if (!req || !apply({ type: 'startRun', runId: id })) return null
    active = req
    setClaim(id)
    _claimCh(id)
    return active
  }

  // Přijme výsledek aktivity. Vrací hodnotu výsledku nebo null při chybě.
  function receive(result) {
    const checked = acceptResult(result, active, loaded.state.lastApplied)
    if (!checked.ok || checked.value.runId !== loaded.state.activeRun) return null
    const value = checked.value
    if (value.status === 'retry') return value
    const route = routeMap.get(loaded.state.route)
    const isLastLeg = !route || loaded.state.leg >= route.legs.length - 1
    active = null
    if (advances(value)) {
      if (isLastLeg) {
        apply({ type: 'finishRoute', runId: value.runId, assisted: value.help === 'together', rewardId: route?.reward?.id })
        _releaseCh()
      } else {
        // Atomicky posune na další úsek a rovnou zarezervuje run (jeden zápis)
        const nextId = runId()
        apply({ type: 'nextLeg', runId: value.runId, assisted: value.help === 'together', nextRunId: nextId })
        const nextReq = buildRequest(nextId)
        if (nextReq) { active = nextReq; setClaim(nextId); _claimCh(nextId) }
        else _releaseCh()
      }
    } else {
      apply({ type: 'cancel', runId: value.runId })
      _releaseCh()
    }
    return value
  }

  // Zruší aktivní běh.
  function cancel() {
    if (!active) return
    const id = active.runId
    active = null
    _releaseCh()
    apply({ type: 'cancel', runId: id })
  }

  // Bezplatný návrat k molu (zachová odměny, přeruší plavbu).
  function returnHome() {
    active = null
    _releaseCh()
    apply({ type: 'returnHome' })
  }

  // Znovu načte stav z úložiště. Zachová active pokud stav stále odkazuje na náš run.
  function reload() {
    const prevRunId = active?.runId
    loaded = store.load(batch)
    if (active && loaded.state.activeRun !== prevRunId) active = null
  }

  return {
    get state() { return loaded.state },
    get status() { return loaded.status },
    get interrupted() { return !active && loaded.state.activeRun !== null },
    get activeRunId() { return active?.runId ?? null },
    availableRoutes,
    loadItem,
    unloadItem,
    delegate,
    recall: () => apply({ type: 'recall' }),
    depart,
    start,
    receive,
    cancel,
    returnHome,
    reload,
    restore() { store.resolve(batch, 'stored'); reload() },
  }
}
