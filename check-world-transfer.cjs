// Přenos světa mezi dvěma prohlížeči nad skutečným localStorage (issue #15).
// API běží v tomto procesu; stránka se k němu dostane jen přes funkce zařízení.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8197/'

const phase = (page, id) => page.locator(`.hm[data-phase="${id}"]`).waitFor()
// Dvě volby pod sebou do 350 ms bere hra jako opakované klepnutí, proto další míří na jiné místo tlačítka.
const aside = { position: { x: 75, y: 20 } }
const tap = (page, name, options) => page.getByRole('button', { name, exact: true }).tap(options)

;(async () => {
  const { MockServer } = await import('./testapi/server.mjs')
  const srv = new MockServer()
  const parent = srv.createFamily()
  const profile = srv.createProfile(parent.token, { nickname: 'Budík', avatar: 'sun' }).id
  const world = () => srv.exportProfile(parent.token, profile).world
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  const errors = []

  async function device(viewport, webgl) {
    const { token } = srv.redeemPairing(srv.createPairing(parent.token, profile).code)
    const d = { online: true, ops: 0 }
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
    context.setDefaultTimeout(15_000)
    if (!webgl) await context.addInitScript(() => { window.WebGL2RenderingContext = undefined })
    await context.exposeFunction('testApi', (name, op) => {
      if (!d.online) return null
      if (op) d.ops++
      return srv[name](token, op)
    })
    d.open = async hash => {
      const page = await context.newPage()
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(new URL(hash, url).href)
      return page
    }
    d.call = (page, method, arg) => page.evaluate(async ([method, arg]) => {
      const { createTransfer } = await import('./games/story/world-transfer.js')
      const ask = async (name, op) => {
        const res = await window.testApi(name, op)
        if (!res) throw new Error('offline')
        return res
      }
      return createTransfer({ api: { getWorld: () => ask('getWorld'), submitWorldOp: op => ask('submitWorldOp', op) } })[method](arg)
    }, [method, arg])
    d.page = await d.open('#beacon')
    return d
  }

  try {
    const phone = await device({ width: 375, height: 667 }, false)
    const tablet = await device({ width: 1024, height: 768 }, true)
    const target = { batch: 1, profileId: profile }

    // Telefon hraje, tablet je prázdný.
    await tap(phone.page, 'Přijmout signál')
    await phase(phone.page, 'signal')
    assert.equal(phone.ops, 0, 'hra sama nic neposílá')
    assert.equal(await phone.page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('mishmash.link'))), false)
    assert.equal((await phone.call(phone.page, 'importSeries', target)).status, 'synced')

    // Tablet přenáší v jedné kartě, druhá s otevřeným domovem se překreslí.
    await phase(tablet.page, 'sleeping')
    const worker = await tablet.open('#stats')
    const first = await tablet.call(worker, 'importSeries', target)
    assert.deepEqual([first.status, first.applied], ['synced', ['beacon']])
    await phase(tablet.page, 'signal')

    // Dva offline zápisy různých tras a rozhodnutí.
    phone.online = tablet.online = false
    await tap(phone.page, 'Pošli čočku vzduchem', aside)
    await tap(tablet.page, 'Převez ji na voru', aside)
    await phase(phone.page, 'route'); await phase(tablet.page, 'route')
    assert.equal((await phone.call(phone.page, 'sync', 1)).status, 'offline')
    phone.online = tablet.online = true
    assert.equal((await phone.call(phone.page, 'sync', 1)).status, 'synced')
    const conflict = await tablet.call(worker, 'sync', 1)
    assert.equal(conflict.status, 'conflict')
    assert.deepEqual([conflict.conflicts.beacon.mine.route, conflict.conflicts.beacon.server.route], ['raft', 'flight'])
    const decided = await tablet.call(worker, 'resolve',
      { batch: 1, part: 'beacon', revision: conflict.conflicts.beacon.revision, mine: conflict.conflicts.beacon.mine, keep: 'server' })
    assert.equal(decided.status, 'synced')
    assert.equal(world().variants[0].content.route, 'raft')

    // Tablet stažený svět dohraje a telefon najde po obnovení rozsvícený maják.
    await tablet.page.reload()
    await phase(tablet.page, 'route')
    await tap(tablet.page, 'Zeptat se Pipa')
    await tap(tablet.page, 'Spolu')
    await tablet.page.getByText('Pip: Letadlo je připravené. Až budeš chtít, vzlétni.').waitFor()
    await tap(tablet.page, 'Vzlétnout')
    await phase(tablet.page, 'lens')
    await tap(tablet.page, 'Zasadit čočku')
    await phase(tablet.page, 'home')
    assert.equal((await tablet.call(worker, 'sync', 1)).status, 'synced')
    assert.deepEqual((await phone.call(phone.page, 'sync', 1)).applied, ['beacon'])
    await phone.page.reload()
    await phase(phone.page, 'home')
    assert.equal(await phone.page.locator('.hm').getAttribute('data-ornament'), 'windsock')

    // Úplný výmaz z rodičovské záložky zruší vazbu; server ani tablet se nezmění.
    const parents = await phone.open('#stats')
    parents.on('dialog', dialog => dialog.accept())
    await parents.locator('#erase').tap()
    assert.deepEqual(await parents.evaluate(() => Object.keys(localStorage)
      .filter(k => /^mishmash\.(link|story|expedition)\./.test(k))), [])
    assert.equal((await phone.call(parents, 'sync', 1)).status, 'unlinked')
    assert.equal(world().parts.beacon.content.phase, 'home')

    // Po smazání profilu tablet nic nenahraje a hraje dál místně.
    srv.deleteProfile(parent.token, profile)
    const ops = tablet.ops
    assert.equal((await tablet.call(worker, 'sync', 1)).status, 'detached')
    assert.equal(tablet.ops, ops)
    await tablet.page.reload()
    await phase(tablet.page, 'home')
    assert.deepEqual(errors, [])
    console.log('check-world-transfer (prohlížeč): import, dva offline zápisy, rozhodnutí, výmaz i smazaný profil OK')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
