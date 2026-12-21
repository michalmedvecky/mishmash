import { islandScene } from './island-scene.js'

const parts = {
  body: [
    ['Prkno', 1, 0, 1, 1],
    ['Člun', 3, 0, 0, 3],
    ['Podvozek', 0, 0, 3, 3],
  ],
  top: [
    ['Plachta', 2, 1, 0, 2],
    ['Křídla', 0, 3, 1, 3],
    ['Balón', 1, 2, 0, 1],
  ],
  drive: [
    ['Vrtule', 1, 2, 1, 2],
    ['Pádla', 3, 0, 0, 2],
    ['Motor', 1, 1, 3, 4],
  ],
}
const destinations = [
  { name: 'Zátoka', skill: 'Plavba', x: 220, y: 233, color: '#12a595' },
  { name: 'Maják', skill: 'Vzlet', x: 388, y: 75, color: '#f7bd4c' },
  { name: 'Zahrada', skill: 'Jízda', x: 568, y: 177, color: '#9ccac6' },
]
const voyages = [
  { budget: 7, first: [2, 3, 3], second: [4, 4, 3], via: [1, 2, 0] },
  { budget: 7, first: [3, 4, 4], second: [4, 4, 3], via: [2, 0, 1] },
  { budget: 8, first: [4, 4, 4], second: [5, 4, 4], via: [1, 2, 0] },
  { budget: 8, first: [3, 6, 6], second: [7, 4, 2], via: [1, 0, 0], swap: true },
  { budget: 9, first: [3, 7, 5], second: [7, 3, 4], via: [1, 0, 0], swap: true },
  { budget: 10, first: [4, 6, 4], second: [7, 5, 5], via: [1, 0, 0], swap: true },
  { budget: 7, first: [2, 3, 2], second: [4, 3, 3], via: [1, 2, 0], parcel: [2, 1, 1] },
  { budget: 8, first: [3, 3, 4], second: [4, 3, 4], via: [1, 0, 1], parcel: [2, 2, 1] },
  { budget: 11, first: [5, 7, 5], second: [3, 2, 3], via: [2, 0, 0], swap: true, parcel: [2, 2, 2] },
]
const labels = [
  ['goal', 'Cíl'],
  ['body', 'Základ'],
  ['top', 'Nástavba'],
  ['drive', 'Pohon'],
]

function machine(values, x, y, parcel = false) {
  return `<g transform="translate(${x} ${y})" stroke="#47345e" stroke-width="3" stroke-linejoin="round">
    ${['<path d="M-25 1H25L19 9H-19Z" fill="#f0a35f"/>', '<path d="M-27 0H27Q20 16 15 16H-15Q-22 16-27 0Z" fill="#12a595"/>', '<rect x="-24" y="-2" width="48" height="12" rx="4" fill="#98bfcc"/><circle cx="-16" cy="12" r="6"/><circle cx="16" cy="12" r="6"/>'][values.body]}
    ${['<path d="M-5-3V-38L19-5Z" fill="#f7bd4c"/>', '<path d="M-6-4l-21-19h24l10 8l23-8L13-4Z" fill="#f7bd4c"/>', '<path d="M-5-3l-7-19h23L6-3" fill="none"/><ellipse cy="-31" rx="17" ry="15" fill="#12a595"/>'][values.top]}
    ${['<path d="M25 0h8m0-10v20" fill="none"/>', '<path d="M-17 1l17 15m-4-1l6 5" stroke="#7d513e" stroke-width="5"/>', '<rect x="14" y="-12" width="13" height="11" rx="3" fill="#93bbc2"/>'][values.drive]}
    ${parcel ? '<rect x="-25" y="-18" width="17" height="16" rx="2" fill="#f9ba68"/><path d="M-21-16l9 12m0-12-9 12" stroke="#90613b" stroke-width="1.5"/>' : ''}
    </g>`
}

