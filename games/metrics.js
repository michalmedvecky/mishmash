import { levelsFor, solutionKey } from './progress.js'
const key = 'mishmash.play.v1'
let data = { batch: 1, events: [] }
export let persistent = true
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (Array.isArray(saved?.events) && Number.isSafeInteger(saved.batch)) data = saved
} catch {
  persistent = false
}
// Start a clean series for the harder tasks without deleting earlier attempts.
if (data.events.some((e) => e.batch === data.batch && !e.edition)) newBatch()
// Respect deletion and new series started in a different tab.
window.addEventListener('storage', (e) => {
  if (e.key !== key && e.key !== null) return
  if (e.newValue === null) data = { batch: 1, events: [] }
  else {
    try {
      const next = JSON.parse(e.newValue)
      if (Array.isArray(next.events) && Number.isSafeInteger(next.batch)) data = next
    } catch {}
  }
})
export const historyData = () => data
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    persistent = true
  } catch {
    persistent = false
  }
}
export function record(event) {
  data.events.push({ batch: data.batch, ...event })
  save()
}
export function newBatch() {
  data.batch++
  save()
}
export function erase() {
  data = { batch: 1, events: [] }
  try {
    localStorage.removeItem(key)
    persistent = true
  } catch {
    persistent = false
  }
}
export function difference(a, b) {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k])
}
export function summary(events, id) {
  const tries = events.filter((e) => e.type === 'attempt')
  const tips = tries.filter((e) => typeof e.tip === 'boolean')
  const pairs = tries.filter((e) => e.changed != null)
  const wins = tries.filter((e) => e.success)
  const followed = tries.filter((e) => e.afterWin)
  return [
    events.filter((e) => e.type === 'open').length,
    tries.length,
    wins.length,
    new Set(wins.map((e) => e.level)).size + (events.some((e) => !e.edition) ? (events.some((e) => e.edition) ? ' (různé verze)' : '/3') : '/' + levelsFor(id).length),
    pairs.length ? pairs.filter((e) => e.changed.length === 1).length + '/' + pairs.length : '–',
    wins.length ? followed.length + '/' + wins.length : '–',
    followed.filter((e) => e.changed?.length > 0).length,
    tips.length ? tips.filter((e) => e.tip === e.success).length + '/' + tips.length : '–',
  ]
}

// Compare like tasks within one series, even when the player left and came back.
export function taskRows(events) {
  const tasks = new Map()
  for (const e of events) {
    if (e.type !== 'attempt') continue
    const key = [e.batch, e.game, e.level].join('/')
    if (!tasks.has(key))
      tasks.set(key, {
        batch: e.batch,
        game: e.game,
        level: e.level,
        tries: 0,
        first: null,
        solutions: new Set(),
      })
    const task = tasks.get(key)
    task.tries++
    if (e.success) {
      task.first ??= task.tries
      task.solutions.add(solutionKey(e))
    }
  }
  return [...tasks.values()].reverse()
}
