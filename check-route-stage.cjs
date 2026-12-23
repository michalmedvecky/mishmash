// #57: the chosen vehicle stands ready at the pier and a tap on it starts the real activity.
// Needs a running server: python3 -m http.server 8197 --bind 127.0.0.1
// SHOTS=/tmp/dir/ saves screenshots.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8197/'
const shots = process.env.SHOTS

const ROUTES = {
  flight: { choose: 'Pošli čočku vzduchem', title: 'Létající dílna' },
  raft: { choose: 'Převez ji na voru', title: 'Vor' },
}
const other = route => route === 'flight' ? 'raft' : 'flight'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const tap = (page, name) => button(page, name).tap()
const phase = (page, id) => page.locator(`.hm[data-phase="${id}"]`).waitFor()
const ready = page => page.waitForFunction(() => document.querySelector('.hm[data-route-stage] .hm-choice:not(.hm-leave)') &&
  !document.querySelector('.hm[data-route-stage] [data-pointer-locked]'))
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('mishmash.story.v1.1')))
const activity = page => page.locator('.beacon-activity #controls .primary').waitFor()
const centre = async locator => {
  const box = await locator.boundingBox()
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}${name}.png` }) }

async function open(browser, { size, motion = 'no-preference', broken = false }) {
  const context = await browser.newContext({ viewport: size, hasTouch: true, reducedMotion: motion })
  await context.addInitScript(() => { window.WebGL2RenderingContext = undefined })
  if (broken) await context.route('**/games/home/*.webp', route => route.abort())
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(new URL('#beacon', url).href)
  return { page, done: async () => { assert.deepEqual(errors, []); await context.close() } }
}

// Nothing has started: the player is still at the pier and no run exists.
async function stayed(page, route, why) {
  await page.waitForTimeout(150)
  assert.equal(await page.locator('.beacon-activity').count(), 0, `${why}: cesta nevyrazila`)
  const saved = await state(page)
  assert.deepEqual([saved.phase, saved.route, saved.activeRun], ['route', route, null], why)
}

async function checkStage(page, size, route) {
  assert.equal(await page.locator('.hm').getAttribute('data-route'), route)
  const box = await page.locator('.hm').boundingBox()
  assert.ok(box.width >= size.width - 2 && box.y + box.height <= size.height + 2, 'přístav vyplní plochu pod záhlavím')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'bez vodorovného posunu')
  const targets = await page.locator('.hm-choice, .voice-bar button:visible').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect()
    return { name: node.innerText || node.title, x: r.x, y: r.y, w: r.width, h: r.height,
      hit: node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }
  }))
  for (const t of targets) {
    assert.ok(t.w >= 44 && t.h >= 44, `dotykový cíl ${t.name}`)
    assert.ok(t.x >= 0 && t.y >= box.y - 1 && t.x + t.w <= size.width + 1 && t.y + t.h <= size.height + 1, `v obraze ${t.name}`)
    assert.ok(t.hit, `nic nezakrývá ${t.name}`)
  }
  for (const [i, a] of targets.entries()) {
    for (const b of targets.slice(i + 1)) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.name} a ${b.name} se nepřekrývají`)
    }
  }
}

