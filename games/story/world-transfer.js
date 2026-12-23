// Přenos světa mezi zařízeními (issue #15). Adaptér nad místním stavem, bez DOM.
// Smlouvu a pravidla popisuje docs/DATA_MODEL.md, část Synchronizace světa.
import { createStore, validBatch } from './store.js'
import { createExpeditionStore } from './expedition-store.js'
import { createLinks } from './world-link.js'
import { FORMAT, PARTS, toContent, toState, parseContent, isInitial, same } from './world-parts.js'

const stores = { beacon: createStore, expedition: createExpeditionStore }
const randomId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-')

// Ukončí průběh sync/resolve s daným stavem; nejde o chybu programu.
class Stop extends Error {
  constructor(status) { super(status); this.status = status }
}

/**
 * api: { getWorld(), submitWorldOp(op) } vrací Promise s { status, ... }; výpadek sítě vyhodí chybu.
 * Relaci zařízení i časový limit požadavku drží api. Adaptér relaci nezná a neukládá.
 *
 * importSeries({ batch, profileId })  výslovně přiřadí sérii k profilu a poprvé ji přenese
 * sync(batch)                         dokončí frontu, pošle místní změny a stáhne cizí
 * resolve({ batch, part, revision, mine, keep })  rozhodnutí 'mine' | 'server' o zobrazeném konfliktu;
 *                                     revision a mine jsou hodnoty z conflicts, které rodič viděl
 * unlink(batch)                       zruší vazbu, místní svět nechá beze změny
 *
 * Výsledek: { status, parts, applied, conflicts }
 *   status: synced | conflict | pending | offline | detached | unlinked | blocked | in-use
 *   parts: část -> synced | empty | conflict | busy | rejected | blocked | newer
 *   applied: části přepsané ze serveru; otevřené zobrazení je musí znovu načíst (reload)
 *   conflicts: část -> { revision, mine, server }
 */
