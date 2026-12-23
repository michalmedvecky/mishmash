// Difficulty inside the lighthouse missions (issue #17). Needs a running server like check-games.cjs.
// node check-adapt.cjs [URL]
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { url, phase, tap, aside, openStory } = require('./check-beacon.cjs')
const PLAY = 'mishmash.play.v1'
const ADAPT = 'mishmash.adapt.v1'

const settled = (page) => page.locator('.beacon-activity .primary').waitFor()
const records = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key))?.records ?? [], ADAPT)
const visible = (page, label) => page.getByRole('button', { name: label }).isVisible()

async function start(page, route) {
  await openStory(page)
  await tap(page, 'Přijmout signál')
  await tap(page, route === 'flight' ? 'Pošli čočku vzduchem' : 'Převez ji na voru', aside)
  await tap(page, 'Vyrazit')
  await settled(page)
}

async function session(browser, viewport, events, run) {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: viewport.width < 500, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.evaluate(([key, events]) => localStorage.setItem(key, JSON.stringify({ batch: 1, events })), [PLAY, events])
  await page.reload()
  await run(page)
  assert.deepEqual(errors, [])
  await context.close()
}

const pilot = (game, level, success) => ({ type: 'attempt', batch: 1, edition: 2, game, level, success, hinted: false, state: {}, result: {}, tip: null })

async function solveTogether(page, route) {
  if (route === 'flight') await tap(page, 'Udělejme to spolu')
  else await page.locator('[data-story=together]').click()
  await page.locator('.beacon-activity .primary').click()
  await phase(page, 'lens')
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    let checked = 0
    for (const viewport of [{ width: 375, height: 667 }, { width: 1024, height: 768 }]) {
      for (const route of ['flight', 'raft']) {
        // No measurements: original task, both offers; every step is playable and finishes the story.
        for (const [offers, levels] of [[[], 2], [['Lehčí krok'], 1], [['Těžší výzva'], 3]]) {
          await session(browser, viewport, [], async (page) => {
            await start(page, route)
            for (const label of offers) { await tap(page, label); await settled(page) }
            assert.equal(await visible(page, 'Lehčí krok'), levels > 1)
            assert.equal(await visible(page, 'Těžší výzva'), levels < 3)
            const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
            assert.ok(wide <= 0, `vodorovné přetečení ${wide}`)
            await solveTogether(page, route)
            const solved = (await records(page)).filter((r) => r.observation.outcome === 'success')
            assert.equal(solved.length, 1)
            assert.equal(solved[0].observation.level, levels)
            assert.equal(solved[0].observation.help, 'together')
          })
          checked++
        }
      }
      // Two skills of different difficulty: experiment up, spatial down.
      const events = [pilot('flight', 6, true), pilot('raft', 2, false), pilot('raft', 3, false)]
      for (const [route, harder, easier] of [['flight', false, true], ['raft', true, false]]) {
        await session(browser, viewport, events, async (page) => {
          await start(page, route)
          assert.equal(await visible(page, 'Těžší výzva'), harder)
          assert.equal(await visible(page, 'Lehčí krok'), easier)
        })
        checked++
      }
      // Damaged record: kept as it is, the mission still works.
      await session(browser, viewport, [], async (page) => {
        await page.evaluate((key) => localStorage.setItem(key, '{'), ADAPT)
        await start(page, 'raft')
        await solveTogether(page, 'raft')
        assert.equal(await page.evaluate((key) => localStorage.getItem(key), ADAPT), '{')
      })
      // Adaptation module unavailable: original task without offers.
      await session(browser, viewport, [], async (page) => {
        await page.route('**/games/adapt/mission.js', (r) => r.abort())
        await page.reload()
        await start(page, 'raft')
        assert.equal(await visible(page, 'Lehčí krok'), false)
        assert.equal(await visible(page, 'Těžší výzva'), false)
        await solveTogether(page, 'raft')
      })
      checked += 2
    }
    console.log(`check-adapt (prohlížeč): ${checked} scénářů prošlo`)
  } finally {
    await browser.close()
  }
})().catch((e) => { console.error(e); process.exit(1) })
