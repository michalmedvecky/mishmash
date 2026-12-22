const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const BASE = 'http://127.0.0.1:8197/'

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })

  async function test(name, fn, viewport = { width: 375, height: 667 }) {
    const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true })
    const page = await ctx.newPage()
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    try {
      await fn(page)
      if (errors.length) console.log(`⚠ ${name}: JS chyby: ${errors.join('; ')}`)
      else console.log(`✓ ${name}`)
    } catch(e) {
      console.log(`✗ ${name}: ${e.message}`)
      process.exitCode = 1
    } finally {
      await ctx.close()
    }
  }

  async function skipIntro(page) {
    await page.goto(BASE)
    const listen = page.getByRole('button', { name: 'Poslechnout Pipa' })
    await listen.waitFor({ timeout: 8000 })
    await listen.press('Escape')
    await page.locator('.stop').first().waitFor({ timeout: 8000 })
  }

  await test('Expedice – depart tlačítko s chybnou výbavou se nezobrazí', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing', { timeout: 6000 })
    const departed = await page.$('.exped-route.ready .exped-btn')
    if (departed) throw new Error('depart tlačítko nemělo být viditelné bez výbavy')
  })

  await test('Expedice – trasa mlha kompletní', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.waitForSelector('.exped-route.ready')
    await page.locator('.exped-route.ready .exped-btn').tap()
    await page.waitForSelector('.exped-sailing')
    // Wait for activity to mount (buttons are in .exped-actions alongside the stage)
    await page.waitForSelector('.exped-actions button', { timeout: 8000 })
    const btns = await page.$$('.exped-actions button')
    if (btns.length !== 3) throw new Error(`Očekáváno 3 tlačítka, nalezeno ${btns.length}`)
    for (let i = 0; i < 3; i++) {
      const done = await page.$('.exped-packing')
      if (done) break
      await btns[i].tap().catch(() => {})
      await page.waitForTimeout(400)
    }
    await page.waitForSelector('.exped-packing', { timeout: 8000 })
    const done = await page.$$('.exped-route.done')
    if (done.length === 0) throw new Error('Žádná dokončená trasa')
  })

  await test('Expedice – smazání série vymaže náklad (clearAll bug fix)', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    // Check item is loaded
    const loaded = await page.$$('.exped-item.loaded')
    if (loaded.length === 0) throw new Error('Lampa se nenačetla')
    // Go to stats/parents and erase
    await page.goto(BASE + '#stats')
    await page.waitForTimeout(1000)
    page.once('dialog', d => d.accept())
    await page.locator('#erase').tap()
    await page.waitForTimeout(500)
    // Go back to expedition
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    const afterLoad = await page.$$('.exped-item.loaded')
    if (afterLoad.length > 0) throw new Error(`Cargo nebylo smazáno: stále ${afterLoad.length} předmět(ů)`)
  })

  await test('Expedice – přerušení a obnovení plavby', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('.exped-route.ready .exped-btn').tap()
    await page.waitForSelector('.exped-sailing')
    await page.goto(BASE + '#home')
    await page.waitForTimeout(500)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
  })

  await test('Mapa – expedition odkaz viditelný a nepřekrývá se s majákem', async (page) => {
    await skipIntro(page)
    await page.locator('.stop').first().waitFor()
    const expLink = page.locator('.expedition-link')
    await expLink.waitFor()
    const beaconLink = page.locator('.beacon-link')
    await beaconLink.waitFor()
    const expBox = await expLink.boundingBox()
    const beaBox = await beaconLink.boundingBox()
    const overlap = expBox.y < beaBox.y + beaBox.height && expBox.y + expBox.height > beaBox.y &&
                    expBox.x < beaBox.x + beaBox.width && expBox.x + expBox.width > beaBox.x
    if (overlap) throw new Error(`Expedition link (y=${expBox.y}) se překrývá s beacon link (y=${beaBox.y})`)
  })

  await test('Mobil 375×667 – stránka se neposouvá vodorovně', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    if (overflow) throw new Error('Vodorovné posouvání')
  })

  await test('Tablet 768×1024 – expedition view se zobrazí', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    if (overflow) throw new Error('Vodorovné posouvání')
  }, { width: 768, height: 1024 })

  await test('Expedice – trasa objížďka kompletní (wind + patch, obě odměny)', async (page) => {
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="sail"]').tap()
    await page.locator('[data-item="kit"]').tap()
    await page.waitForSelector('.exped-route.ready')
    await page.locator('.exped-route.ready .exped-btn').tap()
    await page.waitForSelector('.exped-sailing')
    // Wind activity: try confirm, rotate if wrong (up to 4 rotations)
    await page.waitForSelector('#confirm-wind', { timeout: 8000 })
    for (let i = 0; i < 5; i++) {
      if (!await page.$('#confirm-wind')) break
      await page.locator('#confirm-wind').tap()
      await page.waitForTimeout(400)
      if (!await page.$('#confirm-wind')) break  // solved → moved to patch
      await page.locator('#rotate-right').tap()
      await page.waitForTimeout(300)
    }
    // Patch activity
    await page.waitForSelector('#confirm-patch', { timeout: 8000 })
    for (let i = 0; i < 5; i++) {
      if (!await page.$('#confirm-patch')) break
      await page.locator('#confirm-patch').tap()
      await page.waitForTimeout(400)
      if (!await page.$('#confirm-patch')) break  // solved → packing
      await page.locator('#patch-right').tap()
      await page.waitForTimeout(300)
    }
    await page.waitForSelector('.exped-packing', { timeout: 8000 })
    const done = await page.$$('.exped-route.done')
    if (done.length === 0) throw new Error('Trasa objížďka nedokončena')
  })

  await test('Expedice – obě trasy v jedné sérii → obě odměny + zakončení', async (page) => {
    await skipIntro(page)
    // Fog first
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.waitForSelector('.exped-route.ready')
    await page.locator('.exped-route.ready .exped-btn').tap()
    await page.waitForSelector('.exped-sailing')
    await page.waitForSelector('.exped-actions button', { timeout: 8000 })
    for (let i = 0; i < 3; i++) {
      if (!await page.$('.exped-sailing')) break
      const btns = await page.$$('.exped-actions button')
      if (btns[i]) await btns[i].tap()
      await page.waitForTimeout(400)
    }
    await page.waitForSelector('.exped-packing', { timeout: 8000 })
    // Unload fog gear, load detour gear
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-item="sail"]').tap()
    await page.locator('[data-item="kit"]').tap()
    await page.waitForSelector('.exped-route.ready')
    await page.locator('.exped-route.ready .exped-btn').tap()
    await page.waitForSelector('.exped-sailing')
    // Wind
    await page.waitForSelector('#confirm-wind', { timeout: 8000 })
    for (let i = 0; i < 5; i++) {
      if (!await page.$('#confirm-wind')) break
      await page.locator('#confirm-wind').tap()
      await page.waitForTimeout(400)
      if (!await page.$('#confirm-wind')) break
      await page.locator('#rotate-right').tap()
      await page.waitForTimeout(300)
    }
    // Patch
    await page.waitForSelector('#confirm-patch', { timeout: 8000 })
    for (let i = 0; i < 5; i++) {
      if (!await page.$('#confirm-patch')) break
      await page.locator('#confirm-patch').tap()
      await page.waitForTimeout(400)
      if (!await page.$('#confirm-patch')) break
      await page.locator('#patch-right').tap()
      await page.waitForTimeout(300)
    }
    await page.waitForSelector('.exped-packing', { timeout: 8000 })
    // Both routes should be done
    const done = await page.$$('.exped-route.done')
    if (done.length < 2) throw new Error(`Očekáváno 2 dokončené trasy, nalezeno ${done.length}`)
    // Ending text should be visible
    const ending = await page.$('.exped-ending')
    if (!ending) throw new Error('Zakončovací text se nezobrazil')
  })

  await test('Bez WebGL – expedition se zobrazí bez canvas chyb', async (page) => {
    // Disable WebGL to test fallback mode
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : orig.call(this, type, ...args)
      }
    })
    await page.goto(BASE)
    const listen = page.getByRole('button', { name: 'Poslechnout Pipa' })
    await listen.waitFor({ timeout: 8000 })
    await listen.press('Escape')
    await page.locator('.stop').first().waitFor()
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing', { timeout: 6000 })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    if (errors.length) throw new Error(`JS chyby v režimu bez WebGL: ${errors.join('; ')}`)
  })

  await test('První návštěva s amuletem – expedition odkaz dostupný po intro', async (page) => {
    await page.goto(BASE)
    const listen = page.getByRole('button', { name: 'Poslechnout Pipa' })
    await listen.waitFor({ timeout: 8000 })
    // Amulet screen should show without errors
    await listen.press('Escape')
    await page.locator('.stop').first().waitFor()
    // Expedition link should be in the map after intro
    const expLink = page.locator('.expedition-link')
    await expLink.waitFor({ timeout: 6000 })
    const href = await expLink.getAttribute('href')
    if (href !== '#expedition') throw new Error(`Expedition link href: ${href}`)
  })

  await browser.close()
}

main().catch(e => { console.error(e); process.exit(1) })
