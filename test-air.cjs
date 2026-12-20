const assert = require('node:assert/strict')

const flight = [
  { angle: 3, power: 4, flaps: 1 },
  { angle: 3, power: 5, flaps: 1 },
  { angle: 4, power: 3, flaps: 2 },
  { angle: 3, power: 5, drop: 1 },
  { angle: 3, power: 6, drop: 2 },
  { angle: 5, power: 4, drop: 0 },
  { angle: 4, power: 4 },
  { angle: 5, power: 3 },
  { angle: 4, power: 3, flaps: 2, drop: 1 },
]
const marble = [
  { height: 7, surface: 'metal', ramp: 0 },
  { height: 10, surface: 'wood', ramp: 0 },
  { height: 9, surface: 'metal', ramp: 1 },
  { height: 9, surface: 'wood', mat: 1 },
  { height: 8, surface: 'metal', mat: 1 },
  { height: 9, surface: 'wood', mat: 2 },
  { height: 9, surface: 'metal' },
  { height: 10, surface: 'wood' },
  { height: 10, surface: 'metal', ramp: 0, mat: 2 },
]
const wind = [
  { sail: 2, load: 2, wheels: 2 },
  { sail: 2, load: 3, wheels: 2 },
  { sail: 3, load: 3, wheels: 2 },
  { sail: 2, load: 2, wheels: 2 },
  { sail: 3, load: 3, wheels: 2 },
  { sail: 2, load: 3, wheels: 2 },
  { sail: 3, load: 2, wheels: 1, brake: 2 },
  { sail: 2, load: 3, wheels: 1, brake: 1 },
  { sail: 3, load: 3, wheels: 2, brake: 2 },
]
const dialFields = { angle: '[name=angle]', power: '[name=power]', height: '#marble-height' }
const switchFields = { surface: '#marble-surface', sail: '[name=sail]', load: '[name=load]', wheels: '[name=wheels]' }

module.exports = async function (page, id, n) {
  const values = { flight, marble, wind }[id]?.[n - 7]
  assert.ok(values, `Chybí řešení pro ${id}/${n}`)
  for (const [key, value] of Object.entries(values)) {
    if (dialFields[key]) {
      const field = page.locator(dialFields[key])
      await field.locator('xpath=../..').locator('svg text').nth(value - 1).tap()
      assert.equal(await field.inputValue(), String(value))
    } else if (switchFields[key]) {
      const field = page.locator(switchFields[key])
      const index = await field.evaluate((el, v) =>
        Array.from(el.options).findIndex(option => option.value === String(v)), value)
      await field.locator('..').locator('[role=radio]').nth(index).tap()
      assert.equal(await field.inputValue(), String(value))
    } else {
      const button = page.locator(`[data-air-${key}="${value}"]`)
      await button.tap()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
    }
  }
}
