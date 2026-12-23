// Delegace práce Tikovi (issue #19): pravidla, úložiště, starý záznam a texty. Bez DOM.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initialState, reduce } from './games/story/expedition-state.js'
import { createExpeditionStore, isValidState, PREFIX } from './games/story/expedition-store.js'
import { createExpedition } from './games/story/expedition.js'
import { endTikDay } from './games/story/tik.js'
import { parseContent, toContent } from './games/story/world-parts.js'

const read = name => JSON.parse(readFileSync(new URL(`./games/content/${name}`, import.meta.url)))
const chapter = read('expedition.json'), text = read('tik.json')

function fakeStorage(entries = {}) {
  const map = new Map(Object.entries(entries))
  return {
    writes: 0,
    get length() { return map.size },
    key: i => [...map.keys()][i] ?? null,
    getItem: k => map.get(k) ?? null,
    setItem(k, v) { this.writes++; map.set(k, String(v)) },
    removeItem: k => map.delete(k),
  }
}
function setup(entries) {
  const storage = fakeStorage(entries)
  const open = () => {
    const store = createExpeditionStore({ storage, target: null })
    let n = 0
    return { store, exp: createExpedition({ chapter, batch: 1, store, runId: () => `run-${storage.writes}-${++n}` }) }
  }
  return { storage, open, ...open() }
}
const solve = exp => {
  const { version, runId, game } = exp.start()
  const result = { version, runId, game, status: 'solved', attempts: 1, help: 'none' }
  return { result, accepted: exp.receive(result) }
}
const tests = {
  'půjčená věc chybí na voru i trase a jde vzít zpátky bez ztráty'() {
    const { exp } = setup()
    exp.loadItem('lamp'); exp.loadItem('cell')
    assert.deepEqual(exp.availableRoutes().map(r => r.id), ['fog'])
    assert.ok(exp.delegate('lamp'))
    assert.deepEqual(exp.state.cargo, ['cell'])
    assert.deepEqual(exp.availableRoutes(), [])
    assert.equal(exp.loadItem('lamp'), false)
    assert.equal(exp.depart('fog'), false)
    assert.equal(exp.delegate('sail'), false, 'Tik má jen jednu práci')
    assert.ok(exp.recall())
    assert.deepEqual(exp.state.tik, { job: null, drawings: [] })
    assert.ok(exp.loadItem('lamp'))
    assert.ok(exp.depart('fog'))
    assert.ok(!exp.delegate('sail'), 'při plavbě se práce nezadává')
  },
  'jiná trasa zůstává průchozí, první dokončený úsek práci uzavře'() {
    const { exp, storage } = setup()
    exp.delegate('lamp'); exp.loadItem('sail'); exp.loadItem('kit')
    assert.ok(exp.depart('detour'))
    const before = storage.writes
    const { result } = solve(exp)
    assert.equal(storage.writes, before + 1, 'úsek i nákres jsou jeden zápis')
    assert.equal(exp.state.phase, 'sailing')
    assert.deepEqual(exp.state.tik, { job: null, drawings: ['lamp'] })
    assert.equal(exp.receive(result), null, 'opakovaný výsledek se odmítne')
    solve(exp)
    assert.deepEqual(exp.state.tik.drawings, ['lamp'])
    assert.deepEqual(exp.state.rewards, ['stall'])
  },
  'neúspěch, zrušení a návrat herní den nekončí'() {
    const { exp } = setup()
    exp.delegate('sail'); exp.loadItem('lamp'); exp.loadItem('cell'); exp.depart('fog')
    const { version, runId, game } = exp.start()
    exp.receive({ version, runId, game, status: 'retry', attempts: 1, help: 'none' })
    exp.receive({ version, runId, game, status: 'cancelled', attempts: 1, help: 'none' })
    exp.returnHome()
    assert.deepEqual(exp.state.tik, { job: 'sail', drawings: [] })
  },
  'poslední úsek trasy práci také uzavře'() {
    const { exp } = setup()
    exp.delegate('kit'); exp.loadItem('lamp'); exp.loadItem('cell'); exp.depart('fog')
    solve(exp)
    assert.deepEqual([exp.state.rewards, exp.state.tik.drawings], [['rubbing'], ['kit']])
  },
  'vyřešená hra uzavře práci jednou, další už nic nepřidá'() {
    const { exp, store, storage } = setup()
    assert.equal(endTikDay(1, store), null)
    assert.equal(storage.writes, 0, 'bez práce se nic neukládá')
    exp.delegate('cell')
    assert.deepEqual(endTikDay(1, store), { item: 'cell', saved: true, status: 'saved' })
    const saved = storage.getItem(PREFIX + 1), writes = storage.writes
    assert.equal(endTikDay(1, store), null)
    assert.equal(storage.getItem(PREFIX + 1), saved)
    assert.equal(storage.writes, writes)
    exp.reload()
    assert.equal(exp.delegate('cell'), false, 'druhý nákres téže věci nejde zadat')
    assert.ok(exp.delegate('kit'))
    assert.equal(endTikDay(2, store), null, 'jiná série má vlastní dílnu')
    assert.equal(endTikDay(undefined, store), null)
  },
  'minuta a týden: stejný záznam i stejný výsledek, čas se neukládá'() {
    const realNow = Date.now
    const after = delay => {
      const { exp, storage, open } = setup()
      exp.delegate('lamp')
      const before = storage.getItem(PREFIX + 1)
      Date.now = () => realNow() + delay
      try {
        const back = open()
        assert.deepEqual(back.exp.state.tik, { job: 'lamp', drawings: [] })
        assert.equal(storage.getItem(PREFIX + 1), before)
        assert.equal(endTikDay(1, back.store).saved, true)
        return storage.getItem(PREFIX + 1)
      } finally { Date.now = realNow }
    }
    assert.equal(after(60_000), after(7 * 86_400_000))
  },
  'záznam z doby před Tikem se načte a neztratí odměny'() {
    const { tik, ...old } = { ...initialState(), revision: 5, rewards: ['rubbing'], cargo: ['sail'] }
    const { exp, store } = setup({ [PREFIX + 1]: JSON.stringify(old) })
    assert.equal(store.load(1).status, 'stored')
    assert.deepEqual(exp.state.tik, tik)
    exp.delegate('sail')
    assert.deepEqual([exp.state.rewards, exp.status], [['rubbing'], 'stored'])
  },
  'nesmyslný stav dílny je poškozený záznam'() {
    const st = initialState()
    for (const tik of [null, {}, { job: '', drawings: [] }, { job: null, drawings: ['lamp', 'lamp'] },
      { job: 'lamp', drawings: ['lamp'] }]) assert.ok(!isValidState({ ...st, tik }), JSON.stringify(tik))
    assert.ok(!isValidState({ ...st, cargo: ['lamp'], tik: { job: 'lamp', drawings: [] } }))
  },
  'nedostupné úložiště: práce pokračuje v paměti'() {
    const storage = { getItem() { throw new Error('blocked') } }
    const store = createExpeditionStore({ storage, target: null })
    const exp = createExpedition({ chapter, batch: 1, store })
    exp.delegate('lamp')
    assert.deepEqual(endTikDay(1, store), { item: 'lamp', saved: false, status: 'memory' })
    assert.deepEqual(store.load(1).state.tik.drawings, ['lamp'])
  },
  'plné úložiště: jeden dočasný nákres a obnovení zápisu bez duplikátu'() {
    const { exp, store, storage, open } = setup()
    exp.delegate('lamp')
    const write = storage.setItem
    storage.setItem = () => { throw new Error('quota') }
    assert.deepEqual(endTikDay(1, store), { item: 'lamp', saved: false, status: 'memory' })
    assert.deepEqual(open().exp.state.tik, { job: 'lamp', drawings: [] })
    assert.equal(endTikDay(1, store), null)
    storage.setItem = write
    exp.reload()
    exp.loadItem('lamp')
    assert.deepEqual(open().exp.state.tik, { job: null, drawings: ['lamp'] })
    assert.equal(endTikDay(1, store), null)
  },
  'cizí změna ani chráněný záznam se při dokončení nepřepíšou'() {
    for (const status of ['conflict', 'protected']) {
      const { exp, store, storage, open } = setup()
      exp.delegate('lamp')
      let other
      const racing = { load: store.load, save(batch, state) {
        if (status === 'conflict') open().exp.recall()
        else storage.setItem(PREFIX + 1, JSON.stringify({ version: 999 }))
        other = storage.getItem(PREFIX + 1)
        return store.save(batch, state)
      } }
      assert.deepEqual(endTikDay(1, racing), { item: 'lamp', saved: false, status })
      assert.equal(storage.getItem(PREFIX + 1), other)
      assert.deepEqual(store.load(1).state.tik.drawings, ['lamp'])
      assert.equal(endTikDay(1, store), null)
    }
  },
  'přenos přijme starou expedici a sjednotí pořadí polí dílny'() {
    const fresh = toContent('expedition', initialState())
    const { tik, ...old } = fresh
    assert.deepEqual(parseContent('expedition', old), fresh)
    const reversed = { ...old, tik: { drawings: [], job: null } }
    assert.equal(JSON.stringify(parseContent('expedition', reversed)), JSON.stringify(fresh))
    assert.equal(parseContent('expedition', { ...old, unknown: true }), null)
    assert.equal(parseContent('expedition', { ...old, tik: { ...tik, extra: true } }), null)
  },
  'neznámé události a věci stav nemění'() {
    const { exp } = setup()
    assert.equal(exp.delegate('dragon'), false)
    assert.equal(exp.recall(), false)
    const st = initialState()
    assert.equal(reduce(st, { type: 'delegate' }), st)
  },
  'texty mají obě řeči a nákres pro každou věc'() {
    assert.deepEqual(Object.keys(text.drawings).sort(), Object.keys(chapter.items).sort())
    const pairs = [text.title, text.lent, text.take, text.play, text.missing, ...Object.values(text.say), ...Object.values(text.drawings)]
    for (const pair of pairs) for (const locale of text.locales) assert.ok(pair[locale]?.trim(), JSON.stringify(pair))
  },
}
for (const [name, run] of Object.entries(tests)) { run(); console.log(`✓ Tik: ${name}`) }
