// NODE_PATH pointing to linkedom. Exercises scene handlers without a graphical browser.
const { parseHTML } = require('linkedom')
const assert = require('node:assert/strict')
const chapter = require('./games/content/expedition.json')
const tikText = require('./games/content/tik.json')
async function check() {
  const { harbor } = await import('./games/story/harbor.js')
  const { createExpedition } = await import('./games/story/expedition.js')
  const { createExpeditionStore } = await import('./games/story/expedition-store.js')
  const { document } = parseHTML('<html><body><main></main></body></html>')
  const root = document.querySelector('main')
  const get = selector => root.querySelector(selector)
  const prop = id => get(`[data-prop="${id}"]`)
  for (const route of chapter.routes) {
    let saved, expedition, sailed = 0
    const storage = { getItem: () => saved ?? null, setItem: (_, data) => { saved = data } }
    const reload = () => {
      expedition = createExpedition({ chapter, batch: 1, store: createExpeditionStore({ storage, target: null }) })
      showPacking()
    }
    function showPacking() {
      harbor(root, { expedition, chapter, tikText, showPacking, showSailing: () => sailed++, onLeave() {} })
    }
    const drag = (id, x, y, wide = false) => {
      const el = prop(id)
      const box = (selector, left, top, right, bottom) => {
        get(selector).getBoundingClientRect = () => ({ left, top, right, bottom })
      }
      box('.hb-world', 0, 0, wide ? 800 : 400, wide ? 450 : 800)
      box('.hb-tik', 0, 70, 96, 220)
      box('.hb-tik span', 50, 70, 106, 126)
      if (wide) box('.hb-raft', 256, 140, 616, 265)
      else box('.hb-raft', 92, 200, 396, 336)
      el.setPointerCapture = () => {}
      const event = { pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y }
      el.onpointerdown({ ...event, clientY: 620 })
      el.onpointermove(event)
      el.onpointerup(event)
    }
    const [first, second] = route.requires
    const island = () => get(`[data-island="${route.id}"]`)
    reload()
    island().click()
    assert.equal(sailed, 0)
    drag(first, 50, 165)
    assert.equal(expedition.state.tik.job, first)
    assert.equal(prop(first), null)
    get('dialog').showModal = () => {}
    get('.hb-tik').click()
    get('[data-tik-take]').click()
    drag(first, 200, 245)
    reload()
    assert.deepEqual(expedition.state.cargo, [first])
    drag(second, 480, 225, true)
    assert.deepEqual(expedition.state.cargo, route.requires)
    drag(second, 480, 370, true)
    assert.deepEqual(expedition.state.cargo, [first])
    prop(second).click()
    assert.ok(island().classList.contains('hb-ready'))
    prop(Object.keys(chapter.items).find(id => !route.requires.includes(id))).click()
    assert.deepEqual(expedition.state.cargo, route.requires)
    prop(first).click()
    assert.deepEqual(expedition.state.cargo, [second])
    prop(first).click()
    island().click()
    assert.equal(sailed, 1)
    assert.equal(expedition.state.route, route.id)
    assert.equal(expedition.state.phase, 'sailing')
    console.log('✓', route.id)
  }
}
check().catch(error => { console.error(error); process.exitCode = 1 })
