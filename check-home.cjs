// Issue #6: detail of the home at the pier. Needs a running server: python3 -m http.server 8197 --bind 127.0.0.1
// Runs every phase and route on a phone, tablet and wide screen, with reduced motion and without WebGL.
// PREVIEW=/tmp/dir/ saves screenshots.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const base = (process.argv[2] || 'http://127.0.0.1:8197/') + 'games/home/preview.html'
const sizes = { phone: [375, 700], tablet: [820, 1100], wide: [1280, 800], landscape: [800, 400] }
const ornaments = { flight: 'windsock', raft: 'mooring' }
const leaveIntent = { sleeping: 'postpone' }

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] })
  try {
    for (const motion of ['no-preference', 'reduce']) {
      for (const [name, [width, height]] of Object.entries(sizes)) {
        const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: motion })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
        await page.goto(base)
        await page.waitForSelector('.hm')
        assert.equal(await page.evaluate(() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }), false, 'bez WebGL')
        assert.equal(await page.locator('canvas').count(), 0, 'scéna je SVG')
        for (const phase of ['sleeping', 'signal', 'route', 'lens', 'home']) {
          for (const route of ['flight', 'raft']) {
            if (phase !== 'route' && phase !== 'lens' && phase !== 'home' && route === 'raft') continue
            await page.goto(`${base}#phase=${phase}&route=${route}`)
            await page.reload()
            await page.waitForSelector('.hm')
            const tag = `${name}/${motion}/${phase}/${route}`
            await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)))
            const view = await page.locator('.hm').getAttribute('data-phase')
            assert.equal(view, phase, tag)
            // goal and an icon are written, never colour or sound only
            assert.ok((await page.locator('.hm-goal p').innerText()).length > 5, `${tag}: cíl`)
            assert.ok(await page.locator('.hm-goal svg').count(), `${tag}: ikona cíle`)
            // ornament by route, only when home is finished
            const expected = phase === 'home' ? ornaments[route] : 'none'
            assert.equal(await page.locator('.hm').getAttribute('data-ornament'), expected, `${tag}: ozdoba`)
            const visible = await page.evaluate(() => ['windsock', 'mooring'].filter((k) => +getComputedStyle(document.querySelector('.hm-' + k)).opacity > 0.5))
            assert.deepEqual(visible, expected === 'none' ? [] : [expected], `${tag}: viditelná ozdoba`)
            // the player can always leave, with a target big enough for touch
            const leave = page.locator('.hm-leave')
            assert.ok(await leave.count(), `${tag}: lze odejít`)
            const boxes = await page.locator('.hm-choice').evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect()))
            for (const box of boxes) assert.ok(box.height >= 44 && box.width >= 44, `${tag}: dotykový cíl ${box.width}x${box.height}`)
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: vodorovné posouvání`)
            // lens is shown only in the lens phase
            const lens = await page.evaluate(() => +getComputedStyle(document.querySelector('.hm-bag-lens')).opacity)
            assert.equal(lens > 0.5, phase === 'lens', `${tag}: čočka v batohu`)
            // lighthouse shines only at home
            const beam = await page.evaluate(() => +getComputedStyle(document.querySelector('.hm-beam')).opacity)
            assert.equal(beam > 0.5, phase === 'home', `${tag}: maják svítí`)
            if (process.env.PREVIEW) await page.screenshot({ path: `${process.env.PREVIEW}${name}-${motion}-${phase}-${route}.png` })
          }
        }
        if (motion === 'reduce') {
          const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.hm-scene')).length)
          assert.equal(running, 0, 'omezený pohyb: žádná běžící animace')
        }
        assert.deepEqual(errors, [])
        await context.close()
      }
    }
    console.log('✓ všechny fáze a obě trasy: telefon, tablet, široký i nízký displej, omezený pohyb, bez WebGL')

    // Intents, leaving, help, interruption and results.
    const context = await browser.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true })
    const page = await context.newPage()
    const last = async () => JSON.parse(await page.locator('#last').innerText())
    await page.goto(`${base}#phase=sleeping`); await page.reload()
    await page.locator('.hm-choice', { hasText: 'Odplout' }).tap()
    assert.deepEqual(await last(), { intent: 'postpone', choice: 'postpone' })
    assert.match(await page.locator('.hm-status').innerText(), /Signál počká/)
    await page.locator('.hm-choice', { hasText: 'Přijmout signál' }).tap()
    assert.deepEqual(await last(), { intent: 'accept', choice: 'accept' })
    await page.goto(`${base}#phase=signal`); await page.reload()
    await page.locator('.hm-choice', { hasText: 'na voru' }).tap()
    assert.deepEqual(await last(), { intent: 'choose-route', choice: 'route-raft', route: 'raft' })
    await page.keyboard.press('Escape')
    assert.equal((await last()).intent, 'leave', 'Escape odejde')
    await page.goto(`${base}#phase=route&route=raft&result=retry&interrupted=1`); await page.reload()
    assert.match(await page.locator('.hm-panel').innerText(), /Vor s čočkou nevyplul/, 'ukáže Pipovu reakci na výsledek')
    assert.match(await page.locator('.hm-panel').innerText(), /nedoběhla/)
    await page.locator('.hm-choice', { hasText: 'Zeptat se Pipa' }).tap()
    assert.ok(await page.locator('.hm-help-together').count())
    await page.locator('.hm-help-hint').tap()
    assert.deepEqual(await last(), { intent: 'ask-help', choice: 'help', help: 'hint' })
    assert.match(await page.locator('.hm-panel').innerText(), /Zkus dát kámen nalevo/)
    await page.locator('.hm-choice', { hasText: 'Zkusit jinou cestu' }).tap()
    assert.equal((await last()).intent, 'switch-route')
    await page.goto(`${base}#phase=lens&route=flight`); await page.reload()
    await page.locator('.hm-choice', { hasText: 'Zasadit čočku' }).tap()
    assert.equal((await last()).intent, 'place-lens')
    assert.match(await page.locator('.hm-status').innerText(), /Maják se rozsvítil/)
    await page.goto(`${base}#phase=home&route=raft&locale=en`); await page.reload()
    assert.match(await page.locator('.hm-panel').innerText(), /Pip is home/)
    await page.locator('.hm-choice', { hasText: 'Sail away' }).tap()
    assert.equal((await last()).intent, 'leave')
    console.log('✓ záměry, odklad, odchod, rada, přerušení, výsledek a angličtina')
    await context.close()
  } finally { await browser.close() }
})().catch((e) => { console.error(e); process.exit(1) })
