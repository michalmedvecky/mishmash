// The home phase as a played scene (issue #59): three soft pulses, the fog opens, Pip flies in and unrolls a map.
// It plays once, right after the lens was fitted. Every later visit opens the lived-in harbour at once.
// The stage only shows things and decides when Pip's existing lines are said. The story state is already saved
// before it starts, so leaving, skipping or reloading can never lose or repeat anything.
import { sound } from '../sound.js'

const CSS = new URL('./return-stage.css', import.meta.url).href

const WORDS = {
  cs: { skip: 'Přeskočit přílet', map: 'Pipova mapa', close: 'Složit mapu', island: 'Ostrov',
    same: 'Stejná značka jako na amuletu.', other: 'Na amuletu je jiná značka.',
    marks: { bird: 'ptáček', sun: 'slunce', wave: 'vlna', leaf: 'list' } },
  en: { skip: 'Skip the arrival', map: "Pip's map", close: 'Fold the map', island: 'Island',
    same: 'The same mark as on the amulet.', other: 'The amulet has a different mark.',
    marks: { bird: 'bird', sun: 'sun', wave: 'wave', leaf: 'leaf' } },
}

// The bird is the mark on the amulet (games/world.js, scene.js); the others only look similar at first glance.
const MARKS = {
  bird: '<ellipse rx="11" ry="12.5"/><path d="M-3.5-11 .5-19l3.5 8M-9 1Q-21-5-20 8q6 1 11-4M9 1Q21-5 20 8 14 9 9 4"/><g class="rs-eyes"><circle cx="-4" cy="-3" r="1.9"/><circle cx="4" cy="-3" r="1.9"/><path d="M-2.6 2h5.2L0 5.4z"/></g>',
  sun: '<circle r="9"/><path class="rs-ink" d="M0-14v-5M0 14v5M-14 0h-5M14 0h5M-10-10l-3.5-3.5M10 10l3.5 3.5M10-10l3.5-3.5M-10 10l-3.5 3.5"/>',
  wave: '<path class="rs-ink" d="M-19-5q6-9 12.5 0t12.5 0 12.5 0M-19 7q6-9 12.5 0t12.5 0 12.5 0"/>',
  leaf: '<path d="M-15 13Q-17-15 16-16 17 15-15 13z"/><path class="rs-vein" d="M-13 11L9-9"/>',
}
const COASTS = [
  'M-43 6Q-46-20-22-26-6-38 14-28 40-28 43-4 46 18 22 25 2 36-18 27-40 26-43 6z',
  'M-40-8Q-30-34-4-29 18-40 36-20 50 0 34 18 16 34-8 28-34 32-42 14-46 4-40-8z',
  'M-44 0Q-38-24-14-30 12-34 30-24 48-10 41 10 30 32 4 29-22 34-36 20-46 12-44 0z',
]
// Left and top in per cent of the map. The two birds are far apart, so the pair has to be looked for.
const ISLANDS = [
  { mark: 'sun', x: 19, y: 27, coast: 1 },
  { mark: 'bird', x: 51, y: 25, coast: 0 },
  { mark: 'leaf', x: 81, y: 33, coast: 2 },
  { mark: 'bird', x: 25, y: 71, coast: 2 },
  { mark: 'wave', x: 67, y: 73, coast: 1 },
]
const [FIRST, SECOND] = ISLANDS.filter(({ mark }) => mark === 'bird')

const PAPER = `<svg class="rs-paper" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
  <defs><radialGradient id="rs-parchment" r=".8"><stop stop-color="#fff3cf"/><stop offset=".65" stop-color="#f1d79c"/><stop offset="1" stop-color="#bf8f4d"/></radialGradient></defs>
  <path d="M8 12q50-9 96-3t98-2 92 1 98-1q5 40 1 78t2 70-3 72 0 62q-46 8-94 2t-98 3-96-3-98 2q-4-38 0-76t-2-70 3-70-1-65z" fill="url(#rs-parchment)" stroke="#7c5128" stroke-width="2.5"/>
  <g fill="none" stroke="#7d9b91" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M130 130q8-7 16 0t16 0M276 158q8-7 16 0t16 0M46 142q8-7 16 0t16 0M184 252q8-7 16 0t16 0M330 262q8-7 16 0t16 0M118 40q8-7 16 0t16 0"/></g>
  <path d="M133 7v286M267 7v286M8 150h384" stroke="#9f7138" stroke-width="1.5" opacity=".28"/>
  <path class="rs-link" pathLength="100" d="M${FIRST.x * 4} ${FIRST.y * 3}Q${(FIRST.x + SECOND.x) * 2 + 34} ${(FIRST.y + SECOND.y) * 1.5 + 16} ${SECOND.x * 4} ${SECOND.y * 3}"/>
</svg>`