// From the first signal to the real activity and back, with every kind of interruption.
async function journey(browser, { size, route, motion, broken }) {
  const { page, done } = await open(browser, { size, motion, broken })
  const tag = `${size.width}x${size.height}-${route}${broken ? '-bez-obrazku' : ''}`
  const { choose, title } = ROUTES[route]
  await tap(page, 'Přijmout signál')
  await tap(page, choose)
  await phase(page, 'route')
  await ready(page)
  await checkStage(page, size, route)
  if (!broken) await page.locator('.hm[data-painted][data-transports]').waitFor()
  const start = button(page, 'Vyrazit')
  assert.ok((await start.boundingBox()).width >= 150, 'prostředek je velký cíl')
  assert.equal(await start.locator(broken ? '.rt-vehicle > svg' : '.rt-picture').isVisible(), true, 'prostředek je vidět')
  const animation = await start.locator('.rt-vehicle').evaluate(node => getComputedStyle(node).animationName)
  assert.equal(animation, motion === 'reduce' ? 'none' : 'rt-ready')
  await page.waitForTimeout(400) // let the ready glow fade in
  await shot(page, `${tag}-ready`)
  await page.waitForTimeout(2500)
  await stayed(page, route, 'bez dotyku se nic nespustí')

  // Change of plan: the other vehicle leads back to both, then the same way again.
  await tap(page, 'Zkusit jinou cestu')
  await phase(page, 'signal')
  await tap(page, ROUTES[other(route)].choose)
  await ready(page)
  await checkStage(page, size, other(route))
  await tap(page, 'Zkusit jinou cestu')
  await tap(page, choose)
  await ready(page)

  // Help only on demand; declining changes nothing.
  assert.equal(await page.locator('.hm-offer').count(), 0)
  await tap(page, 'Zeptat se Pipa')
  await page.locator('.hm[data-help]').waitFor()
  await ready(page)
  await checkStage(page, size, route)
  for (const kind of ['hint', 'together', 'decline']) assert.ok(await page.locator(`.hm-help-${kind} svg`).isVisible(), `obrázek ${kind}`)
  assert.ok(await page.locator('.rt-parked').isVisible(), 'prostředek čeká i během nabídky')
  await shot(page, `${tag}-help`)
  await tap(page, 'Zkusím to bez pomoci')
  await ready(page)
  await stayed(page, route, 'odmítnutí pomoci')

  // Real activity, then leave it.
  await tap(page, 'Vyrazit')
  await activity(page)
  assert.equal(await page.locator('.beacon-activity h1').innerText(), title)
  await shot(page, `${tag}-activity`)
  await tap(page, 'Odejít')
  await page.locator('.hm-result[data-result=cancelled]').waitFor({ state: 'attached' })
  await stayed(page, route, 'po zrušení')
  await ready(page)
  await shot(page, `${tag}-cancelled`)

  // Reload in the middle of the trip.
  await tap(page, 'Vyrazit')
  await activity(page)
  await page.reload()
  await phase(page, 'route')
  await ready(page)
  await page.getByText('Minulá cesta nedoběhla. Zkusíš to znovu?', { exact: true }).waitFor()
  assert.equal(await page.locator('.beacon-activity').count(), 0, 'po obnovení nic nevyrazí samo')
  await shot(page, `${tag}-interrupted`)

  // Leave the pier for the map and come back.
  await tap(page, 'Odejít')
  await page.locator('.beacon-link').waitFor()
  await page.locator('a[href="#beacon"]').tap()
  await phase(page, 'route')
  await ready(page)
  await tap(page, 'Vyrazit')
  await activity(page)
  await page.keyboard.press('Escape')
  await ready(page)

  // Help "together" still prepares the solution and leaves the launch to the child.
  await tap(page, 'Zeptat se Pipa')
  await tap(page, 'Spolu')
  await activity(page)
  assert.equal((await state(page)).lens, 0, 'Spolu cestu nedokončí samo')
  await done()
  console.log('✓', tag, motion, broken ? 'bez obrázků' : 's obrázky')
}

