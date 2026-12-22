const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { chromium } = require('playwright')
const url = process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'http://127.0.0.1:8197/'

const read = page => page.evaluate(() => JSON.parse(localStorage.getItem('mishmash.story.v1.1')))
const phase = (page, id) => page.locator(`.hm[data-phase="${id}"]`).waitFor()
const tap = (page, name, options) => page.getByRole('button', { name, exact: true }).tap(options)
// Two choices under each other within 350 ms count as a repeated tap, so the next one aims elsewhere on the button.
const aside = { position: { x: 75, y: 20 } }
const openStory = page => page.locator('a[href="#beacon"]').tap()

async function checkRaft(browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce', acceptDownloads: true })
  try {
    await context.addInitScript(() => { window.WebGL2RenderingContext = undefined })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    const pilot = { batch: 1, events: [{ batch: 1, game: 'bridge', type: 'open', level: 1, edition: 2 }] }
    await page.evaluate(data => localStorage.setItem('mishmash.play.v1', JSON.stringify(data)), pilot)
    await page.reload()
    await page.locator('.stop').first().waitFor()
    assert.equal(await page.locator('.stop').count(), 10)
    assert.equal(await page.locator('.sailing canvas').count(), 0)
    await tap(page, 'Poslechnout Pipa')
    await phase(page, 'sleeping')
    await tap(page, 'Odplout')
    await page.locator('.beacon-link').waitFor()
    assert.equal(await page.locator('.pip-call').count(), 0)
    await openStory(page)
    await tap(page, 'Přijmout signál')
    assert.equal(await page.locator(':focus').innerText(), 'Pošli čočku vzduchem')
    await tap(page, 'Pošli čočku vzduchem', aside)
    await tap(page, 'Vyrazit')
    await page.locator('.beacon-activity #controls .primary').waitFor()
    await page.reload()
    await phase(page, 'route')
    assert.match(await page.locator('.hm-note').innerText(), /Minulá cesta nedoběhla/)
    await tap(page, 'Vyrazit')
    const oldRun = (await read(page)).activeRun
    await page.locator('.beacon-activity #controls .primary').tap()
    await tap(page, 'Zkusit jinou cestu')
    await tap(page, 'Převez ji na voru')
    await tap(page, 'Vyrazit')
    assert.notEqual((await read(page)).activeRun, oldRun)
    await page.locator('.beacon-activity #controls .primary').tap()
    await page.getByText('Pip: Vor s čočkou nevyplul. Zkus náklad přeskládat.', { exact: true }).waitFor()
    await tap(page, 'Nápověda')
    await page.getByText(/Kámen patří nalevo\. Spočítej/).waitFor()
    await tap(page, 'Odejít')
    await phase(page, 'route')
    assert.equal((await read(page)).activeRun, null)
    assert.equal((await read(page)).lens, 0)
    await tap(page, 'Zeptat se Pipa')
    await tap(page, 'Spolu')
    await page.getByText('Pip: Náklad je vyvážený. Až budeš chtít, pusť vor.').waitFor()
    await page.locator('.beacon-activity #controls .primary').tap()
    await phase(page, 'lens')
    assert.equal((await read(page)).assisted, true)
    assert.equal((await read(page)).lens, 1)
    await page.reload()
    await tap(page, 'Zasadit čočku')
    await phase(page, 'home')
    assert.equal(await page.locator(':focus').innerText(), 'Prohlédnout mapu')
    await page.reload()
    await phase(page, 'home')
    assert.equal(await page.locator('.hm').getAttribute('data-ornament'), 'mooring')
    assert.equal(await page.locator('.hm-beam').evaluate(detail => getComputedStyle(detail).opacity), '1')
    await tap(page, 'Prohlédnout mapu')
    await page.getByText('Na mapě jsou dva ostrovy se stejnou značkou.').first().waitFor()
    await tap(page, 'Odplout')
    assert.match(await page.locator('.beacon-link').innerText(), /Maják svítí/)
    await tap(page, 'Karty')
    assert.equal(await page.locator('.card').count(), 10)
    await openStory(page)
    await phase(page, 'home')
    assert.equal(await page.locator('#nav').innerText(), '← Karty')
    await tap(page, 'Odplout')
    await page.locator('.card').first().waitFor()
    assert.equal(await page.locator('.card').count(), 10)
    await page.locator('#nav[href="#stats"]').tap()
    const download = page.waitForEvent('download')
    await page.locator('#export').tap()
    assert.deepEqual(JSON.parse(readFileSync(await (await download).path(), 'utf8')), { version: 1, ...pilot })

    const other = await context.newPage()
    await other.goto(new URL('#beacon', url).href)
    await phase(other, 'home')
    await page.locator('#new').tap()
    await phase(other, 'sleeping')
    await tap(other, 'Přijmout signál')
    await tap(other, 'Převez ji na voru')
    await tap(other, 'Vyrazit')
    await other.locator('.beacon-activity #controls .primary').waitFor()
    await page.locator('#nav[href="#stats"]').tap()
    page.once('dialog', dialog => dialog.accept())
    await page.locator('#erase').tap()
    await phase(other, 'sleeping')
    assert.equal(await other.evaluate(() => Object.keys(localStorage).some(key => key.startsWith('mishmash.story.'))), false)
    assert.deepEqual(errors, [])
  } finally { await context.close() }
}

