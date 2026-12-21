// Adapter lens-1 for Létající dílna (docs/ACTIVITY_SDK.md). It wraps the existing flight game,
// so the 2D drawing and the optional 3D scene stay as they are and decide success the same way.
// It never writes pilot metrics or the series, only returns results of activity interface v1.
import { acceptResult, validateRequest, validateResult } from './contract.js'
import { mount, levelCount, levelRoute, flightRun } from '../../flight.js'

export const GAME = 'flight'
export const VARIANT = 'lens-1'
// lens-1 maps to the second task of the game: a headwind with three gates, two verified solutions.
export const DEFAULT_LEVEL = 2
export const HINT = 'Nejdřív dolaď sklon podle prvního kruhu. Když ho trefíš, zkus pro vzdálenější kruhy měnit jen motor.'

// Runs that already ended in this page, so reopening the same run cannot return a second result.
const ended = new Set()

/** The level (1-based) a request asks for; difficulty.level may pick another verified task. */
export function levelOf(request) {
  const n = request.difficulty?.level ?? DEFAULT_LEVEL
  return Number.isSafeInteger(n) && n >= 1 && n <= levelCount ? n : null
}

/** Settings that pass the level in every wind (pure, from the same rules as the flight). */
export function solution(level) {
  const route = levelRoute(level - 1)
  const winds = route.alternate ? [route.wind, route.alternate] : [route.wind]
  for (let angle = 1; angle <= 6; angle++) for (let power = 1; power <= 6; power++)
    for (let flaps = 0; flaps < (route.gust ? 3 : 1); flaps++) for (let drop = 0; drop < (route.cargo ? 3 : 1); drop++) {
      const state = { angle, power, flaps, drop }
      if (winds.every(w => { const r = flightRun(route, state, w); return r.miss < 0 && r.delivered }))
        return route.gust || route.cargo
          ? { angle, power, ...(route.gust && { flaps }), ...(route.cargo && { drop }) }
          : { angle, power }
    }
  return null
}

/**
 * Starts the activity. Returns {ok:false, errors} when it cannot run (bad request, other game,
 * run already applied), otherwise a controller. onResult gets validated results:
 * retry after a failed attempt, then one final solved, cancelled or unavailable.
 * applied: runIds already applied to the world (array, Set or lastApplied).
 */
export function startFlight({ request, stage, controls, signal, onResult, applied = [], busy = () => {},
  change = () => {}, feedback = () => {}, mountGame = mount }) {
  const checked = validateRequest(request)
  if (!checked.ok) return checked
  const req = checked.value
  const errors = []
  if (req.game !== GAME) errors.push('game-mismatch')
  if (req.variant !== VARIANT) errors.push('variant')
  const level = levelOf(req)
  if (level === null) errors.push('level')
  const done = applied instanceof Set ? applied : new Set(typeof applied === 'string' ? [applied] : applied ?? [])
  if (done.has(req.runId) || ended.has(req.runId)) errors.push('duplicate')
  if (errors.length) return { ok: false, errors }

  let attempts = 0
  let help = 'none'
  let final = false
  let handle = null
  const alive = () => !final && !signal.aborted

  function emit(status) {
    if (signal.aborted) return null
    const result = { version: 1, runId: req.runId, game: GAME, status, attempts, help }
    const accepted = acceptResult(result, req, [...done])
    if (!accepted.ok) return null
    if (status !== 'retry') { final = true; ended.add(req.runId); busy(false) }
    onResult?.(accepted.value)
    return accepted.value
  }

  function finish(success, message) {
    if (!alive()) return
    busy(false)
    attempts++
    feedback(message, success)
    emit(success ? 'solved' : 'retry')
  }

  try {
    handle = mountGame({ stage, controls, level: level - 1, signal,
      change: (...a) => { if (alive()) change(...a) }, finish, busy })
  } catch {
    emit('unavailable')
    return { ok: true, unavailable: true, request: req, hint() {}, together() { return false }, leave() {}, get attempts() { return attempts } }
  }

  return {
    ok: true,
    request: req,
    get attempts() { return attempts },
    get help() { return help },
    get done() { return final },
    /** Opens the advice. Together stays more helpful than a hint. */
    hint() {
      if (!alive()) return null
      if (help === 'none') help = 'hint'
      return HINT
    },
    /** Finishes together: the helper's settings are set and flown; unlocks the same story. */
    together() {
      if (!alive()) return false
      const settings = solution(level)
      if (!settings || !handle) return false
      help = 'together'
      busy(false)
      handle.preset(settings)
      handle.launch()
      return true
    },
    /** Safe leave: a cancelled result, nothing is reset and nothing is recorded. */
    leave() {
      if (!alive()) return null
      return emit('cancelled')
    },
  }
}

/** Re-checks a result an adapter produced; handy for hosts that store it. */
export const check = validateResult
