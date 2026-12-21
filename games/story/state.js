// Čistý reducer příběhového stavu majáku (issue #4). Bez DOM, úložiště a času.
// Tvar stavu viz docs/DATA_MODEL.md. Fáze viz docs/GAME_DESIGN.md.

export const VERSION = 1
export const ROUTES = ['air', 'raft']
export const PHASES = ['sleeping', 'signal', 'route', 'lens', 'home']

export function initialState() {
  return { version: VERSION, revision: 0, quest: 'beacon', phase: 'sleeping', route: null,
    activeRun: null, lens: 0, lastApplied: null, assisted: false }
}

// Ozdoba u mola plyne z trasy; bez dokončeného domova žádná.
export function ornament(state) {
  if (state.phase !== 'home') return null
  return state.route === 'air' ? 'windsock' : state.route === 'raft' ? 'tether' : null
}

// Vrací nový stav s revision+1, nebo původní objekt, pokud událost nic nemění.
function next(state, patch) {
  return { ...state, ...patch, revision: state.revision + 1 }
}

/**
 * Události:
 *  accept                       sleeping -> signal
 *  chooseRoute {route}          signal|route -> route (i změna volby; zneplatní rozpracovaný běh)
 *  startRun {runId}             route: zaeviduje aktivní běh
 *  cancel {runId}               route: zruší aktivní běh (jiné ID ignoruje)
 *  interrupt                    route: přerušení aktivity, zahodí aktivní běh
 *  complete {runId, assisted}   route -> lens, pouze pro aktivní runId; přidá právě jednu čočku
 *  insertLens                   lens -> home; čočku spotřebuje jednou
 */
export function reduce(state, event) {
  switch (event && event.type) {
    case 'accept':
      return state.phase === 'sleeping' ? next(state, { phase: 'signal' }) : state
    case 'chooseRoute': {
      if (!ROUTES.includes(event.route)) return state
      if (state.phase !== 'signal' && state.phase !== 'route') return state
      if (state.phase === 'route' && state.route === event.route) return state
      return next(state, { phase: 'route', route: event.route, activeRun: null })
    }
    case 'startRun': {
      if (state.phase !== 'route' || typeof event.runId !== 'string' || !event.runId) return state
      if (state.activeRun === event.runId || state.lastApplied === event.runId) return state
      return next(state, { activeRun: event.runId })
    }
    case 'cancel':
      if (state.phase !== 'route' || state.activeRun === null || event.runId !== state.activeRun) return state
      return next(state, { activeRun: null })
    case 'interrupt':
      return state.phase === 'route' && state.activeRun !== null ? next(state, { activeRun: null }) : state
    case 'complete': {
      if (state.phase !== 'route' || state.activeRun === null || event.runId !== state.activeRun) return state
      return next(state, { phase: 'lens', lens: 1, activeRun: null, lastApplied: event.runId, assisted: event.assisted === true })
    }
    case 'insertLens':
      return state.phase === 'lens' && state.lens === 1 ? next(state, { phase: 'home', lens: 0 }) : state
    default:
      return state
  }
}
