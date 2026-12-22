import assert from 'node:assert/strict'
import { startFlight, solution, levelOf } from './games/story/activities/flight.js'
import { levelCount } from './games/flight.js'

// No storage may be touched: the adapter returns results only.
Object.defineProperty(globalThis, 'localStorage', { get() { throw Error('adapter must not use storage') } })

let n = 0
const req = (over = {}) => ({ version: 1, runId: 'f' + ++n, questId: 'beacon', stepId: 'route', game: 'flight', variant: 'lens-1',
  mode: 'story', difficulty: {}, seed: 7, ...over })
// Fake game: records how it is driven. finish is called by the test as the real game would.
function fake() {
  const g = { calls: [], busy: [] }
  g.mountGame = (o) => { g.o = o; return { preset: (s) => g.calls.push(['preset', s]), launch: () => { g.calls.push(['launch']); o.finish(true, 'ok') } } }
  return g
}
const start = (over = {}, extra = {}) => {
  const g = fake(), results = [], ctl = new AbortController()
  const a = startFlight({ request: req(over), stage: {}, controls: {}, signal: ctl.signal, onResult: r => results.push(r), mountGame: g.mountGame, busy: b => g.busy.push(b), ...extra })
  return { g, results, ctl, a }
}

// Every verified level has a solution, the default one asks for attempts.
for (let l = 1; l <= levelCount; l++) assert.ok(solution(l), 'solution ' + l)
assert.equal(levelOf(req()), 2)
assert.equal(levelOf(req({ difficulty: { level: 99 } })), null)

// Attempt: failure keeps the run open (retry), success ends it once.
{
  const { g, results, a } = start()
  assert.ok(a.ok)
  g.o.finish(false, 'mimo'); g.o.finish(false, 'mimo')
  assert.deepEqual(results.map(r => [r.status, r.attempts, r.help]), [['retry', 1, 'none'], ['retry', 2, 'none']])
  g.o.finish(true, 'hotovo')
  assert.deepEqual(results.at(-1), { version: 1, runId: a.request.runId, game: 'flight', status: 'solved', attempts: 3, help: 'none' })
  g.o.finish(true, 'dvakrát'); a.leave(); a.together()
  assert.equal(results.length, 3) // no second result
}
// Hint is recorded and sticks to the result.
{
  const { g, results, a } = start()
  assert.ok(a.hint().length > 10)
  g.o.finish(true, 'ok')
  assert.deepEqual([results[0].status, results[0].help], ['solved', 'hint'])
}
// Together presets visible story cargo and the controls. Only the player's launch counts.
{
  const { g, results, a } = start()
  assert.equal(g.o.storyLens, true)
  assert.equal(a.together(), true)
  assert.deepEqual(g.calls, [['preset', solution(2)]])
  assert.equal(a.attempts, 0)
  assert.deepEqual(results, [])
  g.o.finish(true, 'ok')
  assert.deepEqual([results[0].status, results[0].help, results[0].attempts], ['solved', 'together', 1])
  a.hint(); assert.equal(results.length, 1)
}
// Hint after together stays together.
{
  const { g, results, a } = start(); a.hint(); g.o.finish(false, 'x'); a.together()
  g.o.finish(false, 'x')
  assert.deepEqual(results.map(r => r.help), ['hint', 'together'])
}
// Leave: cancelled, no solved, attempts kept, once.
{
  const { g, results, a } = start()
  g.o.finish(false, 'x')
  assert.equal(a.leave().status, 'cancelled')
  assert.equal(a.leave(), null)
  g.o.finish(true, 'late')
  assert.deepEqual(results.map(r => r.status), ['retry', 'cancelled'])
  assert.equal(results[1].attempts, 1)
}
// Leaving without an attempt is also valid.
{
  const { results, a } = start()
  a.together()
  a.leave()
  assert.deepEqual(results.map(r => [r.status, r.attempts, r.help]), [['cancelled', 0, 'together']])
}
// Detach: after abort nothing is emitted.
{
  const { g, results, ctl, a } = start()
  ctl.abort(); g.o.finish(true, 'x'); a.leave(); a.together(); a.hint()
  assert.equal(results.length, 0)
}
// Reopening: applied runs and ended runs are refused, a new runId works.
{
  const first = start(); first.g.o.finish(true, 'x')
  const again = startFlight({ request: first.a.request, stage: {}, controls: {}, signal: new AbortController().signal, mountGame: fake().mountGame })
  assert.deepEqual(again, { ok: false, errors: ['duplicate'] })
  const r = req()
  for (const applied of [[r.runId], new Set([r.runId]), r.runId])
    assert.deepEqual(startFlight({ request: r, stage: {}, controls: {}, signal: new AbortController().signal, applied, mountGame: fake().mountGame }).errors, ['duplicate'])
  assert.ok(start().a.ok)
}
// Bad requests and other game or variant.
assert.deepEqual(start({ game: 'raft' }).a.errors, ['game-mismatch'])
assert.deepEqual(start({ variant: 'lens-2' }).a.errors, ['variant'])
assert.deepEqual(start({ difficulty: { level: 0 } }).a.errors, ['level'])
assert.deepEqual(start({ version: 2 }).a.errors, ['version'])
// Mount failure: unavailable, so the host can offer an alternative.
{
  const results = []
  const a = startFlight({ request: req(), stage: {}, controls: {}, signal: new AbortController().signal, onResult: r => results.push(r), mountGame() { throw Error('x') } })
  assert.equal(results[0].status, 'unavailable'); assert.equal(a.unavailable, true)
}
// Results carry only contract keys.
{ const { g, results } = start(); g.o.finish(true, 'x'); assert.deepEqual(Object.keys(results[0]).sort(), ['attempts', 'game', 'help', 'runId', 'status', 'version']) }
console.log('flight story adapter ok')
