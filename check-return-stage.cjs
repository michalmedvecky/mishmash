// #59: světlo, přílet Pipa a jeho mapa. Použití: node check-return-stage.cjs [URL] (běžící server jako check-beacon.cjs).
// Druhý argument vybere jen kontroly s tímto textem v názvu. PREVIEW=/tmp/dir/ uloží screenshoty. Fáze lens se připraví přímo v úložišti, celou cestu k ní ověřuje check-story.cjs.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8197/'
const KEY = 'mishmash.story.v1.1'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const beat = (page, name) => page.locator(`.hm[data-beat="${name}"]`).waitFor({ timeout: 25000 })
const now = page => page.locator('.hm').getAttribute('data-beat')
const saved = page => page.evaluate(key => localStorage.getItem(key), KEY)
const written = page => page.locator('.hm-line:not(.voiced)').evaluateAll(rows => rows.filter(row => row.getClientRects().length).map(row => row.dataset.line))
const PIECES = { flight: ['windsock', '.rs-windsock', '.rs-mooring'], raft: ['mooring', '.rs-mooring', '.rs-windsock'] }

async function open(browser, { size = [375, 667], route = 'raft', motion = 'no-preference', voice = false, broken = false } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, reducedMotion: motion })
  await context.addInitScript(([key, route, voice]) => {
    window.WebGL2RenderingContext = undefined
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, revision: 5, quest: 'beacon',
      phase: 'lens', route, activeRun: null, lens: 1, lastApplied: 'run', assisted: false }))
    if (!voice) localStorage.setItem('mishmash:voice', JSON.stringify({ on: false, captions: false }))
    // Every beat with its time, and every spoken clip with its start and end.
    window.beats = []
    window.clips = []
    new MutationObserver(() => {
      const beat = document.querySelector('.hm')?.dataset.beat
      if (beat && window.beats.at(-1)?.beat !== beat) window.beats.push({ beat, at: performance.now() })
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-beat'] })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer.duration > 1) {
        const clip = { seconds: this.buffer.duration, from: performance.now() }
        window.clips.push(clip)
        this.addEventListener('ended', () => { clip.to = performance.now() })
      }
      return start.apply(this, args)
    }
  }, [KEY, route, voice])
  if (broken) await context.route('**/games/home/*.webp', request => request.abort())
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(new URL('#beacon', url).href)
  await page.locator('.hm[data-phase=lens]').waitFor()
  return { page, place: () => button(page, 'Zasadit čočku').tap(), shot: name => process.env.PREVIEW &&
    page.screenshot({ path: `${process.env.PREVIEW}${size[0]}x${size[1]}-${route}-${name}.png` }),
  done: async () => { assert.deepEqual(errors, []); await context.close() } }
}