function partSelectors(values, advanced = false) {
  return labels.map(([key, label]) => {
    const names = key === 'goal'
      ? destinations.map(({ name, skill }) => advanced ? name : `${name} · ${skill}`)
      : parts[key].map(([name, water, air, ground, price]) => `${name} · ${water}/${air}/${ground} · ${price} 🪙`)
    return `<label>${label} <select name="${key}">${names.map((name, i) => `<option value="${i}" ${values[key] === i ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`
  }).join('')
}

const skillScenes = [
  '<path d="M0 211q36-29 72 0t72 0t72 0t72 0v100H0Z" fill="#287c8b"/><path d="M20 241q12-9 24 0t24 0m55 13q12-9 24 0t24 0m45-27q12-9 24 0t24 0" fill="none" stroke="#7ed6d5" stroke-width="5" stroke-linecap="round"/>',
  '<path d="M20 179q12-26 35-13q20-37 47 2q20-16 39 11Z M163 218q18-20 35-13q16-32 41-4q15-9 30 17Z" fill="#87b6bd" opacity=".7"/><path d="M11 268 81 213l39 42 46-27 123 58v25H0Z" fill="#38697a"/>',
  '<path d="M0 311V226q52-29 98-16t101-10q38-19 89-10v121Z" fill="#4a7263"/><path d="M0 250q60-37 115-27t173-18" fill="none" stroke="#deaf6f" stroke-width="19"/><path d="M0 250q60-37 115-27t173-18" fill="none" stroke="#fbe3ab" stroke-width="2" stroke-dasharray="8 8"/>',
]
const driveSymbols = [
  '<path d="M16 5v18M6 14h20" stroke="#bcebe8" stroke-width="4" stroke-linecap="round"/><circle cx="16" cy="14" r="4" fill="#f7bd4c"/>',
  '<path d="M6 5l20 18M26 5 6 23" stroke="#f7bd4c" stroke-width="3"/><path d="m4 18 6 4-5 5-4-4m23-1 6-4 3 6-4 4" fill="#dca560"/>',
  '<rect x="5" y="9" width="22" height="14" rx="4" fill="#a0c6d2"/><path d="M10 13v6m6-6v6m6-6v6" stroke="#19384a" stroke-width="2"/><path d="M11 9V5h9" fill="none" stroke="#f7bd4c"/>',
]

function mountVoyage({ stage, controls, level, change, finish, busy, signal }) {
  const { budget, first, second, via, swap, parcel } = voyages[level - 6]
  const values = { body: 0, top: 0, drive: 0, goal: 2 }
  // The station selection is a separate planned drive, including keeping the original drive.
  const render = islandScene(stage, signal, destinations, true)
  let replacement = 0
  const mission = () => {
    const goal = values.goal
    const finalDrive = swap ? replacement : values.drive
    const base = parts.body[values.body]
    const top = parts.top[values.top]
    const startDrive = parts.drive[values.drive]
    const endDrive = parts.drive[finalDrive]
    const changedDrive = finalDrive !== values.drive
    const cost = base[4] + top[4] + startDrive[4] + (changedDrive ? endDrive[4] : 0)
    const penalty = parcel?.[goal] ?? 0
    const legs = [
      { skill: via[goal], need: first[goal], drive: startDrive, penalty: 0 },
      { skill: goal, need: second[goal], drive: endDrive, penalty },
    ].map(({ skill, need, drive, penalty }) => ({
      skill, need, have: Math.max(0, base[skill + 1] + top[skill + 1] + drive[skill + 1] - penalty),
    }))
    return { goal, legs, cost, penalty, finalDrive }
  }
  const draw = ({ goal, legs, cost, penalty, finalDrive } = mission(), progress = 0) => {
    const x = 70 + 580 * progress
    const y = 203 - Math.sin(Math.PI * (progress * 2 % 1)) * (legs[progress >= .5 ? 1 : 0].skill === 1 ? 34 : 9)
    const delivered = progress >= .5
    const state = { ...values, drive: delivered ? finalDrive : values.drive }
    render?.({ values: state, progress, legs, cost, budget, penalty, parcel })
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img"
      aria-label="Cena ${cost} z ${budget} mincí. ${legs.map(({ skill, need, have }, i) => `Úsek ${i + 1}, ${destinations[skill].skill}, stroj má ${have} a potřebuje ${need}.`).join(' ')} ${penalty ? 'Zásilka na druhém úseku ubere ' + penalty + ' bodů.' : ''}">
      <defs><linearGradient id="voyage-sky" x2="0%" y2="100%"><stop stop-color="#15304b"/><stop offset="1" stop-color="#31566b"/></linearGradient></defs>
      <rect width="720" height="330" fill="url(#voyage-sky)"/><circle cx="647" cy="115" r="43" fill="#f3b354" opacity=".72"/>
      ${legs.map(({ skill }, i) => `<g transform="translate(${72 + 290 * i} 0)">${skillScenes[skill]}</g>`).join('')}
      <path d="M0 254Q29 209 82 223l23 107H0ZM309 248q11-33 51-33t52 33l-20 42h-63ZM614 330l24-107q53-14 82 31v76Z" fill="#bc8b5e" stroke="#e9b374" stroke-width="5"/>
      <path d="M51 204H665" stroke="#e2ece4" stroke-width="3" stroke-dasharray="6 10" opacity=".67"/>
      <g transform="translate(360 202)">
        <path d="M-36 15h72m-60 0v22m48-22v22" stroke="#6b4c49" stroke-width="6" stroke-linecap="round"/>
        ${parcel && !delivered ? '<rect x="-23" y="-12" width="46" height="26" rx="5" fill="#f8b96d" stroke="#6d564b" stroke-width="3"/><path d="M-14-10l28 22m0-22-28 22" stroke="#a06b41" stroke-width="3"/>' : ''}
        <text y="75" text-anchor="middle" fill="#fff1cd" font-weight="800" font-size="24">Zastávka</text>
        ${parcel ? `<text y="102" text-anchor="middle" fill="#fff1cd" font-weight="750" font-size="21">Zásilka −${penalty}</text>` : ''}
      </g>
      ${legs.map(({ skill, need, have }, i) => `<g transform="translate(${169 + 382 * i} 50)">
        <rect x="-128" y="-24" width="256" height="64" rx="17" fill="#142b40" stroke="${destinations[skill].color}" stroke-width="2"/>
        <text y="3" text-anchor="middle" fill="#ecf8e9" font-size="25" font-weight="800">${destinations[skill].skill}</text>
        <text y="28" text-anchor="middle" fill="#ecf8e9" font-size="21" font-weight="650">${have} z ${need} bodů</text>
      </g>`).join('')}
      <g transform="translate(360 53)">
        <circle cy="-12" r="12" fill="#f4bc62" stroke="#ffe0a2" stroke-width="3"/><path d="M0-18v12" stroke="#a77943" stroke-width="3"/>
        <text y="20" text-anchor="middle" fill="#ffe5ab" font-size="24" font-weight="800">${cost} / ${budget}</text>
      </g>
      <path d="M652 185v-45l36 8-36 12" fill="#f7bd4c" stroke="#8c6451" stroke-width="3"/>
      <text x="654" y="278" text-anchor="middle" fill="#fff1cd" font-weight="800" font-size="24">${destinations[goal].name}</text>
      ${machine(state, x, y, !!parcel && delivered)}
      </svg>`
  }

  controls.innerHTML = `<p>Vyber cíl a sestav stroj do ${budget} mincí. Čísla u dílů jsou plavba, vzlet a jízda.
    ${swap ? 'Na zastávce můžeš dokoupit jiný pohon.' : ''}
    ${parcel ? 'Na zastávce nabereš zásilku. Ubírá body pro druhý úsek.' : ''}</p>
    ${partSelectors(values, true)}
    ${swap ? `<div class="illustrated-switch travel-switch" role="group" aria-label="Pohon po zastávce">
      <span class="switch-title">Pohon po zastávce</span>
      <div class="switch-choices" style="--choices:3">
      ${parts.drive.map(([name, water, air, ground, price], i) => `<button type="button" data-replacement="${i}" aria-pressed="${i === replacement}">
        <svg viewBox="0 0 32 28" aria-hidden="true">${driveSymbols[i]}</svg><span>${name}</span><small>${water}/${air}/${ground} · ${price} 🪙</small></button>`).join('')}
      </div></div>` : ''}
    <button type="button" class="primary">Vyraz</button>`
  for (const [key] of labels) {
    controls.querySelector(`[name="${key}"]`).addEventListener('change', (event) => {
      values[key] = Number(event.target.value)
      change(key, values[key])
      draw()
    }, { signal })
  }
  const buttons = controls.querySelectorAll('[data-replacement]')
  for (const button of buttons) button.addEventListener('click', () => {
    const drive = Number(button.dataset.replacement)
    if (drive === replacement) return
    replacement = drive
    change('Pohon po zastávce', parts.drive[drive][0])
    for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button))
    draw()
  }, { signal })
  controls.querySelector('.primary').addEventListener('click', () => {
    const trip = mission()
    const { goal, legs, cost, finalDrive } = trip
    const failure = legs.findIndex(({ have, need }) => have < need)
    const success = cost <= budget && failure < 0
    const distance = cost > budget ? 0 : [.24, .73][failure] ?? 1
    const state = { ...values, ...(swap ? { 'Pohon po zastávce': parts.drive[finalDrive][0] } : {}) }
    const result = { cíl: destinations[goal].name, cena: cost, 'První úsek': legs[0].have, 'Druhý úsek': legs[1].have }
    const message = () => {
      if (success) return `Stroj zvládl oba úseky a dorazil do cíle ${destinations[goal].name}. Cena ${cost} z ${budget} mincí.`
      if (cost > budget) return `Na sestavu nemáš dost mincí. Cena ${cost} z ${budget}. Zkus levnější díl.`
      const { have, need, skill } = legs[failure]
      return `Stroj se zastavil na úseku ${failure + 1}. ${destinations[skill].skill} má ${have} bodů a potřebuje ${need}.`
    }
    busy(true)
    let start
    const animate = (now) => {
      if (signal.aborted) return
      start ??= now
      const elapsed = Math.min(1, (now - start) / 850)
      // Pause briefly at the station so the changed drive and parcel are visible.
      const progress = elapsed < .48 ? elapsed / .96 : elapsed < .62 ? .5 : .5 + (elapsed - .62) / .76
      draw(trip, Math.min(distance, progress))
      if (elapsed < 1) requestAnimationFrame(animate)
      else finish(success, message(), state, result)
    }
    requestAnimationFrame(animate)
  }, { signal })
  draw()
}

