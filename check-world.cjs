const { chromium } = require('playwright')
const assert = require('node:assert/strict')

const games = ['flight', 'marble', 'echo', 'raft', 'wind', 'island', 'colors', 'bridge', 'water', 'post']
const url = process.argv[2] || 'http://127.0.0.1:8197/'

async function checkWorld(browser, viewport, isMobile, reducedMotion, fallback = false) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile, reducedMotion })
  page.setDefaultTimeout(11000)
  if (fallback) await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, ...options) {
      return type === 'webgl2' ? null : original.call(this, type, ...options)
    }
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const stop = game => page.locator('.stop[data-game="' + game + '"]')
  const current = game => page.locator('.stop[data-game="' + game + '"][aria-current="true"]')
  const tap = selector => page.locator(selector).tap()
  const checkWidth = async () => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Stránka se nesmí vodorovně posouvat při šířce ' + viewport.width)
  }
  const goTo = async game => {
    const hash = new URL(page.url()).hash
    await stop(game).tap()
    await current(game).waitFor({ timeout: 9000 })
    assert.equal(await page.locator('.stop[aria-current="true"]').count(), 1)
    assert.equal(new URL(page.url()).hash, hash, 'Výběr zastávky nesmí otevřít hru')
    const depart = page.locator('#depart')
    assert.equal(await depart.getAttribute('href'), '#' + game)
    await depart.tap()
    await page.waitForURL(target => target.hash === '#' + game)
    await tap('#nav')
    await current(game).waitFor()
    await checkWidth()
  }

  try {
    await page.goto(url)
    const listen = page.getByRole('button', { name: 'Poslechnout Pipa' })
    await listen.waitFor()
    const bounds = await listen.boundingBox()
    assert.ok(bounds.width >= 150 && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height)
    if (reducedMotion === 'reduce') {
      assert.equal(await listen.locator('svg > g').first().evaluate(el => getComputedStyle(el).animationName), 'none')
    }
    if (fallback) await listen.press('Escape')
    else await page.getByRole('button', { name: 'Prozkoumat mapu' }).tap()
    assert.equal(await listen.count(), 0)
    await current('flight').waitFor()
    assert.equal(await page.locator('.stop:visible').count(), games.length)
    for (const game of games) {
      assert.equal(await stop(game).count(), 1, game)
      assert.equal(await stop(game).evaluate(el => el.tagName), 'BUTTON', game)
    }
    await checkWidth()
    assert.equal(await page.locator('.sailing canvas').count(), fallback ? 0 : 1)
    if (!fallback) {
      const firstX = () => stop('flight').evaluate(el => el.getBoundingClientRect().x)
      const x = await firstX()
      await tap('[data-camera=right]')
      await page.waitForFunction(x => Math.abs(document.querySelector('.stop').getBoundingClientRect().x - x) > 2, x)
      const width = await stop('flight').evaluate(el => el.offsetWidth)
      await tap('[data-camera=in]')
      await page.waitForFunction(w => document.querySelector('.stop').offsetWidth > w, width)
      await tap('[data-camera=reset]')
      await page.waitForFunction(x => Math.abs(document.querySelector('.stop').getBoundingClientRect().x - x) < 1, x)
    } else if (isMobile) {
      assert.ok(await page.locator('.sea').evaluate(el =>
        el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)),
      'Mapa musí jít na mobilu vodorovně posouvat')
    }
    await tap('#sound')
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false')
    await goTo('water')
    await page.reload()
    await page.locator('.beacon-link').waitFor()
    assert.equal(await listen.count(), 0)
    await current('water').waitFor()
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false')
    await tap('#sound')
    await goTo('island')
    const opens = await page.evaluate(() => JSON.parse(localStorage.getItem('mishmash.play.v1'))
      .events.filter(e => e.type === 'open').map(e => [e.game, e.entry]))
    assert.deepEqual(opens, [['water','home'], ['island','home']])
    await page.keyboard.press('ArrowLeft')
    await current('wind').waitFor()
    await tap('.next')
    await current('island').waitFor()
    await tap('#cards')
    await page.locator('.card:visible').first().waitFor()
    assert.equal(await page.locator('.card:visible').count(), games.length)
    await checkWidth()
    await tap('#map')
    await current('island').waitFor()
    assert.equal(await page.locator('.card:visible').count(), 0)
    await checkWidth()
    // A name starts the game in one action, including from a different island.
    await stop('post').locator('.sign').tap()
    if (!fallback && reducedMotion !== 'reduce') await page.waitForSelector('.sea.landing')
    await page.waitForURL(target => target.hash === '#post')
    await page.waitForSelector(fallback ? '.mascot img' : '.mascot canvas')
    if (!fallback) await page.waitForSelector('.tide')
    const last = await page.evaluate(() => JSON.parse(localStorage.getItem('mishmash.play.v1'))
      .events.filter(e => e.type === 'open').at(-1))
    assert.deepEqual([last.game,last.entry], ['post','home'])
    await page.waitForSelector(fallback ? '#stage svg' : '#stage canvas')
    await tap('#nav')
    await current('post').waitFor()
    for (const id of games.filter(id => id !== 'post')) {
      await page.evaluate(id => { location.hash = id }, id)
      await page.waitForSelector('.game[data-game=' + id + '] #stage svg')
      if (!fallback) await page.waitForSelector('.scene canvas.diorama')
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.equal(await page.locator('.scene canvas.diorama').count(), fallback ? 0 : 1, id)
    }
    assert.deepEqual(errors, [])
    console.log(`Rozcestník ${viewport.width}×${viewport.height} (${reducedMotion}) prošel.`)
  } finally {
    await page.close()
  }
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] })
  try {
    await checkWorld(browser, { width: 375, height: 667 }, true, 'no-preference')
    await checkWorld(browser, { width: 1140, height: 820 }, false, 'reduce')
    await checkWorld(browser, { width: 320, height: 568 }, true, 'reduce', true)
  } finally {
    await browser.close()
  }
})()
