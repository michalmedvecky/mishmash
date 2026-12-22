import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const expedition = JSON.parse(readFileSync(new URL('./games/content/expedition.json', import.meta.url)))
const design = readFileSync(new URL('./docs/GAME_DESIGN.md', import.meta.url), 'utf8')
const locales = ['cs', 'en']
const routeIds = ['fog', 'detour']

function translated(owner, path, { labels = [], sentences = [] }) {
  for (const key of [...labels, ...sentences]) {
    const text = owner[key]
    for (const lang of locales) {
      assert.ok(typeof text?.[lang] === 'string' && text[lang].trim(), `${path}.${key}: chybí překlad ${lang}`)
    }
    if (sentences.includes(key)) {
      assert.notEqual(text.cs.trim(), text.en.trim(), `${path}.${key}: překlady cs a en jsou shodné`)
    }
  }
}

function uniqueId(entry, ids, path) {
  const id = entry?.id
  assert.ok(typeof id === 'string' && id.trim(), `${path}: chybí ID`)
  assert.ok(!ids.has(id), `${path}: duplicitní ID ${id}`)
  ids.add(id)
}

function checkCatalog(catalog) {
  const { capacity, returnCost, items, routes, actions } = catalog
  assert.equal(catalog.id, 'expedition')
  assert.equal(catalog.version, 1)
  assert.deepEqual(catalog.locales, locales)
  assert.equal(capacity, 2)
  assert.equal(returnCost, 0)
  assert.deepEqual(Object.keys(items).sort(), ['cell', 'kit', 'lamp', 'sail'])
  assert.equal(routes.length, routeIds.length)
  assert.deepEqual(new Set(routes.map(route => route.id)), new Set(routeIds))

  translated(catalog, 'expedition', { labels: ['title'], sentences: ['opening', 'goal', 'ending'] })
  translated(actions, 'actions', { labels: ['try', 'repack', 'depart', 'return', 'help', 'compare'] })
  for (const [id, item] of Object.entries(items)) {
    translated(item, `items.${id}`, { labels: ['name'], sentences: ['alone'] })
  }
  const legIds = new Set()
  const rewardIds = new Set()
  for (const route of routes) {
    const path = `routes.${route.id}`
    assert.equal(route.requires.length, capacity)
    assert.equal(new Set(route.requires).size, capacity)
    for (const key of route.requires) assert.ok(Object.hasOwn(items, key))
    translated(route, path, { labels: ['name', 'island'], sentences: ['forecast', 'trial', 'hint'] })
    for (const [index, leg] of route.legs.entries()) {
      const legPath = `${path}.legs[${index}]`
      uniqueId(leg, legIds, legPath)
      translated(leg, legPath, { sentences: ['goal', 'hint'] })
    }
    uniqueId(route.reward, rewardIds, `${path}.reward`)
    translated(route.reward, `${path}.reward`, { labels: ['name'], sentences: ['home', 'next'] })
  }
  for (const lang of locales) assert.notEqual(routes[0].island[lang], routes[1].island[lang])
}

checkCatalog(expedition)
const { capacity, returnCost, items, routes } = expedition
const ids = Object.keys(items).sort()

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

function checkCostTable(markdown) {
  const section = markdown.split(/^### Cena a průchodnost\r?$/m)[1]?.split(/^#{1,3} /m)[0]
  assert.ok(section, 'GAME_DESIGN.md: chybí oddíl Cena a průchodnost')
  const [header, , ...rows] = section.split(/\r?\n/)
    .filter(line => line.startsWith('|'))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
  const routeNames = routeIds.map(id => routes.find(route => route.id === id).name.cs)
  assert.deepEqual(header, ['Náklad', ...routeNames, 'Možný další krok'], 'GAME_DESIGN.md: záhlaví tabulky nákladů')
  const expectedRows = matrix.map(([cargo, trip]) => {
    const name = cargo.map((id, index) => {
      const label = items[id].name.cs
      return index === 0 ? label : label.toLowerCase()
    }).join(' + ') || 'Prázdný vor'
    const costs = routeIds.map(id => trip?.[0] === id ? String(trip[1]) : '—')
    return [name, ...costs]
  })
  assert.deepEqual(rows.map(row => row.slice(0, 3)).sort(), expectedRows.sort(),
    'GAME_DESIGN.md: ceny v tabulce musí odpovídat matici nákladů')
}

checkCostTable(design)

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

function rejectsCatalog(change, expected) {
  const sample = structuredClone(expedition)
  change(sample)
  assert.throws(() => checkCatalog(sample), expected)
}

rejectsCatalog(c => { c.routes[1].legs[1].id = 'wind' }, /legs\[1\]: duplicitní ID wind/)
rejectsCatalog(c => { delete c.routes[1].legs[1].id }, /legs\[1\]: chybí ID/)
rejectsCatalog(c => { c.routes[1].reward.id = 'rubbing' }, /reward: duplicitní ID rubbing/)
rejectsCatalog(c => { delete c.routes[1].reward.id }, /reward: chybí ID/)
rejectsCatalog(c => { c.routes[0].reward.next.en = c.routes[0].reward.next.cs }, /reward\.next: překlady cs a en jsou shodné/)
assert.throws(() => checkCostTable(design.replace('| Plachta + opravná sada | — | 2 |', '| Plachta + opravná sada | — | 1 |')),
  /ceny v tabulce musí odpovídat matici nákladů/)

console.log('Expedice OK · 11 nákladů podle tabulky, obě pořadí nákladu i výprav, 3 úseky, návraty zdarma, ID a cs/en')
