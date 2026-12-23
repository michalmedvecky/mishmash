import assert from 'node:assert/strict'
import { MockServer } from './testapi/server.mjs'
import { createTransfer } from './games/story/world-transfer.js'
import { clearAll as clearLinks, createLinks, PREFIX as LINK } from './games/story/world-link.js'
import { parseContent } from './games/story/world-parts.js'
import * as beacon from './games/story/state.js'
import * as expedition from './games/story/expedition-state.js'
import { createStore, PREFIX as STORY } from './games/story/store.js'
import { createExpeditionStore, PREFIX as EXPEDITION } from './games/story/expedition-store.js'

// Přenos světa mezi zařízeními (issue #15). Syntetické profily, API běží v paměti.

function memoryStorage() {
  const map = new Map()
  const st = {
    blocked: false, full: false,
    get length() { return map.size },
    key: i => [...map.keys()][i] ?? null,
    getItem(k) { if (st.blocked) throw new Error('blocked'); return map.get(k) ?? null },
    setItem(k, v) { if (st.blocked || st.full) throw new Error('quota'); map.set(k, String(v)) },
    removeItem(k) { if (st.blocked) throw new Error('blocked'); map.delete(k) },
  }
  return st
}

const reducers = {
  beacon: { reduce: beacon.reduce, create: createStore, prefix: STORY },
  expedition: { reduce: expedition.reduce, create: createExpeditionStore, prefix: EXPEDITION },
}

// Zařízení = vlastní úložiště, relace a síť. Hraje přes skutečné reducery a skutečné úložiště.
function device(srv, token) {
  const d = {
    token, storage: memoryStorage(), online: true, loseResponse: false, sent: [], during: null,
    play(part, ...events) {
      const { reduce, create } = reducers[part]
      const store = create({ storage: d.storage, target: null })
      const before = store.load(1).state
      const state = events.reduce(reduce, before)
      assert.notEqual(state, before, 'událost musí změnit stav')
      assert.ok(store.save(1, state).saved)
    },
    state: (part, batch = 1) => JSON.parse(d.storage.getItem(reducers[part].prefix + batch)),
    link: (batch = 1) => createLinks({ storage: d.storage }).read(batch),
  }
  const network = async (kind, body, run) => {
    if (!d.online) throw new Error('offline')
    if (kind === 'op') d.sent.push(structuredClone(body))
    const res = JSON.parse(JSON.stringify(run()))
    const during = d.during; if (during?.kind === kind) { d.during = null; during.run() }
    if (d.loseResponse && kind === 'op') { d.loseResponse = false; d.online = false; throw new Error('ztracená odpověď') }
    return res
  }
  d.transfer = createTransfer({ storage: d.storage, api: {
    getWorld: () => network('world', null, () => srv.getWorld(d.token)),
    submitWorldOp: op => network('op', op, () => srv.submitWorldOp(d.token, op)),
  } })
  return d
}

function family() {
  const srv = new MockServer()
  const parent = srv.createFamily()
  const profile = nickname => srv.createProfile(parent.token, { nickname, avatar: 'sun' }).id
  const pair = id => srv.redeemPairing(srv.createPairing(parent.token, id).code)
  const id = profile('Budík')
  const join = (profileId = id) => { const p = pair(profileId); return Object.assign(device(srv, p.token), { deviceId: p.deviceId }) }
  const exported = (profileId = id) => srv.exportProfile(parent.token, profileId).world
  return { srv, parent, profile, pair, id, join, exported }
}

const accept = { type: 'accept' }
const choose = route => ({ type: 'chooseRoute', route })
const deliver = run => [{ type: 'startRun', runId: run }, { type: 'complete', runId: run }, { type: 'insertLens' }]
const load = item => ({ type: 'loadItem', item })

// Dvě zařízení se stejným výchozím světem.
async function twoDevices() {
  const f = family()
  const a = f.join(), b = f.join()
  a.play('beacon', accept)
  assert.equal((await a.transfer.importSeries({ batch: 1, profileId: f.id })).status, 'synced')
  assert.equal((await b.transfer.importSeries({ batch: 1, profileId: f.id })).status, 'synced')
  assert.equal(b.state('beacon').phase, 'signal')
  return { ...f, a, b }
}

