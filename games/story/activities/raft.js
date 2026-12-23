// Adapter lens-1 for the raft (issue #7, interface v1 in docs/ACTIVITY_SDK.md).
// Wraps the pilot game games/raft.js without changing it. The pilot levels and their
// metrics stay untouched: this adapter passes its own change/finish/busy callbacks, so
// nothing here reaches games/play.js, progress or the local pilot results.
import { validateRequest, VERSION } from './contract.js'

export const GAME = 'raft'
export const VARIANT = 'lens-1'
// lens-1 maps to the pilot task "stone must go left, balance exactly" (pilot level index 1).
export const PILOT_LEVEL = 1
// One verified solution (crate 1, stone -3, basket 3): left 2*3 = 6, right 3*1 + 1*3 = 6.
export const SOLUTION = Object.freeze({ crate: 1, stone: -3, basket: 3 })
// Verified solutions per pilot level (1-based) that difficulty.level may ask for.
export const SOLUTIONS = Object.freeze({
  1: Object.freeze({ crate: 1, stone: -2, basket: 2 }),
  2: SOLUTION,
  6: Object.freeze({ crate: 2, stone: -2, basket: 3 }),
})
const SHARED_HINT = 'Spočítej body každé strany: váha krát číslo místa.'
export const HINT = 'Kámen patří nalevo. Spočítej body každé strany: váha krát číslo místa.'
export const ALTERNATIVE = 'Vor teď nejde spustit. Zkus druhou cestu, nebo se vrať k majáku.'

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i
const HELP_RANK = { none: 0, hint: 1, together: 2 }

/**
 * Mounts the lens-1 task into stage/controls and reports one result per attempt outcome:
 * retry (failed attempt, stay and try again), solved, cancelled or unavailable.
 * Solved, cancelled and unavailable end the run: the adapter then removes all listeners.
 * Resolves to { dispose, cancel, hint, together }. dispose() ends silently (no result).
 * `signal` (optional) disposes the adapter too, as when the player switches route.
 * `feedback(text, attempt, cue)` (optional) lets the host display messages. `attempt` marks attempt details,
 * `cue` is hint or together when the player asked for help.
 */
export async function mountRaftLens({ stage, controls, request, onResult, signal, game, feedback }) {
  const checked = validateRequest(request)
  const runId = checked.ok ? checked.value.runId : ID.test(request?.runId ?? '') ? request.runId : null
  const own = new AbortController()
  const guard = own.signal
  let finished = false
  let attempts = 0
  let help = 'none'
  let status

  const noop = { dispose() {}, cancel() {}, hint() {}, together() {} }
  const message = (text, attempt = false, cue) => {
    if (finished) return
    if (feedback) feedback(text, attempt, cue)
    else if (status) status.textContent = text
  }
  // Ends the run exactly once: removes every listener, including the one on the outer signal.
  // After this the adapter never writes to stage or controls again, so whatever the host
  // renders from onResult (or the alternative shown by unavailable) stays.
  const end = (clear) => {
    if (finished) return false
    finished = true
    signal?.removeEventListener('abort', dispose)
    own.abort()
    if (clear) { stage.replaceChildren(); controls.replaceChildren() }
    return true
  }
  function dispose() { end(true) }
  const report = (state) => {
    if (finished || runId === null) return
    const result = { version: VERSION, runId, game: GAME, status: state, attempts, help }
    end(true)
    onResult?.(result)
  }
  const unavailable = () => {
    if (finished) return noop
    // The alternative is drawn before control passes to the host; the host may replace it.
    stage.replaceChildren()
    controls.innerHTML = `<p role="status">${ALTERNATIVE}</p>`
    const result = runId === null ? null
      : { version: VERSION, runId, game: GAME, status: 'unavailable', attempts, help }
    end(false)
    if (result) onResult?.(result)
    return noop
  }

  if (!checked.ok || request.game !== GAME || request.variant !== VARIANT) return unavailable()
  const level = checked.value.difficulty.level ?? PILOT_LEVEL + 1
  if (!Object.hasOwn(SOLUTIONS, level)) return unavailable()
  if (signal?.aborted) { dispose(); return noop }
  signal?.addEventListener('abort', dispose, { once: true })

  let mount = game
  try {
    mount ??= (await import('../../raft.js')).mount
  } catch {
    return unavailable()
  }
  if (finished || guard.aborted) return noop

  const raise = (level) => { if (HELP_RANK[level] > HELP_RANK[help]) help = level }
  const locked = []
  const busy = (on) => {
    if (on) {
      for (const el of controls.querySelectorAll('button:enabled:not([data-story=leave]),select:enabled')) { el.disabled = true; locked.push(el) }
    } else for (const el of locked.splice(0)) el.disabled = false
  }
  const finish = (success, why) => {
    if (finished || guard.aborted) return
    message(why, true)
    busy(false)
    attempts += 1
    if (success) report('solved')
    else { const result = { version: VERSION, runId, game: GAME, status: 'retry', attempts, help }; if (runId !== null) onResult?.(result) }
  }

  try {
    mount({
      stage, controls, level: level - 1, signal: guard, busy, storyLens: true,
      change: () => {}, finish,
    })
  } catch {
    return unavailable()
  }

  const bar = document.createElement('div')
  bar.className = 'story-help'
  bar.innerHTML = '<button type="button" data-story="hint">Nápověda</button>' +
    '<button type="button" data-story="together">Udělejme to spolu</button>' +
    '<button type="button" data-story="leave">Odejít</button>'
  if (!feedback) {
    bar.insertAdjacentHTML('beforeend', '<p role="status" data-story="status"></p>')
    status = bar.querySelector('[data-story=status]')
  }
  controls.append(bar)

  const cancel = () => report('cancelled')
  const hint = () => { raise('hint'); message(level === PILOT_LEVEL + 1 ? HINT : SHARED_HINT, false, 'hint') }
  const together = () => {
    if (finished) return
    raise('together')
    for (const [key, slot] of Object.entries(SOLUTIONS[level])) {
      const select = controls.querySelector(`select[name="${key}"]`)
      if (!select) continue
      select.value = String(slot)
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    message('Pip: Náklad je vyvážený. Až budeš chtít, pusť vor.', false, 'together')
  }
  const wire = { hint, together, leave: cancel }
  for (const button of bar.querySelectorAll('button')) {
    button.addEventListener('click', () => wire[button.dataset.story](), { signal: guard })
  }
  return { dispose, cancel, hint, together }
}
