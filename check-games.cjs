const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    const context = await b.newContext({ viewport: { width: 1140, height: 820 }, hasTouch: true })
    const p = await context.newPage()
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
    await tap('#cards')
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
    const dial = async (selector, value) => {
      const field = p.locator(selector)
      await field.locator('xpath=../..').locator('svg text').nth(Number(value) - 1).tap()
      assert.equal(await field.inputValue(), String(value))
    }
    const switchTo = async (selector, value) => {
      const select = p.locator(selector)
      const index = await select.evaluate((el, v) =>
        Array.from(el.options).findIndex((option) => option.value === String(v)), value)
      await select.locator('..').locator('[role=radio]').nth(index).tap()
      assert.equal(await select.inputValue(), String(value))
    }
    const choose = async (o) => {
      for (const [key, val] of Object.entries(o))
        await switchTo('[name="' + key + '"]', String(val))
    }
    const submit = async (task, success = true) => {
      try {
        await tap('#controls .primary')
        if (task.startsWith('post/')) {
          // Post game animates the route step by step (185 ms each) before showing feedback.
          // Track aria-current advancement on .post-sequence children; fail if animation stalls.
          const steps = await p.evaluate(
            () => document.querySelector('.post-sequence')?.children.length ?? 0
          )
          const totalMs = Math.max(2000, (steps + 2) * 285)
          const stallMs = 285 * 3
          const deadline = Date.now() + totalMs
          let lastIdx = -1
          let lastAdvance = Date.now()
          while (true) {
            const { done, idx } = await p.evaluate(() => ({
              done: Boolean(document.querySelector('#feedback')?.textContent?.trim()),
              idx: [...(document.querySelector('.post-sequence')?.children ?? [])].findIndex(
                el => el.hasAttribute('aria-current')
              )
            }))
            if (done) break
            if (idx !== lastIdx) { lastIdx = idx; lastAdvance = Date.now() }
            const now = Date.now()
            if (now - lastAdvance > stallMs) throw new Error(`${task}: animace stagnuje na kroku ${lastIdx}`)
            if (now > deadline) throw new Error(`${task}: animace překročila ${totalMs} ms (${steps} kroků)`)
            await p.waitForTimeout(50)
          }
        } else {
          await p.waitForSelector('#feedback:not(:empty)')
        }
      } catch (error) {
        const state = await p.evaluate(() => ({
          hash: location.hash,
          disabled: document.querySelector('#controls .primary')?.disabled,
          feedback: document.querySelector('#feedback')?.textContent,
          routeSteps: document.querySelector('.post-count')?.textContent,
          activeStep: document.querySelector('.post-sequence [aria-current]')?.textContent,
        })).catch(() => null)
        const details = JSON.stringify({ state, errors: errors.slice(-5) })
        throw new Error(`${task}: odeslání pokusu selhalo. ${details}`, { cause: error })
      }
      await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.ok(await p.evaluate(() =>
        document.documentElement.scrollHeight <= innerHeight + 1 &&
        ['#stage', '#controls', '#feedback', '.opts'].every(selector => {
          const rect = document.querySelector(selector).getBoundingClientRect()
          return rect.top >= -1 && rect.bottom <= innerHeight + 1 && rect.height > 0
        })), 'Výsledek a ovládání musí zůstat na obrazovce')
      assert.equal(
        await p.locator('#feedback.hit').count(),
        +success,
        await p.locator('#feedback').innerText(),
      )
    }
    for (const id of ids) {
      await tap('a[href="#' + id + '"]')
      const count = 15
      for (let i = 0; i < count; i++) {
        const task = `${id}/${i + 1}`
        if (i) await tap(i === 1 && id === 'echo' ? '.levels a:nth-of-type(2)' : '#feedback a')
        await p.waitForSelector('.levels a:nth-of-type(' + (i + 1) + ')[aria-current]')
        assert.equal(await p.locator('.levels [aria-disabled=true]').count(), count - 1 - i)
        assert.equal(await p.locator('#controls .primary svg').count(), 1)
        if (!i && id === 'colors') {
          await tap('[data-color=red]')
          await tap('[data-remove-color=red]')
          assert.equal(await p.locator('[data-pigment-count=red]').innerText(), '0')
        }
        if (!i && id === 'post') {
          await tap('[data-direction=right]')
          await tap('.post-actions button:first-child')
          assert.match(await p.locator('.post-count').innerText(), /^0 /)
        }
        if (!i && id === 'water') {
          await tap('[data-gate=A]')
          assert.equal(await p.locator('[data-gate=A]').getAttribute('aria-pressed'), 'true')
          await tap('[data-gate=A]')
        }
        if (!i) await snap('test-' + id)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id)
        if (i >= 6 && id !== 'bridge') {
          const group = ['flight','marble','wind'].includes(id) ? 'air'
            : ['echo','colors','water'].includes(id) ? 'mix' : 'travel'
          await require('./test-' + group + '.cjs')(p, id, i + 1)
          if (i === 14) await snap('final-' + id)
        } else {
          if (id === 'flight') {
            if (i === 0) {
              await submit(task, false)
              assert.equal(await p.locator('.levels a[href]').count(), 1)
              await tap('#clue summary')
              await tap('#clue summary')
            }
            await dial('[name=angle]', String([4, 2, 5, 4, 5, 6][i]))
            await dial('[name=power]', String([4, 6, 4, 3, 4, 4][i]))
          }
          if (id === 'echo') {
            await dial('#echo-pitch', String([4, 2, 6, 3, 6, 5][i]))
            await dial('#echo-second', String([2, 6, 3, 6, 7, 6][i]))
            if (i >= 3) await dial('#echo-third', String([2, 5, 4][i - 3]))
            if (i === 5) await dial('#echo-fourth', '5')
            await tap('[data-tone=sample]')
          }
          if (id === 'marble') {
            await dial('#marble-height', String([3, 7, 7, 8, 9, 8][i]))
            await switchTo('#marble-surface', ['gum', 'wood', 'metal', 'wood', 'gum', 'metal'][i])
          }
          if (id === 'colors')
            for (const c of ['rrryy', 'rrbbbb', 'rryyybbb', 'ryyyyybbb', 'rrrrybbbbb', 'rrrrryyyybbb'][i])
              await tap('[data-color=' + { r: 'red', b: 'blue', y: 'yellow' }[c] + ']')
          if (id === 'bridge') {
            const slot = {10: 3, 11: 0, 12: 0, 15: 0}[i+1]
            if (slot != null) await tap('[data-crate-slot="' + slot + '"]')
            for (const [k, v] of [
              [1, 3],
              [2, 3],
              [1, 3],
              [1, 3],
              [2, 4],
              [1, 4],
              [0, 3], [0, 5], [4, 5],
              [2, 3], [0, 3], [0, 4],
              [0, 2], [1, 5], [0, 5],
            ][i].entries())
              await tap('[data-support="' + k + '"][data-slot="' + v + '"]')
          }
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
        }
        await tap('.opts button:first-of-type')
        await submit(task)
        assert.equal(await p.locator('.levels a[href]').count(), Math.min(count, i + 2))
        if (id === 'echo' && i === 0) {
          await dial('#echo-pitch', '3')
          await submit(task, false)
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
    assert.deepEqual(row.slice(1), ['1', '16', '15', '15/15', '1/1', '1/15', '1', '15/15', '0'])
    const firsts = await p.locator('#tasks tr').allTextContents()
    assert.equal(firsts.length, 150)
    assert.deepEqual(await p.locator('#tasks tr').last().locator('td').allTextContents(), [
      'Létající dílna',
      '1',
      '1',
      '2',
      '2',
      '1',
    ])
    assert.equal(await p.locator('.reports section').count(), 10)
    assert.equal(await p.locator('.bars .won').count(), 150)
    const ai = p.waitForEvent('download')
    await tap('#ai')
    const payload = JSON.parse(require('node:fs').readFileSync(await (await ai).path()))
    assert.equal(payload.games[0].withoutHint, 14)
    assert.equal(payload.games[1].tasks[0].furtherAttempts, 1)
    assert.equal(payload.games[1].withinTwoWithoutHint, 15)
    assert.ok(payload.games.every(g => g.tasks.length === 15 && g.solved === 15))
    for (const game of payload.games) {
      assert.equal(game.engagement.nextAfterWin.count, 14)
      assert.equal(new Set(game.tasks.slice(6).map(t => t.mechanic)).size, 4)
    }
    assert.equal(payload.games[0].engagement.afterLoss.changed, 1)
    assert.ok(payload.games.every(g => g.engagement.firstAttempt.medianMs >= 0))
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
    assert.equal(data.events.filter((e) => e.type === 'attempt').length, 152)
    p.once('dialog', (d) => d.accept())
    await tap('#erase')
    await p.waitForFunction(() => !localStorage.getItem('mishmash.play.v1'))
    // Older series permitted gaps. A later win must not bypass a missing one.
    await p.evaluate((data) => {
      const events = data.events.filter((e) => e.game === 'flight' && [1, 3].includes(e.level))
      localStorage.setItem('mishmash.play.v1', JSON.stringify({ batch: 1, events }))
    }, data)
    await p.reload()
    await p.waitForSelector('#filter')
    await p.evaluate(() => { location.hash = 'flight/6' })
    await p.waitForURL('**/#flight/2')
    assert.equal(await p.locator('.levels a[href]').count(), 2)
    await dial('[name=angle]', 2)
    await dial('[name=power]', 6)
    await submit('flight/2')
    assert.equal(await p.locator('#feedback a').getAttribute('href'), '#flight/4')
    await tap('#nav')
    await tap('#cards')
    await tap('a[href="#flight"]')
    await p.waitForSelector('.levels a:nth-of-type(4)[aria-current]')
    const other = await p.context().newPage()
    await other.goto(new URL('#stats', p.url()).href)
    await other.locator('#new').click()
    await p.waitForSelector('.levels a:first-of-type[aria-current]')
    assert.equal(await p.locator('.levels a[href]').count(), 1)
    await other.close()
    assert.deepEqual(errors, [])
    console.log('Metrics OK')
  } finally {
    await b.close()
  }
})()