const tests = {
  async 'import je výslovný, ostatní série zůstávají místní'() {
    const f = family(), a = f.join()
    a.play('beacon', accept)
    const second = createStore({ storage: a.storage, target: null })
    second.load(2); second.save(2, beacon.reduce(beacon.initialState(), accept))
    assert.equal((await a.transfer.sync(1)).status, 'unlinked')
    assert.equal(a.sent.length, 0)
    assert.equal(f.exported(), null)
    const before = a.storage.getItem(STORY + 1)
    const done = await a.transfer.importSeries({ batch: 1, profileId: f.id })
    assert.deepEqual([done.status, done.parts, done.applied], ['synced', { beacon: 'synced', expedition: 'empty' }, []])
    assert.equal(a.storage.getItem(STORY + 1), before, 'import nemění místní svět')
    assert.equal(a.sent.length, 1)
    assert.deepEqual(Object.keys(f.exported().parts), ['beacon'])
    // Opakovaný import nic nepošle a druhá série do stejného profilu neprojde.
    assert.equal((await a.transfer.importSeries({ batch: 1, profileId: f.id })).status, 'synced')
    assert.equal(a.sent.length, 1)
    assert.equal((await a.transfer.importSeries({ batch: 2, profileId: f.id })).status, 'in-use')
    assert.equal((await a.transfer.importSeries({ batch: 1, profileId: 'jiny' })).status, 'in-use')
    assert.equal(a.link(2), null)
    await assert.rejects(a.transfer.importSeries({ batch: 0, profileId: f.id }), TypeError)
  },

  async 'import do obsazeného profilu nic nepřepíše'() {
    const f = family(), a = f.join(), b = f.join()
    a.play('beacon', accept, choose('flight')); b.play('beacon', accept, choose('raft'))
    await a.transfer.importSeries({ batch: 1, profileId: f.id })
    const r = await b.transfer.importSeries({ batch: 1, profileId: f.id })
    assert.equal(r.status, 'conflict')
    assert.deepEqual([r.conflicts.beacon.mine.route, r.conflicts.beacon.server.route], ['raft', 'flight'])
    assert.equal(b.state('beacon').route, 'raft')
    assert.equal(f.exported().parts.beacon.content.route, 'flight')
  },

  async 'druhé zařízení pokračuje a odměna se nezdvojí'() {
    const { a, b } = await twoDevices()
    a.play('beacon', choose('flight'), ...deliver('r1'))
    await a.transfer.sync(1)
    const r = await b.transfer.sync(1)
    assert.deepEqual(r.applied, ['beacon'])
    const home = b.state('beacon')
    assert.deepEqual([home.phase, home.route, home.lens, home.activeRun], ['home', 'flight', 0, null])
    // Pozdní dokončení téhož běhu druhou čočku nepřidá.
    assert.equal(beacon.reduce(home, { type: 'complete', runId: 'r1' }), home)
    assert.deepEqual((await b.transfer.sync(1)).applied, [])
    assert.equal(b.sent.length, 0)
  },

  async 'dva offline zápisy do různých částí se oba zachovají'() {
    const { a, b } = await twoDevices()
    a.online = b.online = false
    a.play('beacon', choose('flight')); b.play('expedition', load('lamp'))
    assert.equal((await a.transfer.sync(1)).status, 'offline')
    assert.equal((await b.transfer.sync(1)).status, 'offline')
    a.online = b.online = true
    assert.equal((await a.transfer.sync(1)).status, 'synced')
    assert.equal((await b.transfer.sync(1)).status, 'synced')
    assert.equal((await a.transfer.sync(1)).status, 'synced')
    for (const d of [a, b]) assert.deepEqual([d.state('beacon').route, d.state('expedition').cargo], ['flight', ['lamp']])
  },

  async 'dva offline zápisy do stejné části: konflikt, volba mého'() {
    const { a, b, exported } = await twoDevices()
    a.online = b.online = false
    a.play('beacon', choose('flight')); b.play('beacon', choose('raft'), ...deliver('r2'))
    await a.transfer.sync(1); await b.transfer.sync(1)
    a.online = b.online = true
    await a.transfer.sync(1)
    const r = await b.transfer.sync(1)
    assert.equal(r.status, 'conflict')
    assert.equal(b.state('beacon').phase, 'home')
    // Obě varianty jsou i na serveru, takže ztráta zařízení nevadí.
    let world = exported()
    assert.equal(world.parts.beacon.content.route, 'flight')
    assert.deepEqual([world.variants[0].status, world.variants[0].content.route], ['open', 'raft'])
    // Další synchronizace se jen znovu zeptá.
    const sent = b.sent.length
    assert.equal((await b.transfer.sync(1)).status, 'conflict')
    assert.equal(b.sent.length, sent)
    // Hra během čekání pokračuje dál a rozhodnutí se týká aktuálního stavu.
    b.play('expedition', load('lamp'))
    const done = await b.transfer.resolve({ batch: 1, part: 'beacon', revision: r.conflicts.beacon.revision, mine: r.conflicts.beacon.mine, keep: 'mine' })
    assert.equal(done.status, 'synced')
    world = exported()
    assert.deepEqual([world.parts.beacon.content.phase, world.parts.beacon.content.route], ['home', 'raft'])
    assert.deepEqual([world.variants[0].status, world.variants[0].content.route], ['mine', 'flight'])
    assert.deepEqual((await a.transfer.sync(1)).applied, ['beacon', 'expedition'])
    assert.equal(a.state('beacon').route, 'raft')
  },

  async 'konflikt, volba serveru uchová odloženou variantu'() {
    const { a, b, exported } = await twoDevices()
    a.play('beacon', choose('flight')); b.play('beacon', choose('raft'))
    await a.transfer.sync(1)
    const { conflicts } = await b.transfer.sync(1)
    const done = await b.transfer.resolve({ batch: 1, part: 'beacon', revision: conflicts.beacon.revision, mine: conflicts.beacon.mine, keep: 'server' })
    assert.deepEqual([done.status, done.applied], ['synced', ['beacon']])
    assert.equal(b.state('beacon').route, 'flight')
    assert.deepEqual([exported().variants[0].status, exported().variants[0].content.route], ['server', 'raft'])
    assert.throws(() => b.transfer.resolve({ batch: 1, part: 'beacon', revision: 1, keep: 'cokoli' }), TypeError)
  },

  async 'rozhodnutí o zastaralé variantě se neuplatní'() {
    const { a, b, exported } = await twoDevices()
    a.play('beacon', choose('flight')); b.play('beacon', choose('raft'))
    await a.transfer.sync(1)
    const { revision: seen, mine } = (await b.transfer.sync(1)).conflicts.beacon
    a.play('beacon', ...deliver('r3')); await a.transfer.sync(1)
    // Server zjistí novější revizi až při odeslání rozhodnutí.
    const r = await b.transfer.resolve({ batch: 1, part: 'beacon', revision: seen, mine, keep: 'mine' })
    assert.equal(r.status, 'conflict')
    assert.equal(r.conflicts.beacon.server.phase, 'home')
    assert.equal(exported().parts.beacon.content.phase, 'home')
    // Stejné staré číslo už neprojde ani na zařízení.
    const sent = b.sent.length
    assert.equal((await b.transfer.resolve({ batch: 1, part: 'beacon', revision: seen, mine, keep: 'mine' })).status, 'conflict')
    assert.equal(b.sent.length, sent)
    assert.equal(b.state('beacon').route, 'raft')
  },

  async 'postup po zobrazení konfliktu se rozhodnutím nepřepíše'() {
    for (const keep of ['mine', 'server']) {
      const { a, b, exported } = await twoDevices()
      a.play('beacon', choose('flight')); b.play('beacon', choose('raft'))
      await a.transfer.sync(1)
      const shown = (await b.transfer.sync(1)).conflicts.beacon
      b.play('beacon', ...deliver('won')) // rodič má stále otevřený starý dotaz
      const before = b.storage.getItem(STORY + 1), sent = b.sent.length
      for (const mine of [shown.mine, undefined]) { // chybějící varianta se bere jako neviděná
        const r = await b.transfer.resolve({ batch: 1, part: 'beacon', revision: shown.revision, mine, keep })
        assert.deepEqual([r.status, r.applied], ['conflict', []])
        assert.deepEqual([r.conflicts.beacon.mine.phase, r.conflicts.beacon.server.route], ['home', 'flight'])
        assert.equal(b.storage.getItem(STORY + 1), before)
      }
      assert.equal(b.sent.length, sent, 'neplatné rozhodnutí neodejde')
      assert.equal(exported().parts.beacon.content.route, 'flight')
      // Rozhodnutí o aktualizovaném dotazu projde a odložená varianta obsahuje dokončený domov.
      const now = (await b.transfer.sync(1)).conflicts.beacon
      const done = await b.transfer.resolve({ batch: 1, part: 'beacon', revision: now.revision, mine: now.mine, keep })
      assert.equal(done.status, 'synced')
      const { parts, variants } = exported()
      const [kept, other] = keep === 'mine' ? [parts.beacon.content, variants[0].content] : [variants[0].content, parts.beacon.content]
      assert.deepEqual([kept.phase, kept.route, other.route], ['home', 'raft', 'flight'])
      assert.equal(b.state('beacon').phase, keep === 'mine' ? 'home' : 'route')
    }
  },

  async 'rozhodnutí se ztracenou odpovědí se uplatní jednou'() {
    for (const keep of ['mine', 'server']) {
      const { a, b, exported } = await twoDevices()
      a.play('beacon', choose('flight')); b.play('beacon', choose('raft'))
      await a.transfer.sync(1)
      const { conflicts } = await b.transfer.sync(1)
      b.loseResponse = true
      assert.equal((await b.transfer.resolve({ batch: 1, part: 'beacon', revision: conflicts.beacon.revision, mine: conflicts.beacon.mine, keep })).status, 'offline')
      assert.equal(b.state('beacon').route, 'raft')
      if (keep === 'server') b.play('beacon', ...deliver('r4')) // hra mezitím pokračuje
      b.online = true
      const r = await b.transfer.sync(1)
      const [first, again] = b.sent.filter(op => op.type === 'resolve')
      assert.deepEqual(first, again)
      if (keep === 'mine') {
        assert.equal(r.status, 'synced')
        assert.deepEqual([exported().parts.beacon.revision, exported().parts.beacon.content.route], [3, 'raft'])
      } else {
        // Nový postup vzniklý po rozhodnutí se tiše nezahodí.
        assert.equal(r.status, 'conflict')
        assert.equal(b.state('beacon').phase, 'home')
      }
    }
  },

  async 'opakovaný přenos po ztracené odpovědi'() {
    const { srv, a, b, exported } = await twoDevices()
    a.play('beacon', choose('flight'))
    a.loseResponse = true
    assert.equal((await a.transfer.sync(1)).status, 'offline')
    assert.equal(exported().parts.beacon.revision, 2)
    // Mezitím hraje dál a druhé zařízení nic nezmění.
    a.play('beacon', ...deliver('r5'))
    a.online = true
    assert.equal((await a.transfer.sync(1)).status, 'synced')
    const ops = a.sent.slice(-3)
    assert.deepEqual(ops[0], ops[1], 'stejné ID i obsah')
    assert.notEqual(ops[2].opId, ops[1].opId)
    assert.deepEqual([exported().parts.beacon.revision, exported().parts.beacon.content.phase], [3, 'home'])
    assert.deepEqual(exported().variants, [])
    // Server vrací původní odpověď i po novějším zápisu; stejné ID s jiným obsahem odmítne.
    assert.equal(srv.submitWorldOp(a.token, ops[0]).revision, 2)
    assert.equal(exported().parts.beacon.revision, 3)
    assert.equal(srv.submitWorldOp(a.token, { ...ops[0], baseRevision: 9 }).status, 422)
    await b.transfer.sync(1)
    assert.equal(b.state('beacon').phase, 'home')
  },

  async 'opakování po cizím zápisu nic nevrátí zpět'() {
    const { a, b, exported } = await twoDevices()
    a.play('beacon', choose('flight'))
    a.loseResponse = true
    await a.transfer.sync(1)
    await b.transfer.sync(1); b.play('beacon', ...deliver('r6')); await b.transfer.sync(1)
    a.online = true
    assert.deepEqual((await a.transfer.sync(1)).applied, ['beacon'])
    assert.equal(a.state('beacon').phase, 'home')
    assert.equal(exported().parts.beacon.revision, 3)
  },

  async 'souběžné volání v jedné kartě pošle změnu jednou'() {
    const { a } = await twoDevices()
    a.play('beacon', choose('flight'))
    const sent = a.sent.length
    await Promise.all([a.transfer.sync(1), a.transfer.sync(1), a.transfer.sync(1)])
    assert.equal(a.sent.length, sent + 1)
  },

  async 'stará fronta po smazání profilu'() {
    const { srv, parent, profile, pair, id, a, b } = await twoDevices()
    const sibling = profile('Vlaštovka')
    a.play('beacon', choose('flight'))
    a.loseResponse = true
    await a.transfer.sync(1) // operace zůstala ve frontě
    const old = a.link().parts.beacon.outbox
    assert.ok(old)
    b.online = false; b.play('beacon', choose('raft'))
    assert.ok(srv.deleteProfile(parent.token, id).ok)
    a.online = b.online = true
    const sent = a.sent.length
    for (const d of [a, b]) {
      const before = d.storage.getItem(STORY + 1)
      assert.equal((await d.transfer.sync(1)).status, 'detached')
      assert.equal(d.storage.getItem(STORY + 1), before, 'místní svět zůstává')
      assert.deepEqual([d.link().state, d.link().parts], ['detached', {}])
    }
    assert.equal(a.sent.length, sent)
    assert.equal(srv.exportProfile(parent.token, id).status, 404)
    // Totéž zařízení spárované se sourozencem nic nepošle samo.
    a.token = pair(sibling).token
    assert.equal((await a.transfer.sync(1)).status, 'detached')
    assert.equal(srv.exportProfile(parent.token, sibling).world, null)
    // Server odmítne starou operaci i mimo adaptér: stará relace, nová relace, chybějící profil.
    assert.equal(srv.submitWorldOp(b.token, old).status, 401)
    assert.equal(srv.submitWorldOp(a.token, old).status, 403)
    assert.equal(srv.submitWorldOp(a.token, { ...old, profileId: undefined }).status, 403)
    // Nový výslovný import funguje.
    assert.equal((await a.transfer.importSeries({ batch: 1, profileId: sibling })).status, 'synced')
    assert.equal(srv.exportProfile(parent.token, sibling).world.parts.beacon.content.route, 'flight')
  },

  async 'nové spárování dřív než první připojení neodešle starou frontu'() {
    const { srv, parent, profile, pair, id, a } = await twoDevices()
    a.play('beacon', choose('flight')); a.loseResponse = true
    await a.transfer.sync(1)
    srv.deleteProfile(parent.token, id)
    const sibling = profile('Vlaštovka')
    a.token = pair(sibling).token; a.online = true
    const sent = a.sent.length
    assert.equal((await a.transfer.sync(1)).status, 'detached')
    assert.equal(a.sent.length, sent)
    assert.equal(srv.exportProfile(parent.token, sibling).world, null)
  },

  async 'odvolané zařízení skončí, druhé hraje dál'() {
    const { srv, parent, a, b, exported } = await twoDevices()
    srv.revokeDevice(parent.token, a.deviceId)
    a.play('beacon', choose('flight')); b.play('beacon', choose('raft'))
    assert.equal((await a.transfer.sync(1)).status, 'detached')
    assert.equal((await b.transfer.sync(1)).status, 'synced')
    assert.equal(exported().parts.beacon.content.route, 'raft')
    assert.equal(a.state('beacon').route, 'flight')
  },

  async 'místní výmaz zruší frontu i během přenosu a server nesmaže'() {
    const { a, exported } = await twoDevices()
    const wipe = () => { for (const p of [STORY, EXPEDITION, LINK]) a.storage.removeItem(p + 1) }
    a.play('beacon', choose('flight'))
    a.during = { kind: 'op', run: wipe }
    assert.equal((await a.transfer.sync(1)).status, 'unlinked')
    assert.deepEqual([a.storage.getItem(STORY + 1), a.storage.getItem(LINK + 1)], [null, null])
    assert.equal(exported().parts.beacon.content.route, 'flight')
    // Totéž při stahování: odpověď po výmazu nic neobnoví.
    const { a: c, b } = await twoDevices()
    b.play('beacon', choose('raft')); await b.transfer.sync(1)
    c.during = { kind: 'world', run: () => { for (const p of [STORY, LINK]) c.storage.removeItem(p + 1) } }
    assert.equal((await c.transfer.sync(1)).status, 'unlinked')
    assert.equal(c.storage.getItem(STORY + 1), null)
    // Úplný výmaz z rodičovské záložky maže vazby všech sérií.
    globalThis.localStorage = b.storage
    assert.deepEqual(clearLinks(), { cleared: true })
    assert.equal(b.link(), null)
    b.storage.setItem(LINK + 1, 'x'); b.storage.blocked = true
    assert.deepEqual(clearLinks(), { cleared: false })
    delete globalThis.localStorage
  },

  async 'rozehraná aktivita se nepřepíše ani nepřenese'() {
    const { a, b } = await twoDevices()
    a.play('beacon', choose('flight')); await a.transfer.sync(1); await b.transfer.sync(1)
    b.play('beacon', { type: 'startRun', runId: 'bezi' })
    a.play('beacon', { type: 'switchRoute' }); await a.transfer.sync(1)
    const r = await b.transfer.sync(1)
    assert.deepEqual([r.status, r.parts.beacon], ['pending', 'busy'])
    assert.equal(b.state('beacon').activeRun, 'bezi')
    assert.equal(b.sent.length, 0, 'začátek běhu není změna světa')
    b.play('beacon', { type: 'cancel', runId: 'bezi' })
    assert.equal((await b.transfer.sync(1)).status, 'synced')
    assert.equal(b.state('beacon').phase, 'signal')
  },

  async 'otevřená hra pozná stažený svět jako konflikt'() {
    const { a, b } = await twoDevices()
    const open = createStore({ storage: b.storage, target: null }) // karta se zobrazeným domovem
    const shown = open.load(1).state
    a.play('beacon', choose('flight')); await a.transfer.sync(1); await b.transfer.sync(1)
    assert.equal(open.save(1, beacon.reduce(shown, choose('raft'))).status, 'conflict')
    assert.equal(b.state('beacon').route, 'flight')
  },

  async 'Tikova půjčka a jediný hotový nákres se přenesou mezi zařízeními'() {
    const { a, b } = await twoDevices()
    a.play('expedition', load('lamp'), { type: 'delegate', item: 'lamp' })
    await a.transfer.sync(1); await b.transfer.sync(1)
    assert.deepEqual(b.state('expedition').cargo, [])
    assert.deepEqual(b.state('expedition').tik, { job: 'lamp', drawings: [] })
    b.play('expedition', { type: 'endDay' })
    await b.transfer.sync(1); await a.transfer.sync(1)
    assert.deepEqual(a.state('expedition').tik, { job: null, drawings: ['lamp'] })
    assert.deepEqual((await a.transfer.sync(1)).applied, [])
  },

  async 'expedice na trase pokračuje od stejného úseku'() {
    const { a, b } = await twoDevices()
    a.play('expedition', load('sail'), load('kit'), { type: 'depart', route: 'detour', runId: 'e1' },
      { type: 'nextLeg', runId: 'e1', nextRunId: 'e2' })
    await a.transfer.sync(1); await b.transfer.sync(1)
    const s = b.state('expedition')
    assert.deepEqual([s.phase, s.route, s.leg, s.activeRun, s.cargo], ['sailing', 'detour', 1, null, ['sail', 'kit']])
    assert.equal(expedition.reduce(s, { type: 'startRun', runId: 'e3' }).activeRun, 'e3')
  },

  async 'návrat do výchozího stavu je změna, chybějící záznam ne'() {
    const { a, b } = await twoDevices()
    a.play('expedition', load('lamp')); await a.transfer.sync(1); await b.transfer.sync(1)
    a.play('expedition', { type: 'unloadItem', item: 'lamp' }); await a.transfer.sync(1); await b.transfer.sync(1)
    assert.deepEqual(b.state('expedition').cargo, [])
    b.storage.removeItem(STORY + 1)
    assert.deepEqual((await b.transfer.sync(1)).applied, ['beacon'])
    assert.equal(b.state('beacon').phase, 'signal')
  },

  async 'blokované, plné a poškozené úložiště'() {
    const { a, b, exported } = await twoDevices()
    b.play('beacon', choose('raft')); await b.transfer.sync(1)
    a.storage.full = true
    const before = a.storage.getItem(STORY + 1), sent = a.sent.length
    assert.equal((await a.transfer.sync(1)).status, 'blocked')
    assert.equal(a.storage.getItem(STORY + 1), before)
    a.storage.full = false; a.storage.blocked = true
    assert.equal((await a.transfer.sync(1)).status, 'blocked')
    a.storage.blocked = false
    for (const raw of ['{poškozeno', JSON.stringify({ version: 2, revision: 1 })]) {
      a.storage.setItem(STORY + 1, raw)
      const r = await a.transfer.sync(1)
      assert.deepEqual([r.status, r.parts.beacon], ['pending', 'blocked'])
      assert.equal(a.storage.getItem(STORY + 1), raw)
    }
    a.storage.setItem(LINK + 1, JSON.stringify({ version: 2 }))
    assert.equal((await a.transfer.sync(1)).status, 'blocked')
    assert.equal((await a.transfer.importSeries({ batch: 1, profileId: 'p' })).status, 'blocked')
    assert.equal(a.sent.length, sent)
    assert.equal(exported().parts.beacon.content.route, 'raft')
    // Bez možnosti uložit frontu se nic neodešle.
    const c = family(), d = c.join()
    d.play('beacon', accept); d.storage.full = true
    assert.equal((await d.transfer.importSeries({ batch: 1, profileId: c.id })).status, 'blocked')
    assert.equal(d.sent.length, 0)
  },

  async 'novější obsah ze serveru zůstane nedotčený'() {
    const f = family(), a = f.join()
    a.play('beacon', accept)
    const op = []
    const transfer = createTransfer({ storage: a.storage, api: {
      getWorld: async () => ({ status: 200, profileId: f.id, formatVersion: 1,
        parts: { beacon: { revision: 4, content: { version: 2, quest: 'beacon' } } } }),
      submitWorldOp: async o => { op.push(o) },
    } })
    const r = await transfer.importSeries({ batch: 1, profileId: f.id })
    assert.deepEqual([r.status, r.parts.beacon, op.length], ['pending', 'newer', 0])
    assert.equal(a.state('beacon').phase, 'signal')
    // Databáze může vrátit klíče v jiném pořadí; cizí pole a neúplný obsah neprojdou.
    const { revision, activeRun, lastApplied, ...content } = beacon.initialState()
    const shuffled = Object.fromEntries(Object.entries(content).reverse())
    assert.equal(JSON.stringify(parseContent('beacon', shuffled)), JSON.stringify(content))
    assert.equal(parseContent('beacon', { ...content, prezdivka: 'x' }), null)
    assert.equal(parseContent('beacon', { ...content, lens: 1 }), null)
    assert.equal(parseContent('beacon', null), null)
  },

  async 'API odděluje profily a export neobsahuje technické údaje'() {
    const { srv, parent, profile, pair, id, a, exported } = await twoDevices()
    const sibling = pair(profile('Vlaštovka'))
    assert.deepEqual(srv.getWorld(sibling.token).parts, {})
    const op = a.sent[0]
    assert.equal(srv.submitWorldOp(sibling.token, op).status, 403)
    assert.equal(srv.getWorld(parent.token).status, 401)
    assert.equal(srv.exportProfile(srv.createFamily().token, id).status, 404)
    assert.equal(srv.submitWorldOp(a.token, { ...op, opId: 'x', part: 'constructor' }).status, 422)
    const text = JSON.stringify(exported())
    for (const secret of [a.token, a.deviceId, op.opId]) assert.ok(!text.includes(secret))
    assert.ok(!JSON.stringify(a.link()).includes(a.token), 'relace se do vazby neukládá')
  },
}

for (const [name, run] of Object.entries(tests)) {
  try { await run() } catch (error) { console.error(`✗ ${name}`); throw error }
}
console.log(`check-world-transfer: ${Object.keys(tests).length} scénářů prošlo.`)
