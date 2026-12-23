const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function rules() {
  const { Game, height, width } = await import('./games/uprush/engine.js')
  const g = new Game()
  assert.equal(g.active.y, height - 2)
  g.tick(g.interval)
  assert.equal(g.active.y, height - 3)
  const original = structuredClone(g.active)
  for (let i=0; i<4; i++) assert(g.rotate())
  assert.deepEqual(g.active,original)
  for (let i=0; i<width; i++) g.move(-1)
  assert.equal(g.active.x,0)
  assert(!g.move(-1))
  assert.equal(g.target,3)
  while (g.active.y !== g.target) g.tick(g.interval)
  assert.equal(g.tick(400),undefined)
  assert.equal(g.tick(10).count,0)
  const nova = new Game()
  nova.lines = 4
  const clear = nova.lock()
  assert.deepEqual(clear.cleared,[0,2])
  assert.equal(nova.level,2)
  assert(nova.interval < g.interval)
  assert.equal(nova.rows[0][4],0)
  assert(nova.rows[1].every(v => v === null))
  const double = new Game()
  double.rotate()
  double.rotate()
  double.rows[1] = double.rows[0]
  double.rows[0] = Array(width).fill(3)
  double.rows[0][4] = null
  assert.equal(double.lock().count,2)
  assert.equal(double.score,436)
  assert.equal(double.rows.length,height)
  console.log('Kolize, rotace, usazení, dva řádky, supernova OK')
}

async function mobile(browser, width, height, limited) {
  const ctx = await browser.newContext({
    viewport:{width,height}, hasTouch:true, isMobile:true,
    reducedMotion:limited ? 'reduce' : 'no-preference'
  })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(4500)
  await p.addInitScript(limited => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(kind,...args) {
      return kind === 'webgl2' ? null : get.call(this,kind,...args)
    }
    window.notes = 0
    const osc = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function() { window.notes++; return osc.call(this) }
    if (limited) {
      Object.defineProperty(window,'localStorage',{get(){throw Error('Nedostupné')}})
      Element.prototype.requestFullscreen = undefined
    }
  },limited)
  const tap = sel => p.locator(sel).tap()
  const score = () => p.locator('#score').innerText().then(Number)
  const session = await ctx.newCDPSession(p)
  const swipe = async points => {
    for (const [i,[x,y]] of points.entries()) {
      await session.send('Input.dispatchTouchEvent',{
        type:i ? 'touchMove' : 'touchStart',touchPoints:[{x,y,id:1}]
      })
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  async function bounds(selector) {
    const rects = await p.locator(selector).evaluateAll(els => els.map(el => {
      const r = el.getBoundingClientRect()
      return [el.id, r.x, r.y, r.right, r.bottom, r.width, r.height]
    }))
    for (const [id,x,y,r,b,w,h] of rects) {
      assert(x>=0 && y>=0 && r<=width+.5 && b<=height+.5 && w>0 && h>0, id + ' mimo plochu')
    }
  }
  await p.goto(process.argv[2] || 'http://127.0.0.1:8197/games/uprush/')
  await bounds('#home button, #home img')
  await tap('#full')
  if (limited) {
    await p.waitForSelector('#install')
    await tap('#proceed')
    assert.equal(await p.locator('.intro img').evaluate(el=>getComputedStyle(el).animationName),'none')
  } else {
    await p.waitForFunction(()=>document.fullscreenElement)
    await tap('#full')
    await p.waitForFunction(()=>!document.fullscreenElement)
  }
  await tap('#help')
  await tap('#proceed')
  await tap('#start')
  await bounds('#board,#run header,#pause,#run footer')
  const midX = width/2, midY = height/2
  const shot = () => swipe([[midX,midY],[midX,midY-64]])
  await shot()
  assert((await score())>=110)
  assert.equal(await p.locator('#stars b').innerText(),'★')
  assert((await p.evaluate(()=>window.notes))>0)
  await tap('#pause')
  await tap('#options .audio')
  await tap('#menu')
  const best = await p.locator('#best').innerText()
  assert(+best>0)
  if (!limited) {
    await p.reload()
    assert.equal(await p.locator('#best').innerText(),best)
    assert.equal(await p.locator('#home .audio').getAttribute('aria-pressed'),'false')
  }
  await tap('#start')
  const sample = () => p.evaluate(() => {
    const c=document.querySelector('#board'), s=c.width/9
    const ctx=c.getContext('2d'), pixels=[]
    for(let y=10;y<15;y++)for(let x=0;x<9;x++){
      const [r,g,b,a]=ctx.getImageData((x+.5)*s,(y+.5)*s,1,1).data
      if(a>230 && g>130 && b>180) pixels.push(x)
    }
    return pixels.sort()
  })
  assert.deepEqual(await sample(),[3,4,4,5])
  await tap('#board')
  const rotated = await sample()
  assert.equal(new Set(rotated).size,2)
  await swipe([[midX,midY],[midX-78,midY]])
  assert(Math.min(...await sample()) < Math.min(...rotated))
  await swipe([[midX,midY],[midX+40,midY],[midX+40,midY-60]])
  assert(await score()>0)
  await tap('#pause')
  await tap('#proceed')
  for(let i=0;i<30 && !await p.locator('dialog').isVisible();i++) await shot()
  await p.waitForSelector('dialog')
  assert.equal(await p.locator('#proceed').innerText().then(s=>s.toLowerCase()),'hrát znovu')
  await tap('#proceed')
  assert.equal(await score(),0)
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await p.waitForSelector('dialog')
  if (!limited) {
    for (const old of ['{broken', '{"best":-5}', null]) {
      await p.evaluate(old => {
        if (old) localStorage.setItem('mishmash.uprush.v1',old)
        else localStorage.removeItem('mishmash.uprush.v1')
      },old)
      await p.reload()
      assert.equal(await p.locator('#best').innerText(),'0')
    }
  }
  assert.deepEqual(errors,[])
  await ctx.close()
  console.log(width,height,'dotyk, zvuk, pauza, konec, restart a úložiště OK')
}
;(async()=>{
  await rules()
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL})
  try {
    await mobile(browser,390,844,false)
    await mobile(browser,320,480,true)
    await mobile(browser,844,390,true)
    await mobile(browser,1024,768,false)
  } finally { await browser.close() }
})()
