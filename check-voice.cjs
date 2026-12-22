// Issue #46: Pipův hlas v aplikaci. Místo nahrávek podvrhne krátké tiché soubory pro všechny repliky,
// takže ověřuje chování hry, ne znění. Použití: node check-voice.cjs [URL] (běžící server jako check-story.cjs).
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { chromium } = require('playwright')
const { url, phase, tap, aside, openStory } = require('./check-beacon.cjs')
const chapter = JSON.parse(readFileSync(`${__dirname}/games/content/lighthouse.json`, 'utf8'))

function tone(seconds) {
  const rate = 8000, samples = rate * seconds, wav = Buffer.alloc(44 + samples * 2)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples * 2, 4); wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34)
  wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40)
  return wav
}

async function open(browser, { viewport = { width: 375, height: 667 }, missing = [], seconds = .4, init } = {}) {
  const { pipLines } = await import('./games/story/voice-lines.js')
  const context = await browser.newContext({ viewport, hasTouch: true, reducedMotion: 'reduce' })
  await context.addInitScript(() => {
    window.played = []
    window.active = window.most = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer.duration < 3.9) {
        window.played.push(this.buffer.duration)
        window.most = Math.max(window.most, ++window.active)
        this.live = true
        this.addEventListener('ended', () => { if (this.live) { this.live = false; window.active-- } })
      }
      return start.apply(this, args)
    }
    // The ended event comes later than the silence, so a stopped clip leaves the count at once.
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (this.live) { this.live = false; window.active-- }
      return stop.apply(this, args)
    }
  })
  if (init) await context.addInitScript(init)
  const clips = {}
  for (const [id, text] of pipLines(chapter)) clips[id] = { file: `cs/${id}.mp3`, text: text.cs }
  await context.route('**/games/voice/manifest.json', route => route.fulfill({ json: { version: 1, clips: { cs: clips } } }))
  await context.route('**/games/voice/cs/*', route =>
    missing.some(id => route.request().url().endsWith(`/${id}.mp3`)) ? route.fulfill({ status: 404 })
      : route.fulfill({ contentType: 'audio/wav', body: tone(seconds) }))
  const page = await context.newPage()
  const errors = [], outside = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (new URL(request.url()).origin !== new URL(url).origin && request.url().startsWith('http')) outside.push(request.url()) })
  const done = async () => {
    assert.deepEqual([errors, outside], [[], []])
    assert.ok(await page.evaluate(() => window.most) <= 1, 'repliky se nepřekrývají')
    await context.close()
  }
  return { page, context, done }
}

const written = (page, id) => page.waitForFunction(id =>
  document.querySelector(`[data-line="${id}"]`)?.classList.contains('voiced') === false, id)
const voiced = (page, id) => page.waitForFunction(id =>
  document.querySelector(`[data-line="${id}"]`)?.classList.contains('voiced') === true, id)
const quiet = page => page.getByRole('button', { name: 'Poslechnout Pipa znovu', exact: true }).waitFor()
const count = page => page.evaluate(() => window.played.length)

async function checkRoute(browser, viewport, route) {
  const { page, done } = await open(browser, { viewport })
  const flight = route === 'flight'
  await page.goto(url)
  await openStory(page)
  await phase(page, 'sleeping')
  await voiced(page, 'sleeping.call')
  const home = await page.locator('.voice-bar').boundingBox(), scene = await page.locator('.hm-scene').boundingBox()
  assert.ok(home.x >= scene.x && home.x + home.width <= scene.x + scene.width && home.y + home.height <= scene.y + scene.height,
    'ovládání hlasu leží jen na obrázku')
  await quiet(page)
  assert.equal(await count(page), 1, 'první dotyk přehraje Pipovu prosbu jednou')
  // The written line stays in the document and names of the choices stay visible.
  assert.match(await page.locator('[data-line="sleeping.call"]').textContent(), /Mimo\? Slyšíš mě\?/)
  await tap(page, 'Poslechnout Pipa znovu')
  await quiet(page)
  await page.waitForFunction(() => window.played.length === 2)

  await tap(page, 'Titulky')
  await written(page, 'sleeping.call')
  await tap(page, 'Titulky')
  await voiced(page, 'sleeping.call')

  await tap(page, 'Přijmout signál')
  await voiced(page, 'signal.dark')
  await tap(page, 'Přeskočit Pipovu řeč')
  await written(page, 'signal.dark')
  await written(page, 'signal.lens')
  await tap(page, flight ? 'Pošli čočku vzduchem' : 'Převez ji na voru', aside)
  await voiced(page, 'route.wait')
  await tap(page, 'Zeptat se Pipa')
  await voiced(page, 'help.offer')
  await tap(page, 'Rada')
  await voiced(page, `${route}.hint`)
  await tap(page, 'Vyrazit')
  const launch = page.locator('.beacon-activity #controls .primary')
  await launch.waitFor()
  const bar = await page.locator('.voice-bar').boundingBox()
  assert.ok(bar.x >= 0 && bar.x + bar.width <= viewport.width, 'ovládání hlasu se vejde')
  // The buttons cover neither the title nor the scene with its camera button.
  for (const selector of ['h1', '.scene']) {
    const box = await page.locator(`.beacon-activity ${selector}`).evaluate(node => {
      const range = document.createRange()
      range.selectNodeContents(node)
      const { x, y, right, bottom } = range.getBoundingClientRect()
      return { x, y, right, bottom }
    })
    assert.ok(box.right <= bar.x || box.bottom <= bar.y || box.y >= bar.y + bar.height, `ovládání hlasu zakrývá ${selector}`)
  }
  await launch.tap()
  await voiced(page, `${route}.retry`)
  await tap(page, 'Nápověda')
  await voiced(page, `${route}.hint`)
  await tap(page, 'Udělejme to spolu')
  await voiced(page, `${route}.ready`)
  await launch.tap()
  await phase(page, 'lens')
  for (const id of ['result.solved', 'help.done', 'lens.fit']) await voiced(page, id)
  await quiet(page)
  await tap(page, 'Zasadit čočku')
  await voiced(page, 'home.light')
  await tap(page, 'Odplout')
  await page.locator('.beacon-link').waitFor()
  const before = await count(page)
  await page.waitForTimeout(700)
  assert.equal(await count(page), before, 'po odchodu Pip domluví')
  await openStory(page)
  await voiced(page, 'home.light')
  await done()
}

