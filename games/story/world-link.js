// Vazba místní série na profil a neodeslaná fronta (issue #15). Klíč mishmash.link.v1.<batch>.
// Neobsahuje přístupové údaje. Bez vazby se nic neposílá.
import { validBatch } from './store.js'

export const PREFIX = 'mishmash.link.v1.'
const VERSION = 1

export function createLinks({ storage } = {}) {
  const getStorage = () => storage !== undefined ? storage : (globalThis.localStorage ?? null)

  function keys() {
    const st = getStorage()
    if (!st) return []
    return Array.from({ length: st.length }, (_, i) => st.key(i)).filter(key => key?.startsWith(PREFIX))
  }

  // null = bez vazby. Poškozený či novější záznam se nepřepisuje a vyhodí chybu, stejně jako blokované úložiště.
  function read(batch) {
    if (!validBatch(batch)) throw new TypeError('batch musí být kladné celé číslo')
    const raw = getStorage().getItem(PREFIX + batch)
    if (raw === null) return null
    const link = JSON.parse(raw)
    if (link?.version !== VERSION || typeof link.id !== 'string' || typeof link.profileId !== 'string' ||
        !['active', 'detached'].includes(link.state) || !link.parts) throw new Error('neznámá vazba')
    return link
  }

  function write(batch, link) {
    getStorage().setItem(PREFIX + batch, JSON.stringify({ version: VERSION, ...link }))
  }

  const remove = batch => getStorage().removeItem(PREFIX + batch)
  const batches = () => keys().map(key => Number(key.slice(PREFIX.length))).filter(validBatch)

  function clearAll() {
    try {
      for (const key of keys()) getStorage().removeItem(key)
      return { cleared: true }
    } catch { return { cleared: false } }
  }

  return { read, write, remove, batches, clearAll }
}

export const clearAll = () => createLinks().clearAll()