export function mount(context) {
  const { stage, controls, level, change, finish, busy, signal } = context
  if (level >= 6) return mountVoyage(context)
  const values = { body: 0, top: 0, drive: 0, goal: 2 }
  const budget = [7, 8, 8, 7, 8, 8][level]
  const requirements = [
    [
      [4, 1, 0],
      [1, 4, 0],
      [0, 2, 4],
    ],
    [
      [5, 2, 0],
      [2, 4, 1],
      [0, 2, 5],
    ],
    [
      [4, 3, 1],
      [2, 5, 1],
      [1, 2, 4],
    ],
    [
      [5, 4, 1],
      [3, 4, 2],
      [3, 3, 4],
    ],
    [
      [6, 3, 1],
      [1, 5, 5],
      [2, 4, 5],
    ],
    [
      [8, 1, 0],
      [4, 5, 2],
      [5, 3, 3],
    ],
  ][level]
  const stats = () => {
    const chosen = Object.entries(parts).map(([key, choices]) => choices[values[key]])
    return [1, 2, 3, 4].map((index) => chosen.reduce((sum, part) => sum + part[index], 0))
  }
  const render = islandScene(stage, signal, destinations)
  const draw = (progress = 0) => {
    render?.({ values, progress })
    const goal = destinations[values.goal]
    const x = 120 + (goal.x - 120) * progress
    const y = 266 + (goal.y - 266) * progress - Math.sin(Math.PI * progress) * 30
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa ostrova se zátokou, majákem a zahradou">
      <defs><linearGradient id="island-sea" x2="0%" y2="100%"><stop stop-color="#144252"/><stop offset="1" stop-color="#142b40"/></linearGradient><pattern id="island-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#90c1c6" stroke-opacity=".23"/></pattern></defs>
      <rect width="720" height="330" fill="url(#island-sea)"/><rect width="720" height="330" fill="url(#island-grid)"/>
      <path d="M14 166q12-9 24 0t24 0m125-62q9-7 18 0t18 0m405-35q11-8 22 0t22 0m-34 232q12-9 24 0t24 0m-276-15q9-8 18 0t18 0" fill="none" stroke="#83c7bd" stroke-width="2" stroke-opacity=".52" stroke-linecap="round"/>
      <g transform="translate(95 101)" fill="none" stroke="#76aeb4" stroke-width="1.5"><circle r="41"/><circle r="31"/><path d="M-50 0H50M0-50V50M0-31L8-7L31 0L8 7L0 31L-8 7L-31 0L-8-7Z" fill="#25495a"/><path d="M0-31L8-7L0 0Z" fill="#f7bd4c"/></g>
      <path d="M120 266Q198 122 ${goal.x} ${goal.y}" fill="none" stroke="#f7bd4c" stroke-dasharray="7 7" opacity=".8"/>
      <path d="M258 297Q311 232 255 193Q222 161 274 137Q314 123 310 96Q303 25 391 26Q457 22 482 90Q485 113 563 103Q622 104 656 162Q700 231 602 262Q558 277 445 265Q391 255 359 295Q307 323 258 297Z" fill="#ce9c54" stroke="#f7bd4c" stroke-width="9"/>
      <path d="M291 276Q331 228 284 191Q256 168 292 152Q341 131 334 94Q327 47 388 45Q438 40 458 98Q475 138 549 124Q595 119 632 168Q664 223 593 239Q547 250 457 239Q389 230 340 276Z" fill="#148879"/>
      <path d="M288 187q28-22 53-18t56-17t47-19m-130 72q25-22 58-19t56-14m-84 47q24-18 54-18t46-14m-101 55q20-16 56-23" stroke="#bce5c0" stroke-opacity=".52" fill="none" stroke-width="2"/>
      <path d="M333 143l16-27l14 27zm37-19l13-20l15 20zm84 67l12-21l14 21z" fill="#246c63"/>
      <path d="M333 143l16-27l3 13m101 62l13-21l3 11" fill="none" stroke="#a9d8b8" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>
      <path d="M483 153q18 36 42 23q28-14 53 24" fill="none" stroke="#eacb87" stroke-width="13" stroke-linecap="round"/>
      <path d="M15 248q63-28 122 9l21 73H0Z" fill="#be9059"/>
      <path d="M81 264H136M81 273H136" stroke="#84594e" stroke-width="7" stroke-linecap="round"/>
      <path d="M197 233q11-10 22 0t22 0m-36 11q12-8 23 0" fill="none" stroke="#e4ffff" stroke-width="4" stroke-linecap="round"/>
      <path d="M392 62l111-41l-87 67z" fill="#ffdb8d" opacity=".18"/>
      <path d="M375 103l6-48h18l6 48z" fill="#fff0c2" stroke="#523454" stroke-width="3"/><path d="M376 86h26l2 11h-29m3-35h23l2 12h-26" fill="#c1813c"/>
      <path d="M376 56l14-17l14 17z" fill="#142b40"/>
      <path d="M544 173l11-19l12 19h-5v12h-14v-12zm28-8l13-23l15 23h-9v17h-10v-17z" fill="#357e6f"/>
      ${destinations
        .map(
          (
            { name, x: targetX, y: targetY, color },
            i,
          ) => `<g transform="translate(${targetX} ${targetY})">
        ${i === values.goal ? '<circle r="23" fill="none" stroke="#f7bd4c" stroke-width="4" stroke-dasharray="4 4"/>' : ''}
        <rect x="-47" y="24" width="94" height="27" rx="13" fill="${color}" stroke="#43516b" stroke-width="2"/>
        <text y="43" text-anchor="middle" fill="#212f48" font-size="20" font-weight="800">${name}</text>
      </g>`,
        )
        .join('')}
      ${machine(values, x, y)}
      </svg>`
  }
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">Vyber cíl a sestav stroj do ${budget} mincí. Tři čísla u dílů znamenají plavbu, vzlet a jízdu.</p>` +
    partSelectors(values) +
    '<p data-route style="flex-basis:100%;margin:0;text-align:center" aria-live="polite"></p>' +
    '<button type="button" class="primary">Vyraz</button>'
  const route = controls.querySelector('[data-route]')
  const updateRoute = () => {
    const required = requirements[values.goal]
    const [water, air, ground, cost] = stats()
    route.textContent = `${destinations[values.goal].name} vyžaduje ${required
      .map((value, i) => `${destinations[i].skill.toLowerCase()} ${value}`)
      .filter((_, i) => required[i] > 0)
      .join(' a ')}. Tvůj stroj má ${water}/${air}/${ground} bodů. Cena ${cost} z ${budget} mincí.`
  }
  for (const [key] of labels) {
    controls.querySelector(`[name="${key}"]`).addEventListener(
      'change',
      (event) => {
        values[key] = Number(event.target.value)
        change(key, values[key])
        updateRoute()
        draw()
      },
      { signal },
    )
  }
  controls.querySelector('button').addEventListener(
    'click',
    () => {
      const state = { ...values }
      const [water, air, ground, cost] = stats()
      const totals = [water, air, ground]
      const goal = destinations[state.goal]
      const required = requirements[state.goal]
      const missing = required.map((value, i) => Math.max(0, value - totals[i]))
      const success = cost <= budget && !missing.some(Boolean)
      const feedback = [
        cost > budget ? `Přes rozpočet o ${cost - budget}. Zkus levnější díl.` : '',
        ...missing.flatMap((points, i) =>
          points ? [`${destinations[i].skill} ${totals[i]}/${required[i]}`] : [],
        ),
      ]
        .filter(Boolean)
        .join(' · ')
      busy(true)
      let first
      const animate = (now) => {
        if (signal.aborted) return
        first ??= now
        const progress = Math.min(1, (now - first) / 610)
        draw(progress * (success ? 1 : cost > budget ? 0 : 0.58))
        if (progress < 1) requestAnimationFrame(animate)
        else
          finish(
            success,
            success
              ? `Stroj dorazil do cíle ${goal.name}. Stál ${cost} z ${budget} mincí.`
              : `Cesta zatím nevyšla. ${feedback}`,
            state,
            { plavba: totals[0], vzlet: totals[1], jízda: totals[2], cíl: goal.name, cena: cost },
          )
      }
      requestAnimationFrame(animate)
    },
    { signal },
  )
  updateRoute()
  draw()
}
