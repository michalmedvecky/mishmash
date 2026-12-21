// Browser check of the lens-1 adapter for Létající dílna, in 3D (WebGL 2) and in 2D (no WebGL 2).
// Starts its own static server. CHROME_CHANNEL=chrome uses system Chrome.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const { chromium } = require('playwright')
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' }
const page = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=/games/air.css><link rel=stylesheet href=/games/play.css>
<article class="game" data-game="flight"><div class="scene"><div id="stage" style="width:720px;height:330px"></div></div><div class="desk"><div id="controls"></div></div></article>
<script type=module>
import { startFlight, solution } from '/games/story/activities/flight.js'
window.solution = solution
window.begin = (runId, applied) => {
  window.run?.ctl.abort()
  const ctl = new AbortController(), results = []
  const stage = document.getElementById('stage'), controls = document.getElementById('controls')
  stage.replaceChildren(); controls.replaceChildren()
  const a = startFlight({ request: { version: 1, runId, questId: 'beacon', stepId: 'route', game: 'flight', variant: 'lens-1', mode: 'story', difficulty: { level: 2 }, seed: 1 },
    stage, controls, signal: ctl.signal, onResult: r => results.push(r), applied })
  window.run = { a, results, ctl }
  return a.ok ? 'ok' : a.errors.join()
}
window.ready = true
</script>`
const server = http.createServer((q, r) => {
  if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end(page)
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]))
  if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f))
})
const fly = async p => {
  const before = await p.evaluate(() => run.results.length)
  await p.click('#controls .primary')
  await p.waitForFunction(n => run.results.length > n && !document.querySelector('#controls .primary:disabled'), before, { timeout: 15000 })
}
const set = (p, name, v) => p.$eval(`input[name=${name}]`, (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })) }, v)
async function scenario(browser, port, webgl) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, reducedMotion: 'reduce' })
  if (!webgl) await ctx.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' || t === 'webgl' ? null : get.call(this, t, ...a) }
  })
  const p = await ctx.newPage(), errors = []
  p.on('pageerror', e => errors.push(String(e)))
  await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.ready)
  const hasCanvas = () => p.$$eval('canvas', c => c.length)
  const tag = webgl ? '3D' : '2D'
  // Failure: the default settings miss. It reports a retry and the series is untouched.
  assert.equal(await p.evaluate(() => begin('b-' + Math.random().toString(36).slice(2))), 'ok')
  assert.equal(await hasCanvas() > 0, webgl, tag + ' canvas')
  await p.locator('#plane .lens-icon').waitFor({ state: 'attached' })
  await set(p, 'angle', 1); await set(p, 'power', 1)
  await fly(p)
  let results = await p.evaluate(() => run.results)
  assert.deepEqual(results.map(r => [r.status, r.attempts]), [['retry', 1]], tag + ' retry')
  // Solution: the same settings the pure model accepts.
  const s = await p.evaluate(() => solution(2))
  await set(p, 'angle', s.angle); await set(p, 'power', s.power)
  await fly(p)
  results = await p.evaluate(() => run.results)
  assert.deepEqual(results.at(-1) && [results.at(-1).status, results.at(-1).attempts, results.at(-1).help], ['solved', 2, 'none'], tag + ' solved')
  assert.equal(await p.evaluate(() => Object.keys(localStorage).length), 0, tag + ' no storage')
  // Reopening the finished run gives nothing and no second result.
  const id = results[0].runId
  assert.equal(await p.evaluate(i => begin(i, [i]), id), 'duplicate')
  assert.equal(await p.evaluate(i => begin(i), id), 'duplicate')
  // Advice and a together finish.
  await p.evaluate(() => begin('t-' + Math.random().toString(36).slice(2)))
  await p.evaluate(() => { run.a.hint(); run.a.together() })
  assert.deepEqual(await p.evaluate(() => run.results), [])
  assert.equal(await p.locator('input[name=angle]').inputValue(), String(s.angle))
  assert.equal(await p.locator('input[name=power]').inputValue(), String(s.power))
  await fly(p)
  results = await p.evaluate(() => run.results)
  assert.deepEqual([results.at(-1).status, results.at(-1).help, results.at(-1).attempts], ['solved', 'together', 1], tag + ' together')
  // Leave after a failed try: cancelled, then nothing more, even from a late finish.
  await p.evaluate(() => begin('l-' + Math.random().toString(36).slice(2)))
  await set(p, 'angle', 1); await set(p, 'power', 1)
  await fly(p)
  await p.evaluate(() => run.a.leave())
  results = await p.evaluate(() => run.results)
  assert.deepEqual(results.map(r => r.status), ['retry', 'cancelled'], tag + ' leave')
  // Detach: aborting during a flight emits nothing.
  await p.evaluate(() => begin('d-' + Math.random().toString(36).slice(2)))
  await set(p, 'angle', s.angle); await set(p, 'power', s.power)
  await p.click('#controls .primary')
  await p.evaluate(() => run.ctl.abort())
  await p.waitForTimeout(2500)
  assert.equal(await p.evaluate(() => run.results.length), 0, tag + ' detach')
  assert.deepEqual(errors, [], tag + ' page errors')
  console.log(tag, 'ok')
  await ctx.close()
}
;(async () => {
  await new Promise(r => server.listen(0, r))
  const port = server.address().port
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
  try { await scenario(browser, port, true); await scenario(browser, port, false) } finally { await browser.close(); server.close() }
})().catch(e => { console.error(e); process.exit(1) })
