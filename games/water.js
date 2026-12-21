import { waterScene } from './water-scene.js'

const levels = [
  { goal: [3, 7, 0], capacity: [6, 4] },
  { goal: [0, 8, 2], capacity: [6, 4] },
  { goal: [4, 7, 3], capacity: [8, 6] },
  { goal: [0, 7, 7], capacity: [10, 14] },
  { goal: [5, 13, 0], capacity: [10, 8] },
  { goal: [4.5, 11, 6.5], capacity: [9, 13] },
]
const litresLabel = (litres) => litres.toLocaleString('cs-CZ')
const gates = ['A', 'B', 'C', 'D', 'E']
const names = ['Máta', 'Tymián', 'Šalvěj']
const feed = [
  [0, 1],
  [1, 2],
]

const x = [156, 360, 564]
const pipes = [
  'M160 65V125H112V193H156V232',
  'M160 65V125H318V193H360V232',
  'M560 65V125H402V193H360V232',
  'M560 65V125H608V193H564V232',
]

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  if (level >= levels.length) return mountWorkshop({ stage, controls, level, change, finish, busy, signal })
  const { goal, capacity } = levels[level]
  const open = gates.map(() => false)
  const render = waterScene(stage, signal, names)
  let flow = null
  const hint = document.createElement('p')
  hint.className = 'water-hint'
  hint.textContent =
    'Dostaň do každého záhonu právě tolik litrů, kolik žádá. Nádrž se rozdělí rovným dílem mezi záhony, ke kterým vede otevřená cesta.'
  const panel = document.createElement('div')
  panel.className = 'water-panel'
  panel.setAttribute('role', 'group')
  panel.setAttribute('aria-label', 'Stavidla')
  controls.append(hint, panel)
  const buttons = gates.map((gate, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.gate = gate
    button.className = 'water-valve'
    button.setAttribute('aria-label', 'Stavidlo ' + gate)
    button.innerHTML = `
      <svg viewBox="0 0 64 58" aria-hidden="true">
        <path d="M3 29h58" stroke="#718a98" stroke-width="13"/>
        <path d="M3 29h58" stroke="#193242" stroke-width="7"/>
        <path class="water-valve-flow" d="M3 29h58" stroke-width="5"/>
        <path d="M7 21v16m50-16v16" stroke="#a1b5b4" stroke-width="3"/>
        <circle cx="32" cy="29" r="22" fill="#0c202e" stroke="#6b8797" stroke-width="2"/>
        <circle cx="32" cy="29" r="16" fill="#26465a" stroke="#102737" stroke-width="3"/>
        <g class="water-valve-handle">
          <path d="M32 13v32" stroke="#0c202e" stroke-width="12" stroke-linecap="round"/>
          <path d="M32 13v32" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>
          <path d="M30 16v26" stroke="#fff9eb" stroke-opacity=".48" stroke-width="1.5" stroke-linecap="round"/>
          <circle cx="32" cy="29" r="4" fill="#193242" stroke="#fff9eb" stroke-width="1"/>
        </g>
      </svg>
      <strong>${gate}</strong>
      <span class="water-valve-state"></span>`
    button.onclick = () => {
      open[i] = !open[i]
      flow = null
      change('Stavidlo ' + gate, open[i] ? 'otevřené' : 'zavřené')
      draw()
    }
    panel.append(button)
    return button
  })
  const go = document.createElement('button')
  go.type = 'button'
  go.className = 'primary'
  go.textContent = 'Pusť vodu'
  controls.append(go)

  function measure() {
    const totals = [0, 0, 0]
    const active = []
    feed.forEach((beds, source) => {
      if (!open[source]) return
      const connected = beds.filter((i) => open[i + 2])
      beds.forEach((bed, branch) => {
        if (!open[bed + 2]) return
        totals[bed] += capacity[source] / connected.length
        active.push(source * 2 + branch)
      })
    })
    return { totals, active }
  }

  function draw() {
    render?.({
      branches: feed.flatMap((connected, source) => connected.map((bed, branch) => ({
        source, bed, open: open[source] && open[bed + 2], active: flow?.active.includes(source * 2 + branch),
      }))),
      valves: gates.map((letter, i) => ({ letter, open: open[i], ...(i < 2 ? { source: i } : { bed: i - 2 }) })),
      tanks: capacity.map((litres) => litresLabel(litres) + ' l'),
      beds: goal.map((need, i) => [{
        text: (flow ? litresLabel(flow.totals[i]) + ' / ' : '') + litresLabel(need) + ' l',
        ink: '#ffe19b',
      }]),
      animate: Boolean(flow) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    const valve = (i, px, py) =>
      `<g transform="translate(${px} ${py})"><circle r="19" fill="#142b40" stroke="${open[i] ? '#49e2c6' : '#829eb0'}" stroke-width="3"/><text text-anchor="middle" y="7" font-size="21" font-weight="800" fill="#fff">${gates[i]}</text></g>`
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Nádrž A, ${capacity[0]} l, napájí mátu a tymián. Nádrž B, ${capacity[1]} l, napájí tymián a šalvěj. C vede do máty, D do tymiánu, E do šalvěje. Potřeba v litrech: ${goal.map(litresLabel).join(' / ')}.">
      <defs><radialGradient id="water-sky" cx=".5" cy=".15" r=".8"><stop stop-color="#3b646d"/><stop offset="1" stop-color="#132d43"/></radialGradient>
      <linearGradient id="water-tank" x2="0" y2="1"><stop stop-color="#3c687a"/><stop offset="1" stop-color="#163949"/></linearGradient>
      <pattern id="water-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" stroke="#1b374e" fill="none"/></pattern>
      <pattern id="water-soil" width="16" height="10" patternUnits="userSpaceOnUse"><path d="M2 2h7m3 5h4" stroke="#53656a" stroke-width="2"/></pattern></defs>
      <rect width="720" height="330" rx="22" fill="url(#water-sky)"/><rect width="720" height="330" rx="22" fill="url(#water-grid)" opacity=".52"/>
      <path d="M20 231q60-18 120-6t120 1 124 0 157-3 159 3v94H20Z" fill="#173c43"/>
      <path d="M43 248v-38m0 17q-19-6-20-19 18 3 20 19m0 6q15-17 29-11-8 12-29 11M676 247v-39m0 17q15-17 23-10-5 12-23 10m0 8q-17-15-28-9 5 10 28 9" fill="#437667" stroke="#437667" stroke-width="3" stroke-linecap="round"/>
      <path d="M296 38q9-14 21 0t21 0m40 15q8-11 16 0t16 0" fill="none" stroke="#92bfba" stroke-width="2" opacity=".6"/>
      ${pipes.map((d, i) => `<path d="${d}" stroke="#47687b" stroke-width="19" stroke-linejoin="round" fill="none"/><path data-stream="${i}" pathLength="100" d="${d}" stroke="${flow?.active.includes(i) ? '#12a595' : '#213f53'}" stroke-width="9" stroke-linejoin="round" fill="none"/>`).join('')}
      ${capacity
        .map((litres, i) => {
          const px = i ? 560 : 160
          return `<g transform="translate(${px} 0)"><rect x="-58" y="17" width="116" height="56" rx="12" fill="url(#water-tank)" stroke="#6995a8" stroke-width="3"/><path d="M-50 52q23-9 49 0t51 0v13H-50Z" fill="#12a595"/><text y="46" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">${litres} l</text><path d="M-52 28h8m88 0h8M-52 62h8m88 0h8" stroke="#91b3c2" stroke-width="3"/></g>${valve(i, px, 98)}`
        })
        .join('')}
      ${names
        .map(
          (name, i) => ` ${valve(i + 2, x[i], 214)}
        <g transform="translate(${x[i]} 0)"><rect x="-88" y="238" width="176" height="76" rx="12" fill="#263e46" stroke="#749296" stroke-width="2"/>
        <path d="M-81 278h162v26H-81Z" fill="#342e31" opacity=".65"/><rect x="-83" y="265" width="166" height="43" rx="8" fill="url(#water-soil)"/>
        <path d="M-63 294v-25m0 16q-14-17-19-9 3 10 19 9m0 5q14-17 19-9-3 10-19 9" stroke="#4ccb9f" stroke-width="3" fill="none" stroke-linecap="round"/>
        <text x="0" y="263" text-anchor="middle" fill="#fff" font-size="21" font-weight="700">${name}</text>
        <text x="23" y="297" text-anchor="middle" fill="#f7bd4c" font-size="26" font-weight="800">${flow ? litresLabel(flow.totals[i]) + ' / ' : ''}${litresLabel(goal[i])} l</text></g>`,
        )
        .join('')}
    </svg>`
    buttons.forEach((button, i) => {
      button.querySelector('.water-valve-state').textContent = open[i] ? 'Otevřeno' : 'Zavřeno'
      button.setAttribute('aria-pressed', open[i])
    })
  }
  go.onclick = () => {
    busy(true)
    flow = measure()
    draw()
    flow.active.forEach((i) =>
      stage
        .querySelector(`[data-stream="${i}"]`)
        .animate([{ strokeDasharray: '0 100' }, { strokeDasharray: '100 0' }], 620),
    )
    const missed = names.filter((_, i) => flow.totals[i] !== goal[i])
    const stop = () => clearTimeout(timer)
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      finish(
        missed.length === 0,
        missed.length
          ? 'Jiné množství vody dostaly záhony ' + missed.join(', ') + '.'
          : 'Každý záhon dostal přesně svou dávku!',
        Object.fromEntries(
          gates.map((gate, i) => ['Stavidlo ' + gate, open[i] ? 'otevřené' : 'zavřené']),
        ),
        Object.fromEntries(names.map((name, i) => [name + ' (l)', flow.totals[i]])),
      )
    }, 650)
    signal.addEventListener('abort', stop, { once: true })
  }
  draw()
}

const works = [
  { supply: [[4, 8]], goals: [[0, 6, 6]], swivels: [0] },
  { supply: [[6, 8]], goals: [[4, 7, 3]], swivels: [0, 1] },
  { supply: [[8, 10]], goals: [[9, 9, 0]], swivels: [0, 1] },
  { supply: [[6, 8]], goals: [[2, 6, 4]], meters: [0] },
  { supply: [[7, 7]], goals: [[0, 5.5, 2.5]], meters: [0, 1] },
  { supply: [[7, 7]], goals: [[2.5, 5.5, 3]], meters: [0, 1] },
  { supply: [[0, 8], [6, 0]], goals: [[0, 4, 4], [3, 3, 0]] },
  { supply: [[8, 0], [4, 8]], goals: [[0, 5, 0], [0, 8, 4]], meters: [0] },
  { supply: [[7, 5], [3, 7]], goals: [[2.5, 5, 2.5], [3, 4.5, 1.5]], swivels: [0, 1], meters: [0, 1] },
]
const sources = ['A', 'B']
const phases = ['Ráno', 'Večer']
const workshopBeds = [140, 360, 580]
const workshopTanks = [140, 580]
const routeInk = ['#77e4f2', '#f7bd4c']

function distribute(supply, routes, open, meters, amounts) {
  const values = [0, 0, 0]
  const streams = []
  supply.forEach((litres, source) => {
    const quantity = meters.includes(source) ? Math.min(litres, amounts[source]) : litres
    const connected = feed[routes[source]].filter((bed) => open[bed])
    if (!quantity) return
    connected.forEach((bed) => {
      values[bed] += quantity / connected.length
      streams.push(source + '-' + bed)
    })
  })
  return { values, streams }
}

function mountWorkshop({ stage, controls, level, change, finish, busy, signal }) {
  const { supply, goals, swivels = [], meters = [] } = works[level - levels.length]
  const routes = [0, 1]
  const amounts = [1, 1]
  const open = [false, false, false]
  const double = goals.length > 1
  const render = waterScene(stage, signal, names, true)
  const instruction = [
    swivels.length && 'Přesměruj potrubí na levou nebo pravou dvojici záhonů.',
    meters.length && 'Dávkovač pustí nejvýš nastavený počet litrů.',
    double ? 'Stejné nastavení musí zalít záhony ráno i večer.' : 'Rozděl vodu podle čísel u záhonů.',
  ].filter(Boolean).join(' ')
  controls.classList.add('water-workshop')
  controls.innerHTML = `<p class="mix-instruction">${instruction}</p>
    ${meters.map((source) => `<label>${sources[source]} · l <input id="water-amount-${source}" type="range" min="1" max="${Math.max(...supply.map((values) => values[source]))}" value="1"></label>`).join('')}
    ${swivels.length ? `<div class="mix-routes">${swivels.map((source) =>
      `<div class="mix-switch" role="group" aria-label="Potrubí nádrže ${sources[source]}"><strong>${sources[source]}</strong>
        <button type="button" data-water-route="${source}-0" aria-label="Potrubí ${sources[source]} vlevo">←<span class="mix-route-text"> Vlevo</span></button>
        <button type="button" data-water-route="${source}-1" aria-label="Potrubí ${sources[source]} vpravo"><span class="mix-route-text">Vpravo </span>→</button></div>`).join('')}</div>` : ''}
    <div class="mix-bed-panel" role="group" aria-label="Stavidla záhonů">${names.map((name, i) => `<button type="button" class="water-valve" data-water-bed="${i}" aria-label="Stavidlo ${name}">
      <svg viewBox="0 0 64 34" height="27" aria-hidden="true">
        <path d="M3 17h58" stroke="#718a98" stroke-width="12"/><path d="M3 17h58" stroke="#193242" stroke-width="7"/>
        <path class="water-valve-flow" d="M3 17h58" stroke-width="4"/><circle cx="32" cy="17" r="15" fill="#172f44" stroke="#85a6b8" stroke-width="2"/>
        <path class="water-valve-handle" d="M32 9v16" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      </svg><strong>${name}</strong></button>`).join('')}</div>
    <button type="button" class="primary">${double ? 'Pusť obě várky' : 'Pusť vodu'}</button>`
  const routeButtons = [...controls.querySelectorAll('[data-water-route]')]
  const bedButtons = [...controls.querySelectorAll('[data-water-bed]')]
  routeButtons.forEach((button) => {
    const [source, route] = button.dataset.waterRoute.split('-').map(Number)
    button.onclick = () => {
      if (routes[source] === route) return
      routes[source] = route
      change('Potrubí ' + sources[source], route === 0 ? 'vlevo' : 'vpravo')
      draw()
    }
  })
  bedButtons.forEach((button, i) => {
    button.onclick = () => {
      open[i] = !open[i]
      change(names[i], open[i] ? 'otevřeno' : 'zavřeno')
      draw()
    }
  })
  meters.forEach((source) => {
    const dial = controls.querySelector('#water-amount-' + source)
    dial.oninput = () => {
      amounts[source] = dial.valueAsNumber
      change('Dávka z nádrže ' + sources[source], amounts[source])
      draw()
    }
  })

  function draw(results) {
    const active = results?.flatMap(({ streams }) => streams) ?? []
    const liters = (value) => litresLabel(value) + ' l'
    const quantity = (source, i) => meters.includes(source)
      ? Math.min(amounts[source], supply[i][source])
      : supply[i][source]
    const tankAmount = (source, phase) => meters.includes(source)
      ? `${quantity(source, phase)}/${supply[phase][source]} l`
      : liters(supply[phase][source])
    const tankHeading = (source) => double
      ? supply.map((_, phase) => phases[phase] + ' ' + tankAmount(source, phase)).join(' · ')
      : tankAmount(source, 0)
    render?.({
      branches: routes.flatMap((route, source) => feed[route].map((bed) => ({
        source, bed, open: open[bed], active: active.includes(source + '-' + bed),
      }))),
      valves: names.map((_, bed) => ({ letter: open[bed] ? '↔' : '↕', bed, open: open[bed] })),
      tanks: sources.map((label, source) => label + ' · ' + tankHeading(source)),
      beds: names.map((_, bed) => goals.map((target, phase) => {
        const value = results?.[phase].values[bed]
        return {
          text: (double ? phases[phase] + ' ' : '') + (value == null ? '' : litresLabel(value) + ' / ') + liters(target[bed]),
          ink: value == null ? '#ffe19b' : value === target[bed] ? '#8ff4d7' : '#ffae98',
        }
      })),
      animate: Boolean(results) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    const streamDrawing = routes.flatMap((route, source) => feed[route].map((bed) => {
      const px = workshopBeds[bed] + (source === 0 ? -12 : 12)
      const inlet = workshopTanks[source]
      const line = `M${inlet} 78V${119 + source * 31}H${px}V218`
      const color = routeInk[source]
      const key = source + '-' + bed
      return `<path d="${line}" fill="none" stroke="#173040" stroke-width="18" stroke-linejoin="round"/>
        <path d="${line}" fill="none" stroke="${color}" opacity="${open[bed] ? '.86' : '.38'}" stroke-width="9" stroke-linejoin="round"/>
        ${active.includes(key) ? `<path data-mix-stream d="${line}" pathLength="100" fill="none" stroke="#e9fcff" stroke-width="4" stroke-linejoin="round"/>` : ''}`
    })).join('')
    const description = supply.map((_, i) => `${double ? phases[i] + '. ' : ''}Nádrže ${liters(quantity(0, i))} a ${liters(quantity(1, i))}. ${names.map((name, bed) =>
      `${name}: ${results ? liters(results[i].values[bed]) + ' z ' : ''}${liters(goals[i][bed])}`).join(', ')}.`).join(' ')
    stage.innerHTML = `<svg viewBox="0 0 720 330" role="img" aria-label="${description}">
      <defs><pattern id="water-workshop-grid" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M0 21V0H21" fill="none" stroke="#9cd5d7" stroke-opacity=".14"/></pattern></defs>
      <rect width="720" height="330" rx="24" fill="#26505d"/>
      <rect x="10" y="10" width="700" height="310" rx="18" fill="url(#water-workshop-grid)" stroke="#77a6ae"/>
      <path d="M18 224Q91 209 171 223t156-2 176 3 199-6v92H18Z" fill="#193d42"/>
      ${streamDrawing}
      ${sources.map((label, source) => `<g transform="translate(${workshopTanks[source]} 0)">
        <rect x="-116" y="22" width="232" height="61" rx="14" fill="#1e3c4d" stroke="${routeInk[source]}" stroke-width="2"/>
        <path d="M-111 67q30-12 56-3t55 0 57 0 54 0v9q0 5-9 5h-204q-9 0-9-5Z" fill="${routeInk[source]}" opacity=".35"/>
        <text y="47" text-anchor="middle" fill="#fff" font-size="23" font-weight="800">Nádrž ${label}</text>
        <text y="70" text-anchor="middle" fill="${routeInk[source]}" font-size="${double ? 18 : 23}" font-weight="750">${tankHeading(source)}</text>
      </g>`).join('')}
      ${names.map((name, i) => `<g transform="translate(${workshopBeds[i]} 0)">
        <circle cy="203" r="14" fill="#173246" stroke="${open[i] ? '#77e4f2' : '#8aacba'}" stroke-width="3"/>
        <path d="M${open[i] ? '-6 203h12' : '0 197v12'}" stroke="#fff9eb" stroke-width="4" stroke-linecap="round"/>
        <rect x="-91" y="221" width="182" height="91" rx="11" fill="#183747" stroke="#7bab9e" stroke-width="2"/>
        <path d="M-75 248v-18m0 12q-10-11-15-6 2 7 15 6m0 0q11-11 16-6-2 7-16 6" fill="#70d5a5" stroke="#70d5a5" stroke-width="2" stroke-linecap="round"/>
        <text y="246" text-anchor="middle" fill="#fff" font-size="23" font-weight="800">${name}</text>
        ${goals.map((goal, phase) => {
          const value = results?.[phase].values[i]
          const ink = value == null ? '#ffe19b' : value === goal[i] ? '#8ff4d7' : '#ffae98'
          return `<text y="${double ? 272 + phase * 25 : 289}" text-anchor="middle" fill="${ink}" font-size="${double ? 20 : 29}" font-weight="750">${double ? phases[phase] + ' ' : ''}${value == null ? '' : litresLabel(value) + ' / '}${liters(goal[i])}</text>`
        }).join('')}
      </g>`).join('')}
    </svg>`
    routeButtons.forEach((button) => {
      const [source, route] = button.dataset.waterRoute.split('-').map(Number)
      button.setAttribute('aria-pressed', routes[source] === route)
    })
    bedButtons.forEach((button, i) => button.setAttribute('aria-pressed', open[i]))
  }

  controls.querySelector('.primary').onclick = () => {
    busy(true)
    const results = supply.map((volume) => distribute(volume, routes, open, meters, amounts))
    const misses = results.map(({ values }, i) => names.filter((_, bed) => values[bed] !== goals[i][bed]))
    const success = misses.every((missed) => missed.length === 0)
    draw(results)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reducedMotion ? 0 : 520
    if (duration) stage.querySelectorAll('[data-mix-stream]').forEach((stream) =>
      stream.animate([{ strokeDasharray: '0 100' }, { strokeDasharray: '100 0' }], duration),
    )
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      const failures = misses.flatMap((missed, i) => missed.length ? [
        `${double ? phases[i] + ' · ' : ''}${missed.join(', ')}`,
      ] : [])
      finish(success,
        success
          ? double ? 'Ráno i večer dostal každý záhon svou dávku!' : 'Každý záhon dostal svou dávku!'
          : `Jiné množství dostaly záhony ${failures.join(' · ')}.`,
        {
          ...Object.fromEntries(names.map((name, i) => [name, open[i] ? 'otevřeno' : 'zavřeno'])),
          ...Object.fromEntries(swivels.map((source) => ['Potrubí ' + sources[source], routes[source] ? 'vpravo' : 'vlevo'])),
          ...Object.fromEntries(meters.map((source) => ['Dávka z nádrže ' + sources[source], amounts[source]])),
        },
        Object.fromEntries(results.flatMap(({ values }, i) => names.map((name, bed) =>
          [`${double ? phases[i] + ' · ' : ''}${name} (l)`, values[bed]]))),
      )
    }, duration)
    const stop = () => clearTimeout(timer)
    signal.addEventListener('abort', stop, { once: true })
  }
  draw()
}
