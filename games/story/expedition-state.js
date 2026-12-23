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
    tik: { job: null, drawings: [] },  // job: věc půjčená Tikovi, drawings: hotové nákresy (issue #19)
  }
}

function next(state, patch) {
  return { ...state, ...patch, revision: state.revision + 1 }
}

// Herní den končí dokončenou herní akcí, nikdy hodinami. Tik odevzdá nákres a věc je zpátky.
// Bez práce se nic nemění, takže další akce nemůže přidat druhý nákres.
function endDay({ job, drawings }) {
  return { job: null, drawings: job === null || drawings.includes(job) ? drawings : [...drawings, job] }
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
 *  delegate {item}                      packing: půjčí věc Tikovi (z mola i z voru), do konce herního dne chybí
 *  recall                               packing: vezme věc zpátky, práce se zruší bez nákresu
 *  endDay                               vyřešená úloha mimo expedici ukončí herní den
 *                                       (nextLeg a finishRoute ho končí samy, stejným zápisem)
 */
export function reduce(state, event) {
  switch (event?.type) {
    case 'loadItem': {
      if (state.phase !== 'packing') return state
      const { item } = event
      if (typeof item !== 'string' || !item) return state
      if (state.cargo.includes(item) || state.tik.job === item) return state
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
        tik: endDay(state.tik),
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
        tik: endDay(state.tik),
        rewards,
        assisted: event.assisted === true,
      })
    }
    case 'returnHome': {
      if (state.phase !== 'sailing') return state
      return next(state, { phase: 'packing', route: null, leg: 0, activeRun: null })
    }
    case 'delegate': {
      if (state.phase !== 'packing' || state.tik.job !== null) return state
      const { item } = event
      if (typeof item !== 'string' || !item || state.tik.drawings.includes(item)) return state
      return next(state, {
        cargo: state.cargo.filter(id => id !== item),
        tik: { ...state.tik, job: item },
      })
    }
    case 'recall': {
      if (state.phase !== 'packing' || state.tik.job === null) return state
      return next(state, { tik: { ...state.tik, job: null } })
    }
    case 'endDay': {
      if (state.tik.job === null) return state
      return next(state, { tik: endDay(state.tik) })
    }
    default:
      return state
  }
}