const PIP = `<svg viewBox="-62 -64 124 128" aria-hidden="true">
  <defs>
    <radialGradient id="rs-body" cx=".38" cy=".25" r=".85"><stop stop-color="#ffe08a"/><stop offset=".5" stop-color="#f3a93c"/><stop offset="1" stop-color="#b85a1d"/></radialGradient>
    <linearGradient id="rs-wing" x2=".5" y2="1"><stop stop-color="#ffc557"/><stop offset="1" stop-color="#b9541c"/></linearGradient>
    <radialGradient id="rs-belly" cy=".3"><stop stop-color="#fffae2"/><stop offset="1" stop-color="#f6cf86"/></radialGradient>
  </defs>
  <path d="M-10 32L-24 57 0 45 22 58 11 32z" fill="#a94d1b"/>
  <g class="rs-feet" fill="none" stroke="#a24a22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M-11 42v14m-8 3 8-3 8 3M11 42v14m-8 3 8-3 8 3"/></g>
  <g class="rs-wing rs-wing-l"><path d="M-27-5Q-61-16-60 13q1 14 12 10-2 9 7 7 4 9 16-6z" fill="url(#rs-wing)" stroke="#8b3f18" stroke-width="1.5"/><path d="M-50 21q8-3 13-11M-40 28q7-4 11-12" stroke="#8b3f18" stroke-width="1.5" fill="none"/></g>
  <g class="rs-wing rs-wing-r"><path d="M27-5Q61-16 60 13q-1 14-12 10 2 9-7 7-4 9-16-6z" fill="url(#rs-wing)" stroke="#8b3f18" stroke-width="1.5"/><path d="M50 21q-8-3-13-11M40 28q-7-4-11-12" stroke="#8b3f18" stroke-width="1.5" fill="none"/></g>
  <path d="M-10-40Q-16-57-3-62-3-53 2-48 4-60 15-59 10-50 11-39z" fill="#ed9a31" stroke="#a24f1c" stroke-width="1.5"/>
  <ellipse cy="2" rx="35" ry="43" fill="url(#rs-body)" stroke="#a24f1c" stroke-width="1.5"/>
  <ellipse cy="21" rx="23" ry="22" fill="url(#rs-belly)"/>
  <g class="rs-pip-eyes"><ellipse cx="-12" cy="-14" rx="9" ry="10.5" fill="#fffdf0"/><ellipse cx="12" cy="-14" rx="9" ry="10.5" fill="#fffdf0"/><circle cx="-10" cy="-13" r="6" fill="#142c3d"/><circle cx="10" cy="-13" r="6" fill="#142c3d"/><circle cx="-12.5" cy="-16" r="2.2" fill="#fff"/><circle cx="7.5" cy="-16" r="2.2" fill="#fff"/></g>
  <g fill="#f59d8c" opacity=".7"><ellipse cx="-24" cy="-2" rx="5" ry="3"/><ellipse cx="24" cy="-2" rx="5" ry="3"/></g>
  <path d="M-7-5Q0-10 7-5L0 5z" fill="#d6562b" stroke="#8e3217" stroke-width="1.2"/>
  <path d="M-30 9Q0 25 30 9L31 17Q0 34-31 17z" fill="#1f8b86" stroke="#0e5557" stroke-width="1.5"/><path d="M15 20l12 21-9 1-10-19z" fill="#17736f" stroke="#0e5557" stroke-width="1.5"/>
</svg>`

