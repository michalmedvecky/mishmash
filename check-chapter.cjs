// The whole first chapter in one go: from a new game to Pip's map, through real taps only. Nothing is prepared in
// storage. The scenes have their own checks; this one guards what holds them together.
// Needs a running server: node check-chapter.cjs [URL]
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8197/'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const phase = (page, id) => page.locator(`.hm[data-phase="${id}"]`).waitFor()
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('mishmash.story.v1.1')))
const box = locator => locator.evaluate(node => {
  const { x, y, width, height } = node.getBoundingClientRect()
  return { x, y, width, height, cx: x + width / 2, cy: y + height / 2 }
})

// Every scene fills the same space and no two controls share a place.
async function checkFrame(page, tag) {
  await page.waitForTimeout(150)
  const { space, targets } = await page.evaluate(() => ({
    space: document.querySelector('.hm').getBoundingClientRect().width,
    targets: [...document.querySelectorAll('.hm button')].filter(node => node.checkVisibility({ visibilityProperty: true })).map(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect()
      return { name: node.getAttribute('aria-label') || node.title || node.textContent, left, right, top, bottom }
    }),
  }))
  assert.ok(space >= page.viewportSize().width - 2, `${tag}: scéna přes celou šířku, má ${space}`)
  for (const [index, a] of targets.entries()) for (const b of targets.slice(index + 1)) {
    assert.ok(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1, `${tag}: ${a.name} × ${b.name}`)
  }
}

async function chapter(browser, [width, height], route) {
  const tag = `${width}×${height} ${route}`
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: 'reduce' })
  await context.addInitScript(() => { window.WebGL2RenderingContext = undefined })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(url)
  await button(page, 'Poslechnout Pipa').tap()
  await phase(page, 'sleeping')
  await page.locator('.hm[data-painted]').waitFor()
  assert.equal(await page.locator('.hm-choice .hm-pip-body').first().evaluate(node => getComputedStyle(node).filter), 'none', `${tag}: značka na amuletu je ostrá`)
  await checkFrame(page, `${tag} sleeping`)
  await button(page, 'Prohlédnout maják').tap()
  await phase(page, 'signal')
  await checkFrame(page, `${tag} signal`)
  await page.locator(`.hm-choice[data-route=${route}]`).tap()
  await phase(page, 'route')
  await checkFrame(page, `${tag} route`)
  await button(page, 'Zeptat se Pipa').tap()
  await button(page, 'Spolu').tap()
  await page.locator('.beacon-activity #controls .primary').tap()
  await phase(page, 'lens')
  assert.equal((await saved(page)).lens, 1, `${tag}: právě jedna čočka`)
  await checkFrame(page, `${tag} lens`)
  const place = await box(button(page, 'Zasadit čočku'))
  await button(page, 'Zasadit čočku').tap()
  await page.locator('.hm[data-beat=ready]').waitFor()
  const lamp = await box(page.locator('.rs-lamp'))
  assert.ok(Math.hypot(place.cx - lamp.cx, place.cy - lamp.cy) <= 14, `${tag}: světlo se rozsvítí tam, kam přišla čočka`)
  assert.equal((await saved(page)).lens, 0)
  await checkFrame(page, `${tag} home`)
  await button(page, 'Prohlédnout mapu').tap()
  await page.locator('.rs-map').waitFor()
  await checkFrame(page, `${tag} mapa`)
  await button(page, 'Složit mapu').tap()
  await button(page, 'Odplout').tap()
  await page.locator('.beacon-link').tap()
  await page.locator('.hm[data-beat=settled]').waitFor()
  assert.deepEqual(errors, [])
  await context.close()
  console.log('✓', tag)
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--disable-webgl', '--disable-webgl2'] })
  try {
    for (const [size, route] of [[[375, 667], 'flight'], [[390, 844], 'raft'], [[667, 375], 'raft'], [[844, 390], 'flight'],
      [[820, 1180], 'raft'], [[1440, 900], 'flight'], [[1920, 1080], 'raft']]) await chapter(browser, size, route)
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
