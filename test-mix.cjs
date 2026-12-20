const assert = require('node:assert/strict')

const echo = [
  { shift: 2 }, { shift: -2 }, { shift: -3 },
  { start: 1 }, { start: 3 }, { shift: 1, start: 2 },
  { start: 1, rhythm: 1 }, { shift: -1, rhythm: 2 },
  { shift: -2, start: 2, rhythm: 1 },
]

const recipes = [
  ['rrbbww'], ['yybbbwww'], ['rrryybbwwww'],
  ['yyybpp'], ['ryyppp'], ['ryyybbppp'],
  ['rryyy', 'rbbbb'], ['ryyybb', 'rrrryb'],
  ['yywwpp', 'rywwppp'],
]

const water = [
  { routes: [[0, 1]], beds: [1, 2] },
  { routes: [[0, 1], [1, 0]], beds: [0, 1, 2] },
  { routes: [[1, 0]], beds: [0, 1] },
  { dial: [4], beds: [0, 1, 2] },
  { dial: [3, 5], beds: [1, 2] },
  { dial: [5, 6], beds: [0, 1, 2] },
  { beds: [0, 1, 2] },
  { dial: [5], beds: [1, 2] },
  { routes: [[0, 1], [1, 0]], dial: [5, 6], beds: [0, 1, 2] },
]

module.exports = async function (p, id, n) {
  const tap = (selector) => p.locator(selector).tap()
  const dial = async (selector, value) => {
    const field = p.locator(selector)
    await field.locator('xpath=../..').locator('svg text').nth(value - 1).tap()
    assert.equal(await field.inputValue(), String(value))
  }
  if (id === 'echo') {
    const { shift, start, rhythm } = echo[n - 7]
    if (shift) {
      await tap(`[data-echo-direction="${Math.sign(shift)}"]`)
      await dial('#echo-shift', Math.abs(shift))
    }
    if (start != null) await tap(`[data-echo-start="${start}"]`)
    if (rhythm != null) await tap(`[data-echo-beat="${rhythm}"]`)
  }
  if (id === 'colors') {
    const keys = { r: 'red', y: 'yellow', b: 'blue', w: 'white', p: 'purple' }
    for (const [i, recipe] of recipes[n - 7].entries()) {
      if (i) await tap(`[data-color-jar="${i}"]`)
      for (const color of recipe) await tap(`[data-color="${keys[color]}"]`)
    }
  }
  if (id === 'water') {
    const { routes = [], dial: amounts = [], beds } = water[n - 7]
    for (const [source, route] of routes) await tap(`[data-water-route="${source}-${route}"]`)
    for (const [source, value] of amounts.entries()) await dial('#water-amount-' + source, value)
    for (const bed of beds) await tap(`[data-water-bed="${bed}"]`)
  }
}
