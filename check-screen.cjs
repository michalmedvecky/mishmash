const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const games = ['flight','marble','echo','raft','wind','island','colors','bridge','water','post']
;(async () => {
  const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] })
  try {
    const p = await b.newPage({ hasTouch: true, isMobile: true })
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    await p.goto(process.argv[2] || 'http://127.0.0.1:8197/')
    await p.waitForSelector('.stop')
    await p.evaluate(ids => localStorage.setItem('mishmash.play.v1', JSON.stringify({
      batch: 1, events: ids.flatMap(game => Array.from({length: 14}, (_, i) => i+1).map(level =>
        ({ game, level, batch: 1, type: 'attempt', edition: 2, success: true, state: {} })))
    })), games)
    await p.reload()
    await p.waitForSelector('.stop')
    await p.locator('#fullscreen').tap()
    await p.waitForFunction(() => !!document.fullscreenElement)
    await p.locator('#fullscreen').tap()
    await p.waitForFunction(() => !document.fullscreenElement)
    for (const [width, height] of [[320,480],[320,568],[360,560],[375,667],[390,844],[430,932],[568,320],[667,375],[844,390],[768,1024],[1024,768],[1280,720],[1180,820],[1366,1024]]) {
      await p.setViewportSize({width,height})
      const scales = []
      for (const id of games) {
        await p.evaluate(id => { location.hash = id + '/15' }, id)
        await p.waitForFunction(id => document.querySelector('.levels a[aria-current]')?.href.endsWith(id+'/15'),id)
        await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const result = await p.evaluate(() => {
          const controls = document.querySelector('#controls')
          const desk = document.querySelector('.desk').getBoundingClientRect()
          const scale = controls.getBoundingClientRect().width / controls.offsetWidth
          const bad = Array.from(document.querySelectorAll('header, .levels, .supporter, #stage, #brief, #controls, .opts, button')).filter(e => {
            const r = e.getBoundingClientRect()
            if (!r.width) return false
            return r.x < -1 || r.y < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 ||
              (controls.contains(e) && (r.top < desk.top-1 || r.bottom > desk.bottom+1))
          }).map(e=>e.id || e.className || e.tagName)
          const canvas = document.querySelector('.scene canvas.diorama, #stage canvas')
          if (!canvas) bad.push('missing WebGL scene')
          else {
            const scene = canvas.getBoundingClientRect()
            const stage = document.querySelector('#stage').getBoundingClientRect()
            if (['left','top','width','height'].some(k => Math.abs(scene[k]-stage[k]) > 2))
              bad.push(['canvas bounds',scene.width,scene.height,stage.width,stage.height])
          }
          const page = document.documentElement
          if (page.scrollHeight > innerHeight+1 || page.scrollWidth > innerWidth+1) bad.push('scroll')
          const sceneHeight = document.querySelector('#stage').getBoundingClientRect().height
          if (sceneHeight < 80) {
            bad.push(['scene', {
              stageHeight: sceneHeight,
              briefHeight: document.querySelector('#brief').getBoundingClientRect().height,
            }])
          }
          if (getComputedStyle(controls).userSelect !== 'none') bad.push('selection')
          return {bad,scale:scale.toFixed(2)}
        })
        scales.push(result.scale)
        if (result.bad.length) errors.push([width, height, id, result.bad])
        if (process.env.PREVIEW)
          await p.screenshot({path:process.env.PREVIEW + id + width + '.jpg'})
      }
      console.log(width, scales.join(' '))
    }
    assert.deepEqual(errors, [])
  } finally { await b.close() }
})()