export function createTransfer({ api, storage, newId = randomId }) {
  const links = createLinks({ storage })
  const running = new Map() // batch -> poslední úloha; v jedné kartě běží vždy jen jedna

  // --- Místní svět. Každé čtení má vlastní store, takže se chová jako další karta:
  // otevřená hra pozná cizí zápis jako konflikt revizí a nic nepřepíše.
  function local(batch, part) {
    const store = stores[part]({ storage, target: null })
    const { state, status } = store.load(batch)
    return { store, state, content: toContent(part, state), missing: status === 'new',
      ok: status === 'new' || status === 'stored' }
  }

  // --- Vazba. Po každém čekání na síť se čte znovu; mohla ji mezitím smazat jiná karta.
  function linkOf(batch, id) {
    const link = links.read(batch)
    if (!link || (id && link.id !== id)) throw new Stop('unlinked')
    if (link.state !== 'active') throw new Stop('detached')
    return link
  }
  const slot = (link, part) => link.parts[part] ?? { base: null, outbox: null, conflict: null }
  function update(batch, id, part, patch) {
    const link = linkOf(batch, id)
    link.parts[part] = { ...slot(link, part), ...patch }
    links.write(batch, link)
  }

  // Odvolané zařízení nebo smazaný profil: zahodí frontu i kopii serveru, místní svět zůstane.
  function detach(batch, id) {
    const { profileId } = linkOf(batch, id)
    try { links.write(batch, { id, profileId, state: 'detached', parts: {} }) } catch { links.remove(batch) }
    throw new Stop('detached')
  }

  async function call(batch, id, request) {
    let res
    try { res = await request() } catch { throw new Stop('offline') }
    if ([401, 403, 410].includes(res?.status)) detach(batch, id)
    if (![200, 409, 422].includes(res?.status)) throw new Stop('offline')
    return res
  }

  async function world(batch, id) {
    const res = await call(batch, id, () => api.getWorld())
    if (res.status !== 200) throw new Stop('offline')
    // Zařízení je nově spárované s jiným profilem: stará fronta mu nepatří.
    if (res.profileId !== linkOf(batch, id).profileId) detach(batch, id)
    return res
  }

  // Přepíše místní část obsahem serveru.
  function apply(run, part, content, revision) {
    const { store, state } = local(run.batch, part)
    if (!store.save(run.batch, toState(part, content, state.revision + 1)).saved) throw new Stop('blocked')
    run.applied.push(part)
    update(run.batch, run.id, part, { base: { revision, content } })
  }

  // Operace je uložená dřív, než odejde. Po ztracené odpovědi se pošle znovu se stejným ID.
  async function send(run, part, op) {
    const { batch, id } = run
    update(batch, id, part, { outbox: op })
    const res = await call(batch, id, () => api.submitWorldOp(op))
    if (slot(linkOf(batch, id), part).outbox?.opId !== op.opId) return 'busy' // vyřídila jiná karta
    if (res.status === 422) {
      update(batch, id, part, { outbox: null })
      return 'rejected'
    }
    if (res.status === 409) {
      const content = parseContent(part, res.content)
      if (!content) return 'newer'
      update(batch, id, part, { outbox: null, conflict: { id: res.conflictId, revision: res.revision, content } })
      return 'conflict'
    }
    if (op.type === 'resolve' && op.keep === 'server') {
      const content = parseContent(part, res.content)
      if (!content) return 'newer'
      const now = local(batch, part)
      if (!now.ok) return 'blocked'
      // Hra od rozhodnutí pokračovala: nepřepisovat, příští přenos ohlásí nový konflikt.
      if (same(now.content, op.content)) apply(run, part, content, res.revision)
      update(batch, id, part, { outbox: null, conflict: null })
    } else {
      update(batch, id, part, { outbox: null, conflict: null, base: { revision: res.revision, content: op.content } })
    }
    return 'synced'
  }

  const operation = (run, part, fields) => ({ opId: newId(), profileId: linkOf(run.batch, run.id).profileId, part, ...fields })

  async function reconcile(run, part, remote) {
    const { batch, id } = run
    const { base, conflict } = slot(linkOf(batch, id), part)
    if (remote) {
      remote = { revision: remote.revision, content: parseContent(part, remote.content) }
      if (!remote.content) return 'newer'
    }
    if (conflict) {
      if (remote && remote.revision > conflict.revision) update(batch, id, part, { conflict: { ...conflict, ...remote } })
      return 'conflict'
    }
    const mine = local(batch, part)
    if (!mine.ok) return 'blocked'
    if (remote && !mine.missing && same(mine.content, remote.content)) {
      if (base?.revision !== remote.revision) update(batch, id, part, { base: remote })
      return 'synced'
    }
    const empty = mine.missing || (!base && isInitial(part, mine.content))
    if (empty && !remote) return 'empty'
    if (empty || (base && remote?.revision > base.revision && same(mine.content, base.content))) {
      if (mine.state.activeRun !== null) return 'busy' // nepřerušovat rozehranou aktivitu
      apply(run, part, remote.content, remote.revision)
      return 'synced'
    }
    return send(run, part, operation(run, part, { type: 'write', baseRevision: base?.revision ?? 0, content: mine.content }))
  }

  async function exchange(run) {
    let remote = await world(run.batch, run.id)
    const waiting = Object.keys(PARTS).filter(part => slot(linkOf(run.batch, run.id), part).outbox)
    for (const part of waiting) await send(run, part, slot(linkOf(run.batch, run.id), part).outbox)
    if (waiting.length) remote = await world(run.batch, run.id)
    for (const part of Object.keys(PARTS))
      run.parts[part] = remote.formatVersion === FORMAT ? await reconcile(run, part, remote.parts[part] ?? null) : 'newer'
  }

  function conflictsOf(batch) {
    const found = {}
    const link = links.read(batch)
    for (const part of Object.keys(PARTS)) {
      const { conflict } = link ? slot(link, part) : {}
      if (conflict) found[part] = { revision: conflict.revision, mine: local(batch, part).content, server: conflict.content }
    }
    return found
  }

  async function perform(batch, work) {
    const run = { batch, id: null, parts: {}, applied: [] }
    let status = null
    try {
      run.id = linkOf(batch).id
      await work(run)
    } catch (error) {
      // Chyba mimo Stop pochází z úložiště: blokované, plné, poškozený nebo novější záznam vazby.
      status = error instanceof Stop ? error.status : 'blocked'
    }
    let conflicts = {}
    try { conflicts = conflictsOf(batch) } catch {}
    const values = Object.values(run.parts)
    status ??= Object.keys(conflicts).length ? 'conflict'
      : values.every(value => value === 'synced' || value === 'empty') ? 'synced' : 'pending'
    return { status, parts: run.parts, applied: run.applied, conflicts }
  }

  function enqueue(batch, work) {
    const job = (running.get(batch) ?? Promise.resolve()).then(() => perform(batch, work))
    running.set(batch, job)
    return job
  }

  const sync = batch => enqueue(batch, exchange)

  async function importSeries({ batch, profileId }) {
    if (!validBatch(batch)) throw new TypeError('batch musí být kladné celé číslo')
    if (typeof profileId !== 'string' || !profileId) throw new TypeError('chybí profileId')
    const refused = status => ({ status, parts: {}, applied: [], conflicts: {} })
    try {
      const link = links.read(batch)
      if (link?.state === 'active' && link.profileId !== profileId) return refused('in-use')
      // Jeden profil má na zařízení jednu sérii, jinak by se dvě série přepisovaly přes server.
      for (const other of links.batches()) {
        if (other === batch) continue
        const taken = links.read(other)
        if (taken?.state === 'active' && taken.profileId === profileId) return refused('in-use')
      }
      if (link?.state !== 'active') links.write(batch, { id: newId(), profileId, state: 'active', parts: {} })
    } catch {
      return refused('blocked')
    }
    return sync(batch)
  }

  const resolve = ({ batch, part, revision, mine: seen, keep }) => {
    if (!Object.hasOwn(PARTS, part) || !['mine', 'server'].includes(keep)) throw new TypeError('neznámá část nebo volba')
    return enqueue(batch, async run => {
      const { conflict, outbox } = slot(linkOf(batch, run.id), part)
      // Rozhodnutí platí jen pro obě varianty, které rodič viděl, a odejde jen jednou.
      // Jinak exchange vrátí aktualizovaný konflikt a místní postup zůstane.
      if (conflict && !outbox && conflict.revision === revision) {
        const mine = local(batch, part)
        if (!mine.ok) throw new Stop('blocked')
        if (same(mine.content, parseContent(part, seen)))
          await send(run, part, operation(run, part, { type: 'resolve', conflictId: conflict.id,
            baseRevision: revision, keep, content: mine.content }))
      }
      await exchange(run)
    })
  }

  return { importSeries, sync, resolve, unlink: batch => links.remove(batch) }
}
