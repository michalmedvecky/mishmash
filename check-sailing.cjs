const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8197/'

async function sail(browser, width, height, reducedMotion) {
  const page = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true, reducedMotion })
  page.setDefaultTimeout(11000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await page.goto(url)
    await page.getByRole('button', { name: 'Prozkoumat mapu' }).tap()
    const canvas=page.locator('.sailing canvas')
    await canvas.waitFor()
    const area=await canvas.boundingBox()
    const water=async (x,y) => {
      const px=area.x+area.width*x, py=area.y+area.height*y
      assert.ok(await canvas.evaluate((el,[x,y])=>document.elementFromPoint(x,y)===el,[px,py]))
      await page.touchscreen.tap(px,py)
    }
    const depart=page.locator('#depart')
    const tap = selector=>page.locator(selector).tap()
    const log=()=>page.evaluate(()=>localStorage.getItem('mishmash.play.v1'))
    const before=await log()
    // A drag rotates the map without setting a destination.
    await page.mouse.move(width/2,area.y+area.height/2)
    await page.mouse.down()
    await page.mouse.move(width/2+40,area.y+area.height/2,{steps:4})
    await page.mouse.up()
    assert.equal(await depart.getAttribute('href'),'#flight')
    await tap('[data-camera=reset]')
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    if(reducedMotion!=='reduce'){
      // A new water destination cancels even a previously requested game launch.
      await tap('[data-game=water] .sign')
      await page.waitForSelector('#depart:not([href])')
      await water(.5,.5)
      await page.waitForSelector('.cruising')
      await water(.38,.49)
      await tap('[data-camera=raft]')
      await depart.tap()
      await page.waitForSelector('.sailing:not(.cruising)')
      assert.equal(await depart.innerText(),'K nejbližšímu molu')
      await tap('[data-camera=reset]')
    }
    await water(.5,.5)
    await page.waitForFunction(()=>document.querySelector('#depart span').textContent==='K nejbližšímu molu')
    assert.equal(await page.locator('.stop[aria-current=true]').count(),0)
    assert.equal(await log(),before)
    assert.equal(new URL(page.url()).hash,'')
    await depart.tap()
    await page.waitForSelector('#depart[href]')
    assert.equal(await page.locator('.stop[aria-current=true]').count(),1)
    assert.equal(await log(),before)
    assert.deepEqual(errors,[])
    console.log('Volná plavba a přistání OK',width,height,reducedMotion)
  } finally { await page.close() }
}

;(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']})
  try {
    await sail(browser,375,667,'no-preference')
    await sail(browser,1140,800,'reduce')
  } finally {await browser.close()}
})()
