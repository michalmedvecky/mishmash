// Browser check of the lens-1 raft adapter (issue #7). Needs a running server like check-games.cjs.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    const p = await b.newPage({ viewport: { width: 375, height: 667 }, hasTouch: true })
    p.setDefaultTimeout(5000)
    const url = process.argv[2] || 'http://127.0.0.1:8197/'
    await p.goto(url)
    await p.evaluate(() => { localStorage.clear() })
    const before = await p.evaluate(() => JSON.stringify(localStorage))
    const run = (name, body) => p.evaluate(async ([name, body]) => {
      const { mountRaftLens } = await import('/games/story/activities/raft.js')
      document.body.innerHTML = '<section class="game" data-game="raft"><div id="stage"></div><div id="controls"></div></section>'
      const stage = document.querySelector('#stage'), controls = document.querySelector('#controls')
      const results = []
      const request = { version: 1, runId: 'r1', questId: 'beacon', stepId: 'route', game: 'raft', variant: 'lens-1', mode: 'story', difficulty: { cargoSlots: 2 }, seed: 1 }
      const wait = (ms) => new Promise((r) => setTimeout(r, ms))
      const ctx = { mountRaftLens, stage, controls, results, request, wait,
        start: (over = {}, extra = {}) => mountRaftLens({ stage, controls, request: { ...request, ...over }, onResult: (r) => results.push(r), ...extra }),
        pick: (key, v) => { const s = controls.querySelector(`[name=${key}]`); s.value = String(v); s.dispatchEvent(new Event('change', { bubbles: true })) },
        go: () => controls.querySelector('.primary').click() }
      return await new Function('c', `return (async () => { ${body} })()`)(ctx)
    }, [name, body])

    // Unbalanced load: retry, adapter stays, same run, attempts counted, no solved.
    let r = await run('unbalanced', `await c.start(); c.go(); await c.wait(700)
      return { results: c.results, still: !!c.controls.querySelector('.primary'), enabled: !c.controls.querySelector('.primary').disabled }`)
    assert.deepEqual(r.results, [{ version: 1, runId: 'r1', game: 'raft', status: 'retry', attempts: 1, help: 'none' }])
    assert.ok(r.still && r.enabled)

    // Wrong then right: retry, then solved with attempts 2; listeners gone after the end.
    r = await run('solve', `await c.start(); c.go(); await c.wait(700)
      c.pick('crate', 1); c.pick('stone', -3); c.pick('basket', 3); c.go(); await c.wait(700)
      const after = c.results.length
      return { results: c.results, cleared: c.controls.children.length === 0, after }`)
    assert.deepEqual(r.results.map((x) => [x.status, x.attempts, x.help]), [['retry', 1, 'none'], ['solved', 2, 'none']])
    assert.ok(r.cleared)

    // Help: the lens is the movable one-point cargo. Together prepares and the player launches.
    r = await run('help', `await c.start(); c.controls.querySelector('[data-story=hint]').click()
      const text = c.controls.querySelector('[data-story=status]').textContent
      const lens = c.stage.querySelector('.lens-icon').parentElement.getAttribute('transform')
      c.controls.querySelector('[data-story=together]').click()
      const prepared = c.stage.querySelector('.lens-icon').parentElement.getAttribute('transform')
      const beforeLaunch = [...c.results]
      c.go(); await c.wait(700)
      return { text, lens, prepared, beforeLaunch, results: c.results }`)
    assert.ok(r.text.includes('Kámen'))
    assert.notEqual(r.lens, r.prepared)
    assert.deepEqual(r.beforeLaunch, [])
    assert.deepEqual(r.results.map((x) => [x.status, x.attempts, x.help]), [['solved', 1, 'together']])

    // Leave: cancelled, listeners removed (later clicks and pending timers do nothing).
    r = await run('leave', `await c.start(); c.go(); const go = c.controls.querySelector('.primary')
      c.controls.querySelector('[data-story=leave]').click(); go.click(); await c.wait(900)
      return { results: c.results, empty: c.controls.children.length === 0 && c.stage.children.length === 0 && !document.querySelector('canvas.diorama') }`)
    assert.deepEqual(r.results.map((x) => [x.status, x.attempts]), [['cancelled', 0]])
    assert.ok(r.empty)

    // Disposal by signal (route switch) is silent and clears listeners.
    r = await run('abort', `const ac = new AbortController(); await c.start({}, { signal: ac.signal }); c.go(); ac.abort(); await c.wait(900)
      return { results: c.results, empty: c.controls.children.length === 0 }`)
    assert.deepEqual(r.results, [])
    assert.ok(r.empty)

    // Unavailable: bad game, bad variant, and a game that fails to mount.
    for (const body of [`await c.start({ game: 'flight' })`, `await c.start({ variant: 'lens-2' })`,
      `await c.start({}, { game: () => { throw new Error('no webgl') } })`]) {
      r = await run('unavailable', `${body}; return { results: c.results, text: c.controls.textContent }`)
      assert.deepEqual(r.results.map((x) => x.status), ['unavailable'])
      assert.ok(r.text.includes('Zkus druhou cestu'))
    }
    // Host content written in onResult survives unavailable, late abort and repeated dispose.
    for (const mode of ['unavailable', 'solved']) {
      r = await run('lifecycle', `const ac = new AbortController(); const rendered = []
        const onResult = (x) => { rendered.push(x.status); c.controls.innerHTML = '<p id=host>host</p>'; c.stage.innerHTML = '<i id=hs></i>' }
        const extra = { signal: ac.signal, onResult: undefined }
        const h = await c.mountRaftLens({ stage: c.stage, controls: c.controls, signal: ac.signal, onResult,
          request: c.request, ${mode === 'unavailable' ? "game: () => { throw new Error('x') }" : ''} })
        ${mode === 'solved' ? "c.pick('crate', 1); c.pick('stone', -3); c.pick('basket', 3); c.go(); await c.wait(700)" : ''}
        ac.abort(); h.dispose(); h.dispose(); h.cancel(); await c.wait(100)
        return { rendered, host: !!c.controls.querySelector('#host') && !!c.stage.querySelector('#hs') }`)
      assert.deepEqual(r.rendered, [mode])
      assert.ok(r.host, mode)
    }
    // Aborting while the game module is still loading ends silently, even when the abort comes late.
    r = await run('loading', `const ac = new AbortController(); const pending = c.start({}, { signal: ac.signal }); ac.abort()
      const h = await pending; h.dispose(); await c.wait(100)
      return { results: c.results, empty: c.controls.children.length === 0 && !document.querySelector('canvas.diorama') }`)
    assert.deepEqual(r.results, [])
    assert.ok(r.empty)
    // Invalid runId: no result can be built, alternative is still offered.
    r = await run('badid', `await c.start({ runId: '' }); return { results: c.results, text: c.controls.textContent }`)
    assert.deepEqual(r.results, [])
    assert.ok(r.text.includes('Zkus druhou cestu'))

    // Pilot data untouched.
    assert.equal(await p.evaluate(() => JSON.stringify(localStorage)), before)
    console.log('Raft lens-1 adapter: solve, retry, help, cancel, unavailable, disposal OK')
  } finally { await b.close() }
})().catch((e) => { console.error(e); process.exit(1) })
