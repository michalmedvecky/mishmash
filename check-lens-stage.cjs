// #58: fitting the lens into the lighthouse. Needs a running server: python3 -m http.server 8197 --bind 127.0.0.1
// Both routes are played through the real activity with "Spolu"; gestures are real touch, mouse and keyboard input.
// PREVIEW=/tmp/dir/ saves screenshots before and after.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8197/'
const KEY = 'mishmash.story.v1.1'
const phase = (page, id) => page.locator(`.hm[data-phase="${id}"]`).waitFor()
const tap = (page, name) => page.getByRole('button', { name, exact: true }).tap()
const state = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY)
const socket = page => page.locator('.hm-choice[data-intent="place-lens"]')
const lens = page => page.locator('.ls-lens')
const settled = page => page.waitForTimeout(500)
const shot = async (page, name) => { if (process.env.PREVIEW) await page.screenshot({ path: `${process.env.PREVIEW}${name}.png` }) }
const center = async locator => {
  const box = await locator.boundingBox()
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function open(browser, options, seed = 'raft') {
  const context = await browser.newContext({ hasTouch: true, ...options })
  await context.addInitScript(([key, route]) => {
    window.WebGL2RenderingContext = undefined
    localStorage.setItem('mishmash:voice', JSON.stringify({ on: false, captions: false }))
    if (route && !sessionStorage.seeded) {
      sessionStorage.seeded = 1
      localStorage.setItem(key, JSON.stringify({ version: 1, revision: 5, quest: 'beacon', phase: 'lens', route,
        activeRun: null, lens: 1, lastApplied: 'seed', assisted: false }))
    }
    // Counts the writes that consume the lens.
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === key && JSON.parse(v).phase === 'home') sessionStorage.fitted = 1 + Number(sessionStorage.fitted || 0)
      set.call(this, k, v)
    }
  }, [KEY, seed])
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(new URL('#beacon', url).href)
  return { context, page, errors }
}

// Raw touch gesture, so pointer events come from the browser exactly as on a phone.
async function touch(page) {
  const cdp = await page.context().newCDPSession(page)
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  return {
    start: p => send('touchStart', [[p.x, p.y]]),
    async move(from, to) {
      for (let i = 1; i <= 8; i++) await send('touchMove', [[from.x + (to.x - from.x) * i / 8, from.y + (to.y - from.y) * i / 8]])
    },
    end: () => send('touchEnd', []),
    cancel: () => send('touchCancel', []),
  }
}

async function stillWaiting(page, home) {
  assert.equal(await page.locator('.hm').getAttribute('data-phase'), 'lens')
  assert.equal((await state(page)).lens, 1, 'čočka není spotřebovaná')
  await page.waitForFunction(() => !document.querySelector('.ls-lens').style.transform)
  await page.waitForTimeout(450)
  const now = await center(lens(page))
  assert.ok(Math.hypot(now.x - home.x, now.y - home.y) < 1, 'čočka je zpátky na molu')
}

async function fitted(page) {
  await phase(page, 'home')
  const saved = await state(page)
  assert.deepEqual([saved.phase, saved.lens], ['home', 0])
  assert.equal(await page.evaluate(() => sessionStorage.fitted), '1', 'čočka spotřebovaná právě jednou')
  assert.equal(await page.locator('.ls').count(), 0, 'scéna čočky je uklizená')
  assert.equal(await page.locator('.hm[data-stage]').count(), 0)
}

async function layout(page, size) {
  const targets = [socket(page), lens(page), page.locator('.hm-leave')]
  for (const target of targets) {
    const box = await target.boundingBox()
    assert.ok(box.width >= 44 && box.height >= 44, 'dotykový cíl')
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= size.width + 1 && box.y + box.height <= size.height + 1, `cíl v obrazu ${size.width}x${size.height}`)
    assert.ok(await target.evaluate(node => {
      const r = node.getBoundingClientRect()
      return node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    }), 'cíl nic nezakrývá')
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1), 'bez posouvání')
  assert.equal(await page.locator('.ls-trail circle').count(), 7)
  assert.ok(await page.locator('.hm-line[data-line="lens.fit"]').isVisible(), 'titulek bez hlasu')
}

