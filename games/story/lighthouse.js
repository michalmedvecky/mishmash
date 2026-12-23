import { reduce } from './state.js'
import { acceptResult, advances, validateRequest, VERSION } from './activities/contract.js'

export function createBeacon({ chapter, batch, store, runId = () => `beacon-${crypto.getRandomValues(new Uint32Array(4)).join('-')}` }) {
  let loaded = store.load(batch)
  let active = null

  function apply(event) {
    const state = reduce(loaded.state, event)
    if (state === loaded.state) return false
    const result = store.save(batch, state)
    const status = result.saved ? 'stored' : result.status
    loaded = { state, status }
    return true
  }

  function start(difficulty = {}) {
    if (active || loaded.state.phase !== 'route') return null
    const route = chapter.routes.find(({ id }) => id === loaded.state.route)
    const checked = validateRequest({
      version: VERSION, runId: runId(), questId: chapter.id, stepId: 'route',
      game: route.activity, variant: route.variant, mode: 'story', difficulty,
      seed: loaded.state.revision,
    })
    if (!checked.ok || !apply({ type: 'startRun', runId: checked.value.runId })) return null
    active = checked.value
    return active
  }

  function receive(result) {
    const checked = acceptResult(result, active, loaded.state.lastApplied)
    if (!checked.ok || checked.value.runId !== loaded.state.activeRun) return null
    const value = checked.value
    if (value.status === 'retry') return value
    active = null
    apply(advances(value)
      ? { type: 'complete', runId: value.runId, assisted: value.help === 'together' }
      : { type: 'cancel', runId: value.runId })
    return value
  }

  function cancel() {
    if (!active) return
    const runId = active.runId
    active = null
    apply({ type: 'cancel', runId })
  }

  function reload() {
    active = null
    loaded = store.load(batch)
  }

  return {
    get state() { return loaded.state },
    get status() { return loaded.status },
    get interrupted() { return !active && loaded.state.activeRun !== null },
    accept: () => apply({ type: 'accept' }),
    chooseRoute: route => apply({ type: 'chooseRoute', route }),
    switchRoute() { active = null; apply({ type: 'switchRoute' }) },
    insertLens: () => apply({ type: 'insertLens' }),
    start, receive, cancel, reload,
    restore() { store.resolve(batch, 'stored'); reload() },
  }
}