async function checkFlight(browser) {
  const page = await browser.newPage({ viewport: { width: 1140, height: 800 }, hasTouch: true, reducedMotion: 'reduce' })
  try {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    await tap(page, 'Prozkoumat mapu')
    const canvas = page.locator('.sailing canvas')
    await canvas.waitFor()
    const area = await canvas.boundingBox()
    // The first treasure is at the center of the default map projection.
    await page.touchscreen.tap(area.x + area.width / 2, area.y + (area.height - 44) / 2)
    await page.waitForFunction(() => document.querySelector('.sea-find')?.textContent === '✦ 1 / 5')
    await page.locator('#depart').tap()
    await page.locator('#depart[href]').waitFor()
    await openStory(page)
    await tap(page, 'Přijmout signál')
    await tap(page, 'Pošli čočku vzduchem', aside)
    await tap(page, 'Zeptat se Pipa')
    await tap(page, 'Spolu')
    await page.getByText('Pip: Letadlo je připravené. Až budeš chtít, vzlétni.').waitFor()
    assert.deepEqual([(await read(page)).phase, (await read(page)).lens], ['route', 0])
    await tap(page, 'Vzlétnout')
    await phase(page, 'lens')
    await tap(page, 'Zasadit čočku')
    await phase(page, 'home')
    assert.equal(await page.locator('.hm').getAttribute('data-ornament'), 'windsock')
    await tap(page, 'Odplout')
    assert.equal(await page.locator('.sea-find').innerText(), '✦ 1 / 5')
    assert.equal(await page.evaluate(() => localStorage.getItem('mishmash.play.v1')), null)
    assert.deepEqual(errors, [])
  } finally { await page.close() }
}

async function checkStoryLoading(browser) {
  for (const blocked of [null, 'games/story/lighthouse.js', 'games/content/lighthouse.json']) {
    const page = await browser.newPage({ hasTouch: true })
    try {
      const requests = []
      await page.route('**/*', route => {
        const path = new URL(route.request().url()).pathname
        if (path.includes('/beacon.js')) return route.abort('blockedbyclient')
        if (path.endsWith('/lighthouse.js') || path.endsWith('/lighthouse.json')) requests.push(path)
        return blocked && path.endsWith('/' + blocked) ? route.abort('blockedbyclient') : route.continue()
      })
      await page.goto(url)
      await page.locator('.stop').first().waitFor()
      await tap(page, 'Karty')
      await page.locator('.card').first().waitFor()
      assert.equal(await page.locator('.card').count(), 10)
      assert.deepEqual(requests, [], 'mapa a Karty nevyžadují modul ani data majáku')
      await page.getByRole('button', { name: 'Poslechnout Pipa' }).press('Enter')
      if (!blocked) await phase(page, 'sleeping')
      else {
        await page.getByRole('link', { name: 'Vrátit se ke kartám' }).tap()
        await page.locator('.card').first().waitFor()
        assert.equal(await page.locator('.card').count(), 10)
        assert.ok(requests.some(path => path.endsWith('/' + blocked)))
      }
    } finally { await page.close() }
  }
}

