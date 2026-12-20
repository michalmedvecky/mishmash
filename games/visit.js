import { record } from './metrics.js'

// IDs only correlate events within a loaded page. No device ID or wall-clock time.
const session = crypto.getRandomValues(new Uint32Array(2)).join('-')
let serial = 0

export function beginVisit(task, entry, entered, controls, signal) {
  const base = { ...task, study: 1, session, visit: session + '-' + ++serial }
  let elapsed = 0
  let since = document.hidden ? null : performance.now()
  function visibleTime() {
    return Math.round(elapsed + (since === null ? 0 : performance.now() - since))
  }
  document.addEventListener('visibilitychange', () => {
    elapsed = visibleTime()
    since = document.hidden ? null : performance.now()
  }, { signal })
  let submitted
  controls.addEventListener('click', event => {
    if (event.target.closest('button.primary')) submitted = visibleTime()
  }, {capture: true, signal})
  record({ ...base, entry, type: entered ? 'open' : 'task' })
  return {
    base,
    submissionTime: () => submitted ?? visibleTime(),
    exit(destination, toLevel) {
      record({ ...base, type: 'exit', destination, toLevel, activeMs: visibleTime() })
    },
  }
}
