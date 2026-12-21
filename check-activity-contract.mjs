import assert from 'node:assert/strict'
import { acceptResult, advances, STATUSES, validateRequest, validateResult } from './games/story/activities/contract.js'

// Synthetic messages from docs/ACTIVITY_SDK.md.
const request = {
  version: 1, runId: 'r17', questId: 'beacon', stepId: 'route', game: 'raft', variant: 'lens-1',
  mode: 'story', difficulty: { cargoSlots: 2 }, seed: 41,
}
const result = (over = {}) => ({ version: 1, runId: 'r17', game: 'raft', status: 'solved', attempts: 2, help: 'hint', ...over })
const errors = (r) => (r.ok ? [] : r.errors)

// Request
const req = validateRequest(request)
assert.ok(req.ok)
assert.deepEqual(req.value, request)
assert.ok(Object.isFrozen(req.value) && Object.isFrozen(req.value.difficulty))
assert.deepEqual(errors(validateRequest({ ...request, version: 2 })), ['version'])
assert.deepEqual(errors(validateRequest({ ...request, version: '1' })), ['version'])
assert.deepEqual(errors(validateRequest({ ...request, runId: '' })), ['runId'])
assert.deepEqual(errors(validateRequest({ ...request, mode: 'free' })), ['mode'])
assert.deepEqual(errors(validateRequest({ ...request, seed: 1.5 })), ['seed'])
assert.deepEqual(errors(validateRequest({ ...request, difficulty: [2] })), ['difficulty'])
assert.deepEqual(errors(validateRequest({ ...request, difficulty: { slots: { x: 1 } } })), ['difficulty'])
assert.deepEqual(errors(validateRequest({ ...request, difficulty: { slots: NaN } })), ['difficulty'])
assert.deepEqual(errors(validateRequest({ ...request, childName: 'X' })), ['unknown-key:childName'])
assert.deepEqual(errors(validateRequest({ ...request, game: undefined })), ['game'])
for (const bad of [null, [], 'r17', 17]) assert.deepEqual(errors(validateRequest(bad)), ['not-object'])

// All four states
const seen = []
for (const status of STATUSES) {
  for (const help of ['none', 'hint', 'together']) {
    const r = validateResult(result({ status, help }))
    assert.ok(r.ok, `${status}/${help}`)
    assert.equal(advances(r.value), status === 'solved')
  }
  // Only solved needs an attempt; the others may end before any.
  assert.equal(validateResult(result({ status, attempts: 0 })).ok, status !== 'solved')
  seen.push(status)
}
assert.deepEqual(seen, ['solved', 'retry', 'cancelled', 'unavailable'])
assert.deepEqual(errors(validateResult(result({ status: 'failed' }))), ['status'])
assert.deepEqual(errors(validateResult(result({ help: 'answer' }))), ['help'])
// Solving together unlocks the same story as solving alone.
assert.equal(advances(validateResult(result({ help: 'together' })).value), true)

// Invalid attempt counts
assert.deepEqual(errors(validateResult(result({ attempts: 0 }))), ['attempts-solved'])
for (const attempts of [-1, 1.5, '2', NaN, Infinity, null, undefined, 2 ** 53]) {
  for (const status of STATUSES) assert.deepEqual(errors(validateResult(result({ status, attempts }))), ['attempts'], `${status} ${String(attempts)}`)
}

// Version and no personal data in the result
assert.deepEqual(errors(validateResult(result({ version: 0 }))), ['version'])
assert.deepEqual(errors(validateResult(result({ version: undefined }))), ['version'])
assert.deepEqual(errors(validateResult(result({ player: 'Anna' }))), ['unknown-key:player'])
assert.deepEqual(Object.keys(validateResult(result()).value).sort(), ['attempts', 'game', 'help', 'runId', 'status', 'version'])

// Result belongs to the active run and route
const active = req.value
assert.ok(acceptResult(result(), active).ok)
assert.deepEqual(errors(acceptResult(result({ runId: 'r16' }), active)), ['run-mismatch'])
assert.deepEqual(errors(acceptResult(result({ game: 'flight' }), active)), ['game-mismatch'])
assert.deepEqual(errors(acceptResult(result(), null)), ['no-active-run'])
assert.deepEqual(errors(acceptResult(result(), active, ['r17'])), ['duplicate'])
assert.deepEqual(errors(acceptResult(result(), active, new Set(['r17']))), ['duplicate'])
assert.ok(acceptResult(result(), active, ['r16']).ok)
// lastApplied of the story state is a single runId or null; a string must not be split into characters.
assert.deepEqual(errors(acceptResult(result(), active, 'r17')), ['duplicate'])
assert.ok(acceptResult(result(), active, 'r1').ok)
assert.ok(acceptResult(result(), active, '7').ok)
assert.ok(acceptResult(result(), active, null).ok)
// A malformed result is refused before ownership is looked at.
assert.deepEqual(errors(acceptResult(result({ version: 2, runId: 'r16' }), active)), ['version'])
// The input object is not changed and later edits do not reach the accepted value.
const raw = result()
const accepted = acceptResult(raw, active).value
raw.status = 'retry'
assert.equal(accepted.status, 'solved')

console.log('activity contract v1: ok')