const sizes = [
  [{ width: 375, height: 667 }, 'reduce'],
  [{ width: 320, height: 568 }, 'no-preference'],
  [{ width: 844, height: 390 }, 'no-preference'],
  [{ width: 820, height: 1180 }, 'reduce'],
  [{ width: 1440, height: 900 }, 'no-preference'],
]

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--disable-webgl', '--disable-webgl2'] })
  try {
    // Both routes from the choice of the vehicle through the activity to the lit lighthouse.
    for (const [route, choice] of [['flight', 'Pošli čočku vzduchem'], ['raft', 'Převez ji na voru']]) {
      const size = { width: 375, height: 667 }
      const { context, page, errors } = await open(browser, { viewport: size }, null)
      await tap(page, 'Přijmout signál')
      await phase(page, 'signal')
      await settled(page)
      await tap(page, choice)
      await phase(page, 'route')
      await tap(page, 'Zeptat se Pipa')
      await tap(page, 'Spolu')
      const go = page.locator('.beacon-activity #controls .primary')
      await page.locator('.beacon-activity').getByText('Pip: ', { exact: false }).waitFor()
      await go.tap()
      await phase(page, 'lens')
      assert.equal(await page.locator('.hm-result').getAttribute('data-result'), 'solved')
      assert.ok(await page.locator('.hm-result').isVisible(), 'výsledek je čitelný bez zvuku')
      await page.locator('.hm[data-painted]').waitFor()
      await settled(page)
      await shot(page, `${route}-pred`)
      await page.reload()
      await phase(page, 'lens')
      await page.locator('.hm[data-painted]').waitFor()
      await settled(page)
      await layout(page, size)
      await socket(page).tap()
      await fitted(page)
      assert.equal(await page.locator('.hm').getAttribute('data-route'), route)
      await settled(page)
      await shot(page, `${route}-po`)
      await page.reload()
      await phase(page, 'home')
      assert.equal(await page.locator('.ls').count(), 0)
      assert.deepEqual(errors, [])
      await context.close()
      console.log('✓', route, 'asistovaně, klepnutí, obnovení před i po')
    }

    for (const [size, motion] of sizes) {
      const { context, page, errors } = await open(browser, { viewport: size, reducedMotion: motion })
      await phase(page, 'lens')
      await page.locator('.hm[data-painted]').waitFor()
      await settled(page)
      await layout(page, size)
      const animation = await page.locator('.ls-trail circle').first().evaluate(n => getComputedStyle(n).animationName)
      assert.equal(animation, motion === 'reduce' ? 'none' : 'ls-spark')
      await shot(page, `${size.width}x${size.height}-pred`)
      const finger = await touch(page)
      const home = await center(lens(page))
      const goal = await center(socket(page))

      // A tap on the lens only points at its place.
      await lens(page).tap()
      assert.equal(await page.locator('.hm[data-hint]').count(), 1)
      await stillWaiting(page, home)

      // Drop beside the target.
      const beside = { x: goal.x - 2 * (await socket(page).boundingBox()).width, y: goal.y + 40 }
      await finger.start(home); await finger.move(home, beside); await finger.end()
      await stillWaiting(page, home)

      // The browser takes the gesture over.
      await finger.start(home); await finger.move(home, goal)
      assert.equal(await page.locator('.hm[data-over]').count(), 1, 'cíl ukáže, že čočka sedí')
      await shot(page, `${size.width}x${size.height}-tazeni`)
      await finger.cancel()
      await stillWaiting(page, home)

      // The phone turns in the middle of a drag.
      await finger.start(home); await finger.move(home, goal)
      await page.setViewportSize({ width: size.height, height: size.width })
      await finger.end()
      await page.setViewportSize(size)
      await settled(page)
      await stillWaiting(page, home)

      // Chromium drops the click of the first tap after an injected touch drag, also on an empty page.
      // This tap on the lens, which needs no click, takes that place.
      await lens(page).tap()
      await stillWaiting(page, home)

      // Leaving and coming back.
      await tap(page, 'Později')
      await page.locator('.beacon-link').tap()
      await phase(page, 'lens')
      await page.locator('.hm[data-painted]').waitFor()
      await settled(page)
      await page.keyboard.press('Escape')
      await page.locator('.beacon-link').tap()
      await phase(page, 'lens')
      await settled(page)
      assert.equal((await state(page)).lens, 1)

      const from = await center(lens(page))
      const to = await center(socket(page))
      const again = await touch(page)
      await again.start(from); await again.move(from, to); await again.end()
      await fitted(page)
      assert.deepEqual(errors, [])
      await context.close()
      console.log('✓', `${size.width}x${size.height}`, motion, 'tah mimo, zrušení, otočení, odchod, tah na cíl')
    }

    // Mouse drag, double click and keyboard.
    for (const input of ['mouse-drag', 'dblclick', 'Enter', 'Space']) {
      const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } })
      await phase(page, 'lens')
      await settled(page)
      if (input === 'mouse-drag') {
        const from = await center(lens(page)), to = await center(socket(page))
        await page.mouse.move(from.x, from.y); await page.mouse.down()
        await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up()
      } else if (input === 'dblclick') {
        await socket(page).dblclick()
      } else {
        await socket(page).focus()
        // A key held down from the previous screen repeats; it must not fit the lens.
        await page.keyboard.down(input); await page.keyboard.down(input); await page.keyboard.up(input)
      }
      await fitted(page)
      assert.deepEqual(errors, [])
      await context.close()
      console.log('✓', input)
    }

    // A held press must not move the place away from under the finger.
    {
      const { context, page } = await open(browser, { viewport: { width: 375, height: 667 } })
      await phase(page, 'lens')
      await page.locator('.hm[data-painted]').waitFor()
      await settled(page)
      const box = await socket(page).boundingBox()
      await page.mouse.move(box.x + box.width - 14, box.y + box.height / 2)
      await page.mouse.down()
      await page.waitForTimeout(200)
      const pressed = await socket(page).boundingBox()
      assert.ok(Math.abs(pressed.x - box.x) < 6 && Math.abs(pressed.y - box.y) < 6, 'stisk neposune cíl')
      await page.mouse.up()
      await fitted(page)
      await context.close()
      console.log('✓ stisk neposune prázdné místo')
    }

    // The second half of a double tap made on the previous screen must not fit the lens.
    {
      const { context, page } = await open(browser, { viewport: { width: 375, height: 667 } })
      await phase(page, 'lens')
      await settled(page)
      const spot = await center(socket(page))
      await tap(page, 'Později')
      await page.locator('.beacon-link').waitFor()
      await page.evaluate(({ x, y }) => {
        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: x, clientY: y }))
        location.hash = '#beacon'
      }, spot)
      await socket(page).waitFor()
      await page.mouse.click(spot.x, spot.y)
      assert.equal((await state(page)).lens, 1, 'druhé klepnutí se nepočítá')
      await settled(page)
      await socket(page).tap()
      await fitted(page)
      await context.close()
      console.log('✓ dvojí ťuknutí z předchozí obrazovky')
    }

    // Without the illustrations the place and the lens stay usable.
    {
      const size = { width: 375, height: 667 }
      const context = await browser.newContext({ viewport: size, hasTouch: true })
      await context.route('**/games/home/*.webp', r => r.abort())
      await context.addInitScript(key => localStorage.setItem(key, JSON.stringify({ version: 1, revision: 5, quest: 'beacon',
        phase: 'lens', route: 'flight', activeRun: null, lens: 1, lastApplied: 'seed', assisted: false })), KEY)
      const page = await context.newPage()
      await page.goto(new URL('#beacon', url).href)
      await phase(page, 'lens')
      await settled(page)
      assert.ok(await page.locator('.ls-tower').isVisible())
      assert.ok(await lens(page).isVisible())
      await socket(page).tap()
      await phase(page, 'home')
      await context.close()
      console.log('✓ bez obrázků')
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exit(1) })
