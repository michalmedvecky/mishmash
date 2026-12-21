const { chromium } = require('playwright')
const assert = require('node:assert/strict')

const games = ['flight', 'marble', 'echo', 'raft', 'wind', 'island', 'colors', 'bridge', 'water', 'post']
const url = process.argv[2] || 'http://127.0.0.1:8197/'

async function openGame(page, game) {
  await page.goto(new URL('#' + game, url).href)
  const scene = '.game[data-game="' + game + '"] .scene'
  const selector = scene + ' canvas.diorama[data-yaw], ' + scene + ' #stage canvas[data-yaw]'
  const canvas = page.locator(selector)
  const reset = page.locator(scene + ' [data-camera-reset]')
  const waitFor = async (changed, originalPitch) => {
    await page.waitForFunction(({ selector, changed, originalPitch }) => {
      const data = document.querySelector(selector)?.dataset
      if (!data) return false
      return Object.entries(changed).every(([key, shouldChange]) => {
        const value = Number(data[key])
        const initial = { yaw: 0, pitch: originalPitch, zoom: 1 }[key]
        return Number.isFinite(value) && (shouldChange
          ? Math.abs(value - initial) > 0.01
          : Math.abs(value - initial) <= 0.01)
      })
    }, { selector, changed, originalPitch })
  }

  await canvas.scrollIntoViewIfNeeded()
  const originalPitch = Number(await canvas.getAttribute('data-pitch') ?? NaN)
  assert.ok(Number.isFinite(originalPitch), game + ' má výchozí sklon')
  const checkReset = async () => {
    await waitFor({ yaw: false, zoom: false, pitch: false }, originalPitch)
    await reset.waitFor({ state: 'hidden' })
  }
  await checkReset()
  return { canvas, reset, waitFor, originalPitch, checkReset }
}

async function checkDesktop(page) {
  for (const game of games) {
    try {
      const { canvas, reset, waitFor, originalPitch, checkReset } = await openGame(page, game)
      const { x, y, width, height } = await canvas.boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await page.mouse.move(x + width / 2 + 55, y + height / 2 - 30, { steps: 5 })
      await page.mouse.up()
      await waitFor({ yaw: true, pitch: true, zoom: false }, originalPitch)
      await page.mouse.wheel(0, -180)
      await waitFor({ yaw: true, zoom: true }, originalPitch)
      await reset.click()
      await checkReset()
    } catch (error) {
      throw new Error('Ovládání kamery ve hře ' + game + ' selhalo.', { cause: error })
    }
  }
}

async function checkPinch(page) {
  const { canvas, reset, waitFor, originalPitch, checkReset } = await openGame(page, 'bridge')
  const bounds = await canvas.boundingBox()
  const x = Math.round(bounds.x + bounds.width / 2)
  const y = Math.round(bounds.y + bounds.height / 2)
  const session = await page.context().newCDPSession(page)
  const touch = (type, distance) => session.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: distance ? [{ x: x - distance, y, id: 1 }, { x: x + distance, y, id: 2 }] : []
  })
  await touch('touchStart', 22)
  try {
    for (const distance of [30, 40, 55, 70]) await touch('touchMove', distance)
    await waitFor({ zoom: true }, originalPitch)
  } finally {
    await touch('touchEnd')
  }
  await reset.tap()
  await checkReset()
  await page.locator('[data-view="menu"]').tap()
  const follow=page.locator('[data-view="bug"]')
  await follow.tap()
  assert.equal(await follow.getAttribute('aria-pressed'),'true')
  const labels=page.locator('[data-view="labels"]')
  assert.equal(await labels.getAttribute('aria-pressed'),'false')
  await waitFor({ yaw:true, zoom:true }, originalPitch)
  await page.locator('#controls .primary').tap()
  assert.equal(await reset.isEnabled(),true)
  await page.waitForSelector('#feedback:not(:empty)')
  await reset.tap()
  await checkReset()
  assert.equal(await follow.getAttribute('aria-pressed'),'false')
  assert.equal(await labels.getAttribute('aria-pressed'),'true')
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] })
  try {
    const desktop = await browser.newPage({ viewport: { width: 1140, height: 820 }, reducedMotion: 'reduce' })
    const mobile = await browser.newPage({
      viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce'
    })
    for (const [page, check] of [[desktop, checkDesktop], [mobile, checkPinch]]) {
      page.setDefaultTimeout(6000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await check(page)
      assert.deepEqual(errors, [])
    }
    console.log('Kamera prošla ve všech deseti hrách včetně dotykového přiblížení v Mostu.')
  } finally {
    await browser.close()
  }
})().catch(error => {
  console.error(error)
  process.exitCode = 1
})
