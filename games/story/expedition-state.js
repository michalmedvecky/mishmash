// Čistý reducer stavu expedice (issue #14). Bez DOM, úložiště a času.

export const VERSION = 1
export const CAPACITY = 2

export function initialState() {
  return {
    version: VERSION,
    revision: 0,
    quest: 'expedition',
    phase: 'packing',   // 'packing' | 'sailing'
    cargo: [],          // item ids naložené na vor (max CAPACITY)
    route: null,        // id trasy při plavbě
    leg: 0,             // index aktuálního úseku (0-based)
    activeRun: null,    // id probíhajícího běhu aktivity
    lastApplied: null,  // id naposledy dokončeného běhu (chrání před duplikáty)
    rewards: [],        // id sebraných odměn (přetrvává přes návraty)
    assisted: false,    // posledni dokončení bylo asistované
  }
}

function next(state, patch) {
  return { ...state, ...patch, revision: state.revision + 1 }
}

/**
 * Události:
 *  loadItem {item}                      packing: přidá předmět na vor
 *  unloadItem {item}                    packing: odebere předmět z voru
 *  depart {route}                       packing -> sailing: vypluje na trase
 *  startRun {runId}                     sailing: zahájí běh aktivity
 *  cancel {runId}                       sailing: zruší aktivní běh
 *  interrupt                            sailing: přeruší aktivní běh
 *  nextLeg {runId, assisted}            sailing: dokončí úsek, pokračuje dalším
 *  finishRoute {runId, assisted, rewardId}  sailing -> packing: dokončí poslední úsek trasy
 *  returnHome                           sailing -> packing: bezplatný návrat k molu
 */
export function reduce(state, event) {
  switch (event?.type) {
    case 'loadItem': {
      if (state.phase !== 'packing') return state
      const { item } = event
      if (typeof item !== 'string' || !item) return state
      if (state.cargo.includes(item)) return state
      if (state.cargo.length >= CAPACITY) return state
      return next(state, { cargo: [...state.cargo, item] })
    }
    case 'unloadItem': {
      if (state.phase !== 'packing') return state
      const { item } = event
      if (!state.cargo.includes(item)) return state
      return next(state, { cargo: state.cargo.filter(id => id !== item) })
    }
    case 'depart': {
      if (state.phase !== 'packing') return state
      const { route, runId: startRunId } = event
      if (typeof route !== 'string' || !route) return state
      if (startRunId !== undefined) {
        if (typeof startRunId !== 'string' || !startRunId) return state
        if (state.lastApplied === startRunId) return state
      }
      return next(state, { phase: 'sailing', route, leg: 0, activeRun: startRunId ?? null })
    }
    case 'startRun': {
      if (state.phase !== 'sailing') return state
      const { runId } = event
      if (typeof runId !== 'string' || !runId) return state
      if (state.activeRun === runId || state.lastApplied === runId) return state
      return next(state, { activeRun: runId })
    }
    case 'cancel': {
      if (state.phase !== 'sailing' || state.activeRun === null) return state
      if (event.runId !== state.activeRun) return state
      return next(state, { activeRun: null })
    }
    case 'interrupt': {
      if (state.phase !== 'sailing' || state.activeRun === null) return state
      return next(state, { activeRun: null })
    }
    case 'nextLeg': {
      if (state.phase !== 'sailing' || state.activeRun === null) return state
      if (event.runId !== state.activeRun) return state
      const { nextRunId } = event
      if (nextRunId !== undefined) {
        if (typeof nextRunId !== 'string' || !nextRunId) return state
        if (state.lastApplied === nextRunId) return state
      }
      return next(state, {
        leg: state.leg + 1,
        activeRun: nextRunId ?? null,
        lastApplied: event.runId,
        assisted: event.assisted === true,
      })
    }
    case 'finishRoute': {
      if (state.phase !== 'sailing' || state.activeRun === null) return state
      if (event.runId !== state.activeRun) return state
      const rewardId = typeof event.rewardId === 'string' ? event.rewardId : state.route
      const rewards = state.rewards.includes(rewardId)
        ? state.rewards
        : [...state.rewards, rewardId]
      return next(state, {
        phase: 'packing',
        route: null,
        leg: 0,
        activeRun: null,
        lastApplied: event.runId,
        rewards,
        assisted: event.assisted === true,
      })
    }
    case 'returnHome': {
      if (state.phase !== 'sailing') return state
      return next(state, { phase: 'packing', route: null, leg: 0, activeRun: null })
    }
    default:
      return state
  }
}
