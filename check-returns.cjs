const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({channel: process.env.CHROME_CHANNEL})
  try {
    const p = await b.newPage({hasTouch: true, viewport: {width: 375, height: 720}})
    p.setDefaultTimeout(5000)
    const tap = selector => p.locator(selector).tap()
    await p.goto(process.argv[2] || 'http://127.0.0.1:8197/')
    await tap('#cards')
    await tap('.card[href="#colors"]')
    await tap('#controls .primary')
    await tap('#nav')
    await tap('.card[href="#colors"]')
    for (const c of ['red','red','red','yellow','yellow']) await tap('[data-color=' + c + ']')
    await tap('#controls .primary')
    await tap('#feedback a')
    await p.waitForSelector('.levels a:nth-of-type(2)[aria-current]')
    await tap('#controls .primary')
    await p.reload()
    await p.waitForSelector('.levels a:nth-of-type(2)[aria-current]')
    await tap('.levels a:first-of-type')
    await tap('#controls .primary')
    await tap('#parents')
    await p.waitForSelector('.engagement')
    const downloaded = p.waitForEvent('download')
    await tap('#ai')
    const payload = JSON.parse(require('node:fs').readFileSync(await (await downloaded).path()))
    const m = payload.games.find(g => g.id === 'colors').engagement
    assert.deepEqual(m.homeReturn, {count: 1, eligible: 1})
    assert.deepEqual(m.nextAfterWin, {count: 1, eligible: 1})
    assert.deepEqual(m.replaySolved, {count: 1, eligible: 1})
    assert.deepEqual(m.exitAfterLoss, {count: 2, eligible: 2, unknown: 1})
    assert.equal(m.firstAttempt.count, 4)
    assert.ok(m.firstAttempt.medianMs > 0)
    assert.ok(payload.games.filter(g => g.id !== 'colors').every(g => g.engagement.visits === 0))
    assert.ok(!JSON.stringify(payload).includes('"session"'))
    // A series from the six-level edition should resume at seven.
    const expanded = payload.games.map(g => g.id).filter(id => id !== 'bridge')
    await p.evaluate(ids => {
      const events = ids.flatMap(game => Array.from({length: 6}, (_, i) => ({
        batch: 1, game, edition: 2, level: i + 1, levelCount: 6,
        type: 'attempt', success: true, state: {},
      })))
      localStorage.setItem('mishmash.play.v1', JSON.stringify({batch: 1, events}))
    }, expanded)
    await p.reload()
    await p.waitForSelector('#filter')
    await tap('#nav')
    await tap('#cards')
    for (const id of expanded) {
      await tap('.card[href="#' + id + '"]')
      const seventh = '.levels a[aria-current][href="#' + id + '/7"]'
      await p.waitForSelector(seventh)
      await tap('.levels button:last-of-type')
      assert.equal(await p.locator('.levels [aria-disabled=true]:visible').count(), 5)
      await p.evaluate(id => { location.hash = id + '/15' }, id)
      await p.waitForURL('**/#' + id + '/7')
      await p.waitForSelector(seventh)
      await tap('#nav')
    }
    console.log('Returns, replay, reload, exit, time, AI scope and saved progress OK')
  } finally { await b.close() }
})()
