import { marbleScene } from './marble-scene.js'

const targets = [271, 442, 498, 478, 433, 542]
const tolerances = [6, 6, 6, 5, 4, 3]
const surfaces = {
  gum: { name: 'Guma', distance: 27, color: '#f7bd4c' },
  wood: { name: 'Dřevo', distance: 36, color: '#df905d' },
  metal: { name: 'Kov', distance: 44, color: '#74bfda' },
}

const rampSites = [292, 355, 418]
const pads = [0, 38, 76]
const advanced = [
  { target: 480, tolerance: 17, box: [374, 32] },
  { target: 533, tolerance: 10, box: [393, 42] },
  { target: 566, tolerance: 8, box: [461, 47] },
  { target: 483, tolerance: 13, mat: 400 },
  { target: 504, tolerance: 5, mat: 420 },
  { target: 484, tolerance: 4, mat: 453 },
  { target: 551, tolerance: 11, wall: 566 },
  { target: 537, tolerance: 8, wall: 542 },
  { target: 564, tolerance: 5, box: [386, 40], mat: 490, wall: 575 },
]

// The flat-track budget is the distance the ball could still roll on a bare
// surface. The little ramp, felt and bumper each use some of that budget.
function rollCourse(route, material, height, ramp, brake) {
  let at = 190
  let left = material.distance * height
  const legs = []
  let fault = ''
  let bounced = false
  let jumped = false
  function move(to, lift = 0, end = 1) {
    if (at !== to) legs.push({ from: at, to, lift, end })
    at = to
  }
  function approach(to) {
    const distance = Math.min(left, to - at)
    left -= distance
    move(at + distance)
    return at === to
  }
  function outcome() {
    return { legs, stop: at, fault, bounced, jumped }
  }
  function rollOut() {
    move(at + left)
    return outcome()
  }
  if (route.box) {
    const [center, boxHeight] = route.box
    const front = center - 25
    const back = center + 25
    const rampAt = rampSites[ramp]
    if (rampAt >= front) {
      if (approach(front)) fault = 'Kulička narazila do krabice. Dej můstek před ni.'
      return outcome()
    }
    if (!approach(rampAt)) return rollOut()
    const jump = Math.min(left, 58 + 0.58 * left)
    const lift = 36 + 0.17 * left
    const aboveBox = x => {
      const t = (x - at) / jump
      return 4 * lift * t * (1 - t) >= boxHeight
    }
    const contact = Array.from({ length: 11 }, (_, i) => front + (back - front) * i / 10)
      .find(x => x <= at + jump && !aboveBox(x))
    if (contact != null) {
      move(contact, lift, (contact - at) / jump)
      fault = 'Kulička ťukla do krabice. Změň polohu můstku nebo rychlost kuličky.'
      return outcome()
    }
    move(at + jump, lift)
    left = Math.max(0, left - jump - 18)
    jumped = at > back
    if (!jumped) {
      if (approach(front)) fault = 'Kulička přistála před krabicí. Zkus delší skok.'
      return outcome()
    }
  }
  if (route.mat && pads[brake]) {
    const start = Math.max(at, route.mat)
    const end = route.mat + pads[brake]
    if (start < end && approach(start)) {
      const length = Math.min(end - start, left / 2)
      move(at + length)
      left -= length * 2
    }
  }
  if (route.wall && approach(route.wall) && left > 0) {
    bounced = true
    left *= 0.66
    move(at - left)
    return outcome()
  }
  return rollOut()
}

