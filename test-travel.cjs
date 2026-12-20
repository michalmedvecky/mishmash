const assert = require('node:assert/strict')

const postRoutes = [
  'ddrrrrluur',
  'durrrrrlldlddr',
  'drrrrdrrurdlldl',
  'ddruurr',
  'udrllllur',
  'udrulllrdulrrr',
  'rururrrddrr',
  'rrrrldldrrrrd',
  'ldulluuurrdlddrld',
]
const direction = { u: 'up', d: 'down', r: 'right', l: 'left' }
const raftLoads = [
  { crate: -3, stone: 3, basket: 2, ballast: 1 },
  { crate: 2, stone: -2, basket: -1, ballast: 1 },
  { crate: -3, stone: 2, basket: -1, ballast: 3 },
  { crate: -1, stone: 2, basket: 1, 'next-basket': -2 },
  { crate: 1, stone: -1, basket: -2, 'next-basket': 2 },
  { crate: -2, stone: 2, basket: 3, 'next-basket': -1 },
  { crate: -1, stone: 2, basket: -2 },
  { crate: 2, stone: -2, basket: 1 },
  { crate: 3, stone: -1, basket: -2, ballast: 1, 'next-basket': -3 },
]
const islands = [
  { goal: 1, body: 0, top: 1, drive: 0 },
  { goal: 2, body: 2, top: 2, drive: 0 },
  { goal: 2, body: 0, top: 0, drive: 2 },
  { goal: 1, body: 1, top: 2, drive: 1, replacement: 0 },
  { goal: 2, body: 2, top: 0, drive: 1, replacement: 0 },
  { goal: 1, body: 1, top: 1, drive: 1, replacement: 0 },
  { goal: 0, body: 1, top: 2, drive: 1 },
  { goal: 2, body: 2, top: 1, drive: 0 },
  { goal: 2, body: 2, top: 0, drive: 1, replacement: 2 },
]

module.exports = async function (page, id, n) {
  const challenge = n - 7
  if (id === 'post') {
    for (const step of postRoutes[challenge])
      await page.locator(`[data-direction="${direction[step]}"]`).tap()
    return
  }
  for (const [key, value] of Object.entries((id === 'raft' ? raftLoads : islands)[challenge])) {
    if (['ballast', 'next-basket', 'replacement'].includes(key)) {
      const button = page.locator(`[data-${key}="${value}"]`)
      await button.tap()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
    } else {
      const select = page.locator(`#controls select[name="${key}"]`)
      const index = await select.evaluate((element, requested) =>
        Array.from(element.options).findIndex(({ value }) => value === String(requested)), value)
      await select.locator('..').getByRole('radio').nth(index).tap()
      assert.equal(await select.inputValue(), String(value))
    }
  }
}
