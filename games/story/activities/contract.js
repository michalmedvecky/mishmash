// Story activity interface v1, see docs/ACTIVITY_SDK.md.
// Pure functions without DOM or storage, so the orchestrator, the state machine
// and adapters in 3D and 2D share one rule. Nothing here touches pilot metrics.

export const VERSION = 1
export const STATUSES = Object.freeze(['solved', 'retry', 'cancelled', 'unavailable'])
export const HELP = Object.freeze(['none', 'hint', 'together'])
export const MODES = Object.freeze(['story'])

const REQUEST_KEYS = ['version', 'runId', 'questId', 'stepId', 'game', 'variant', 'mode', 'difficulty', 'seed']
// The result carries only these keys, so no personal data can travel with it.
const RESULT_KEYS = ['version', 'runId', 'game', 'status', 'attempts', 'help']
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isId = (v) => typeof v === 'string' && ID.test(v)

function shape(message, keys, errors) {
  if (!isObject(message)) {
    errors.push('not-object')
    return false
  }
  for (const k of Object.keys(message)) if (!keys.includes(k)) errors.push(`unknown-key:${k}`)
  if (message.version !== VERSION) errors.push('version')
  return true
}

function verdict(errors, message, keys) {
  if (errors.length) return { ok: false, errors }
  const value = {}
  for (const k of keys) value[k] = k === 'difficulty' ? Object.freeze({ ...message[k] }) : message[k]
  return { ok: true, value: Object.freeze(value) }
}

/** Checks an activity request built by the orchestrator. */
export function validateRequest(request) {
  const errors = []
  if (!shape(request, REQUEST_KEYS, errors)) return { ok: false, errors }
  for (const k of ['runId', 'questId', 'stepId', 'game', 'variant']) if (!isId(request[k])) errors.push(k)
  if (!MODES.includes(request.mode)) errors.push('mode')
  const d = request.difficulty
  if (!isObject(d) || !Object.values(d).every((v) => ['number', 'string', 'boolean'].includes(typeof v)
    && (typeof v !== 'number' || Number.isFinite(v)))) errors.push('difficulty')
  if (!Number.isSafeInteger(request.seed)) errors.push('seed')
  return verdict(errors, request, REQUEST_KEYS)
}

/**
 * Checks a result returned by an adapter on its own (version, values, attempts).
 * Use acceptResult to also check that it belongs to the active run.
 */
export function validateResult(result) {
  const errors = []
  if (!shape(result, RESULT_KEYS, errors)) return { ok: false, errors }
  if (!isId(result.runId)) errors.push('runId')
  if (!isId(result.game)) errors.push('game')
  if (!STATUSES.includes(result.status)) errors.push('status')
  if (!HELP.includes(result.help)) errors.push('help')
  const a = result.attempts
  if (!Number.isSafeInteger(a) || a < 0) errors.push('attempts')
  else if (result.status === 'solved' && a < 1) errors.push('attempts-solved')
  return verdict(errors, result, RESULT_KEYS)
}

/**
 * Accepts a result only for the active run and its route (game).
 * active: the validated request of the running activity, or null after a switch or return.
 * applied: runIds already applied to the world, to refuse duplicates. Accepts an array,
 * a Set, or a single runId string or null, such as lastApplied of the story state.
 */
export function acceptResult(result, active, applied = []) {
  const checked = validateResult(result)
  if (!checked.ok) return checked
  const errors = []
  const done = applied instanceof Set ? applied
    : new Set(typeof applied === 'string' ? [applied] : applied ?? [])
  if (!active) errors.push('no-active-run')
  else {
    if (checked.value.runId !== active.runId) errors.push('run-mismatch')
    if (checked.value.game !== active.game) errors.push('game-mismatch')
  }
  if (done.has(checked.value.runId)) errors.push('duplicate')
  return errors.length ? { ok: false, errors } : checked
}

/** Only solved moves the route on; together unlocks the same story as alone. */
export const advances = (result) => result?.status === 'solved'