function advancedMarbleOptions(key, label, names, current) {
  return `<fieldset class="air-switch" aria-label="${label}"><span>${label}</span>${names.map((name, i) =>
    `<button type="button" data-air-${key}="${i}" aria-pressed="${i === current}">${name}</button>`).join('')}</fieldset>`
}
function courseArt(route) {
  const box = route.box && `<g transform="translate(${route.box[0] - 12} ${258 - route.box[1]})">
    <rect data-box width="24" height="${route.box[1]}" rx="2" fill="#c5784d" stroke="#382d32" stroke-width="3"/>
    <path d="M4 4L20 ${route.box[1] - 4}M20 4L4 ${route.box[1] - 4}" fill="none" stroke="#ffe0a2" stroke-width="2"/>
    <text class="air-svg-label" x="12" y="-10" text-anchor="middle">Krabice</text>
  </g>`
  return `${box || ''}
   ${route.box ? `<g><path data-ramp fill="#5edcca" stroke="#132b42" stroke-width="3"/>
    ${rampSites.map((x, i) => `<text class="air-svg-label" x="${x}" y="320" text-anchor="middle">${i + 1}</text>`).join('')}</g>` : ''}
   ${route.mat ? `<g transform="translate(${route.mat} 0)"><rect data-mat y="249" height="11" rx="3" fill="#e986c8" stroke="#67274c" stroke-width="2"/>
    <text class="air-svg-label" x="64" y="319" text-anchor="middle">Brzdná rohož</text></g>` : ''}
   ${route.wall ? `<g transform="translate(${route.wall + 13} 0)">
    <rect data-wall x="0" y="164" width="18" height="96" rx="5" fill="#74bfda" stroke="#163447" stroke-width="3"/>
    <path d="M4 181h11M4 196h11M4 211h11M4 226h11M4 241h11" stroke="#c3e9ee" stroke-width="3"/>
    <text class="air-svg-label" x="16" y="121" text-anchor="middle">Odraz</text>
   </g>` : ''}
   <path data-roll-trace fill="none" stroke="#fff4c9" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 7"/>
   <circle data-stop-pip cy="279" r="6" fill="#fff4c9" visibility="hidden"/>`
}

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const route = advanced[level - targets.length]
  const target = route ? route.target : targets[level]
  const tolerance = route ? route.tolerance : tolerances[level]
  let ramp = 0
  let brake = 0
  const brief = !route ? 'Změň výšku rampy i povrch dráhy. Dostaň střed kuličky mezi zlaté rysky.'
    : route.box && route.wall ? 'Přeskoč krabici, uprav rychlost rohoží a po odrazu zastav u zlatých rysek.'
    : route.box ? 'Posuň můstek. Přeskoč krabici a zastav mezi zlatými ryskami.'
    : route.mat ? 'Rohož kuličku přibrzdí. Vyber délku a zastav mezi zlatými ryskami.'
    : 'Doraz až ke stěně. Tam se kulička odrazí zpět. Zastav mezi zlatými ryskami až cestou zpátky.'
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Kuličková dráha s cílovou zónou">
    <defs><radialGradient id="marble-shine" cx=".35" cy=".28"><stop stop-color="#fff5c3"/><stop offset="1" stop-color="#e4802e"/></radialGradient></defs>
    <defs>
      <linearGradient id="marble-wall" x2="0%" y2="100%"><stop stop-color="#27495e"/><stop offset="1" stop-color="#122b3e"/></linearGradient>
      <linearGradient id="marble-floor" x2="0%" y2="100%"><stop stop-color="#31566a"/><stop offset="1" stop-color="#183649"/></linearGradient>
      <pattern id="marble-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#90b4cc" stroke-opacity=".23"/></pattern>
      <pattern id="marble-hatch" width="10" height="10" patternUnits="userSpaceOnUse"><path d="m0 10 10-10" stroke="#142b40" stroke-width="2" opacity=".66"/></pattern>
    </defs>
    <rect width="720" height="330" rx="26" fill="url(#marble-wall)"/>
    <path d="M21 21H699V315H21Z" fill="url(#marble-grid)"/>
    <path d="M264 126V47Q264 29 282 29H436Q454 29 454 47V126Z" fill="#203c51" stroke="#7999a9" stroke-opacity=".5" stroke-width="4"/>
    <path d="M273 116V47Q273 38 282 38H436Q445 38 445 47V116Z" fill="#67a6ac" opacity=".33"/>
    <path d="M359 39V118M275 77H443M252 124H467" fill="none" stroke="#152f41" stroke-width="6"/>
    <path d="M290 109L344 45M323 110L349 80M375 109L428 45" stroke="#caf9ea" stroke-opacity=".19" stroke-width="4"/>
    <path d="M0 271H720V330H0Z" fill="url(#marble-floor)"/>
    <path d="M22 297H698M22 314H698M105 273L77 330M615 273L646 330" fill="none" stroke="#7197a7" stroke-opacity=".28"/>
    <path d="M39 254V62H77V258M39 100L77 124L39 151L77 178L39 205L77 233" fill="none" stroke="#102c3c" stroke-width="5"/>
    <path d="M58 258V64" stroke="#aac4ba" stroke-width="5" stroke-dasharray="3 8"/>
    <rect data-surface x="190" y="258" width="480" height="16" rx="4"/>
    <rect x="190" y="258" width="480" height="16" fill="url(#marble-hatch)"/>
    <path d="M190 288H670M190 283V293M270 283V293M350 283V293M430 283V293M510 283V293M590 283V293M670 283V293" stroke="#90b4cc" stroke-width="2"/>
    <path d="M${target - tolerance} 258v22m${2 * tolerance} -22v22" stroke="#f7bd4c" stroke-width="3"/>
    <path d="M${target} 230v-54h35l-11 12 11 12h-35" fill="#f7bd4c" stroke="#f7bd4c" stroke-width="3"/>
    <text x="${target}" y="165" text-anchor="middle" fill="#f7bd4c" font-family="system-ui" font-weight="700" font-size="28">CÍL</text>
    <path data-track fill="none" stroke="#12a595" stroke-width="9" stroke-linecap="round"/>
    ${route ? courseArt(route) : ''}
    <circle data-ball cx="58" cy="0" r="13" fill="url(#marble-shine)" stroke="#914b1c" stroke-width="2"/>
  </svg>`
  if (route) controls.classList.add('air-controls')
  controls.innerHTML = `<p style="flex-basis:100%;margin:0;text-align:center">${brief}</p><label>Výška startu <input id="marble-height" type="range" min="1" max="10" value="2"> <output for="marble-height">2</output></label>
    <label>Povrch <select id="marble-surface"><option value="gum"${level === 1 ? ' selected' : ''}>Guma</option><option value="wood"${level !== 1 ? ' selected' : ''}>Dřevo</option><option value="metal">Kov</option></select></label>
    ${route?.box ? advancedMarbleOptions('ramp', 'Můstek', ['Místo 1', 'Místo 2', 'Místo 3'], ramp) : ''}
    ${route?.mat ? advancedMarbleOptions('mat', 'Rohož', ['Bez', 'Krátká', 'Dlouhá'], brake) : ''}
    <button type="button" class="primary">Pusť kuličku</button>`
  const height = controls.querySelector('#marble-height')
  const surface = controls.querySelector('#marble-surface')
  const track = stage.querySelector('[data-track]')
  const ball = stage.querySelector('[data-ball]')
  const world = marbleScene(stage, signal, route, target, tolerance, rampSites)
  let frame
  function place(x, y) {
    world?.place(x, y)
    ball.setAttribute('cx', x)
    ball.setAttribute('cy', y - 16)
  }
  function draw() {
    const y = 244 - 17 * Number(height.value)
    world?.draw(y, surfaces[surface.value].color, rampSites[ramp], pads[brake])
    track.setAttribute('d', `M58 ${y}Q110 258 190 258`)
    place(58, y)
    controls.querySelector('output').value = height.value
    stage.querySelector('[data-surface]').setAttribute('fill', surfaces[surface.value].color)
    if (!route) return
    const x = rampSites[ramp]
    stage.querySelector('[data-ramp]')?.setAttribute('d', `M${x - 37} 258l37 -11v11Z`)
    stage.querySelector('[data-mat]')?.setAttribute('width', pads[brake])
    stage.querySelector('[data-stop-pip]').setAttribute('visibility', 'hidden')
    stage.querySelector('[data-roll-trace]').removeAttribute('d')
    stage.querySelector('[data-box]')?.setAttribute('fill', '#c5784d')
    stage.querySelector('[data-wall]')?.setAttribute('fill', '#74bfda')
  }
  draw()
  height.oninput = () => {
    draw()
    change('výška startu', Number(height.value))
  }
  surface.onchange = () => {
    draw()
    change('povrch', surfaces[surface.value].name)
  }
  function select(key, apply) {
    const buttons = controls.querySelectorAll(`[data-air-${key}]`)
    buttons.forEach((button, index) => {
      button.onclick = () => {
        if (button.getAttribute('aria-pressed') === 'true') return
        apply(index, button.textContent)
        buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
        draw()
      }
    })
  }
  if (route?.box) select('ramp', (index, label) => {
    ramp = index
    change('můstek', label)
  })
  if (route?.mat) select('mat', (index, label) => {
    brake = index
    change('rohož', label)
  })
  function launchAdvanced(value, material, y) {
    const { legs, stop, fault, bounced, jumped } = rollCourse(route, material, value, ramp, brake)
    const settings = { 'výška startu': value, povrch: material.name }
    if (route.box) settings.můstek = ramp + 1
    if (route.mat) settings.rohož = ['Bez', 'Krátká', 'Dlouhá'][brake]
    const success = !fault && (!route.box || jumped) && (!route.wall || bounced) && Math.abs(stop - target) <= tolerance
    const start = performance.now()
    const times = legs.map(({ from, to }) => 70 + 1.8 * Math.abs(to - from))
    const trace = stage.querySelector('[data-roll-trace]')
    const points = []
    function animate(now) {
      if (signal.aborted) return
      // Clamp to 0: rAF timestamp can be slightly before performance.now() at click time,
      // causing negative time and NaN from fractional-exponent arithmetic.
      let time = Math.max(0, now - start)
      if (time < 350) {
        const f = (time / 350) ** 1.65
        const inv = 1 - f
        place(inv ** 2 * 58 + 2 * inv * f * 110 + f ** 2 * 190, inv ** 2 * y + (1 - inv ** 2) * 258)
        return requestAnimationFrame(animate)
      }
      time -= 350
      const put = (x, y) => {
        place(x, y)
        points.push([x, y - 16])
        world?.trace(points)
        trace.setAttribute('d', 'M' + points.join('L'))
      }
      for (const [i, { from, to, lift, end }] of legs.entries()) {
        if (time < times[i]) {
          const t = time / times[i]
          const f = i === legs.length - 1 && !fault && !lift ? 1 - (1 - t) ** 1.5 : t
          put(from + (to - from) * f, 258 - 4 * lift * end * f * (1 - end * f))
          return requestAnimationFrame(animate)
        }
        time -= times[i]
      }
      const last = legs.at(-1)
      const landed = !last || last.end === 1
      put(stop, landed ? 258 : 258 - 4 * last.lift * last.end * (1 - last.end))
      world?.end(stop, success, fault, bounced)
      const marker = stage.querySelector('[data-stop-pip]')
      marker.setAttribute('cx', stop)
      marker.setAttribute('visibility', 'visible')
      marker.setAttribute('fill', success ? '#6fffbc' : '#ff805b')
      if (fault) stage.querySelector('[data-box]').setAttribute('fill', '#f98168')
      if (bounced) stage.querySelector('[data-wall]').setAttribute('fill', '#7fe9d2')
      const message = success ? 'Kulička zastavila v cíli!'
        : fault || (route.box && !jumped ? 'Kulička nedojela přes krabici.'
        : route.wall && !bounced ? 'Kulička nedojela k odrazové stěně.'
        : stop < target ? 'Kulička zastavila vlevo od cíle.' : 'Kulička zastavila vpravo od cíle.')
      finish(success, message, settings, { 'od středu cíle (cm)': Math.round(Math.abs(stop - target)), ...(route.wall ? { odraz: bounced } : {}) })
    }
    busy(true)
    frame = requestAnimationFrame(animate)
  }
  controls.querySelector('.primary').onclick = () => {
    draw()
    const value = Number(height.value)
    const material = surfaces[surface.value]
    const stop = 190 + material.distance * value
    const y = 244 - 17 * value
    if (route) return launchAdvanced(value, material, y)
    const success = Math.abs(stop - target) <= tolerance
    const start = performance.now()
    busy(true)
    function tick(now) {
      if (signal.aborted) return
      // Clamp to [0,1]: rAF timestamp can be slightly before performance.now() at click time.
      const t = Math.min(1, Math.max(0, (now - start) / 1250))
      if (t < 0.36) {
        const f = (t / 0.36) ** 1.65
        const inv = 1 - f
        place(inv ** 2 * 58 + 2 * inv * f * 110 + f ** 2 * 190, inv ** 2 * y + (1 - inv ** 2) * 258)
      } else {
        const f = 1 - (1 - (t - 0.36) / 0.64) ** 2
        place(190 + f * (stop - 190), 258)
      }
      if (t < 1) {
        frame = requestAnimationFrame(tick)
        return
      }
      finish(
        success,
        success
          ? 'Kulička zastavila v cíli!'
          : stop < target
            ? 'Kulička zastavila před cílem.'
            : 'Kulička přejela za cíl.',
        { 'výška startu': value, povrch: material.name },
        { 'dojezd (cm)': stop - 58, 'od středu cíle (cm)': Math.abs(stop - target) },
      )
    }
    frame = requestAnimationFrame(tick)
  }
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
}
