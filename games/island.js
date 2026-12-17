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

export function mount({ stage, controls, level, change, finish, busy, signal }) {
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
  const draw = (progress = 0) => {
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
      <g transform="translate(${x} ${y})" stroke="#47345e" stroke-width="3" stroke-linejoin="round">
        ${['<path d="M-25 1H25L19 9H-19Z" fill="#f0a35f"/>', '<path d="M-27 0H27Q20 16 15 16H-15Q-22 16-27 0Z" fill="#12a595"/>', '<rect x="-24" y="-2" width="48" height="12" rx="4" fill="#98bfcc"/><circle cx="-16" cy="12" r="6"/><circle cx="16" cy="12" r="6"/>'][values.body]}
        ${['<path d="M-5-3V-38L19-5Z" fill="#f7bd4c"/>', '<path d="M-6-4l-21-19h24l10 8l23-8L13-4Z" fill="#f7bd4c"/>', '<path d="M-5-3l-7-19h23L6-3" fill="none"/><ellipse cy="-31" rx="17" ry="15" fill="#12a595"/>'][values.top]}
        ${['<path d="M25 0h8m0-10v20" fill="none"/>', '<path d="M-17 1l17 15m-4-1l6 5" stroke="#7d513e" stroke-width="5"/>', '<rect x="14" y="-12" width="13" height="11" rx="3" fill="#93bbc2"/>'][values.drive]}
      </g></svg>`
  }
  const labels = [
    ['goal', 'Cíl'],
    ['body', 'Základ'],
    ['top', 'Nástavba'],
    ['drive', 'Pohon'],
  ]
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">Vyber cíl a sestav stroj do ${budget} mincí. Tři čísla u dílů znamenají plavbu, vzlet a jízdu.</p>` +
    labels
      .map(([key, label]) => {
        const names =
          key === 'goal'
            ? destinations.map(({ name, skill }) => `${name} · ${skill}`)
            : parts[key].map(
                ([name, water, air, ground, price]) =>
                  `${name} · ${water}/${air}/${ground} · ${price} 🪙`,
              )
        return `<label>${label} <select name="${key}">${names.map((name, i) => `<option value="${i}" ${values[key] === i ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`
      })
      .join('') +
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
