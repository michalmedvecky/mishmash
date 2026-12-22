const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL,args:['--enable-unsafe-swiftshader']})
  try {
    const page=await browser.newPage({viewport:{width:1140,height:800},hasTouch:true,reducedMotion:'reduce'})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.goto(process.argv[2] || 'http://127.0.0.1:8197/')
    await page.getByRole('button', { name: 'Prozkoumat mapu' }).tap()
    const area=await page.locator('.sailing canvas').boundingBox()
    const history=()=>page.evaluate(()=>localStorage.getItem('mishmash.play.v1'))
    const before=await history()
    // Project the five water positions in the default landscape camera.
    const scale=area.width/38
    const tap=async(x,z)=>{
      await page.touchscreen.tap(area.x+area.width/2+x*scale,area.y+(area.height-44)/2+z*scale*Math.sin(.93))
      await page.waitForFunction(()=>document.querySelector('#depart span')?.textContent==='K nejbližšímu molu')
    }
    const count=async n=>page.waitForFunction(n=>document.querySelector('.sea-find')?.textContent==='✦ '+n+' / 5',n)
    await count(0)
    await tap(0,0)
    await count(1)
    await tap(0,0)
    await count(1)
    await page.reload()
    await count(1)
    for(const [i,[x,z]] of [[-12.7,2.4],[-11.2,-7.3],[7.6,-4.8],[6.8,7.7]].entries()){
      await tap(x,z)
      await count(i+2)
    }
    assert.match(await page.locator('.sea-discovery').innerText(),/Všechny poklady/)
    assert.equal(await history(),before)
    await page.reload()
    await count(5)
    await page.locator('#nav').tap()
    await page.locator('#new').tap()
    await count(0)
    await tap(0,0)
    await count(1)
    await page.locator('#nav').tap()
    page.once('dialog',dialog=>dialog.accept())
    await page.locator('#erase').tap()
    await page.waitForFunction(()=>!localStorage.getItem('mishmash.treasures.v1'))
    assert.deepEqual(errors,[])
    console.log('Pět různých pokladů, opakovaná návštěva, obnovení i oddělené ukládání OK')
  } finally { await browser.close() }
})()