const HOUSE = `<svg viewBox="0 0 200 220" aria-hidden="true">
  <defs>
    <linearGradient id="rs-wall" x2="1"><stop stop-color="#a86d3e"/><stop offset=".6" stop-color="#80492a"/><stop offset="1" stop-color="#4c2b21"/></linearGradient>
    <linearGradient id="rs-roof" x2=".8" y2="1"><stop stop-color="#cc6046"/><stop offset="1" stop-color="#702c2c"/></linearGradient>
    <radialGradient id="rs-warm"><stop stop-color="#fff6bd"/><stop offset=".6" stop-color="#ffc452"/><stop offset="1" stop-color="#d77a25"/></radialGradient>
  </defs>
  <ellipse cx="100" cy="211" rx="88" ry="8" fill="#170f16" opacity=".45"/>
  <path d="M30 208V96l70-58 70 58v112z" fill="url(#rs-wall)" stroke="#3a2019" stroke-width="3"/>
  <path d="M33 128h134M31 156h138M31 184h138M62 96v32M130 96v32M48 128v28M150 156v28M44 184v24" stroke="#3f241b" stroke-width="2" opacity=".6"/>
  <path d="M100 12L8 94l15 15 77-66 77 66 15-15z" fill="url(#rs-roof)" stroke="#4a1d20" stroke-width="3" stroke-linejoin="round"/>
  <path d="M82 28l10 15M62 46l10 15M42 64l10 15M118 28l-10 15M138 46l-10 15M158 64l-10 15" stroke="#4a1d20" stroke-width="2.5"/>
  <path d="M62 208v-49a29 29 0 0 1 58 0v49z" fill="url(#rs-warm)" stroke="#3a2019" stroke-width="5"/>
  <circle cx="100" cy="86" r="14" fill="url(#rs-warm)" stroke="#3a2019" stroke-width="4"/><path d="M100 72v28M86 86h28" stroke="#3a2019" stroke-width="3"/>
  <path d="M168 104h16v12" fill="none" stroke="#2b2024" stroke-width="4"/><rect x="176" y="116" width="16" height="22" rx="4" fill="url(#rs-warm)" stroke="#2b2024" stroke-width="3"/>
  <path d="M34 112q-12 14-2 30t-4 34" stroke="#39794a" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#58a05a"><ellipse cx="25" cy="124" rx="7" ry="4"/><ellipse cx="38" cy="140" rx="7" ry="4"/><ellipse cx="25" cy="158" rx="7" ry="4"/></g>
</svg>`

const WINDSOCK = `<svg class="rs-windsock" viewBox="0 0 120 220" aria-hidden="true"><ellipse cx="98" cy="214" rx="18" ry="5" fill="#170f16" opacity=".45"/><path d="M98 214V14" stroke="#4a2a1c" stroke-width="9" stroke-linecap="round"/><path d="M97 212V15" stroke="#a7703e" stroke-width="4" stroke-linecap="round"/>
  <g class="rs-sock"><path d="M96 20Q60 14 12 34l4 22q44-8 80 8z" fill="#ed8635" stroke="#7a371a" stroke-width="2.5" stroke-linejoin="round"/><path d="M76 18l-1 40 14 4V20zM42 24l3 28 14 1-2-32z" fill="#fff0c9"/></g></svg>`
const ROPE = `<svg class="rs-mooring" viewBox="0 0 160 110" aria-hidden="true"><path d="M154 24Q104 84 48 48" stroke="#5b371f" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M154 24Q104 84 48 48" stroke="#dfb676" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="7 2"/>
  <path d="M20 104V34q14-10 28 0v70z" fill="#8a5733" stroke="#3d2319" stroke-width="3"/><ellipse cx="34" cy="33" rx="14" ry="6" fill="#bd8650" stroke="#3d2319" stroke-width="2.5"/><path d="M18 50q16 9 32 0M18 58q16 9 32 0M18 66q16 9 32 0" stroke="#dfb676" stroke-width="6" fill="none"/></svg>`

const STAGE = `
  <div class="rs-night"></div>
  <div class="rs-beam"></div><div class="rs-lamp"></div>
  <div class="rs-mist rs-mist-l"></div><div class="rs-mist rs-mist-r"></div>
  <div class="rs-trace"><i class="rs-vehicle"></i>${WINDSOCK}${ROPE}</div>
  <div class="rs-house">${HOUSE}</div>
  <div class="rs-amulet"><span class="hm-jewel"><svg viewBox="-30 -30 60 60"><g class="hm-pip-body">${MARKS.bird}</g></svg></span></div>
  <div class="rs-pip"><div class="rs-pip-turn">${PIP}<i class="rs-roll"></i></div></div>`

