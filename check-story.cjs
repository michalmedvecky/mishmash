// Issue #11: první kapitola od signálu po návrat. Doplňuje check-beacon.cjs o to, co tam chybí:
// obnovení stránky a odchod z každé fáze, obě trasy vyřešené bez pomoci a průchod se starou sérií.
// Pomocné funkce sdílí s check-beacon.cjs. S argumentem --vse spustí i jeho kontroly.
// Použití: node check-story.cjs [URL] [--vse]
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { chromium } = require('playwright')
const beacon = require('./check-beacon.cjs')
const { url, read, phase, tap, aside, openStory } = beacon
const chapter = JSON.parse(readFileSync(`${__dirname}/games/content/lighthouse.json`, 'utf8'))
const text = id => chapter.phases.find(item => item.id === id)
const PLAY = 'mishmash.play.v1'

// Po obnovení i návratu je hráč ve stejné fázi a vidí její krátkou připomínku.
async function returned(page, id) {
  await phase(page, id)
  assert.equal(await page.locator('.hm-return').innerText(), text(id).return.cs, `připomínka fáze ${id}`)
}

async function reloadIn(page, id) {
  await page.reload()
  await returned(page, id)
}

// Odchod volbou fáze vede na mapu, Domov ji znovu otevře ve stejné fázi.
async function leaveFrom(page, id, label) {
  await tap(page, label)
  await page.waitForURL(/#home$/)
  await page.locator('.beacon-link').waitFor()
  await openStory(page)
  await returned(page, id)
}

const story = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)
  .filter(([key]) => key.startsWith('mishmash.story.'))))

// Stará série bez označení vydání, 2D mobil bez WebGL 2, Vor vyřešený samostatně.
async function checkOldSeries(browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce', acceptDownloads: true })
  try {
    await context.addInitScript(() => { window.WebGL2RenderingContext = undefined })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    // Syntetická série z doby před vydáním 2 a před příběhem: jen staré události bez edition.
    const old = { batch: 1, events: [
      { batch: 1, game: 'bridge', type: 'open', level: 1 },
      { batch: 1, game: 'bridge', type: 'attempt', level: 1, success: true },
    ] }
    await page.evaluate(([key, data]) => localStorage.setItem(key, JSON.stringify(data)), [PLAY, old])
    await page.reload()
    await page.locator('.stop').first().waitFor()
    const played = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), PLAY)
    assert.equal(played.batch, 2, 'stará série se uzavře a začne nová')
    assert.deepEqual(played.events.filter(event => event.batch === 1), old.events, 'staré pokusy zůstanou')

    await openStory(page)
    await phase(page, 'sleeping')
    assert.deepEqual(await story(page), {}, 'otevření příběhu nic nezapíše')
    await reloadIn(page, 'sleeping')
    await leaveFrom(page, 'sleeping', 'Odplout')

    await tap(page, 'Přijmout signál')
    await phase(page, 'signal')
    await reloadIn(page, 'signal')
    await leaveFrom(page, 'signal', 'Teď ne')

    await tap(page, 'Převez ji na voru')
    await phase(page, 'route')
    await reloadIn(page, 'route')
    await leaveFrom(page, 'route', 'Odejít')

    // Samostatné řešení: nejdřív chybný pokus, pak vlastní rozložení nákladu klepnutím.
    await tap(page, 'Vyrazit')
    const go = page.locator('.beacon-activity #controls .primary')
    await go.tap()
    await page.getByText(`Pip: ${chapter.routes[1].retry.cs}`, { exact: true }).waitFor()
    for (const [key, value] of Object.entries({ crate: 1, stone: -3, basket: 3 })) {
      const index = await page.locator(`select[name="${key}"] option`).evaluateAll(
        (options, wanted) => options.findIndex(option => Number(option.value) === wanted), value)
      assert.ok(index >= 0, `místo ${value} pro ${key}`)
      await page.locator(`.illustrated-switch:has(select[name="${key}"]) [role=radio]`).nth(index).tap()
    }
    await go.tap()
    await phase(page, 'lens')
    assert.equal(await page.locator('.hm-result').getAttribute('data-result'), 'solved')
    assert.equal(await page.getByText(chapter.help.together.done.cs).count(), 0)
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('mishmash.story.v1.2')))
    assert.deepEqual([state.route, state.assisted, state.lens], ['raft', false, 1])
    await reloadIn(page, 'lens')
    await leaveFrom(page, 'lens', 'Později')

    await tap(page, 'Zasadit čočku')
    await phase(page, 'home')
    await reloadIn(page, 'home')
    assert.equal(await page.locator('.hm').getAttribute('data-ornament'), 'mooring')
    await leaveFrom(page, 'home', 'Odplout')
    await tap(page, 'Odplout')
    assert.match(await page.locator('.beacon-link').innerText(), /Maják svítí/)

    // Příběh patří jen nové sérii. Staré pokusy, export a pilotní záznamy zůstanou beze změny.
    const stored = await story(page)
    assert.deepEqual(Object.keys(stored), ['mishmash.story.v1.2'])
    assert.equal(JSON.parse(stored['mishmash.story.v1.2']).phase, 'home')
    await page.locator('#nav[href="#stats"]').tap()
    const download = page.waitForEvent('download')
    await page.locator('#export').tap()
    const exported = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
    assert.equal(exported.batch, 2)
    assert.deepEqual(exported.events.filter(event => event.batch === 1), old.events)
    assert.equal(exported.events.some(event => event.game === 'raft' || event.game === 'beacon'), false,
      'příběhové pokusy nejsou v pilotních záznamech')

    await page.goto(new URL('#raft', url).href)
    const basket = page.locator('#switch-title-basket')
    await basket.waitFor()
    assert.match(await basket.innerText(), /^Košík \(1\)/)
    assert.equal(await basket.locator('.lens-icon').count(), 0)
    assert.equal(await basket.locator('svg path').first().getAttribute('d'), 'M11 13V9a5 5 0 0 1 10 0v4')
    assert.deepEqual(errors, [])
  } finally { await context.close() }
}

