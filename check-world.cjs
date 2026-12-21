const { chromium } = require('playwright')
const assert = require('node:assert/strict')

const games = ['flight', 'marble', 'echo', 'raft', 'wind', 'island', 'colors', 'bridge', 'water', 'post']
const url = process.argv[2] || 'http://127.0.0.1:8197/'

async function checkWorld(browser, viewport, isMobile, reducedMotion) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile, reducedMotion })
  page.setDefaultTimeout(5000)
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
    await current(game).waitFor({ timeout: 3000 })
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
    await current('flight').waitFor()
    assert.equal(await page.locator('.stop:visible').count(), games.length)
    for (const game of games) {
      assert.equal(await stop(game).count(), 1, game)
      assert.equal(await stop(game).evaluate(el => el.tagName), 'BUTTON', game)
    }
    await checkWidth()
    if (isMobile) {
      assert.ok(await page.locator('.sea').evaluate(el =>
        el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)),
      'Mapa musí jít na mobilu vodorovně posouvat')
    }
    await goTo('water')
    await page.reload()
    await current('water').waitFor()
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
    assert.deepEqual(errors, [])
    console.log(`Rozcestník ${viewport.width}×${viewport.height} (${reducedMotion}) prošel.`)
  } finally {
    await page.close()
  }
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    await checkWorld(browser, { width: 375, height: 667 }, true, 'no-preference')
    await checkWorld(browser, { width: 1140, height: 820 }, false, 'reduce')
  } finally {
    await browser.close()
  }
})()
