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
      if (errors.length) {
        console.log(`✗ ${name}: JS chyby: ${errors.join('; ')}`)
        process.exitCode = 1
      } else console.log(`✓ ${name}`)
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

  await test('MAJOR-1: Nedostupná aktivita zobrazí retry UI, nikoli packing', async (page) => {
    // Block the expedition-legs module so the activity returns 'unavailable'
    await page.route('**/expedition-legs.js', route => route.fulfill({ status: 500, body: 'error' }))
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing', { timeout: 6000 })
    // Load lamp + cell
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    // Depart on fog route
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
    // The activity should fail (unavailable) → retry UI must appear, not packing
    await page.waitForSelector('#btn-retry-unavail', { state: 'attached', timeout: 8000 })
    if (await page.$('.exped-packing')) throw new Error('Packing view se zobrazil místo retry UI')
    if (!await page.$('.exped-sailing')) throw new Error('Sailing view zmizel po unavailable')
    // Test free return to pier: click #btn-return → packing must reappear with cargo intact
    await page.locator('#btn-return').tap()
    await page.waitForSelector('.exped-packing', { timeout: 6000 })
    // Cargo (lamp + cell) must still be loaded after free return
    const loadedAfterReturn = await page.$$('.exped-item.loaded')
    if (loadedAfterReturn.length < 2) throw new Error(`Náklad po návratu: ${loadedAfterReturn.length}/2`)
    // Unblock expedition-legs.js and allow a new departure (verify retry path)
    await page.unroute('**/expedition-legs.js')
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
    // Now the activity should load normally
    await page.waitForSelector('#stage', { state: 'attached', timeout: 8000 })
  })

  await test('MAJOR-2: Dvě záložky – tab 2 nespouští start(), revision stabilní', async (page) => {
    const ctx = page.context()
    await skipIntro(page)
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(12000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    try {
      await page2.goto(BASE + '#expedition')
      await page.goto(BASE + '#expedition')
      await page.waitForSelector('.exped-packing', { timeout: 6000 })
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })

      // Tab 1: load fog gear and depart
      await page.locator('[data-item="lamp"]').tap()
      await page.locator('[data-item="cell"]').tap()
      await page.locator('[data-route="fog"]').tap()
      await page.waitForSelector('.exped-sailing', { timeout: 6000 })

      // Wait for cross-tab sync to settle
      await page.waitForTimeout(1500)

      const getRevision = p => p.evaluate(() => {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith('mishmash.expedition.v1.')) {
            try { return JSON.parse(localStorage.getItem(k)).revision } catch { return null }
          }
        }
        return null
      })
      const rev1 = await getRevision(page)
      await page.waitForTimeout(800)
      const rev2 = await getRevision(page)
      if (rev1 === null) throw new Error('Expedition state v localStorage nenalezen')
      if (rev2 !== rev1) throw new Error(`Revision se mění: ${rev1} → ${rev2} (smyčka zápisů)`)

      // Tab 2 must NOT have called start() — it should still show packing
      // (watch callback skips showSailing when activeRun !== null)
      if (await page2.$('.exped-sailing')) throw new Error('Druhá záložka volala start() a zobrazila sailing')

      // Tab 1: return home freely → back to packing
      await page.locator('#btn-return').tap()
      await page.waitForSelector('.exped-packing', { timeout: 6000 })
      await page.waitForTimeout(800)

      // Tab 2: syncs to packing after return (activeRun cleared → watch allows showPacking)
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })

      // No rewards (returned without completing)
      const rewards = await page.evaluate(() => {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith('mishmash.expedition.v1.')) {
            try { return JSON.parse(localStorage.getItem(k)).rewards } catch { return null }
          }
        }
        return null
      })
      if (!rewards) throw new Error('Rewards nenalezeny v localStorage')
      if (rewards.length !== 0) throw new Error(`Nečekané odměny po volném návratu: ${JSON.stringify(rewards)}`)

      // Cargo preserved: lamp+cell still loaded
      const loaded = await page.$$('.exped-item.loaded')
      if (loaded.length < 2) throw new Error(`Náklad po návratu: ${loaded.length}/2`)

      if (errors2.length) throw new Error(`JS chyby na druhé záložce: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2: Dvě záložky – dokončení expedice s různými úseky, odměna pouze jednou', async (page) => {
    const ctx = page.context()
    await skipIntro(page)
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(14000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    try {
      await page2.goto(BASE + '#expedition')
      await page.goto(BASE + '#expedition')
      await page.waitForSelector('.exped-packing', { timeout: 6000 })
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })

      // Load detour gear (2-leg route: wind → patch, tests cross-leg tab sync)
      await page.locator('[data-item="sail"]').tap()
      await page.locator('[data-item="kit"]').tap()
      await page.locator('[data-route="detour"]').tap()
      await page.waitForSelector('.exped-sailing', { timeout: 6000 })

      // Tab 2 must NOT call start() — stays in packing while tab 1 is sailing
      await page.waitForTimeout(800)
      if (await page2.$('.exped-sailing')) throw new Error('Druhá záložka volala start() a zobrazila sailing')

      // Solve wind activity on page 1 (leg detour:0 → detour:1)
      // After correct answer buttons are disabled briefly before DOM transition;
      // wait for confirm to disappear or become re-enabled before rotating.
      await page.waitForSelector('#confirm-wind', { timeout: 8000 })
      for (let i = 0; i < 6; i++) {
        if (!await page.$('#confirm-wind')) break
        await page.locator('#confirm-wind').tap()
        await page.waitForFunction(
          () => { const b = document.querySelector('#confirm-wind'); return !b || !b.disabled },
          { timeout: 3000 }
        ).catch(() => {})
        if (!await page.$('#confirm-wind')) break
        await page.locator('#rotate-right').tap()
        await page.waitForTimeout(300)
      }

      // Page 1 moves to leg 1 (patch)
      await page.waitForSelector('#confirm-patch', { timeout: 8000 })

      // Tab 2 stays in packing throughout — never starts its own run
      await page2.waitForTimeout(800)
      if (await page2.$('.exped-sailing')) throw new Error('Druhá záložka zobrazila sailing při přechodu na nový úsek')

      // Solve patch activity on page 1 → back to packing with detour reward
      for (let i = 0; i < 6; i++) {
        if (!await page.$('#confirm-patch')) break
        await page.locator('#confirm-patch').tap()
        await page.waitForFunction(
          () => { const b = document.querySelector('#confirm-patch'); return !b || !b.disabled },
          { timeout: 3000 }
        ).catch(() => {})
        if (!await page.$('#confirm-patch')) break
        await page.locator('#patch-right').tap()
        await page.waitForTimeout(300)
      }

      await page.waitForSelector('.exped-packing', { timeout: 8000 })
      const done = await page.$$('.exped-route.done')
      if (done.length < 1) throw new Error('Trasa objížďka není označena jako dokončena')

      // Exactly 1 reward – no duplicates from tab 2 starting a parallel run
      const rewards = await page.evaluate(() => {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith('mishmash.expedition.v1.')) {
            try { return JSON.parse(localStorage.getItem(k)).rewards } catch { return null }
          }
        }
        return null
      })
      if (!rewards) throw new Error('Rewards nenalezeny v localStorage')
      if (rewards.length !== 1) throw new Error(`Očekávána 1 odměna, nalezeno ${rewards.length}: ${JSON.stringify(rewards)}`)

      // Tab 2 must also have synced to packing
      await page2.waitForSelector('.exped-packing', { timeout: 8000 })

      if (errors2.length) throw new Error(`JS chyby na druhé záložce: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2: Pozdní záložka – otvírá se při plavbě, nespouští vlastní run', async (page) => {
    const ctx = page.context()
    await skipIntro(page)

    // Tab 1: vyplout
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })

    // Tab 1 aktivně pluje; počkej 500 ms (simulace různých prodlev 150–500 ms)
    await page.waitForTimeout(500)

    // Otevřít tab 2 AŽ PŘI plavbě (pozdní připojení)
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(10000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    try {
      await page2.goto(BASE + '#expedition')
      await page2.waitForTimeout(1000)
      // Tab 2 nesmí zahájit vlastní run → žádný .exped-sailing
      if (await page2.$('.exped-sailing')) throw new Error('Pozdní záložka zahájila vlastní run')
      // Musí zobrazit packing nebo observer (obojí má .exped-packing)
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2: Zavření záložky – tab 2 převezme plavbu, odměna přesně jednou', async (page) => {
    const ctx = page.context()
    await skipIntro(page)

    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
    await page.waitForTimeout(500)

    // Otevřít tab 2 při plavbě
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(14000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    try {
      await page2.goto(BASE + '#expedition')
      await page2.waitForTimeout(1000)
      if (await page2.$('.exped-sailing')) throw new Error('Tab 2 zahájila vlastní run')
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })

      // Zavřít původní záložku (simulace opuštění)
      await page.close()
      await page2.waitForTimeout(500)

      // Tab 2: „Převzít plavbu" – pokračuje od aktuálního úseku (mlha: 1 úsek)
      await page2.locator('#btn-take-over-sail').tap()
      await page2.waitForSelector('.exped-sailing', { timeout: 6000 })

      // Dokončit aktivitu paprsku (beam: 3 pokusy max)
      await page2.waitForSelector('.exped-actions button', { timeout: 8000 })
      const btns = await page2.$$('.exped-actions button')
      for (let i = 0; i < 3; i++) {
        if (await page2.$('.exped-packing')) break
        await btns[i % btns.length].tap().catch(() => {})
        await page2.waitForTimeout(400)
      }
      await page2.waitForSelector('.exped-packing', { timeout: 8000 })

      // Odměna přesně jednou
      const rewards = await page2.evaluate(() => {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith('mishmash.expedition.v1.')) {
            try { return JSON.parse(localStorage.getItem(k)).rewards } catch { return null }
          }
        }
        return null
      })
      if (!rewards) throw new Error('Rewards nenalezeny v localStorage')
      if (rewards.length !== 1) throw new Error(`Očekávána 1 odměna, nalezeno ${rewards.length}: ${JSON.stringify(rewards)}`)

      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      if (!page.isClosed()) await page.close()
      await page2.close()
    }
  })

  await test('SecurityError – nedostupné sessionStorage nerozhodí expedici', async (page) => {
    // Simulace Safari/sandboxovaného iframu: sessionStorage getter hází SecurityError
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('SecurityError', 'SecurityError') },
        configurable: true,
      })
    })
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing', { timeout: 6000 })
    // Základní funkce: načtení předmětů a vyplutí musí fungovat
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.waitForSelector('.exped-route.ready', { timeout: 6000 })
    await page.locator('.exped-route.ready .exped-btn').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
  })

  await test('MAJOR-2: Duplikát záložky – zdědí claim, ale nezpustí start()', async (page) => {
    const ctx = page.context()
    await skipIntro(page)

    // Tab 1: vyplout na mlze
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })

    // Přečíst claim tab 1
    const claim = await page.evaluate(() => {
      try { return sessionStorage.getItem('mishmash.expedition.v1.run') } catch { return null }
    })
    if (!claim) throw new Error('Claim nenalezen v sessionStorage po vyplutí')

    // Simulace duplikátu: injektovat stejný claim před načtením stránky (navigate type).
    // BroadcastChannel query: původní záložka odpoví → page2 zobrazí observer.
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(10000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(({ key, val }) => {
      try { sessionStorage.setItem(key, val) } catch {}
    }, { key: 'mishmash.expedition.v1.run', val: claim })
    try {
      await page2.goto(BASE + '#expedition')
      await page2.waitForTimeout(1200)
      // Duplikát nesmí zahájit vlastní run → žádný .exped-sailing
      if (await page2.$('.exped-sailing')) throw new Error('Duplikát záložky přepsal activeRun a zahájil sailing')
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2b: Duplikát záložky s back_forward – BroadcastChannel blokuje start()', async (page) => {
    // Simuluje Chrome chování kde duplikace záložky hlásí back_forward (ne navigate).
    // Starý kód (navigation type check) by tento případ nezachytil; BroadcastChannel ano.
    const ctx = page.context()
    await skipIntro(page)

    // Tab 1: vyplout – otevře BroadcastChannel ownership
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })

    const claim = await page.evaluate(() => {
      try { return sessionStorage.getItem('mishmash.expedition.v1.run') } catch { return null }
    })
    if (!claim) throw new Error('Claim nenalezen v sessionStorage po vyplutí')

    // Simulace duplikátu s back_forward: injektovat claim a spoofovat navigation type.
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(10000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(({ key, val }) => {
      try { sessionStorage.setItem(key, val) } catch {}
      // Simulovat back_forward navigation type (Chrome tab duplication).
      // Starý kód (navigation type check) by tuto situaci přehlédl.
      // Nový kód (BroadcastChannel) funguje bez ohledu na navigation type.
      try {
        const orig = performance.getEntriesByType.bind(performance)
        performance.getEntriesByType = t =>
          t === 'navigation' ? [{ type: 'back_forward' }] : orig(t)
      } catch {}
    }, { key: 'mishmash.expedition.v1.run', val: claim })
    try {
      await page2.goto(BASE + '#expedition')
      // Čekat déle: BroadcastChannel query (80 ms) + render + jistota
      await page2.waitForTimeout(1500)
      // Duplikát nesmí zahájit vlastní run ani při back_forward navigation type
      if (await page2.$('.exped-sailing')) throw new Error('Duplikát (back_forward) přepsal activeRun a zahájil sailing')
      // Původní záložka odpověděla přes BroadcastChannel → zobrazí se observer (.exped-packing)
      await page2.waitForSelector('.exped-packing', { timeout: 6000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2b: BroadcastChannel nedostupný – zobrazí volbu, nezahájí sailing', async (page) => {
    // Timeout ani nedostupný kanál neopravňují auto-start (Codex: "must not automatically authorize").
    const ctx = page.context()
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
    const claim = await page.evaluate(() => {
      try { return sessionStorage.getItem('mishmash.expedition.v1.run') } catch { return null }
    })
    if (!claim) throw new Error('Claim nenalezen')

    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(10000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(({ key, val }) => {
      try { sessionStorage.setItem(key, val) } catch {}
      // Simulace Safari < 15.4 nebo sandboxu: BroadcastChannel nedostupný
      try {
        Object.defineProperty(window, 'BroadcastChannel', {
          get() { throw new DOMException('NotSupportedError') },
          configurable: true,
        })
      } catch {}
    }, { key: 'mishmash.expedition.v1.run', val: claim })
    try {
      await page2.goto(BASE + '#expedition')
      await page2.waitForTimeout(1200)
      if (await page2.$('.exped-sailing')) throw new Error('Nedostupný BroadcastChannel povolil auto-sailing')
      // showChoice musí zobrazit tlačítko „Pokračovat v plavbě"
      await page2.waitForSelector('#btn-continue-sail', { timeout: 6000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2b: Opožděná odpověď 150 ms – zobrazí volbu, nezahájí sailing', async (page) => {
    // Odpověď vlastníka přijde za 150 ms → po 80ms timeoutu responded=false → showChoice.
    const ctx = page.context()
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
    const claim = await page.evaluate(() => {
      try { return sessionStorage.getItem('mishmash.expedition.v1.run') } catch { return null }
    })
    if (!claim) throw new Error('Claim nenalezen')

    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(10000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(({ key, val }) => {
      try { sessionStorage.setItem(key, val) } catch {}
      // Zpomalit odeslání BroadcastChannel zprávy o 150 ms (> 80 ms timeout)
      // → odpověď sice přijde, ale až po vypršení timeoutu → responded=false → showChoice
      try {
        const OrigBC = BroadcastChannel
        window.BroadcastChannel = class extends OrigBC {
          postMessage(msg) {
            const me = this
            setTimeout(() => { try { super.postMessage.call(me, msg) } catch {} }, 150)
          }
        }
      } catch {}
    }, { key: 'mishmash.expedition.v1.run', val: claim })
    try {
      await page2.goto(BASE + '#expedition')
      await page2.waitForTimeout(1200)
      if (await page2.$('.exped-sailing')) throw new Error('Opožděná odpověď (150 ms) povolila auto-sailing')
      await page2.waitForSelector('#btn-continue-sail', { timeout: 6000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2b: Navigace pryč během queryOwnership – žádný crash a activeRun beze změny', async (page) => {
    // signal.aborted check po await zabrání přepisu activeRun po opuštění expedition.
    const ctx = page.context()
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })
    const claim = await page.evaluate(() => {
      try { return sessionStorage.getItem('mishmash.expedition.v1.run') } catch { return null }
    })
    if (!claim) throw new Error('Claim nenalezen')

    // Přečíst activeRun z localStorage před testem (tab 1 ho nastavil)
    const activeRunBefore = await page.evaluate(() => {
      try {
        const prefix = 'mishmash.expedition.v1.'
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i)
          if (k && k.startsWith(prefix) && !k.endsWith('.run')) {
            const raw = localStorage.getItem(k)
            const ar = raw ? JSON.parse(raw)?.activeRun : null
            if (ar) return ar
          }
        }
        return null
      } catch { return null }
    })
    if (!activeRunBefore) throw new Error('activeRun nenalezen v localStorage')

    const page2 = await ctx.newPage()
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(({ key, val }) => {
      try { sessionStorage.setItem(key, val) } catch {}
    }, { key: 'mishmash.expedition.v1.run', val: claim })
    try {
      await page2.goto(BASE + '#expedition')
      // SPA navigace pryč – abortuje signal expedition view uprostřed queryOwnership
      await page2.goto(BASE + '#home')
      await page2.waitForTimeout(400)
      if (errors2.length) throw new Error(`JS chyby po navigaci pryč: ${errors2.join('; ')}`)
      // activeRun nesmí být přepsán po odchodu (signal.aborted → start() se nezavolal)
      const activeRunAfter = await page2.evaluate(() => {
        try {
          const prefix = 'mishmash.expedition.v1.'
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i)
            if (k && k.startsWith(prefix) && !k.endsWith('.run')) {
              return JSON.parse(localStorage.getItem(k) || 'null')?.activeRun ?? null
            }
          }
          return null
        } catch { return null }
      })
      if (activeRunAfter !== activeRunBefore) {
        throw new Error(`activeRun byl přepsán po odchodu: ${activeRunBefore} → ${activeRunAfter}`)
      }
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2b: Zakázané sessionStorage + explicitní převzetí – sailing funguje', async (page) => {
    // „Převzít plavbu" musí fungovat i když sessionStorage hází SecurityError.
    const ctx = page.context()
    await skipIntro(page)
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })

    // Tab 2: zakázat sessionStorage → ownClaim = null → showObserver (tab 1 odpoví BC)
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(12000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('SecurityError', 'SecurityError') },
        configurable: true,
      })
    })
    try {
      await page2.goto(BASE + '#expedition')
      // ownClaim = null ≠ activeRun → showObserver (bez BC query)
      await page2.waitForSelector('#btn-take-over-sail', { timeout: 6000 })
      // Explicitní převzetí: forceNextStart=true obejde chybějící claim
      await page2.locator('#btn-take-over-sail').tap()
      await page2.waitForSelector('.exped-sailing', { timeout: 6000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await test('MAJOR-2b: expeditionStore.watch registrován i po stateChanged větvi', async (page) => {
    // Regresní test pro odstranění return uvnitř stateChanged větve.
    // Bez opravy: return → watch není registrován → tab 2 nevidí změny z tab 1.
    //
    // Mechanismus: tab 2 zpozhdí BC postMessage o 150 ms → timeout 80 ms vyprší first;
    // mezitím tab 1 zavolá returnHome() → phase=packing v localStorage.
    // Po 80 ms: freshState.phase=packing → stateChanged → showPacking() (sailingKey=null).
    // Pak tab 1 znovu vypluje → watch v tab 2 musí zavolat showObserver() → #btn-take-over-sail.
    const ctx = page.context()
    await skipIntro(page)

    // Tab 1: vyplout
    await page.goto(BASE + '#expedition')
    await page.waitForSelector('.exped-packing')
    await page.locator('[data-item="lamp"]').tap()
    await page.locator('[data-item="cell"]').tap()
    await page.locator('[data-route="fog"]').tap()
    await page.waitForSelector('.exped-sailing', { timeout: 6000 })

    const claim = await page.evaluate(() => {
      try { return sessionStorage.getItem('mishmash.expedition.v1.run') } catch { return null }
    })
    if (!claim) throw new Error('Claim nenalezen')

    // Tab 2: injektovat claim + zpozdit BC postMessage o 150 ms (timeout 80 ms vyprší dřív)
    const page2 = await ctx.newPage()
    page2.setDefaultTimeout(15000)
    const errors2 = []
    page2.on('pageerror', e => errors2.push(e.message))
    await page2.addInitScript(({ key, val }) => {
      try { sessionStorage.setItem(key, val) } catch {}
      try {
        const OrigBC = BroadcastChannel
        window.BroadcastChannel = class extends OrigBC {
          postMessage(msg) {
            const me = this
            setTimeout(() => { try { super.postMessage.call(me, msg) } catch {} }, 150)
          }
        }
      } catch {}
    }, { key: 'mishmash.expedition.v1.run', val: claim })

    try {
      await page2.goto(BASE + '#expedition')
      // Dát tab 2 čas spustit ready() a zahájit queryOwnership (80ms timeout),
      // ale kliknout dřív než timeout vyprší.
      await page2.waitForTimeout(30)

      // Tab 1: returnHome() → phase=packing v localStorage (BĚHEM 80ms okna tab 2)
      await page.locator('#btn-return').tap()
      await page.waitForSelector('.exped-packing', { timeout: 3000 })

      // Tab 2 po timeoutu (80ms): freshState.phase=packing → stateChanged → showPacking
      // (salesKey=null, žádný #btn-take-over-sail)
      await page2.waitForSelector('.exped-packing', { timeout: 4000 })
      await page2.waitForTimeout(100)  // jistota že return by se provedl

      const hasObserverBeforeRedepart = await page2.$('#btn-take-over-sail')
      if (hasObserverBeforeRedepart) throw new Error('Unexpected observer before tab 1 redeparture')

      // Tab 1: znovu vyplout – cargo je zachováno po returnHome, stačí zvolit trasu
      await page.locator('[data-route="fog"]').tap()
      await page.waitForSelector('.exped-sailing', { timeout: 6000 })

      // Tab 2: watch musí zachytit změnu a zobrazit observer (#btn-take-over-sail)
      // Bez opravy: watch není registrován → timeout; s opravou: showObserver() do 2s
      await page2.waitForSelector('#btn-take-over-sail', { timeout: 4000 })
      if (errors2.length) throw new Error(`JS chyby: ${errors2.join('; ')}`)
    } finally {
      await page2.close()
    }
  })

  await browser.close()
}

main().catch(e => { console.error(e); process.exit(1) })