function ensureStyle() {
  if (document.querySelector(`link[href="${CSS}"]`)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = CSS
  document.head.append(link)
}

/**
 * returnStage(view, { locale, onLines, say, solved, signal })
 *   onLines(ids)  asks for Pip's lines; the voice may speak them or leave them written
 *   say(text)     status for screen readers; solved is the chapter's own sentence about the two islands
 * stage.show(panel, before)  after every render of the home phase; before is the previous phase, null on return
 * stage.openMap()   stage.stop() when the phase or the whole view goes away
 */
export function returnStage(view, { locale, onLines, say, solved, signal }) {
  ensureStyle()
  const words = WORDS[locale] ?? WORDS.cs
  const layer = document.createElement('div')
  layer.className = 'rs-stage'
  layer.hidden = true
  view.append(layer)

  const found = new Set()
  let map, panel, skip, timer, wake
  let turn = 0
  let lines = []
  let active = false
  let asked = false
  let mapTurned = -Infinity

  // One line group is on screen at a time; the voice bar hides those that can be heard.
  function mark() {
    for (const row of panel.querySelectorAll('.hm-line')) row.hidden = !lines.includes(row.dataset.line)
  }
  function cue(...ids) {
    lines = ids
    mark()
    onLines(ids)
  }
  const beat = name => { view.dataset.beat = name }

  function halt() {
    turn++
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', wake)
  }

  // Nothing happens behind a locked screen or in another tab; the scene waits for the child.
  const pause = ms => new Promise(done => {
    timer = setTimeout(() => {
      if (!document.hidden) { done(); return }
      wake = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', wake); done() } }
      document.addEventListener('visibilitychange', wake)
    }, ms)
  })

  // Waits for Pip to finish, or long enough to read the line when it is only written.
  async function finished(id, mine, least = 0) {
    const from = performance.now()
    do await pause(120)
    while (mine === turn && (view.hasAttribute('data-speaking') || performance.now() - from <
      (panel.querySelector(`[data-line="${id}"]`)?.classList.contains('voiced') ? least : 3200)))
  }

  async function arrive() {
    const mine = turn
    const step = async (name, ms) => {
      beat(name)
      await pause(ms)
      return mine === turn
    }
    // Quiet first. The light belongs to the child's own action, so nobody talks over it.
    if (!await step('dark', 800)) return
    for (const pulse of ['pulse-1', 'pulse-2', 'pulse-3']) if (!await step(pulse, 1500)) return
    beat('seen')
    cue('home.light')
    await finished('home.light', mine, 1800)
    if (mine !== turn) return
    // Nothing covers the flight itself.
    lines = []
    mark()
    if (!await step('fly', 2900)) return
    sound('arrive')
    // Pip and Mimo first just look at each other.
    if (!await step('land', 1100)) return
    beat('map')
    dropSkip()
    cue('home.map')
    await finished('home.map', mine)
    if (mine === turn) rest('ready')
  }

  // The last picture. It is also what skipping and reduced motion lead to.
  function rest(name) {
    halt()
    beat(name)
    dropSkip()
  }

  // Once the map is offered there is nothing left to skip.
  function dropSkip() {
    const focused = skip && document.activeElement === skip
    skip?.remove()
    skip = null
    if (focused) panel.querySelector('[data-intent=view-map]')?.focus()
  }

  function addSkip() {
    skip = document.createElement('button')
    skip.type = 'button'
    skip.className = 'hm-choice rs-skip'
    skip.title = words.skip
    skip.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5l7 7-7 7zM12 5l7 7-7 7zM21 5v14"/></svg>'
    skip.append(Object.assign(document.createElement('span'), { textContent: words.skip }))
    const since = performance.now()
    skip.addEventListener('click', () => {
      // A held Enter or a second tap on the lighthouse must not skip what it has just started.
      if (performance.now() - since < 700) return
      const thanked = lines.includes('home.map')
      rest('ready')
      if (!thanked) cue('home.map')
    })
    panel.prepend(skip)
  }

  function show(nextPanel, before) {
    panel = nextPanel
    if (active) {
      // Only redrawn (map reaction, change in another tab): the scene goes on where it was.
      if (skip) panel.prepend(skip)
      mark()
      onLines([])
      return
    }
    active = true
    layer.innerHTML = `<div class="rs-scene" aria-hidden="true">${STAGE}</div>`
    layer.hidden = false
    if (before !== 'lens') {
      beat('settled')
      cue('home.light')
    } else if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      beat('ready')
      cue('home.light', 'home.map')
    } else {
      addSkip()
      // Written lines wait for their moment too.
      lines = []
      mark()
      onLines([])
      arrive()
    }
  }

  function pick(button, { mark: name }, index) {
    const same = name === 'bird'
    button.classList.remove('rs-nod')
    void button.offsetWidth
    button.classList.add('rs-nod')
    if (!same) { sound('tap'); say(words.other); return }
    if (found.has(index)) return
    found.add(index)
    button.classList.add('rs-found')
    button.setAttribute('aria-pressed', 'true')
    map.dataset.found = view.dataset.found = found.size
    sound(found.size === 2 ? 'win' : 'key')
    say(found.size === 2 ? solved : words.same)
  }

  function buildMap() {
    map = document.createElement('section')
    map.className = 'rs-map'
    map.tabIndex = -1
    map.setAttribute('aria-label', words.map)
    map.innerHTML = PAPER
    ISLANDS.forEach((island, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'rs-island'
      button.dataset.mark = island.mark
      button.style.left = `${island.x}%`
      button.style.top = `${island.y}%`
      button.setAttribute('aria-label', `${words.island}: ${words.marks[island.mark]}`)
      if (island.mark === 'bird') button.setAttribute('aria-pressed', 'false')
      button.innerHTML = `<svg viewBox="-50 -42 100 84" aria-hidden="true"><path class="rs-shoal" d="${COASTS[island.coast]}"/><path class="rs-coast" d="${COASTS[island.coast]}"/><g class="rs-mark"><circle class="rs-halo" r="25"/>${MARKS[island.mark]}</g></svg>`
      button.addEventListener('click', event => { if (!repeated(event)) pick(button, island, index) })
      map.append(button)
    })
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'rs-close'
    close.title = words.close
    close.setAttribute('aria-label', words.close)
    close.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    close.addEventListener('click', event => { if (!repeated(event)) closeMap() })
    map.append(close)
    // Escape puts the open map away first; without it, it leaves the harbour as in every phase.
    map.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      closeMap()
    })
    layer.append(map)
  }

  // The second tap of a double tap lands on whatever has just opened or closed under the finger. The time of the tap
  // itself decides: a busy device may deliver it much later.
  const repeated = event => event.detail > 0 && event.timeStamp - mapTurned < 400
  view.addEventListener('click', event => {
    if (active && repeated(event) && event.target.closest?.('[data-intent=view-map]')) event.stopImmediatePropagation()
  }, { capture: true, signal })

  function openMap() {
    if (!active || view.hasAttribute('data-map')) return
    if (view.dataset.beat !== 'settled') rest('ready')
    if (!map) buildMap()
    mapTurned = performance.now()
    view.setAttribute('data-map', '')
    map.hidden = false
    map.focus({ preventScroll: true })
    // Pip asks once. The question stays written for those who cannot hear it.
    if (asked) { lines = ['home.mark']; mark(); onLines([]) } else cue('home.mark')
    asked = true
  }

  function closeMap() {
    mapTurned = performance.now()
    view.removeAttribute('data-map')
    map.hidden = true
    lines = []
    mark()
    panel.querySelector('[data-intent=view-map]')?.focus({ preventScroll: true })
  }

  function stop() {
    halt()
    if (!active) return
    active = asked = false
    skip = null
    layer.replaceChildren()
    map = undefined
    found.clear()
    layer.hidden = true
    delete view.dataset.found
    delete view.dataset.beat
    view.removeAttribute('data-map')
  }

  return { show, openMap, stop }
}
