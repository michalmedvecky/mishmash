import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const expedition = JSON.parse(readFileSync(new URL('./games/content/expedition.json', import.meta.url)))
const { capacity, returnCost, items, routes, actions } = expedition
const ids = Object.keys(items)

assert.equal(expedition.id, 'expedition')
assert.equal(expedition.version, 1)
assert.deepEqual(expedition.locales, ['cs', 'en'])
assert.equal(capacity, 2)
assert.equal(returnCost, 0)
assert.deepEqual(ids.sort(), ['cell', 'kit', 'lamp', 'sail'])
assert.equal(routes.length, 2)
assert.deepEqual(new Set(routes.map(route => route.id)), new Set(['fog', 'detour']))

function translated(...texts) {
  for (const text of texts) {
    for (const lang of expedition.locales) {
      assert.ok(typeof text?.[lang] === 'string' && text[lang].trim(), JSON.stringify(text))
    }
  }
}

translated(expedition.title, expedition.opening, expedition.goal, expedition.ending)
for (const key of ['try', 'repack', 'depart', 'return', 'help', 'compare']) translated(actions[key])
for (const item of Object.values(items)) translated(item.name, item.alone)
for (const route of routes) {
  assert.equal(route.requires.length, capacity)
  assert.equal(new Set(route.requires).size, capacity)
  for (const key of route.requires) assert.ok(Object.hasOwn(items, key))
  translated(route.name, route.island, route.forecast, route.trial, route.hint,
    route.reward.name, route.reward.home, route.reward.next)
  for (const leg of route.legs) translated(leg.goal, leg.hint)
}
for (const lang of expedition.locales) assert.notEqual(routes[0].island[lang], routes[1].island[lang])

// Independent expected outcomes for all unordered loads, including empty slots.
// This checks the content. The playable journey and persistence belong to #14.
const matrix = [
  [[], null],
  [['lamp'], null], [['cell'], null], [['sail'], null], [['kit'], null],
  [['lamp', 'cell'], ['fog', 1, 'rubbing']],
  [['lamp', 'sail'], null],
  [['lamp', 'kit'], null],
  [['cell', 'sail'], null],
  [['cell', 'kit'], null],
  [['sail', 'kit'], ['detour', 2, 'stall']],
]
const seen = new Set()
const trips = []
for (const [cargo, expected] of matrix) {
  assert.equal(new Set(cargo).size, cargo.length)
  assert.ok(cargo.length <= capacity && cargo.every(id => ids.includes(id)))
  seen.add([...cargo].sort().join(','))
  for (const order of [cargo, [...cargo].reverse()]) {
    const matches = routes.filter(route => route.requires.every(item => order.includes(item)))
    assert.deepEqual(matches.map(route => [route.id, route.legs.length, route.reward.id]),
      expected ? [expected] : [], order.join(' + '))
  }
  if (expected) trips.push(expected)
}
assert.equal(seen.size, 1 + ids.length + ids.length * (ids.length - 1) / 2)

// Free return restores the same four-item pool. Both orders must fit the same budget.
for (const [first, cost, reward] of trips) {
  const other = routes.find(route => route.id !== first)
  const firstCargo = routes.find(route => route.id === first).requires
  assert.deepEqual([...firstCargo, ...other.requires].sort(), ids)
  assert.notEqual(reward, other.reward.id)
  assert.equal(cost + returnCost + other.legs.length + returnCost, 3)
}
console.log('Expedice OK · 11 nákladů, obě pořadí míst i výprav, 3 úseky, návraty zdarma, cs/en')
