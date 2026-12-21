import { flightScene } from './flight-scene.js'
import { lensIcon } from './home/icons.js'

// Fixed-speed glider in normalized horizontal distance. A steeper launch lifts
// the first half of the arc, extra thrust prolongs the glide against the wind.
const routes = [
  {
    gates: [
      [0.36, 103],
      [0.88, 50],
    ],
    wind: 0,
    radius: 29,
  },
  {
    gates: [
      [0.26, 160],
      [0.56, 108],
      [0.93, 117],
    ],
    wind: 60,
    radius: 23,
  },
  {
    gates: [
      [0.23, 130],
      [0.63, 47],
      [0.96, 94],
    ],
    wind: 110,
    radius: 18,
  },
  { gates: [[0.22, 154], [0.47, 116], [0.71, 146], [0.92, 228]], wind: 135, radius: 15 },
  { gates: [[0.2, 144], [0.41, 82], [0.69, 72], [0.97, 144]], wind: 160, radius: 12 },
  { gates: [[0.21, 127], [0.38, 67], [0.6, 38], [0.82, 64], [0.98, 118]], wind: 200, radius: 10 },
]
const dropSites = [0.28, 0.51, 0.73]
const advanced = [
  { wind: 65, radius: 21, gust: 0.32, gates: [[0.38, 111], [0.65, 77], [0.92, 130]] },
  { wind: 110, radius: 19, gust: 0.28, gates: [[0.34, 111], [0.58, 65], [0.9, 111]] },
  { wind: 155, radius: 14, gust: 0.44, gates: [[0.3, 136], [0.58, 78], [0.79, 88], [0.94, 160]] },
  { wind: 50, radius: 24, cargo: [516, 26], gates: [[0.25, 153], [0.84, 131]] },
  { wind: 95, radius: 19, cargo: [653, 24], gates: [[0.3, 129], [0.64, 106], [0.91, 147]] },
  { wind: 130, radius: 16, cargo: [366, 19], gates: [[0.24, 126], [0.57, 78], [0.87, 107]] },
  { wind: 50, alternate: 91, radius: 22, gates: [[0.31, 119], [0.67, 76], [0.92, 114]] },
  { wind: 115, alternate: 145, radius: 16, gates: [[0.26, 124], [0.56, 79], [0.77, 108], [0.94, 168]] },
  {
    wind: 145, alternate: 177, radius: 17, gust: 0.35, cargo: [524, 21],
    gates: [[0.25, 151], [0.61, 67], [0.91, 194]],
  },
]
const x = u => 78 + 605 * u
const flightPath = (route, state, wind) => u => {
  const drop = dropSites[state.drop]
  const lift = route.gust ? state.flaps * 48 * Math.min(1, Math.max(0, u - route.gust) / 0.27) : 0
  const load = route.cargo ? 68 * (u * u - Math.max(0, u - drop) ** 2) : 0
  return 247 - (270 + 70 * state.angle) * u + (650 - 70 * state.power + wind) * u * u - lift + load
}
function flightRun(route, state, wind) {
  const y = flightPath(route, state, wind)
  const diffs = route.gates.map(([u, h]) => Math.round(y(u) - h))
  const miss = diffs.findIndex(d => Math.abs(d) > route.radius)
  const release = route.cargo ? dropSites[state.drop] : null
  const dropX = release === null ? null : x(release) + 10 * Math.sqrt(Math.max(0, 269 - y(release)))
  const delivered = dropX === null || Math.abs(dropX - route.cargo[0]) <= route.cargo[1]
  return { y, diffs, miss, release, dropX, delivered }
}
// Pure model shared with the story adapter (games/story/activities/flight.js).
export const levelCount = routes.length + advanced.length
export const levelRoute = level => level >= routes.length ? advanced[level - routes.length] : routes[level]
export { flightRun, dropSites }
const flightOptions = {
  flaps: ['Klapky', ['Zavřené', 'Napůl', 'Otevřené']],
  drop: ['Shodit u', ['Maják 1', 'Maják 2', 'Maják 3']],
}
const statusText = (wind, alternate) => alternate ? 'Dva lety' : `← Vítr ${wind}`
const switches = (key, selected) => {
  const [title, labels] = flightOptions[key]
  return `<fieldset class="air-switch" aria-label="${title}"><span>${title}</span>
    ${labels.map((label, index) => `<button type="button" data-air-${key}="${index}" aria-pressed="${index === selected}">${label}</button>`).join('')}
  </fieldset>`
}
function flightIllustration(route, state) {
  const { gust, cargo, alternate, wind } = route
  return `${gust ? `<g transform="translate(${x(gust)} 0)">
    <path d="M0 266V55H162V266Z" fill="#50f8db" fill-opacity=".12" stroke="#88ffe4" stroke-dasharray="6 6" stroke-opacity=".6"/>
    <path d="M18 224V179m-8 9 8-11 8 11m101 20v-61m-8 9 8-11 8 11" fill="none" stroke="#c1fff4" stroke-width="4" stroke-linecap="round"/>
    <text class="air-svg-label" x="81" y="249" text-anchor="middle">Stoupavý proud</text>
  </g>` : ''}
  ${cargo ? `<g>
    <path d="M${cargo[0] - cargo[1]} 278h${cargo[1] * 2}" data-drop-target stroke="#ffce68" stroke-width="13" stroke-linecap="round"/>
    <path d="M${cargo[0]} 277v28" stroke="#ffce68" stroke-width="4"/>
    <text class="air-svg-label" x="${cargo[0]}" y="320" text-anchor="middle">Cíl</text>
    ${dropSites.map((u, i) => `<g transform="translate(${x(u)} 0)">
      <path d="M0 74V268" stroke="#fff" stroke-dasharray="5 7" opacity=".55"/>
      <circle data-beacon="${i}" cy="60" r="15" fill="${i === state.drop ? '#f7bc4c' : '#1c4d5e'}" stroke="#fff7d4" stroke-width="2"/>
      <text class="air-svg-label" y="67" text-anchor="middle">${i + 1}</text>
    </g>`).join('')}
  </g>` : ''}
  ${alternate ? `<g transform="translate(557 14)" class="air-svg-label">
    <text data-wind-report="0" fill="#fff3cd" x="0" y="23">Vítr A · ${wind}</text>
    <text data-wind-report="1" fill="#d4cbff" x="0" y="50">Vítr B · ${alternate}</text>
  </g>` : ''}`
}

