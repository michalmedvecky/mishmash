import { reduce } from './expedition-state.js'
import { acceptResult, advances, validateRequest, VERSION } from './activities/contract.js'
import { load as defaultLoad, save as defaultSave, resolve as defaultResolve } from './expedition-store.js'

// store musí být expedition-specifický (createExpeditionStore z expedition-store.js);
// výchozí hodnota používá sdílené expedition úložiště oddělené od majáku.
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

  // Vypluje na zadané trase (náklad musí odpovídat requires trasy).
  function depart(routeId) {
    const route = routeMap.get(routeId)
    if (!route) return false
    if (!route.requires.every(item => loaded.state.cargo.includes(item))) return false
    return apply({ type: 'depart', route: routeId })
  }

  // Zahájí běh aktivity pro aktuální úsek. Vrací validovaný request nebo null.
  function start() {
    if (active || loaded.state.phase !== 'sailing') return null
    const route = routeMap.get(loaded.state.route)
    if (!route) return null
    const leg = route.legs[loaded.state.leg]
    if (!leg) return null
    const checked = validateRequest({
      version: VERSION,
      runId: runId(),
      questId: chapter.id,
      stepId: `${route.id}-${leg.id}`,
      game: 'expedition',
      variant: `${route.id}-${leg.id}`,
      mode: 'story',
      difficulty: {},
      seed: loaded.state.revision,
    })
    if (!checked.ok || !apply({ type: 'startRun', runId: checked.value.runId })) return null
    active = checked.value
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
      } else {
        apply({ type: 'nextLeg', runId: value.runId, assisted: value.help === 'together' })
      }
    } else {
      apply({ type: 'cancel', runId: value.runId })
    }
    return value
  }

  // Zruší aktivní běh.
  function cancel() {
    if (!active) return
    const id = active.runId
    active = null
    apply({ type: 'cancel', runId: id })
  }

  // Bezplatný návrat k molu (zachová odměny, přeruší plavbu).
  function returnHome() {
    active = null
    apply({ type: 'returnHome' })
  }

  // Znovu načte stav z úložiště.
  function reload() {
    active = null
    loaded = store.load(batch)
  }

  return {
    get state() { return loaded.state },
    get status() { return loaded.status },
    get interrupted() { return !active && loaded.state.activeRun !== null },
    availableRoutes,
    loadItem,
    unloadItem,
    depart,
    start,
    receive,
    cancel,
    returnHome,
    reload,
    restore() { store.resolve(batch, 'stored'); reload() },
  }
}
