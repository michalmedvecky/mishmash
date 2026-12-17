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
  const { goal, capacity } = levels[level]
  const open = gates.map(() => false)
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
