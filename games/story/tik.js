// Tikova dílna u mola (issue #19). Pravidla jsou v expedition-state.js, tady je jen vzhled
// a konec herního dne po vyřešené úloze mimo expedici.
import { reduce } from './expedition-state.js'
import * as expeditionStore from './expedition-store.js'
import { validBatch } from './store.js'

/** Vrátí věc a výsledek zápisu. Bez nové práce vrací null. */
export function endTikDay(batch, store = expeditionStore) {
  if (!validBatch(batch)) return null
  const { state } = store.load(batch)
  const after = reduce(state, { type: 'endDay' })
  if (after === state) return null
  return { item: state.tik.job, ...store.save(batch, after) }
}

const star = 'M32 21l3.4 7 7.6 1-5.6 5.3 1.4 7.7-6.8-3.7-6.8 3.7 1.4-7.7-5.6-5.3 7.6-1z'
const shapes = {
  lamp: `<path class="metal" d="M22 18h20l4 6H18zM18 46h28v10H36v-6h-8v6H18z"/><path class="glow" d="M21 24h22v22H21z"/>
    <path d="M24 18a8 8 0 0 1 16 0"/><path class="key" d="M28 56v-6h8v6"/>`,
  cell: `<path class="metal" d="M20 18h24v38H20z"/><path class="glow" d="M20 30h24v14H20z"/><path d="m33 32-5 6h7l-4 5"/>
    <path class="key" d="M28 18v-6h8v6"/>`,
  sail: `<path class="metal" d="M30 4h4v56h-4z"/><path class="cloth" d="M12 10h40q-6 20 0 42H12q6-22 0-42z"/><path class="key hole" d="${star}"/>`,
  kit: `<path class="cloth" d="M10 14h44v40H10z"/><path d="M10 22h44M16 14v8m8-8v8m16-8v8m8-8v8" stroke-dasharray="3 3"/><path class="key" d="${star}"/>`,
}
export const itemArt = id => `<svg class="tik-art" viewBox="0 0 64 64" aria-hidden="true">${shapes[id] ?? ''}</svg>`

const robot = `<svg class="tik-robot" viewBox="0 0 120 130" aria-hidden="true">
  <path class="wire" d="M60 26V12"/><circle class="bulb" cx="60" cy="10" r="6"/>
  <rect class="shell" x="26" y="26" width="68" height="46" rx="12"/><rect class="face" x="34" y="35" width="52" height="26" rx="8"/>
  <circle class="eye" cx="48" cy="48" r="5"/><circle class="eye" cx="72" cy="48" r="5"/>
  <rect class="shell" x="36" y="76" width="48" height="42" rx="8"/><path class="wire" d="M48 90h24m-24 9h16"/>
  <path class="arm" d="M36 84Q14 90 20 110"/>
  <g class="pencil"><path class="arm" d="M84 84q24 2 20 22"/><path class="lead" d="m100 104 8 3-9 20-4-2z"/></g></svg>`

export function tikPanel({ tik, cargo, items, text, open }) {
  const ids = Object.keys(items)
  const { job, drawings } = tik
  const say = job ? 'working' : !drawings.length ? 'idle' : drawings.length < ids.length ? 'done' : 'all'
  const name = id => items[id].name.cs
  return `<div class="tik ${job ? 'working' : ''}" role="group" aria-label="${text.title.cs}">
    <h3>${text.title.cs}</h3>
    <div class="tik-line">${ids.map(id => drawings.includes(id)
      ? `<button type="button" class="tik-paper" data-tik-drawing="${id}" aria-expanded="${open === id}" aria-label="Nákres: ${name(id)}">${itemArt(id)}</button>`
      : `<span class="tik-paper empty" aria-hidden="true">${job === id ? '✎' : ''}</span>`).join('')}</div>
    ${drawings.includes(open) ? `<div class="tik-open">${itemArt(open)}<p>${text.drawings[open].cs}</p></div>` : ''}
    <p class="tik-say" tabindex="-1">${text.say[say].cs}</p>
    <div class="tik-room">
      <div class="tik-shelf">${ids.map(id => {
        if (job === id) return `<span class="tik-thing gone"><span class="visually-hidden">${name(id)}: ${text.lent.cs}</span></span>`
        const drawn = drawings.includes(id)
        const label = drawn ? `${name(id)}, nákres je hotový` : `Půjčit Tikovi: ${name(id)}${cargo.includes(id) ? ' (vyloží se z voru)' : ''}`
        return `<button type="button" class="tik-thing ${drawn ? 'drawn' : ''}" ${job ? 'disabled' : ''}
          ${drawn ? `data-tik-drawing="${id}"` : `data-tik-give="${id}"`} aria-label="${label}">${itemArt(id)}
          <span>${name(id)}</span>${cargo.includes(id) ? '<small>na voru</small>' : ''}</button>`
      }).join('')}</div>
      <div class="tik-bench">${robot}
        ${job ? `<button type="button" class="tik-thing held" data-tik-take aria-label="${text.take.cs}: ${name(job)}">${itemArt(job)}<span>↩ ${text.take.cs}</span></button>` : ''}
      </div>
    </div>
    ${job ? `<a class="exped-btn primary tik-play" href="#home">${text.play.cs} →</a>` : ''}
  </div>`
}
