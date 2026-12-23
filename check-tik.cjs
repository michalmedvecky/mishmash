// Delegace práce Tikovi ve skutečném prohlížeči (issue #19). Vyžaduje běžící server.
// Volitelně: SHOTS=složka uloží snímky.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const BASE = process.argv[2] || 'http://127.0.0.1:8197/'
const KEY = 'mishmash.expedition.v1.1'
const WEEK = 7 * 86_400_000

async function main() {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  const configs = [
    { name: 'telefon 375×667', viewport: { width: 375, height: 667 }, reducedMotion: 'no-preference' },
    { name: 'telefon 375×667 bez WebGL 2, omezený pohyb', viewport: { width: 375, height: 667 }, reducedMotion: 'reduce', flat: true },
    { name: 'tablet 1024×768, omezený pohyb', viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' },
  ]
  async function open({ viewport, reducedMotion, flat }, storageState) {
    const ctx = await browser.newContext({ viewport, reducedMotion, storageState, hasTouch: true, isMobile: true,
      deviceScaleFactor: process.env.SHOTS ? 2 : 1 })
    if (flat) await ctx.addInitScript(() => { delete window.WebGL2RenderingContext })
    const page = await ctx.newPage()
    page.setDefaultTimeout(10000)
    page.errors = []
    page.on('pageerror', e => page.errors.push(e.message))
    return page
  }
  const tik = page => page.evaluate(k => JSON.parse(localStorage.getItem(k))?.tik ?? null, KEY)
  const dock = async page => { await page.goto(BASE + '#expedition'); await page.waitForSelector('.tik') }
  async function solveColors(page) {
    for (const c of ['red', 'red', 'red', 'yellow', 'yellow']) await page.locator(`[data-color=${c}]`).tap()
    await page.locator('#controls .primary').tap()
    await page.waitForSelector('#feedback.hit')
  }
  const done = async page => { assert.deepEqual(page.errors, []); await page.context().close() }

  for (const [i, config] of configs.entries()) {
    const shot = async (page, name) => {
      if (!process.env.SHOTS) return
      await page.locator('.tik').scrollIntoViewIfNeeded()
      await page.screenshot({ path: `${process.env.SHOTS}/${i + 1}-${name}.png` })
    }
    let page = await open(config)
    await dock(page)
    assert.equal(await page.locator('.tik-paper.empty').count(), 4)

    // Dotykové cíle a vodorovné posouvání.
    for (const box of await page.locator('.tik button').evaluateAll(all => all.map(b => b.getBoundingClientRect().toJSON())))
      assert.ok(box.width >= 44 && box.height >= 44, `cíl ${box.width}×${box.height}`)
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
    assert.ok(await fits())
    await shot(page, 'pred')

    // Svěření: věc zmizí z voru, trasa se zavře a hned nabídne nápravu.
    await page.locator('[data-item=lamp]').tap()
    await page.locator('[data-item=cell]').tap()
    assert.equal(await page.locator('[data-route=fog]').count(), 1)
    await page.locator('[data-tik-give=lamp]').scrollIntoViewIfNeeded()
    const scroll = await page.evaluate(() => scrollY)
    await page.locator('[data-tik-give=lamp]').tap()
    assert.deepEqual(await tik(page), { job: 'lamp', drawings: [] })
    assert.equal(await page.evaluate(() => scrollY), scroll, 'obrazovka po klepnutí neposkočí')
    assert.ok(await page.evaluate(() => document.activeElement.matches('.tik-say')), 'fokus pokračuje na odpovědi')
    assert.equal(await page.locator('[data-route=fog]').count(), 0)
    assert.ok(await page.locator('[data-item=lamp]').isDisabled())
    assert.match(await page.locator('.exped-missing').innerText(), /Lampa/)
    assert.ok(await fits())
    const animation = await page.locator('.pencil').evaluate(e => getComputedStyle(e).animationName)
    assert.equal(animation, config.reducedMotion === 'reduce' ? 'none' : 'tik-draw')
    await shot(page, 'tik-kresli')
    if (process.env.SHOTS) {
      await page.locator('.exped-missing').scrollIntoViewIfNeeded()
      await page.screenshot({ path: `${process.env.SHOTS}/${i + 1}-dopad-na-trasu.png` })
    }

    // Náprava z karty trasy i přímo od Tika.
    await page.locator('.exped-route [data-tik-take]').tap()
    assert.deepEqual(await tik(page), { job: null, drawings: [] })
    await page.locator('[data-item=lamp]').tap()
    assert.equal(await page.locator('[data-route=fog]').count(), 1)
    await page.locator('[data-tik-give=lamp]').tap()
    await page.locator('.tik-bench [data-tik-take]').tap()
    assert.deepEqual(await tik(page), { job: null, drawings: [] })
    await page.locator('[data-tik-give=lamp]').tap()

    // Obnovení stránky a návrat za minutu i za týden: stejná obrazovka, stejný záznam.
    const saved = await page.evaluate(k => localStorage.getItem(k), KEY)
    const html = await page.locator('.tik').innerHTML()
    await page.reload(); await page.waitForSelector('.tik')
    assert.equal(await page.locator('.tik').innerHTML(), html)
    const storageState = await page.context().storageState()
    await done(page)
    // Zablokujeme pouze zápis expedice. Úloha uspěje, trvalou odměnu neslibujeme.
    page = await open(config, storageState)
    await page.goto(BASE + '#colors')
    await page.evaluate(key => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (k, v) {
        if (k === key) throw new DOMException('Full', 'QuotaExceededError')
        return write.call(this, k, v)
      }
    }, KEY)
    await solveColors(page)
    assert.match(await page.locator('.tik-note').innerText(), /neuložil/)
    assert.deepEqual(await tik(page), { job: 'lamp', drawings: [] })
    await page.reload()
    await dock(page)
    assert.equal(await page.locator('[data-tik-take]').count(), 1)
    await done(page)
    const outcomes = []
    for (const delay of [60_000, WEEK]) {
      page = await open(config, storageState)
      const now = Date.now() + delay
      await page.clock.setFixedTime(now)
      await dock(page)
      assert.equal(await page.evaluate(() => Date.now()), now, 'hodiny stránky jsou opravdu posunuté')
      assert.equal(await page.locator('.tik').innerHTML(), html)
      assert.equal(await page.evaluate(k => localStorage.getItem(k), KEY), saved)
      // Přechod do hry tlačítkem u Tika, na mapě je vidět rozdělaná práce.
      await page.locator('.tik-play').tap()
      await page.waitForFunction(() => document.querySelector('.expedition-link')?.textContent.includes('Tik kreslí'))
      await page.goto(BASE + '#colors')
      await page.locator('#controls .primary').tap() // prázdná směs: neúspěch nic neuzavře
      await page.waitForFunction(() => document.querySelector('#feedback').textContent)
      assert.deepEqual(await tik(page), { job: 'lamp', drawings: [] })
      await solveColors(page)
      assert.match(await page.locator('#feedback').innerText(), /Tik dokreslil nákres/)
      if (delay === WEEK && process.env.SHOTS)
        await page.screenshot({ path: `${process.env.SHOTS}/${i + 1}-dokonceno-ve-hre.png` })
      outcomes.push(await page.evaluate(k => localStorage.getItem(k), KEY))

      // Stejná úloha znovu: žádná druhá odměna ani zpráva.
      await page.goto(BASE + '#colors/1'); await page.reload()
      await solveColors(page)
      assert.equal(await page.locator('.tik-note').count(), 0)
      assert.equal(await page.evaluate(k => localStorage.getItem(k), KEY), outcomes.at(-1))
      if (delay !== WEEK) await done(page)
    }
    assert.equal(outcomes[0], outcomes[1], 'minuta a týden mají stejný výsledek')

    await dock(page)
    assert.equal(await page.locator('.tik-line [data-tik-drawing]').count(), 1)
    assert.ok(await page.locator('[data-item=lamp]').isEnabled())
    assert.equal(await page.locator('[data-tik-give=lamp]').count(), 0, 'stejný nákres nejde zadat znovu')
    await page.locator('.tik-line [data-tik-drawing=lamp]').tap()
    assert.match(await page.locator('.tik-open').innerText(), /jamku/)
    await shot(page, 'nakres-hotov')

    // Dokončení plavbou: druhý nákres vznikne při dokončení trasy, která půjčenou věc nepotřebuje.
    await page.locator('[data-tik-give=sail]').tap()
    if (!await page.locator('[data-item=cell].loaded').count()) await page.locator('[data-item=cell]').tap()
    await page.locator('[data-item=lamp]').tap()
    await page.locator('[data-route=fog]').tap()
    await page.waitForSelector('[data-pos]')
    for (let pos = 0; pos < 3 && await page.locator('.exped-sailing').count(); pos++) await page.locator(`[data-pos="${pos}"]`).tap()
    await page.waitForSelector('.tik')
    assert.deepEqual(await tik(page), { job: null, drawings: ['lamp', 'sail'] })

    // Úplné smazání vyprázdní i dílnu.
    await page.goto(BASE + '#stats')
    page.once('dialog', d => d.accept())
    await page.locator('#erase').tap()
    await dock(page)
    assert.equal(await page.locator('.tik-paper.empty').count(), 4)
    await done(page)
    console.log(`✓ ${config.name}`)
  }
  await browser.close()
}
main().catch(e => { console.error(e); process.exit(1) })