// A second tap while choosing a vehicle must never set off.
async function doubleTaps(browser, size, route) {
  const { page, done } = await open(browser, { size, motion: 'reduce' })
  const { choose } = ROUTES[route]
  await tap(page, 'Přijmout signál')
  for (const gap of [0, 80, 200, 400, 650]) {
    // Where the two taps overlap the start button, and the middle of the choice itself.
    await button(page, choose).waitFor()
    const own = await centre(button(page, choose))
    await tap(page, choose)
    await ready(page)
    const start = await button(page, 'Vyrazit').boundingBox()
    await tap(page, 'Zkusit jinou cestu')
    await phase(page, 'signal')
    await page.waitForTimeout(400)
    const card = await button(page, choose).boundingBox()
    const x = (Math.max(card.x, start.x) + Math.min(card.x + card.width, start.x + start.width)) / 2
    const y = (Math.max(card.y, start.y) + Math.min(card.y + card.height, start.y + start.height)) / 2
    const overlap = x > card.x && x < card.x + card.width && y > card.y && y < card.y + card.height
    for (const [first, second] of [[own, own], ...(overlap ? [[{ x, y }, { x, y }], [{ x, y: y - 14 }, { x, y: y + 14 }]] : [])]) {
      await page.touchscreen.tap(first.x, first.y)
      await page.waitForTimeout(gap)
      await page.touchscreen.tap(second.x, second.y)
      await stayed(page, route, `dvojí ťuknutí po ${gap} ms na ${Math.round(second.x)},${Math.round(second.y)}`)
      if (await page.locator('.hm[data-help]').count()) await page.keyboard.press('Escape').catch(() => {})
      if (!await page.locator('.hm[data-route-stage]').count()) await page.locator('a[href="#beacon"]').tap()
      await ready(page)
      await tap(page, 'Zkusit jinou cestu')
      await phase(page, 'signal')
      await page.waitForTimeout(400)
    }
  }
  // The lock is a fixed 0.8 s: a child who keeps tapping is let through, not held back for ever.
  await tap(page, choose)
  const chosen = Date.now()
  await phase(page, 'route')
  const start = button(page, 'Vyrazit')
  assert.equal(await start.getAttribute('data-pointer-locked'), '')
  assert.equal(await start.getAttribute('aria-disabled'), null)
  assert.equal(await start.isEnabled(), true, 'klávesnice a čtečka nevidí vypnuté tlačítko')
  const at = await centre(start)
  let taps = 0
  while (Date.now() - chosen < 3000 && !await page.locator('.beacon-activity').count()) {
    await page.touchscreen.tap(at.x, at.y)
    taps++
    await page.waitForTimeout(150)
  }
  await activity(page)
  const waited = Date.now() - chosen
  assert.ok(taps >= 3 && waited >= 750 && waited < 2000, `vyrazil po ${waited} ms a ${taps} ťuknutích`)
  // A double tap on "Odejít" in the activity must not start the next run.
  await button(page, 'Odejít').scrollIntoViewIfNeeded()
  const leave = await centre(button(page, 'Odejít'))
  await page.touchscreen.tap(leave.x, leave.y)
  await page.waitForTimeout(100)
  await page.touchscreen.tap(leave.x, leave.y)
  await stayed(page, route, 'dvojí ťuknutí na Odejít')
  await done()
  console.log('✓ dvojí ťuknutí', `${size.width}x${size.height}`, route)
}

async function keyboard(browser, route) {
  const { page, done } = await open(browser, { size: { width: 1440, height: 900 } })
  await button(page, 'Přijmout signál').press('Enter')
  await button(page, ROUTES[route].choose).focus()
  await page.keyboard.down('Enter')
  await phase(page, 'route')
  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter') // repeated keydown of a held key
  await page.keyboard.up('Enter')
  await stayed(page, route, 'držený Enter')
  assert.equal(await page.locator(':focus').getAttribute('data-intent'), 'ask-help', 'focus není na vyražení')
  await button(page, 'Vyrazit').press('Enter')
  await activity(page)
  await done()
  console.log('✓ klávesnice', route)
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--disable-webgl', '--disable-webgl2'] })
  try {
    const phone = { width: 375, height: 667 }, wide = { width: 1440, height: 900 }
    const tablet = { width: 820, height: 1180 }, low = { width: 844, height: 390 }
    for (const route of ['flight', 'raft']) {
      for (const [size, motion, broken] of [[phone, 'no-preference'], [wide, 'no-preference'], [tablet, 'reduce'], [low, 'reduce'], [phone, 'reduce', true]]) {
        await journey(browser, { size, route, motion, broken })
      }
      for (const size of [phone, tablet, low, wide]) await doubleTaps(browser, size, route)
      await keyboard(browser, route)
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exit(1) })
