const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.CHROME_CHANNEL,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 620 }, hasTouch: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.goto(process.argv[2] || 'http://127.0.0.1:8197/demo/')

    const assert = require('node:assert/strict')
    const tap = (sel) => p.locator(sel).tap({ timeout: 8000 })
    await p.setViewportSize({ width: 568, height: 320 })
    await tap('#side')
    assert.equal(await p.locator('#side').getAttribute('aria-pressed'), 'true')
    await tap('#go')
    await p.waitForFunction(() => !document.querySelector('#go').disabled)
    assert.equal(await p.locator('#go').innerText(), 'Letět ▶')
    for (const [n, set] of [
      [0, 1],
      [0, 1, 2],
      [0, 2],
      [0, 1, 4],
      [0, 1],
      [0, 1, 3],
    ].entries()) {
      if (n === 0) await tap('#parts button:nth-child(4)')
      for (const i of set) if (n !== 0 || i !== 1) await tap('#parts button:nth-child(' + (i + 1) + ')')
      await tap('#go')
      await tap(n % 2 ? '#side' : '#rear')
      await p.waitForFunction(() => !document.querySelector('#go').disabled)
      console.log(n, await p.locator('#tip').innerText())
      assert.match(await p.locator('#go').innerText(), /Další|Od začátku/)
      await tap('#go')
    }
    assert.deepEqual(errors, [])
    await tap('a[href*=rampa]')
    await tap('#back')
    await tap('#wings')
    assert.equal(await p.locator('#wings').getAttribute('aria-pressed'), 'true')
    await tap('#front')
    await tap('#in')
    await tap('#out')
    await tap('header a')
    await tap('a[href*=index]')
    await p.setViewportSize({ width: 320, height: 568 })
    await p.waitForSelector('#scene #hero')
    assert.deepEqual(errors, [])
    console.log('OK')
  } finally {
    await b.close()
  }
})()