export function mount({ stage, controls, level, change, finish, busy, signal, storyLens = false }) {
  const isAdvanced = level >= routes.length
  const route = isAdvanced ? advanced[level - routes.length] : routes[level]
  const { gates, wind, radius, gust, cargo, alternate } = route
  const state = { angle: 2, power: 2 }
  if (gust) state.flaps = 0
  if (cargo) state.drop = 1
  const winds = alternate ? [wind, alternate] : [wind]
  const gateOnly = 'Proleť středem všech kruhů. Větší sklon tě zvedne výš, silnější motor prodlouží let.'
  const brief = !isAdvanced ? gateOnly
    : gust && cargo ? 'Proleť kruhy v obou větrech a tref zásilkou cíl. Otevřené klapky tě v proudu zvednou.'
    : gust ? 'Proleť kruhy. Čím víc otevřeš klapky, tím výš tě zvedne stoupavý proud.'
    : cargo ? 'Proleť kruhy a tref zásilkou zlatou plošinu. Po shození letadlo odlehčí. Zásilka padá šikmo.'
    : 'Stejným letadlem proleť kruhy ve větru A i B. Silnější protivítr stáčí letadlo víc dolů.'
  const title = isAdvanced ? statusText(wind, alternate) : ['Bezvětří', '← Protivítr', '← Silný vítr', '← Prudký vítr', '← Ostrý vítr', '← Vichr'][level]
  const trees = Array.from({ length: 58 }, (_, i) => {
    const h = 14 + ((i * 47) % 44)
    return `<path transform="translate(${i * 13} ${288 + 25 * Math.sin(i / 9)})" d="M-11 0L-5 -14H-9L0 -${h}L10 -12H6L12 0Z"/>`
  }).join('')
  stage.innerHTML = `<svg viewBox="0 0 720 330" role="img" aria-label="Letová dráha přes horské průsmyky${storyLens ? ', letadlo veze čočku' : ''}">
 <defs>
 <linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="#146b89"/><stop offset=".68" stop-color="#96d7ce"/><stop offset="1" stop-color="#ffe8b7"/></linearGradient>
 <radialGradient id="sun-haze"><stop stop-color="#fff5c3" stop-opacity=".85"/><stop offset="1" stop-color="#fff5c3" stop-opacity="0"/></radialGradient>
 <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M0 36V0H36" fill="none" stroke="#fff" opacity=".22"/></pattern>
 </defs>
 <rect width="720" height="330" fill="url(#sky)"/>
 <circle cx="560" cy="96" r="95" fill="url(#sun-haze)"/>
 <path d="M25 92Q77 84 126 86Q101 76 139 71Q187 64 222 80Q274 76 316 86Q201 91 25 92ZM396 63Q436 56 471 57Q455 48 495 46Q513 46 532 56Q565 53 593 61Z" fill="#ecffef" opacity=".48"/>
 <circle cx="560" cy="96" r="52" fill="#ffe29a"/>
 <path d="M0 140L63 88L151 169L205 130L320 215L432 127L481 167L588 114L640 175L720 94V330H0Z" fill="#518a9c"/>
 <path d="M0 144L63 88L136 155L80 126L83 143L47 124L24 140L31 123ZM394 157L432 127L481 167L433 144L425 158L421 146ZM510 153L588 114L640 175L589 139L578 151L580 132Z" fill="#e1f3ea"/>
 <path d="M0 196L94 160L232 235L346 169L444 226L535 199L660 220L720 179V330H0" fill="#236279"/>
 <path d="M0 235L155 209L276 270L349 217L441 257L550 231L660 262L720 197V330H0" fill="#165063"/>
 <path d="M397 242Q440 246 467 252T582 255Q526 260 492 275T468 310H424Q440 282 487 265Q457 261 434 254Z" fill="#70c3c6" opacity=".46"/>
 <path d="M96 167L153 206L127 197L143 216ZM345 174L399 216L367 201L374 220ZM719 183L677 217L703 214Z" fill="#4590a0" opacity=".58"/>
 <rect width="720" height="330" fill="url(#grid)" opacity=".63"/>
 <g fill="#113448">${trees}<path d="M0 269Q145 323 314 273T720 278V330H0"/></g>
 <path d="M0 280L128 259V269L0 298" fill="#e08c3d" stroke="#182f42" stroke-width="4"/>
 <path d="M0 279L128 258" stroke="#fff6c1" stroke-width="6" stroke-dasharray="14 12"/>
 <g fill="#122d43"><rect width="180" height="36" rx="6" x="14" y="12"/></g>
 <text x="104" y="37" text-anchor="middle" fill="#fff4cb" font-size="20" font-weight="800">${title}</text>
 ${isAdvanced ? flightIllustration(route, state) : ''}
 ${alternate ? '<path data-second-trace fill="none" stroke="#d4cbff" stroke-dasharray="3 9" stroke-linecap="round" stroke-width="4"/>' : ''}
 ${cargo ? '<path data-drop-trace fill="none" stroke="#ffe0a2" stroke-width="3" stroke-dasharray="4 5"/><g data-package><rect x="-7" y="-7" width="14" height="14" rx="2" fill="#ffd276" stroke="#693b24" stroke-width="3"/><path d="M-5-5L5 5M5-5L-5 5" stroke="#693b24" stroke-width="2"/></g>' : ''}
 <path id="trace" fill="none" stroke="#fff" stroke-dasharray="3 9" stroke-linecap="round" stroke-width="4"/>
 ${gates.map(([u, h], i) => `<g transform="translate(${x(u)},${h})"><circle r="${radius}" fill="#fff" fill-opacity=".09" stroke="#122d43" stroke-width="10"/><circle class="gate" r="${radius}" fill="none" stroke="#ffca51" stroke-width="6" stroke-dasharray="10 3"/><text y="${radius + 26}" text-anchor="middle" font-size="20" stroke="#123248" stroke-width="5" paint-order="stroke" fill="white">${i + 1}</text></g>`).join('')}
 <g id="plane" stroke="#102c42" stroke-width="2.5" stroke-linejoin="round">
 <path fill="#fcb93b" d="M-43 0L-52 -20H-39L-24 -6L25 -10Q43 -6 33 7L5 12L-42 6Z"/>
 <path fill="#de4a29" d="M19 -10L31 -9L32 8L21 10Z"/>
 <path fill="#93e1e3" d="M-11 -7L0 -20H13L20 -10Z"/>
 <path fill="#ffb629" d="M-6 2L-32 19L-15 20L13 5Z"/>
 ${gust ? '<path data-flaps d="M-30 2h13v6h-13z" fill="#58edce"/>' : ''}
 <path d="M39 -17V18" stroke-width="4"/>
 ${storyLens ? lensIcon(29, -9, -4) : ''}</g>
 </svg>`
  if (isAdvanced) controls.classList.add('air-controls')
  controls.innerHTML = `<p>${brief}</p>
 <label>Sklon <input type="range" min="1" max="6" value="2" name="angle"><output>2</output></label>
 <label>Motor <input type="range" min="1" max="6" value="2" name="power"><output>2</output></label>
 ${gust ? switches('flaps', state.flaps) : ''}
 ${cargo ? switches('drop', state.drop) : ''}
 <button type="button" class="primary">${alternate ? 'Vyzkoušej oba lety' : 'Vzlétnout'}</button>`
  const plane = stage.querySelector('#plane')
  const rings = [...stage.querySelectorAll('.gate')]
  const trace = stage.querySelector('#trace')
  const secondTrace = stage.querySelector('[data-second-trace]')
  const packageIcon = stage.querySelector('[data-package]')
  const dropTrace = stage.querySelector('[data-drop-trace]')
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const world = flightScene(stage, signal, route, x, dropSites, title, reduced, storyLens)
  function place(u, y) {
    const angle = (Math.atan2(y(u + 0.001) - y(u), 0.605) * 180) / Math.PI
    world?.plane(u, y(u), angle * .64)
    plane.setAttribute('transform', `translate(${x(u)},${y(u)}) rotate(${angle * 0.64}) scale(.78)`)
  }
  function placePackage(x, y) {
    world?.parcel(x, y)
    packageIcon?.setAttribute('transform', `translate(${x},${y})`)
  }
  function reset() {
    place(0, flightPath(route, state, wind))
    placePackage(x(0), 256)
    if (isAdvanced) world?.reset(state, true)
    if (!isAdvanced) return
    trace.removeAttribute('d')
    secondTrace?.removeAttribute('d')
    dropTrace?.removeAttribute('d')
    rings.forEach(r => r.setAttribute('stroke', '#ffca51'))
    stage.querySelector('[data-drop-target]')?.setAttribute('stroke', '#ffce68')
    stage.querySelector('[data-flaps]')?.setAttribute('transform', `rotate(${-state.flaps * 18} -17 4)`)
    stage.querySelectorAll('[data-beacon]').forEach((el, i) =>
      el.setAttribute('fill', i === state.drop ? '#f7bc4c' : '#1c4d5e'))
    stage.querySelectorAll('[data-wind-report]').forEach(el => el.classList.remove('air-hit', 'air-miss'))
  }
  reset()
  for (const input of controls.querySelectorAll('input'))
    input.addEventListener('input', () => {
      state[input.name] = input.valueAsNumber
      input.nextElementSibling.textContent = input.value
      change(input.name, input.valueAsNumber)
      reset()
    }, { signal })
  for (const key of Object.keys(flightOptions)) {
    const buttons = controls.querySelectorAll(`[data-air-${key}]`)
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        if (state[key] === index) return
        state[key] = index
        change(flightOptions[key][0], flightOptions[key][1][index])
        buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
        reset()
      }, { signal })
    })
  }
  const launch = () => {
    if (signal.aborted) return
    busy(true)
    reset()
    rings.forEach(r => r.setAttribute('stroke', '#ffca51'))
    world?.reset(state, false)
    const runs = winds.map(w => flightRun(route, state, w))
    const gateReached = gates.map(() => true)
    const duration = alternate ? 1000 : 1650
    function fly(index) {
      const { y, diffs, miss, release, dropX, delivered } = runs[index]
      const path = index ? secondTrace : trace
      const start = performance.now()
      const end = Math.max(1, cargo ? release + (dropX - x(release)) / 230 : 1)
      const draw = (t) => {
        if (signal.aborted) return
        const elapsed = storyLens && reduced?.matches ? end : Math.max(0, (t - start) / duration)
        const u = Math.min(1, elapsed)
        place(u, y)
        if (cargo) {
          const fallTime = (dropX - x(release)) / 230
          const dropY = y(release) + 9
          const f = Math.max(0, Math.min(1, (elapsed - release) / fallTime))
          if (elapsed < release) placePackage(x(u), y(u) + 9)
          else {
            placePackage(x(release) + (dropX - x(release)) * f, dropY + (269 - dropY) * f ** 2)
            world?.trace(2, Array.from({ length: 33 }, (_, i) => {
              const t = i / 32
              return [x(release) + (dropX - x(release)) * t, dropY + (269 - dropY) * t ** 2]
            }))
            dropTrace.setAttribute('d', `M${x(release)} ${dropY}Q${(x(release) + dropX) / 2} ${dropY} ${dropX} 269`)
          }
          if (f === 1) world?.target(delivered ? '#6fffbc' : '#ff805b')
          if (f === 1) stage.querySelector('[data-drop-target]').setAttribute('stroke', delivered ? '#6fffbc' : '#ff805b')
        }
        gates.forEach(([at], i) => {
          if (u >= at) {
            gateReached[i] &&= Math.abs(diffs[i]) <= radius
            world?.gate(i, gateReached[i] ? '#6fffbc' : '#ff623f')
            rings[i].setAttribute('stroke', gateReached[i] ? '#6fffbc' : '#ff623f')
          }
        })
        if (elapsed < end) return requestAnimationFrame(draw)
        const points = Array.from({ length: 101 }, (_, i) => [x(i / 100), y(i / 100)])
        world?.trace(index, points)
        world?.status(index, miss < 0 && delivered)
        path.setAttribute('d', 'M' + points.join('L'))
        stage.querySelector(`[data-wind-report="${index}"]`)?.classList.add(miss < 0 && delivered ? 'air-hit' : 'air-miss')
        if (index + 1 < runs.length) {
          if (cargo) {
            dropTrace.removeAttribute('d')
            world?.trace(2, [])
          }
          return fly(index + 1)
        }
        const failed = runs.findIndex(run => run.miss >= 0 || !run.delivered)
        const success = failed < 0
        const problem = runs[failed]
        const prefix = alternate && problem ? `Vítr ${failed === 0 ? 'A' : 'B'} · ` : ''
        const message = success
          ? cargo ? 'Kruhy trefené, zásilka je v cíli!' : 'Čistý průlet všemi kruhy!'
          : problem.miss >= 0
            ? `${prefix}U kruhu ${problem.miss + 1} bylo letadlo moc ${problem.diffs[problem.miss] > 0 ? 'nízko' : 'vysoko'}. Porovnej stopu s dalšími kruhy.`
            : `${prefix}Zásilka spadla ${problem.dropX < cargo[0] ? 'před plošinu' : 'za plošinu'}. Zkus jiný maják.`
        if (!success && !isAdvanced) place(0, y)
        const settings = { angle: state.angle, power: state.power }
        if (gust) settings.Klapky = flightOptions.flaps[1][state.flaps]
        if (cargo) settings['Shodit u'] = flightOptions.drop[1][state.drop]
        const result = { odchylky: runs[0].diffs.join(',') }
        if (alternate) result['odchylky ve větru B'] = runs[1].diffs.join(',')
        if (cargo) result['zásilky v cíli'] = runs.filter(run => run.delivered).length
        finish(success, message, settings, result)
      }
      requestAnimationFrame(draw)
    }
    fly(0)
  }
  controls.querySelector('.primary').addEventListener('click', launch, { signal })
  // The story adapter sets the controls like a player would.
  return {
    launch,
    preset(values) {
      for (const input of controls.querySelectorAll('input')) {
        if (!(input.name in values)) continue
        input.value = values[input.name]
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
      for (const key of Object.keys(flightOptions))
        if (key in values) controls.querySelectorAll(`[data-air-${key}]`)[values[key]]?.click()
    },
  }
}
