// Přenosný obsah světa (issue #15). Společný pro adaptér zařízení a testovací API.
// Svět má dvě nezávislé části; každá má na serveru vlastní revizi.
import { initialState as beaconInitial } from './state.js'
import { isValidState as beaconValid } from './store.js'
import { initialState as expeditionInitial } from './expedition-state.js'
import { isValidState as expeditionValid } from './expedition-store.js'

export const FORMAT = 1
export const PARTS = {
  beacon: { initial: beaconInitial, valid: beaconValid },
  expedition: { initial: expeditionInitial, valid: expeditionValid },
}

// Místní revize a ID běhů patří zařízení. Rozehraná aktivita se nepřenáší, trasa a úsek ano.
export function toContent(part, state) {
  const { revision, activeRun, lastApplied, ...initial } = PARTS[part].initial()
  return Object.fromEntries(Object.keys(initial).map(key => [key, state[key]]))
}

export const toState = (part, content, revision) => ({ ...PARTS[part].initial(), ...content, revision })

// Přijme jen úplný obsah známé verze bez dalších polí a vrátí ho v jednotném pořadí klíčů, jinak null.
// Databáze může pořadí klíčů změnit, porovnání obsahu na něm proto nesmí záviset.
export function parseContent(part, content) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return null
  // Starší expedice verze 1 ještě neměly dílnu. Nové záznamy mají přesně dvě pole dílny.
  if (part === 'expedition') {
    const tik = Object.hasOwn(content, 'tik') ? content.tik : expeditionInitial().tik
    if (!tik || !Object.hasOwn(tik, 'job') || !Object.hasOwn(tik, 'drawings') ||
        Object.keys(tik).length !== 2) return null
    content = { ...content, tik: { job: tik.job, drawings: tik.drawings } }
  }
  const known = toContent(part, content)
  if (Object.keys(content).length !== Object.keys(known).length) return null
  return PARTS[part].valid(toState(part, known, 0)) ? known : null
}

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const isInitial = (part, content) => same(content, toContent(part, PARTS[part].initial()))
