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
      for (let i = 0; i < 3; i++) {
        if (i) await tap('.levels a:nth-child(' + (i + 1) + ')')
        await p.waitForSelector('.levels a:nth-child(' + (i + 1) + ')[aria-current]')
        if (!i) await snap('test-' + id)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id)
        if (id === 'flight') {
          if (i === 0) await submit(false)
          for (const n of [
            [1, 2],
            [1, 6],
            [1, 2, 3],
          ][i])
            await tap('#controls button:nth-child(' + n + ')')
        }
        if (id === 'echo' || id === 'marble')
          await p.fill('input[type=range]', String((id === 'echo' ? [4, 6, 2] : [3, 6, 9])[i]))
        if (id === 'colors')
          for (const c of ['ry', 'rbb', 'ryyb'][i])
            await tap('[data-color=' + { r: 'red', b: 'blue', y: 'yellow' }[c] + ']')
        if (id === 'bridge')
          for (const [k, v] of [
            [1, 4],
            [0, 3],
            [2, 4],
          ][i].entries())
            await tap('[data-support="' + k + '"][data-slot="' + v + '"]')
        if (id === 'water') for (const c of ['AD', 'BCE', 'ACE'][i]) await tap('[data-gate=' + c + ']')
        if (id === 'post')
          for (const c of ['urrdrr', 'dddrrrr', 'uurrrur'][i])
            await tap('[data-direction=' + { u: 'up', d: 'down', r: 'right' }[c] + ']')
        if (id === 'raft')
          await choose([{ crate: 0 }, { crate: 0, stone: 0, basket: 0 }, { crate: 1, basket: -1 }][i])
        if (id === 'wind') await choose([{ sail: 2 }, { sail: 2, wind: 3 }, { sail: 3, wind: 3 }][i])
        if (id === 'island')
          await choose([{ goal: 1 }, { top: 1, goal: 1 }, { body: 2, drive: 2, goal: 2 }][i])
        await tap('.opts button:first-child')
        await submit()
        if (id === 'echo' && i === 0) {
          await p.fill('input[type=range]', '3')
          await submit(false)
        }
      }
      console.log(id, 'OK')
      await tap('#nav')
    }
    await tap('#nav')
    await p.reload()
    await p.waitForSelector('#filter')
    const row = await p.locator('tbody:first-of-type tr').nth(1).locator('td').allTextContents()
    assert.deepEqual(row.slice(1), ['1', '4', '3', '3/3', '1/1', '1/3', '1', '3/3'])
    const firsts = await p.locator('#tasks tr').allTextContents()
    assert.equal(firsts.length, 30)
    assert.deepEqual(await p.locator('#tasks tr').last().locator('td').allTextContents(), [
      'Létající dílna',
      '1',
      '1',
      '2',
      '2',
      '1',
    ])
    await tap('#new')
    await tap('#nav')
    assert.equal(await p.locator('#filter').inputValue(), '2')
    const download = p.waitForEvent('download')
    await tap('#export')
    const data = JSON.parse(require('node:fs').readFileSync(await (await download).path()))
    assert.equal(data.events.filter((e) => e.type === 'attempt').length, 32)
    p.once('dialog', (d) => d.accept())
    await tap('#erase')
    await p.waitForFunction(() => !localStorage.getItem('mishmash.play.v1'))
    assert.deepEqual(errors, [])
    console.log('Metrics OK')
  } finally {
    await b.close()
  }
})()
