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
export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const { gates, wind, radius } = routes[level]
  const state = { angle: 2, power: 2 }
  const x = (u) => 78 + 605 * u
  const y = (u) => 247 - (270 + 70 * state.angle) * u + (650 - 70 * state.power + wind) * u * u
  const trees = Array.from({ length: 58 }, (_, i) => {
    const h = 14 + ((i * 47) % 44)
    return `<path transform="translate(${i * 13} ${288 + 25 * Math.sin(i / 9)})" d="M-11 0L-5 -14H-9L0 -${h}L10 -12H6L12 0Z"/>`
  }).join('')
  stage.innerHTML = `<svg viewBox="0 0 720 330" role="img" aria-label="Letová dráha přes horské průsmyky">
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
 <text x="104" y="37" text-anchor="middle" fill="#fff4cb" font-size="20" font-weight="800">${['Bezvětří', '← Protivítr', '← Silný vítr', '← Prudký vítr', '← Ostrý vítr', '← Vichr'][level]}</text>
 <path id="trace" fill="none" stroke="#fff" stroke-dasharray="3 9" stroke-linecap="round" stroke-width="4"/>
 ${gates.map(([u, h], i) => `<g transform="translate(${x(u)},${h})"><circle r="${radius}" fill="#fff" fill-opacity=".09" stroke="#122d43" stroke-width="10"/><circle class="gate" r="${radius}" fill="none" stroke="#ffca51" stroke-width="6" stroke-dasharray="10 3"/><text y="${radius + 26}" text-anchor="middle" font-size="20" stroke="#123248" stroke-width="5" paint-order="stroke" fill="white">${i + 1}</text></g>`).join('')}
 <g id="plane" stroke="#102c42" stroke-width="2.5" stroke-linejoin="round">
 <path fill="#fcb93b" d="M-43 0L-52 -20H-39L-24 -6L25 -10Q43 -6 33 7L5 12L-42 6Z"/>
 <path fill="#de4a29" d="M19 -10L31 -9L32 8L21 10Z"/>
 <path fill="#93e1e3" d="M-11 -7L0 -20H13L20 -10Z"/>
 <path fill="#ffb629" d="M-6 2L-32 19L-15 20L13 5Z"/>
 <path d="M39 -17V18" stroke-width="4"/></g>
 </svg>`
  controls.innerHTML = `<p>Proleť středem všech kruhů. Větší sklon tě zvedne výš, silnější motor prodlouží let.</p>
 <label>Sklon <input type="range" min="1" max="6" value="2" name="angle"><output>2</output></label>
 <label>Motor <input type="range" min="1" max="6" value="2" name="power"><output>2</output></label>
 <button class="primary">Vzlétnout</button>`
  const plane = stage.querySelector('#plane')
  const rings = [...stage.querySelectorAll('.gate')]
  function place(u) {
    const angle = (Math.atan2(y(u + 0.001) - y(u), 0.605) * 180) / Math.PI
    plane.setAttribute('transform', `translate(${x(u)},${y(u)}) rotate(${angle * 0.64}) scale(.78)`)
  }
  place(0)
  for (const input of controls.querySelectorAll('input'))
    input.oninput = () => {
      state[input.name] = input.valueAsNumber
      input.nextElementSibling.textContent = input.value
      change(input.name, input.valueAsNumber)
      place(0)
    }
  controls.querySelector('button').onclick = () => {
    busy(true)
    rings.forEach((r) => r.setAttribute('stroke', '#ffca51'))
    const diffs = gates.map(([u, h]) => Math.round(y(u) - h))
    const miss = diffs.findIndex((d) => Math.abs(d) > radius)
    const start = performance.now()
    function frame(t) {
      if (signal.aborted) return
      const u = Math.min(1, Math.max(0, (t - start) / 1650))
      place(u)
      gates.forEach(([at], i) => {
        if (u >= at)
          rings[i].setAttribute('stroke', Math.abs(diffs[i]) <= radius ? '#6fffbc' : '#ff623f')
      })
      if (u < 1) return requestAnimationFrame(frame)
      stage
        .querySelector('#trace')
        .setAttribute(
          'd',
          'M' + Array.from({ length: 101 }, (_, i) => [x(i / 100), y(i / 100)].join(',')).join('L'),
        )
      const message =
        miss < 0
          ? 'Čistý průlet všemi kruhy!'
          : `U kruhu ${miss + 1} bylo letadlo moc ${diffs[miss] > 0 ? 'nízko' : 'vysoko'}. Porovnej stopu s dalšími kruhy.`
      if (miss >= 0) place(0)
      finish(miss < 0, message, state, { odchylky: diffs.join(',') })
    }
    requestAnimationFrame(frame)
  }
}