async function checkFallback(browser) {
  // Missing clip: only its text appears and the next line goes on.
  let { page, context, done } = await open(browser, { missing: ['signal.dark'] })
  await page.goto(url)
  await openStory(page)
  await tap(page, 'Přijmout signál')
  await written(page, 'signal.dark')
  await voiced(page, 'signal.lens')
  await quiet(page)
  // Offline after the story was opened: preloaded clips still play.
  await page.waitForTimeout(500)
  await context.setOffline(true)
  let before = await count(page)
  await tap(page, 'Převez ji na voru')
  await voiced(page, 'route.wait')
  await page.waitForFunction(n => window.played.length > n, before)
  await context.setOffline(false)

  // Mute and voice switch show the text at once and stop the speech. Both survive a reload.
  await tap(page, 'Vypnout zvuk')
  await written(page, 'route.wait')
  await tap(page, 'Zapnout zvuk')
  await tap(page, 'Poslechnout Pipa znovu')
  await voiced(page, 'route.wait')
  await tap(page, 'Pip mluví')
  await written(page, 'route.wait')
  await tap(page, 'Titulky')
  await page.reload()
  await phase(page, 'route')
  const pressed = name => page.getByRole('button', { name, exact: true }).getAttribute('aria-pressed')
  assert.deepEqual([await pressed('Pip mluví'), await pressed('Titulky')], ['false', 'true'])
  await done()

  // A direct link without any touch: the text is there, the first tap on replay speaks.
  ;({ page, done } = await open(browser))
  await page.goto(new URL('#beacon', url).href)
  await phase(page, 'sleeping')
  await written(page, 'sleeping.call')
  assert.equal(await count(page), 0)
  await tap(page, 'Poslechnout Pipa znovu')
  await voiced(page, 'sleeping.call')
  await done()

  // The browser refuses audio even after a touch.
  ;({ page, done } = await open(browser, { init: () => {
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' })
    AudioContext.prototype.resume = () => new Promise(() => {})
  } }))
  await page.goto(url)
  await openStory(page)
  await phase(page, 'sleeping')
  await written(page, 'sleeping.call')
  assert.equal(await count(page), 0)
  await tap(page, 'Přijmout signál')
  await written(page, 'signal.dark')
  await done()

  // Sound may start only at the end of a touch or on the click (Safari on iPhone) and needs the playback session.
  // Older Safari also has no AbortSignal.timeout().
  for (const gesture of ['touchend', 'click']) {
    ;({ page, done } = await open(browser, { init: `(${gesture => {
      delete AbortSignal.timeout
      Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } })
      const { get } = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state')
      let allowed = false
      Object.defineProperty(AudioContext.prototype, 'state', { get() { return allowed ? get.call(this) : 'suspended' } })
      const resume = AudioContext.prototype.resume
      AudioContext.prototype.resume = function () {
        if (window.event?.type === gesture) allowed = true
        return allowed ? resume.call(this) : new Promise(() => {})
      }
    }})('${gesture}')` }))
    await page.goto(url)
    await tap(page, 'Poslechnout Pipa')
    await phase(page, 'sleeping')
    await voiced(page, 'sleeping.call')
    await page.waitForFunction(() => window.played.length === 1)
    const session = () => page.evaluate(() => navigator.audioSession.type)
    assert.equal(await session(), 'playback')
    await tap(page, 'Vypnout zvuk')
    assert.equal(await session(), 'auto', 'ztlumená hra nedrží zvuk zařízení')
    await done()
  }

  // Fast switching with long clips: the last scene wins, nothing overlaps.
  ;({ page, done } = await open(browser, { seconds: 3 }))
  await page.goto(url)
  await openStory(page)
  await tap(page, 'Přijmout signál')
  for (const route of ['Pošli čočku vzduchem', 'Převez ji na voru', 'Pošli čočku vzduchem']) {
    await tap(page, route, aside)
    await phase(page, 'route')
    await tap(page, 'Zkusit jinou cestu')
    await phase(page, 'signal')
  }
  await voiced(page, 'signal.dark')
  await page.locator('#nav').tap()
  await page.locator('.beacon-link').waitFor()
  await page.waitForFunction(() => window.active === 0)
  await done()
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] })
  try {
    await Promise.all([
      checkRoute(browser, { width: 375, height: 667 }, 'raft'),
      checkRoute(browser, { width: 1140, height: 800 }, 'flight'),
      checkFallback(browser),
    ])
    console.log('Pipův hlas: obě trasy, titulky, přeskočení, chybějící klip, offline, ztlumení, zákaz přehrávání a odemčení zvuku na iPhonu OK')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
