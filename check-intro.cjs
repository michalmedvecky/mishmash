// #55: played arrival, not a text menu. Run with the same server as check-beacon.cjs.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8197/'
const phase = (page, id) => page.locator(`.hm[data-phase="${id}"]`).waitFor()
const tap = (page, name) => page.getByRole('button', { name, exact: true }).tap()

async function checkStage(page, size, phaseName) {
  const box = await page.locator('.hm').boundingBox()
  assert.ok(box.width >= size.width - 2, 'příběh přes celou šířku')
  assert.ok(box.y + box.height >= size.height - 2, 'příběh až ke spodnímu okraji')
  assert.ok(box.y >= 0 && box.y + box.height <= size.height + 2, 'příběh se vejde pod záhlaví')
  assert.ok(box.height >= size.height * .70, 'scéna má většinu skutečné plochy')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (await page.locator('.hm[data-painted]').count()) {
    // At rest the roof and the near edge of the pier have to survive the landscape crop.
    const art = await page.locator('.hm-arrival-art').evaluate(node => ({
      top: node.offsetTop, height: node.offsetHeight, left: node.offsetLeft, width: node.offsetWidth,
    }))
    assert.ok(art.top + .096 * art.height >= -1, 'střecha majáku v obraze')
    assert.ok(art.top + .75 * art.height < box.height, 'přední okraj mola v obraze')
    if (phaseName === 'sleeping') {
      const tower = await page.locator('.hm-tower-target').boundingBox()
      const lightX = box.x + art.left + .713 * art.width
      assert.ok(Math.abs(tower.x + tower.width / 2 - lightX) < 3, 'dotykový cíl sedí na majáku')
    }
  }
  const targets = await page.locator('.hm-choice, .hm-tower-target').evaluateAll(nodes =>
    nodes.map(node => {
      const r = node.getBoundingClientRect()
      return { w: r.width, h: r.height, x: r.x, y: r.y, hit: node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }
    }))
  for (const t of targets) {
    assert.ok(t.w >= 44 && t.h >= 44, 'dotykový cíl')
    assert.ok(t.x >= box.x - 1 && t.y >= box.y - 1 && t.x + t.w <= box.x + box.width + 1 && t.y + t.h <= box.y + box.height + 1, 'cíl v obrazu')
    assert.ok(t.hit, 'střed dotykového cíle nic nezakrývá')
  }
  assert.ok(await page.locator('.hm-arrival-mimo').isVisible())
  assert.equal(await page.locator('.hm[data-intro]').count(), 1)
  assert.ok(await page.locator(`.hm-line[data-line^="${phaseName}."]:not(.voiced)`).first().isVisible(), 'náhradní titulky bez hlasu')
  const interactive = await page.locator('.hm-panel').evaluate(panel => getComputedStyle(panel).display)
  assert.equal(interactive, 'contents', 'žádný samostatný panel zadání')
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--disable-webgl', '--disable-webgl2'] })
  try {
    for (const [size, motion, target, route, broken] of [
      [{ width: 375, height: 667 }, 'reduce', 'Přijmout signál', 'raft', false],
      [{ width: 820, height: 1180 }, 'no-preference', 'Prohlédnout maják', 'flight', false],
      [{ width: 844, height: 390 }, 'reduce', 'Prohlédnout maják', 'raft', false],
      [{ width: 812, height: 375 }, 'reduce', 'Prohlédnout maják', 'raft', true],
      [{ width: 1440, height: 900 }, 'no-preference', 'Přijmout signál', 'flight', false],
    ]) {
      const context = await browser.newContext({ viewport: size, hasTouch: true, reducedMotion: motion })
      try {
        await context.addInitScript(() => {
          window.WebGL2RenderingContext = undefined
          localStorage.setItem('mishmash:voice', JSON.stringify({ on: false, captions: false }))
        })
        if (broken) await context.route('**/games/home/*.webp', route => route.abort())
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', e => errors.push(e.message))
        await page.goto(url)
        await tap(page, 'Poslechnout Pipa')
        await phase(page, 'sleeping')
        if (!broken) await page.locator('.hm[data-painted][data-transports]').waitFor()
        await checkStage(page, size, 'sleeping')
        assert.ok(await page.locator('.hm-jewel').isVisible(), 'viditelný amulet')
        const animation = await page.locator('.hm-jewel').evaluate(node => getComputedStyle(node, '::before').animationName)
        assert.equal(animation, motion === 'reduce' ? 'none' : 'hm-signal-ring')
        if (broken) assert.ok(await page.locator('.hm-scene').evaluate(node => Number(getComputedStyle(node).opacity) > 0), 'náhradní ilustrace')
        await tap(page, 'Odplout')
        await page.locator('.beacon-link').waitFor()
        await page.locator('a[href="#beacon"]').tap()
        await phase(page, 'sleeping')
        await tap(page, target)
        await phase(page, 'signal')
        await checkStage(page, size, 'signal')
        if (!broken) assert.ok(await page.locator('.hm[data-transports]').count(), 'ilustrace dopravních prostředků')
        // Reload preserves the real chapter state; the artwork never advances it on its own.
        await page.reload()
        await phase(page, 'signal')
        await tap(page, route === 'raft' ? 'Převez ji na voru' : 'Pošli čočku vzduchem')
        await phase(page, 'route')
        assert.equal(await page.locator('.hm').getAttribute('data-route'), route)
        assert.equal(await page.locator('.hm[data-intro]').count(), 0)
        await page.getByRole('button', { name: 'Odejít', exact: true }).press('Enter')
        await page.locator('.beacon-link').waitFor()
        await page.locator('a[href="#beacon"]').tap()
        await phase(page, 'route')
        assert.equal(await page.locator('.hm').getAttribute('data-route'), route)
        assert.deepEqual(errors, [])
        console.log('✓', size, motion, route, broken ? 'bez obrázků' : 's obrázky')
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exit(1) })