// Tablet ve 3D s animacemi: Létající dílna vyřešená samostatně, obnovení a odchod během letu.
async function checkFlightSolo(browser) {
  const page = await browser.newPage({ viewport: { width: 1140, height: 800 }, hasTouch: true })
  try {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(new URL('#beacon', url).href)
    await tap(page, 'Přijmout signál')
    await tap(page, 'Pošli čočku vzduchem', aside)
    await phase(page, 'route')
    await tap(page, 'Vyrazit')
    const launch = page.locator('.beacon-activity #controls .primary')
    await launch.waitFor()
    assert.ok(await page.locator('.beacon-activity canvas').count() > 0, '3D scéna letu')

    // Obnovení během letu: trasa zůstane, hráč vidí, že cesta nedoběhla, a další start dostane nový běh.
    const interrupted = (await read(page)).activeRun
    assert.ok(interrupted)
    await page.reload()
    await returned(page, 'route')
    await page.getByText(text('route').interrupted.cs, { exact: true }).waitFor()

    // Odchod tlačítkem během aktivity: výsledek cancelled, nic se nezapočítá.
    await tap(page, 'Vyrazit')
    await launch.waitFor()
    assert.notEqual((await read(page)).activeRun, interrupted)
    await tap(page, 'Odejít')
    await phase(page, 'route')
    assert.equal(await page.locator('.hm-result').getAttribute('data-result'), 'cancelled')
    assert.deepEqual([(await read(page)).activeRun, (await read(page)).lens], [null, 0])

    // Klávesa Escape funguje stejně.
    await tap(page, 'Vyrazit')
    await launch.waitFor()
    await page.keyboard.press('Escape')
    await phase(page, 'route')

    await tap(page, 'Vyrazit')
    await launch.waitFor()
    const dial = async (name, target) => {
      const input = page.locator(`.beacon-activity input[name="${name}"]`)
      const label = await input.getAttribute('aria-label')
      for (let guard = 0; guard < 10; guard++) {
        const value = Number(await input.inputValue())
        if (value === target) return
        await page.getByRole('button', { name: `${label} ${value < target ? 'přidat' : 'ubrat'}`, exact: true }).tap()
      }
      assert.fail(`${name} nedosáhl ${target}`)
    }
    await dial('angle', 1)
    await dial('power', 1)
    await launch.tap()
    await page.getByText(new RegExp(chapter.routes[0].retry.cs)).waitFor({ timeout: 20000 })
    assert.equal((await read(page)).phase, 'route')
    const best = await page.evaluate(async () => (await import('/games/story/activities/flight.js')).solution(2))
    await dial('angle', best.angle)
    await dial('power', best.power)
    await launch.tap()
    await phase(page, 'lens')
    const state = await read(page)
    assert.deepEqual([state.route, state.assisted, state.lens], ['flight', false, 1])
    assert.equal(await page.getByText(chapter.help.together.done.cs).count(), 0)
    await reloadIn(page, 'lens')
    await tap(page, 'Zasadit čočku')
    await phase(page, 'home')
    await reloadIn(page, 'home')
    assert.equal(await page.locator('.hm').getAttribute('data-ornament'), 'windsock')
    assert.equal(await page.evaluate(key => localStorage.getItem(key), PLAY), null, 'příběh nezaloží pilotní záznam')
    assert.deepEqual(errors, [])
  } finally { await page.close() }
}

