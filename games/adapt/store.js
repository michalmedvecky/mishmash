// Mission results used to pick difficulty (issue #17), key mishmash.adapt.v1. Pilot metrics stay untouched.
// Without storage, or over a damaged or newer record, results stay in memory and nothing is overwritten.

export const KEY = 'mishmash.adapt.v1'
const LIMIT = 500

export function createAdaptStore({ storage } = {}) {
  const getStorage = () => storage !== undefined ? storage : (globalThis.localStorage ?? null)
  let unsaved = [] // records that could not be written

  // {records, writable}
  function read() {
    try {
      const raw = getStorage().getItem(KEY)
      if (raw === null) return { records: [], writable: true }
      const data = JSON.parse(raw)
      if (data?.version === 1 && Array.isArray(data.records)) return { records: data.records, writable: true }
    } catch {}
    return { records: [], writable: false }
  }

  return {
    records: () => [...read().records, ...unsaved],
    add(record) {
      const { records, writable } = read()
      const next = [...records, ...unsaved, record].slice(-LIMIT)
      if (writable) {
        try {
          getStorage().setItem(KEY, JSON.stringify({ version: 1, records: next }))
          unsaved = []
          return true
        } catch {}
      }
      unsaved = [...unsaved, record].slice(-LIMIT)
      return false
    },
    clear() {
      unsaved = []
      try {
        getStorage()?.removeItem(KEY)
        return true
      } catch {
        return false
      }
    },
  }
}

export const adaptStore = createAdaptStore()