async function checkReview(browser) {
  await checkStoryLoading(browser)
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce' })
  try {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => { window.WebGL2RenderingContext = undefined })
    await page.goto(new URL('#beacon', url).href)
    const button = name => page.getByRole('button', { name, exact: true })
    const chooseFlight = button('Pošli čočku vzduchem')
    const changeRoute = button('Zkusit jinou cestu')
    await button('Přijmout signál').press('Enter')
    await chooseFlight.scrollIntoViewIfNeeded()
    const target = await chooseFlight.boundingBox()
    const x = target.x + target.width / 2, y = target.y + target.height / 2
    await page.touchscreen.tap(x, y)
    await page.waitForTimeout(120)
    await page.touchscreen.tap(x, y)
    await phase(page, 'route')
    assert.equal((await read(page)).route, 'flight')
    assert.equal(await page.locator('.hm-offer').count(), 0)

    // Within the same time window, a choice at another position and a keyboard choice both work.
    await changeRoute.tap({ position: { x: 12, y: 20 } })
    await phase(page, 'signal')
    await chooseFlight.dblclick({ position: { x: 75, y: 20 } })
    await phase(page, 'route')
    assert.equal((await read(page)).route, 'flight')
    assert.equal(await page.locator('.hm-offer').count(), 0)
    await changeRoute.press('Enter')
    await phase(page, 'signal')

    const invalid = '{"batch":0,"events":[]}'
    await page.evaluate(value => localStorage.setItem('mishmash.play.v1', value), invalid)
    await page.reload()
    await page.getByRole('link', { name: 'Vrátit se na mapu' }).tap()
    await tap(page, 'Karty')
    assert.equal(await page.locator('.card').count(), 10)
    await openStory(page)
    await page.getByRole('link', { name: 'Vrátit se ke kartám' }).tap()
    await page.locator('.card').first().waitFor()
    assert.equal(await page.locator('.card').count(), 10)
    assert.equal(await page.evaluate(() => localStorage.getItem('mishmash.play.v1')), invalid)
    assert.deepEqual(errors, [])
  } finally { await page.close() }

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  try {
    await desktop.goto(new URL('#beacon', url).href)
    const press = name => desktop.getByRole('button', { name, exact: true }).press('Enter')
    await press('Přijmout signál')
    await press('Převez ji na voru')
    await press('Vyrazit')
    await desktop.locator('.beacon-activity #controls .primary').click()
    const brief = desktop.locator('.beacon-activity #brief')
    const status = brief.getByRole('status')
    await status.getByText(/^Vlevo 8 bodů, vpravo 1/).waitFor()
    const title = await desktop.locator('.beacon-activity h1').evaluate(node => getComputedStyle(node).color)
    assert.equal(title, 'rgb(24, 47, 66)')
    const briefBox = await brief.boundingBox()
    const bottom = await status.evaluate(node => {
      const selection = document.createRange()
      selection.selectNodeContents(node)
      return selection.getBoundingClientRect().bottom
    })
    assert.ok(bottom < briefBox.y + briefBox.height, 'výsledek se vejde do zadání')
    const switchBox = await desktop.getByRole('button', { name: 'Zkusit jinou cestu' }).boundingBox()
    assert.ok(switchBox.y + switchBox.height <= 900, 'změna trasy je dostupná bez posunu stránky')
  } finally { await desktop.close() }
}

// check-story.cjs reuses these helpers and checks; run on its own, this file runs its checks.
module.exports = { url, read, phase, tap, aside, openStory, checkRaft, checkFlight, checkReview }
if (require.main === module) (async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] })
  try {
    await checkRaft(browser)
    await checkFlight(browser)
    await checkReview(browser)
    console.log('První kapitola, 2D mobil a 3D tablet, Karty, plavba, poklad, export, výmaz a regrese rozhraní OK')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