// #34: stejný náklad a pomoc na mobilu i tabletu, ve 3D i bez WebGL, s omezeným pohybem.
async function checkPip(browser, { viewport, isMobile, webgl, route }) {
  const context = await browser.newContext({ viewport, isMobile, hasTouch: true, reducedMotion: 'reduce' })
  try {
    await context.addInitScript(webgl => {
      if (!webgl) {
        window.WebGL2RenderingContext = undefined
        const getContext = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' || type === 'webgl' ? null : getContext.call(this, type, ...args)
        }
      }
      // When WebGL is available the lens uses the same path to draw its texture.
      window.drawnPaths = new Set()
      window.Path2D = class extends window.Path2D {
        constructor(...args) {
          super(...args)
          if (typeof args[0] === 'string') window.drawnPaths.add(args[0])
        }
      }
    }, webgl)
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    const link = page.locator('.beacon-link')
    async function signalWaits() {
      await link.waitFor()
      assert.match(await link.innerText(), /Pip volá!\s+Signál počká\./)
      assert.equal(await link.evaluate(node => node.getAnimations({ subtree: true }).length), 0)
      const amulet = link.locator('svg')
      assert.equal(await amulet.evaluate(node => getComputedStyle(node).animationName), 'none')
      return amulet.locator('path').getAttribute('d')
    }
    const amulet = await signalWaits()
    await tap(page, 'Karty')
    await page.locator('.intro .beacon-link').waitFor()
    assert.equal(await signalWaits(), amulet)
    await openStory(page)
    await tap(page, 'Odplout')
    await page.locator('.intro .beacon-link').waitFor()
    assert.equal(await signalWaits(), amulet)
    await tap(page, 'Mapa')
    await page.locator('.archipelago .beacon-link').waitFor()
    assert.equal(await signalWaits(), amulet)
    await openStory(page)
    await tap(page, 'Přijmout signál')

    const flight = route === 'flight'
    const choose = flight ? 'Pošli čočku vzduchem' : 'Převez ji na voru'
    const prepared = flight ? 'Pip: Letadlo je připravené. Až budeš chtít, vzlétni.'
      : 'Pip: Náklad je vyvážený. Až budeš chtít, pusť vor.'
    const activity = page.locator('.beacon-activity')
    const launch = activity.locator('#controls .primary')
    const cargo = activity.locator('#stage .lens-icon')
    const confirmation = activity.getByText(prepared, { exact: true })
    const leave = activity.getByRole('button', { name: 'Odejít', exact: true })
    const snapshot = state => [state.phase, state.route, state.assisted, state.lens, state.lastApplied]

    await tap(page, choose, aside)
    await page.getByRole('button', { name: 'Zeptat se Pipa', exact: true })
      .tap({ position: { x: 12, y: 12 } })
    await tap(page, 'Spolu')
    await confirmation.waitFor()
    assert.ok(await launch.isEnabled(), 'Spolu ještě nespustilo pokus')
    assert.deepEqual(snapshot(await read(page)), ['route', route, false, 0, null])
    assert.equal(await activity.locator('canvas.diorama').count(), webgl ? 1 : 0)
    const cargoPath = await cargo.locator('path').getAttribute('d')
    assert.ok(cargoPath)
    assert.equal(await page.evaluate(path => window.drawnPaths.has(path), cargoPath), webgl, 'kresba 3D nákladu')
    if (!flight) {
      const lens = activity.getByRole('radiogroup', { name: /^Čočka \(1\)/ }).locator('.lens-icon')
      await lens.waitFor()
      assert.equal(await lens.getAttribute('aria-hidden'), 'true')
      assert.equal(await lens.locator('path').getAttribute('d'), cargoPath)
    }

    // Odejít nebo změnit trasu i s připraveným řešením. Nic se neudělí.
    await tap(page, flight ? 'Odejít' : 'Zkusit jinou cestu')
    await phase(page, flight ? 'route' : 'signal')
    const cancelled = await read(page)
    assert.deepEqual([cancelled.activeRun, cancelled.lens, cancelled.lastApplied], [null, 0, null])
    if (!flight) await tap(page, choose, aside)

    await tap(page, 'Vyrazit')
    await activity.getByRole('button', { name: 'Udělejme to spolu', exact: true }).waitFor()
    await page.evaluate(() => window.scrollTo(0, 0))
    await tap(page, 'Udělejme to spolu')
    await confirmation.waitFor()
    assert.equal(await confirmation.count(), 1)
    assert.equal(await activity.locator('[role=status], [aria-live]').count(), 1)
    assert.equal(await activity.locator('#brief').getByRole('status').getByText(prepared, { exact: true }).count(), 1)
    assert.ok(await launch.isEnabled())
    assert.ok(await leave.isEnabled())
    const box = await launch.boundingBox()
    assert.ok(box && box.width > 0 && box.x >= 0 && box.x + box.width <= viewport.width + 1, 'ovládání se vejde na displej')
    if (!flight) {
      assert.equal(await page.evaluate(() => window.scrollY), 0, 'po volbě Spolu stránka zůstala nahoře')
      const message = await confirmation.boundingBox()
      assert.ok(message && message.y >= 0 && message.y + message.height <= viewport.height, 'Potvrzení od Pipa je celé vidět')
      assert.ok(box.y >= 0 && box.y + box.height <= viewport.height, 'Pusť vor je vidět bez posunu')
      const exit = await leave.boundingBox()
      assert.ok(exit && exit.y >= 0 && exit.y + exit.height <= viewport.height, 'Odejít je vidět bez posunu')
    }
    await launch.tap()
    await phase(page, 'lens')
    const delivered = await read(page)
    assert.deepEqual(snapshot(delivered).slice(0, 4), ['lens', route, true, 1])
    assert.ok(delivered.lastApplied)
    assert.equal(await page.locator('.hm-result').innerText(), `Pip: ${chapter.results.solved.text.cs}`)
    assert.equal(await page.locator('.hm-bag-lens .lens-icon path').getAttribute('d'), cargoPath)
    await tap(page, 'Zasadit čočku')
    await phase(page, 'home')
    await reloadIn(page, 'home')
    const installed = page.locator('.hm-installed-lens')
    await installed.waitFor()
    assert.equal(await installed.locator('path').getAttribute('d'), cargoPath)
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.hm-installed-lens')).opacity === '1')
    assert.deepEqual(snapshot(await read(page)), ['home', route, true, 0, delivered.lastApplied])
    assert.equal(await page.evaluate(key => localStorage.getItem(key), PLAY), null)
    assert.deepEqual(errors, [])
  } finally { await context.close() }
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] })
  try {
    if (process.argv.includes('--vse')) {
      await beacon.checkRaft(browser)
      await beacon.checkFlight(browser)
      await beacon.checkReview(browser)
    }
    await checkOldSeries(browser)
    await checkFlightSolo(browser)
    for (const [width, height, isMobile] of [[375, 667, true], [820, 1180, false], [1140, 800, false]]) {
      const viewport = { width, height }
      for (const webgl of [true, false]) {
        for (const route of ['flight', 'raft']) await checkPip(browser, { viewport, isMobile, webgl, route })
      }
    }
    console.log('První kapitola: obnovení a odchod v každé fázi, obě samostatná řešení a stará série OK')
    console.log('Pip: signál, čočka a spuštění po pomoci na mobilu i tabletu ve 2D a 3D OK')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
