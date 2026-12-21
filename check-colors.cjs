const { chromium } = require('playwright')
const assert = require('node:assert/strict')

// Compare actual screenshot pixels, including the WebGL scene when available.
async function sample(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const canvas = page.locator('.scene .diorama')
  const png = await (await canvas.count() ? canvas : page.locator('#stage svg')).screenshot()
  return page.evaluate(async (data) => {
    const blob = await (await fetch('data:image/png;base64,' + data)).blob()
    const image = await createImageBitmap(blob)
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const pixel = (x, y) => Array.from(ctx.getImageData(
      Math.round(x * image.width / 720), Math.round(y * image.height / 330), 1, 1
    ).data).slice(0, 3)
    const readings = []
    const centers = document.querySelectorAll('[data-mixture]').length === 2
      ? [[107,263], [457,613]] : [[190,530]]
    for (const [left, right] of centers)
      for (const y of [145, 195, 235])
        for (const dx of [-25, 0, 25]) readings.push([pixel(left + dx, y), pixel(right + dx, y)])
    return readings
  }, png.toString('base64'))
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    for (const width of [375, 1024]) {
      const page = await browser.newPage({ viewport: { width, height: 768 }, hasTouch: true })
      await page.goto(process.argv[2] || 'http://127.0.0.1:8197/#colors/1')
      const recipes = ['rrryy', 'rrbbbb', 'rryyybbb', 'ryyyyybbb', 'rrrrybbbbb', 'rrrrryyyybbb']
      for (const [i, recipe] of recipes.entries()) {
        if (i) await page.locator('#feedback a').tap()
        await page.waitForSelector('.levels a:nth-of-type(' + (i + 1) + ')[aria-current]')
        const tap = (c) => page.locator('[data-color=' + {r:'red',y:'yellow',b:'blue'}[c] + ']').tap()
        for (const c of recipe.slice(0, -1)) await tap(c)
        await tap('r')
        await page.locator('#controls .primary').tap()
        assert.equal(await page.locator('#feedback.hit').count(), 0)
        const wrong = await sample(page)
        assert.notDeepEqual(...wrong[4])
        await page.locator('[data-remove-color=red]').tap()
        await tap(recipe.at(-1))
        await page.locator('#controls .primary').tap()
        await page.waitForSelector('#feedback.hit')
        assert.ok(await page.locator('.supporter.cheer').count())
        const pixels = await sample(page)
        console.log(width, 'level', i + 1, 'centres', pixels[4])
        assert.deepEqual(...pixels[4])
        for (const pair of pixels) for (const color of pair) assert.deepEqual(color, pixels[4][0])
      }
      for (let n = 7; n <= 15; n++) {
        await page.locator('#feedback a').tap()
        await page.waitForSelector('.levels a:nth-of-type(' + n + ')[aria-current]')
        await require('./test-mix.cjs')(page, 'colors', n)
        await page.locator('#controls .primary').tap()
        await page.waitForSelector('#feedback.hit')
        assert.ok(await page.locator('.supporter.cheer').count())
        const pixels = await sample(page)
        assert.equal(pixels.length, n < 13 ? 9 : 18)
        for (const pair of pixels) assert.deepEqual(...pair)
        if (n >= 13) assert.notDeepEqual(pixels[4][0], pixels[13][0])
        console.log(width, 'level', n, 'OK')
      }
      await page.close()
    }
  } finally { await browser.close() }
})()