async function checkFrame(page, tag) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: vodorovné posouvání`)
  const stage = await page.locator('.hm').boundingBox()
  const targets = await page.locator('.hm-choice:visible, .rs-island:visible, .rs-close:visible, .voice-bar button:visible').evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect()
    return { name: node.getAttribute('aria-label') || node.textContent, x: box.x, y: box.y, w: box.width, h: box.height,
      hit: node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)) }
  }))
  for (const { name, x, y, w, h, hit } of targets) {
    assert.ok(w >= 44 && h >= 44, `${tag}: ${name} má ${w}×${h}`)
    assert.ok(x >= stage.x - 1 && y >= stage.y - 1 && x + w <= stage.x + stage.width + 1 && y + h <= stage.y + stage.height + 1, `${tag}: ${name} je v obrazu`)
    assert.ok(hit, `${tag}: ${name} nic nezakrývá`)
  }
}

async function checkMap(page, tag, shot = () => {}) {
  const before = await saved(page)
  // The second tap of a double tap lands on the map that has just opened and must not choose anything.
  const { x, y, width, height } = await button(page, 'Prohlédnout mapu').boundingBox()
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  await page.locator('.rs-map').waitFor()
  await page.waitForTimeout(700)
  assert.equal(await page.locator('.rs-nod').count(), 0, `${tag}: dvojí ťuknutí nic nevybere`)
  assert.equal(await page.locator('.rs-island').count(), 5)
  assert.equal(await page.locator('.rs-found').count(), 0, `${tag}: mapa řešení neprozradí`)
  await checkFrame(page, `${tag}/mapa`)
  await shot('5-mapa')
  await button(page, 'Ostrov: slunce').tap()
  assert.equal(await page.locator('.rs-found').count(), 0)
  assert.equal(await page.locator('.hm-status').textContent(), 'Na amuletu je jiná značka.')
  const birds = button(page, 'Ostrov: ptáček')
  await birds.nth(0).tap()
  await birds.nth(0).tap()
  assert.equal(await page.locator('.rs-map').getAttribute('data-found'), '1', `${tag}: jeden ostrov se počítá jednou`)
  await birds.nth(1).tap()
  assert.equal(await page.locator('.rs-map').getAttribute('data-found'), '2')
  assert.equal(await page.locator('.hm-status').textContent(), 'Na mapě jsou dva ostrovy se stejnou značkou.')
  await page.waitForTimeout(1300)
  await shot('6-dve-znacky')
  await button(page, 'Složit mapu').tap()
  await page.locator('.rs-map').waitFor({ state: 'hidden' })
  assert.equal(await saved(page), before, `${tag}: mapa nic neukládá`)
}

async function checkSettled(page, route, tag) {
  await beat(page, 'settled')
  const [ornament, shown, other] = PIECES[route]
  assert.equal(await page.locator('.hm').getAttribute('data-ornament'), ornament)
  assert.ok(await page.locator(shown).isVisible(), `${tag}: stopa trasy`)
  assert.equal(await page.locator(other).isVisible(), false)
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.rs-house')).opacity === '1')
  assert.deepEqual(await page.evaluate(() => window.beats.slice(-1).map(({ beat }) => beat)), ['settled'])
  assert.equal(await page.locator('.rs-skip').count(), 0)
  await checkFrame(page, `${tag}/zabydleno`)
}

async function leaveAndReturn(page) {
  await button(page, 'Odplout').tap()
  await page.locator('.beacon-link').waitFor()
  await page.locator('a[href="#beacon"]').tap()
}

// The whole scene without voice: order, pace, one written line at a time, the map, and the next visit.
async function checkArrival(browser, options) {
  const tag = `${options.size.join('×')} ${options.route}${options.broken ? ' bez obrázků' : ''}`
  const { page, place, shot, done } = await open(browser, options)
  await place()
  await beat(page, 'pulse-1')
  assert.equal(JSON.parse(await saved(page)).phase, 'home', 'stav je uložený ještě před příletem')
  assert.deepEqual(await written(page), [], 'nejdřív ticho')
  assert.equal(await button(page, 'Prohlédnout mapu').isVisible(), false)
  await checkFrame(page, `${tag}/přílet`)
  await page.waitForTimeout(500)
  await shot('1-zablesk')
  await beat(page, 'seen')
  assert.deepEqual(await written(page), ['home.light'])
  await page.waitForTimeout(1500)
  await shot('2-svetlo')
  await beat(page, 'fly')
  await page.waitForTimeout(1400)
  assert.deepEqual(await written(page), [], 'let nic nezakrývá')
  await shot('3-prilet')
  await beat(page, 'map')
  assert.deepEqual(await written(page), ['home.map'])
  await beat(page, 'ready')
  await page.waitForTimeout(900)
  await checkFrame(page, `${tag}/mapa čeká`)
  await shot('4-doma')
  const beats = await page.evaluate(() => window.beats)
  assert.deepEqual(beats.map(({ beat }) => beat), ['dark', 'pulse-1', 'pulse-2', 'pulse-3', 'seen', 'fly', 'land', 'map', 'ready'])
  for (const index of [1, 2, 3]) assert.ok(beats[index + 1].at - beats[index].at >= 1400, 'záblesk trvá déle než sekundu')
  assert.ok(beats[5].at - beats[4].at >= 3000, 'na přečtení je čas')
  await checkMap(page, tag, shot)
  await leaveAndReturn(page)
  await checkSettled(page, options.route, tag)
  await page.waitForTimeout(900)
  await shot('7-navrat')
  await page.reload()
  await checkSettled(page, options.route, tag)
  await done()
}

async function checkSkip(browser) {
  const { page, done } = await open(browser)
  await button(page, 'Zasadit čočku').dblclick()
  await page.waitForTimeout(900)
  assert.notEqual(await now(page), 'ready', 'dvojklik na čočku přílet nepřeskočí')
  await button(page, 'Přeskočit přílet').tap()
  await beat(page, 'ready')
  assert.deepEqual(await written(page), ['home.map'], 'poděkování se nepřeskočí')
  assert.equal(await page.locator('.rs-skip').count(), 0)
  assert.equal(await page.locator(':focus').textContent(), 'Prohlédnout mapu')
  await page.waitForTimeout(2500)
  assert.equal(await now(page), 'ready', 'přeskočený přílet už neběží')
  // Keyboard: the map opens, the pair is found, Escape folds the map and only then leaves.
  await page.keyboard.press('Enter')
  await page.locator('.rs-map').waitFor()
  for (let index = 0; index < 4; index++) {
    await page.keyboard.press('Tab')
    if (index === 1 || index === 3) await page.keyboard.press('Enter')
  }
  assert.equal(await page.locator('.rs-map').getAttribute('data-found'), '2')
  await page.keyboard.press('Escape')
  await page.locator('.rs-map').waitFor({ state: 'hidden' })
  assert.equal(await page.locator(':focus').textContent(), 'Prohlédnout mapu')
  await page.keyboard.press('Escape')
  await page.locator('.beacon-link').waitFor()
  await done()
}

async function checkInterrupted(browser) {
  const { page, place, done } = await open(browser, { voice: true, route: 'flight' })
  await place()
  // Another tab or a locked screen: the scene waits instead of playing to nobody.
  await beat(page, 'pulse-1')
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: true }))
  await page.waitForTimeout(3300)
  assert.equal(await now(page), 'pulse-1')
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) })
  await beat(page, 'fly')
  const clips = await page.evaluate(() => window.clips.length)
  await leaveAndReturn(page)
  await checkSettled(page, 'flight', 'odchod během letu')
  await page.waitForTimeout(3500)
  assert.equal(await now(page), 'settled', 'opuštěný přílet nepokračuje')
  assert.equal(await page.evaluate(() => window.clips.length), clips + 1, 'po návratu jen jeden pozdrav')
  await done()

  const other = await open(browser)
  await other.place()
  await beat(other.page, 'pulse-2')
  assert.equal(await other.page.locator(':focus').textContent(), 'Přeskočit přílet')
  await other.page.reload()
  await checkSettled(other.page, 'raft', 'obnovení během příletu')
  await other.done()
}

// Real recordings: each line once, in order, never over another one and never before the light.
async function checkVoice(browser) {
  const { page, place, done } = await open(browser, { voice: true, size: [820, 1180] })
  await place()
  await beat(page, 'ready')
  await button(page, 'Prohlédnout mapu').tap()
  await page.waitForFunction(() => window.clips.length === 3 && window.clips[2].to, null, { timeout: 10000 })
  await button(page, 'Složit mapu').tap()
  await page.waitForTimeout(500)
  await button(page, 'Prohlédnout mapu').tap()
  await page.waitForTimeout(500)
  const { clips, beats } = await page.evaluate(() => ({ clips: window.clips, beats: window.beats }))
  const { clips: { cs } } = require('./games/voice/manifest.json')
  assert.equal(clips.length, 3, 'žádná replika dvakrát')
  ;['home.light', 'home.map', 'home.mark'].forEach((id, index) => assert.ok(Math.abs(clips[index].seconds - cs[id].seconds) < .15, id))
  for (const index of [1, 2]) assert.ok(clips[index].from >= clips[index - 1].to, 'repliky se nepřekrývají')
  const at = name => beats.find(({ beat }) => beat === name).at
  assert.ok(clips[0].from >= at('seen') && clips[0].to <= at('fly') + 50, 'Pip vyletí, až domluví')
  assert.ok(clips[1].from >= at('map'))
  assert.deepEqual(await written(page), [], 'slyšené repliky nejsou napsané')
  await done()
}

async function checkReduced(browser, size, route) {
  const { page, place, done } = await open(browser, { size, route, motion: 'reduce' })
  await place()
  await beat(page, 'ready')
  assert.deepEqual(await page.evaluate(() => window.beats.map(({ beat }) => beat)), ['ready'], 'rovnou konečný obraz')
  assert.deepEqual(await written(page), ['home.light', 'home.map'])
  assert.equal(await page.evaluate(() => document.getAnimations().filter(item => item.effect?.target?.closest?.('.hm')).length), 0)
  await checkFrame(page, 'omezený pohyb')
  await checkMap(page, 'omezený pohyb')
  await leaveAndReturn(page)
  await checkSettled(page, route, 'omezený pohyb')
  await done()
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--disable-webgl', '--disable-webgl2'] })
  try {
    // They mostly wait for the scene, so three fit on a small machine without spoiling the timing.
    const jobs = [
      ['přílet, mobil', () => checkArrival(browser, { size: [375, 667], route: 'flight' })],
      ['přílet, široký displej', () => checkArrival(browser, { size: [1440, 900], route: 'raft' })],
      ['přílet, tablet', () => checkArrival(browser, { size: [820, 1180], route: 'raft' })],
      ['přílet, mobil na šířku bez obrázků', () => checkArrival(browser, { size: [844, 390], route: 'flight', broken: true })],
      ['přeskočení a klávesnice', () => checkSkip(browser)],
      ['přerušení, odchod a obnovení', () => checkInterrupted(browser)],
      ['hlas', () => checkVoice(browser)],
      ['omezený pohyb, mobil', () => checkReduced(browser, [375, 667], 'raft')],
      ['omezený pohyb, na šířku', () => checkReduced(browser, [844, 390], 'flight')],
    ].filter(([name]) => name.includes(process.argv[3] ?? ''))
    const failed = []
    const worker = async () => {
      for (let job; (job = jobs.shift());) {
        try { await job[1](); console.log('✓', job[0]) } catch (error) { failed.push(job[0]); console.error('✗', job[0], error) }
      }
    }
    await Promise.all([worker(), worker(), worker()])
    assert.deepEqual(failed, [])
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
