import assert from 'node:assert/strict'
import { engagement } from './games/engagement.js'

const visit = (id, level, options = {}) => ({
  type: 'open', study: 1, visit: id, session: 'page', level,
  entry: 'direct', replay: false, levelCount: 6, ...options,
})
const attempt = (entry, success, activeMs, changed = null) => ({
  ...entry, type: 'attempt', success, activeMs, changed,
})
const exit = (entry, destination, toLevel) => ({ ...entry, type: 'exit', destination, toLevel })

const first = visit('first', 1, { entry: 'home' })
const second = visit('second', 2, { entry: 'next', type: 'task' })
const third = visit('third', 3, { entry: 'level', type: 'task' })
const afterReload = visit('afterReload', 3, { entry: 'return', session: 'reloaded' })
const looked = visit('looked', 3, { entry: 'home', session: 'reloaded' })
const returned = visit('returned', 3, { entry: 'home', session: 'reloaded' })
const replay = visit('replay', 1, { entry: 'level', session: 'reloaded', type: 'task', replay: true })
const replayLook = visit('replayLook', 2, { entry: 'level', session: 'reloaded', type: 'task', replay: true })
const final = visit('final', 15, { levelCount: 15 })
const legacy = visit('legacy', 1, { study: undefined, entry: 'home' })

const events = [
  legacy, attempt(legacy, true, 250_000),
  first, attempt(first, false, 1_000), attempt(first, false, 1_800, ['angle']),
  attempt(first, true, 2_500, []), attempt(first, true, 2_600, ['wind']), exit(first, 'level', 2),
  second, attempt(second, true, 3_000), exit(second, 'level', 3),
  third,
  afterReload, attempt(afterReload, false, 2_000),
  looked, exit(looked, 'home'),
  returned, attempt(returned, false, 5_000), attempt(returned, false, 7_000), exit(returned, 'level', 1),
  replay, attempt(replay, true, -1), attempt(replay, true, 6_000, []), exit(replay, 'level', 2),
  replayLook,
  final, attempt(final, true, 0),
]
assert.deepEqual(engagement(events), {
  visits: 9,
  playedVisits: 6,
  firstAttempt: { count: 5, eligible: 6, medianMs: 2_000 },
  homeReturn: { count: 1, eligible: 2 },
  nextAfterWin: { count: 1, eligible: 2 },
  exitAfterLoss: { count: 1, eligible: 2, unknown: 1 },
  afterLoss: { changed: 1, same: 1, eligible: 2, unknown: 1 },
  replaySolved: { count: 1, eligible: 2 },
})

const old = visit('old', 1, { study: undefined })
const home = visit('home', 1, { entry: 'home' })
assert.deepEqual(engagement([old, attempt(old, true, 57), home, attempt(home, false, 80)]).homeReturn, {
  count: 0, eligible: 0,
})
assert.deepEqual(engagement([old, attempt(old, true, 57)]).firstAttempt, {
  count: 0, eligible: 0, medianMs: null,
})

const large = visit('large', 14, { levelCount: 15 })
const largeNext = visit('large-next', 15, { entry: 'level', levelCount: 15 })
const advance = [large, attempt(large, true, 5), exit(large, 'level', 15)]
assert.deepEqual(engagement([...advance, largeNext, attempt(largeNext, false, 10)]).nextAfterWin, {
  count: 1, eligible: 1,
})
const solvedNext = { ...largeNext, replay: true }
const historyNext = { ...largeNext, entry: 'return' }
const otherSessionNext = { ...largeNext, session: 'another-page' }
for (const other of [solvedNext, historyNext, otherSessionNext]) {
  assert.deepEqual(engagement([...advance, other, attempt(other, false, 10)]).nextAfterWin, {
    count: 0, eligible: 1,
  })
}
assert.deepEqual(engagement([...advance, largeNext, attempt(largeNext, false, 10)]).firstAttempt, {
  count: 2, eligible: 2, medianMs: 7.5,
})

console.log('Přehled návštěv, pokusů a návratů funguje.')
