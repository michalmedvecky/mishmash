const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    const p = await b.newPage({ viewport: { width: 1140, height: 820 }, hasTouch: true })
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const tap = (sel) => p.locator(sel).tap()
    const snap = async (n) => {
      if (process.env.PREVIEW)
        await p.screenshot({ path: process.env.PREVIEW + n + '.jpg', quality: 85, fullPage: true })
    }
    await p.goto(process.argv[2] || 'http://127.0.0.1:8197/')
    await p.waitForSelector('.card:nth-child(10)')
    await snap('games')
    await p.setViewportSize({ width: 375, height: 760 })
    const ids = [
      'flight',
      'echo',
      'marble',
      'colors',
      'bridge',
      'water',
      'post',
      'raft',
      'wind',
      'island',
    ]
    const choose = async (o) => {
      for (const [key, val] of Object.entries(o))
        await p.selectOption('[name="' + key + '"]', String(val))
    }
    const submit = async (success = true) => {
      await tap('#controls .primary')
      await p.waitForSelector('#feedback:not(:empty)')
      assert.equal(
        await p.locator('#feedback.hit').count(),
        +success,
        await p.locator('#feedback').innerText(),
      )
    }
    for (const id of ids) {
      await tap('a[href="#' + id + '"]')
      for (let i = 0; i < 6; i++) {
        if (i) await tap('.levels a:nth-child(' + (i + 1) + ')')
        await p.waitForSelector('.levels a:nth-child(' + (i + 1) + ')[aria-current]')
        if (!i) await snap('test-' + id)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id)
        if (id === 'flight') {
          if (i === 0) {
            await submit(false)
            await tap('#clue summary')
            await tap('#clue summary')
          }
          await p.fill('[name=angle]', String([4, 2, 5, 4, 5, 6][i]))
          await p.fill('[name=power]', String([4, 6, 4, 3, 4, 4][i]))
        }
        if (id === 'echo') {
          await p.fill('#echo-pitch', String([4, 2, 6, 3, 6, 5][i]))
          await p.fill('#echo-second', String([2, 6, 3, 6, 7, 6][i]))
          if (i >= 3) await p.fill('#echo-third', String([2, 5, 4][i - 3]))
          if (i === 5) await p.fill('#echo-fourth', '5')
          await tap('[data-tone=sample]')
        }
        if (id === 'marble') {
          await p.fill('#marble-height', String([3, 7, 7, 8, 9, 8][i]))
          await p.selectOption('#marble-surface', ['gum', 'wood', 'metal', 'wood', 'gum', 'metal'][i])
        }
        if (id === 'colors')
          for (const c of ['rrryy', 'rrbbbb', 'rryyybbb', 'ryyyyybbb', 'rrrrybbbbb', 'rrrrryyyybbb'][i])
            await tap('[data-color=' + { r: 'red', b: 'blue', y: 'yellow' }[c] + ']')
        if (id === 'bridge')
          for (const [k, v] of [
            [1, 3],
            [2, 3],
            [1, 3],
            [1, 3],
            [2, 4],
            [1, 4],
          ][i].entries())
            await tap('[data-support="' + k + '"][data-slot="' + v + '"]')
        if (id === 'water')
          for (const c of ['ABCD', 'ABDE', 'ABCDE', 'BDE', 'ABCD', 'ABCDE'][i]) await tap('[data-gate=' + c + ']')
        if (id === 'post')
          for (const c of ['uuurrdrrrddrr', 'ddrrrrduurrdr', 'uurrrdrdrulluurrrr', 'urrurudlddrrurruur', 'drrrdrlulluurrrrddr', 'lldluullluddrrrrrruur'][i])
            await tap('[data-direction=' + { u: 'up', d: 'down', r: 'right', l: 'left' }[c] + ']')
        if (id === 'raft')
          await choose(
            [
              { crate: 1, stone: -3, basket: 2 },
              { crate: 1, stone: -3, basket: 3 },
              { crate: -3, stone: 1, basket: 3 },
              { crate: 1, stone: -1, basket: 3 },
              { crate: -2, stone: 2, basket: -1 },
              { crate: 2, stone: -2, basket: 3 },
            ][i],
          )
        if (id === 'wind')
          await choose(
            [
              { sail: 3, load: 2, wheels: 1 },
              { sail: 2, load: 3, wheels: 2 },
              { sail: 3, load: 2, wheels: 2 },
              { sail: 2, load: 3, wheels: 1 },
              { sail: 3, load: 3, wheels: 2 },
              { sail: 2, load: 2, wheels: 1 },
            ][i],
          )
        if (id === 'island')
          await choose(
            [
              { body: 0, top: 1, drive: 0, goal: 1 },
              { body: 1, top: 0, drive: 0, goal: 0 },
              { body: 2, top: 2, drive: 0, goal: 2 },
              { body: 1, top: 2, drive: 0, goal: 0 },
              { body: 2, top: 1, drive: 0, goal: 1 },
              { body: 1, top: 2, drive: 2, goal: 2 },
            ][i],
          )
        await tap('.opts button:first-child')
        await submit()
        if (id === 'echo' && i === 0) {
          await p.fill('#echo-pitch', '3')
          await submit(false)
        }
      }
      console.log(id, 'OK')
      await tap('#nav')
    }
    await tap('#nav')
    await p.reload()
    await p.waitForSelector('#filter')
    assert.equal(await p.locator('tbody tr').first().locator('td').last().textContent(), '1')
    const row = await p.locator('tbody:first-of-type tr').nth(1).locator('td').allTextContents()
    assert.deepEqual(row.slice(1), ['1', '7', '6', '6/6', '1/1', '1/6', '1', '6/6', '0'])
    const firsts = await p.locator('#tasks tr').allTextContents()
    assert.equal(firsts.length, 60)
    assert.deepEqual(await p.locator('#tasks tr').last().locator('td').allTextContents(), [
      'Létající dílna',
      '1',
      '1',
      '2',
      '2',
      '1',
    ])
    assert.equal(await p.locator('.reports section').count(), 10)
    assert.equal(await p.locator('.bars .won').count(), 60)
    const ai = p.waitForEvent('download')
    await tap('#ai')
    const payload = JSON.parse(require('node:fs').readFileSync(await (await ai).path()))
    assert.equal(payload.games[0].withoutHint, 5)
    assert.equal(payload.games[1].tasks[0].furtherAttempts, 1)
    assert.equal(payload.games[1].withinTwoWithoutHint, 6)
    assert.ok(!payload.events)
    await tap('#new')
    await tap('#nav')
    assert.equal(await p.locator('#filter').inputValue(), '2')
    assert.ok(await p.isDisabled('#ai'))
    await p.selectOption('#filter', 'all')
    assert.ok(await p.isDisabled('#ai'))
    await p.selectOption('#filter', '1')
    assert.ok(await p.isEnabled('#ai'))
    const download = p.waitForEvent('download')
    await tap('#export')
    const data = JSON.parse(require('node:fs').readFileSync(await (await download).path()))
    assert.equal(data.events.filter((e) => e.type === 'attempt').length, 62)
    p.once('dialog', (d) => d.accept())
    await tap('#erase')
    await p.waitForFunction(() => !localStorage.getItem('mishmash.play.v1'))
    assert.deepEqual(errors, [])
    console.log('Metrics OK')
  } finally {
    await b.close()
  }
})()
