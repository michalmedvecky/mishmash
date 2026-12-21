import { windScene } from './wind-scene.js'

const starter = [
  [2, 5, 6, 2],
  [3, 6, 7, 3],
  [2, 8, 8, 2],
  [3, 4, 5, 3, 1],
  [4, 11, 11, 3, 3],
  [4, 8, 8, 2, 2, true],
]
const routes = [
  { wind: 2, min: 9, max: 10, minimumLoad: 2, gust: [4, 1] },
  { wind: 4, min: 7, max: 7, minimumLoad: 3, gust: [5, -1] },
  { wind: 2, min: 14, max: 14, minimumLoad: 3, gust: [6, 2] },
  { wind: 3, min: 9, max: 10, minimumLoad: 2, slope: [4, 7, 2, 2] },
  { wind: 4, min: 13, max: 14, minimumLoad: 3, slope: [5, 9, 3, 3] },
  { wind: 4, min: 9, max: 9, minimumLoad: 3, slope: [4, 8, 2, 1] },
  { wind: 3, min: 5, max: 6, minimumLoad: 2, bump: [4, 2] },
  { wind: 4, min: 6, max: 6, minimumLoad: 3, bump: [5, 2] },
  {
    wind: 4, min: 14, max: 14, minimumLoad: 3,
    gust: [3, 1], slope: [5, 9, 2, 2], bump: [11, 3],
  },
]
const brakeNames = ['Volná', 'Napůl (−2 m)', 'Silná (−4 m)']
function driveCourse(route, state) {
  const { gust, slope, bump } = route
  const sail = state.sail + 1
  const base = sail * route.wind - (state.load - 1) * 2 + (state.wheels - 1) * 2
  let distance = Math.max(0, base - state.brake * 2)
  const reached = {}
  let failed = ''
  if (gust && distance >= gust[0]) {
    reached.gust = gust[0]
    distance = Math.max(gust[0], distance + gust[1] * sail)
  }
  if (slope && distance >= slope[0]) {
    const [foot, top, cost, bonus] = slope
    const run = distance - foot
    if (run < top - foot + cost) {
      distance = foot + run * (top - foot) / (top - foot + cost)
      failed = 'Vozík uvázl v kopci. Pomůže silnější plachta nebo hladká kola.'
    } else {
      reached.slope = top
      distance += bonus - cost
    }
  }
  if (bump && distance >= bump[0]) {
    reached.bump = bump[0]
    if (distance - bump[0] > bump[1]) {
      distance = bump[0]
      failed = 'Džbány na hrbolu poskočily a rozbily se. Přibrzdi nebo dej menší plachtu.'
    }
  }
  return { distance, reached, failed }
}
const windBrief = (route) => {
  const { min, max, minimumLoad, gust, slope, bump } = route
  const load = bump ? minimumLoad === 3 ? 'dva džbány' : 'aspoň jeden džbán'
    : minimumLoad === 3 ? 'dva pytle' : 'aspoň jeden pytel'
  const target = min === max ? `na ${min} m` : `mezi ${min} a ${max} m`
  const goal = `Dovez ${load} a zastav ${target}.`
  if (gust && slope && bump) return `${goal} Na hrbolu za kopcem smí zbývat nejvýš ${bump[1]} m dojezdu.`
  if (gust) return `${goal} U větrníku se přidá ${gust[1] > 0 ? 'vítr do zad' : 'protivítr'}. Větší plachta ho víc pocítí.`
  if (slope) return `${goal} Do kopce ztratíš ${slope[2]} m dojezdu navíc. Za vrcholem získáš ${slope[3]} m.`
  return `${goal} Na hrbolu potřebuješ mít v zásobě nejvýš ${bump[1]} m dojezdu.`
}
function routeDetail(route, x, report, hillY, distance) {
  const { gust, slope, bump } = route
  const tone = (key, color) => report?.reached[key] && distance >= report.reached[key] ? '#8af6bd' : color
  const hillLine = slope ? Array.from({ length: 41 }, (_, i) => {
    const at = slope[0] + (slope[1] + 2 - slope[0]) * i / 40
    return `${x(at)},${251 + hillY(at)}`
  }).join(' ') : ''
  return `${gust ? `<g transform="translate(${x(gust[0])} 0)">
      <path d="M0 248V145" stroke="#a9c8b7" stroke-width="4"/>
      <circle cy="142" r="20" fill="#214457" stroke="${tone('gust', '#72e1db')}" stroke-width="4"/>
      <path d="M0 127V157M-15 142H15M0 128l4 4m9 10-4 4m-9 10-4-4m-9-10 4-4" stroke="${tone('gust', '#72e1db')}" stroke-width="3" fill="none"/>
      <text class="air-svg-label" y="106" text-anchor="middle" fill="#a0fff0">${gust[1] > 0 ? '+' : '−'}${Math.abs(gust[1])} × plachta</text>
    </g>` : ''}
    ${slope ? `<g>
      <path d="M${x(slope[0])},251 L${hillLine} L${x(slope[1] + 2)},252Z" fill="#2d5264" stroke="${tone('slope', '#86b1b5')}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M${x(slope[1])} 224v-14h28l-8 7 8 7z" fill="#f3cc70"/>
      <text class="air-svg-label" x="${x(slope[1])}" y="191" text-anchor="middle">Kopec</text>
    </g>` : ''}
    ${bump ? `<g transform="translate(${x(bump[0])} 0)">
      <path d="M-19 250q10 0 14-13t19 13z" fill="${report?.failed && report.reached.bump && distance >= bump[0] ? '#ff8b67' : tone('bump', '#e7ac58')}" stroke="#233d4a" stroke-width="3"/>
      <text class="air-svg-label" y="${slope ? 133 : 169}" text-anchor="middle">Hrbol</text>
      <path d="M0 ${slope ? 145 : 180}V218" stroke="#f8d48d" stroke-width="3" stroke-dasharray="4 5"/>
    </g>` : ''}`
}

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const route = routes[level - starter.length]
  const [wind, min, max, minimumLoad, hill = 0, oneBagOnly = false] = route
    ? [route.wind, route.min, route.max, route.minimumLoad]
    : starter[level]
  const trackEnd = route ? (route.gust?.[1] >= 1 ? 22 : 18) : wind === 4 ? 16 : 12
  const meter = 576 / trackEnd
  const values = { sail: 1, wind, load: 1, wheels: 1 }
  if (route?.bump) values.brake = 1
  const x = distance => 56 + distance * meter
  function hillY(distance) {
    if (!route?.slope) return 0
    const [foot, top] = route.slope
    const scale = distance < top ? (distance - foot) / (top - foot) : 1 - (distance - top) / 2
    return -40 * Math.max(0, scale)
  }
  const options = [
    ['sail', 'Plachta', ['Malá ×2', 'Střední ×3', 'Velká ×4']],
    ['load', 'Náklad', route?.bump ? ['Bez nákladu', '1 džbán', '2 džbány'] : ['Bez nákladu', '1 pytel', '2 pytle']],
    ['wheels', 'Kola', ['Drsná', 'Hladká (+2 m)']],
  ]
  let world
  const draw = (distance = 0, report, complete = false) => {
    world?.(distance, values, report, complete)
    const at = x(distance)
    const jar = (i) => {
      const px = 12 + i * 18
      return `<g transform="translate(${px} 0)"><path d="M4 203h7v8q7 2 6 8l-2 7H0l-2-7q-1-6 6-8Z" fill="#efb2ab" stroke="#45264a" stroke-width="2"/>
        <path d="M1 217h13" stroke="#9e496e" stroke-width="2"/>
        ${complete && report?.failed && report.reached.bump ? '<path d="M8 209l-3 7 6 3-4 7" fill="none" stroke="#572548" stroke-width="3"/>' : ''}</g>`
    }
    const sailHeight = 42 + values.sail * 19
    const sailWidth = 34 + values.sail * 13
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Větrný vozík na dráze s cílovým pásmem">
      <defs><linearGradient id="wind-sky" x2="0%" y2="100%"><stop stop-color="#142b40"/><stop offset="1" stop-color="#406b7d"/></linearGradient><pattern id="wind-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#719da7" stroke-opacity=".24"/></pattern>
      <pattern id="wind-track" width="27" height="11" patternUnits="userSpaceOnUse"><path d="M4 3l8 3m9 2l4-2" stroke="#7798a5" stroke-opacity=".28"/></pattern></defs>
      <rect width="720" height="330" fill="url(#wind-sky)"/><rect width="720" height="330" fill="url(#wind-grid)"/>
      <text x="23" y="46" fill="#f7bd4c" font-size="24" font-weight="800">VÍTR ×${wind}</text>
      <circle cx="602" cy="69" r="44" fill="#f7bd4c"/>
      <path d="M433 110q23-13 48 0h38m-99 11h58m-381 22q18-11 38 0h24" stroke="#bce1d7" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <path d="M0 208Q84 82 189 205Q311 64 428 209Q557 105 720 197V330H0Z" fill="#214458"/>
      <path d="M0 223Q126 164 280 218T720 215V330H0Z" fill="#18656a"/>
      <path d="M14 247l6-14l4 14m6 0l6-9m615 9l8-12m12 12l5-17l6 17m7 0l8-12" fill="none" stroke="#90c7a8" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 248H720V330H0Z" fill="#203e50"/>
      <rect x="${56 + min * meter - 19}" y="245" width="${(max - min) * meter + 38}" height="75" rx="8" fill="#12a595"/>
      <rect y="248" width="720" height="82" fill="url(#wind-track)"/><path d="M56 274H632" stroke="#8aa7b0" stroke-width="3" stroke-dasharray="3 ${meter - 3}"/>
      ${Array.from({ length: trackEnd + 1 }, (_, i) => {
        const betweenTicks = trackEnd > 18 && i % 2 !== 0
        if (betweenTicks && i !== min && i !== max) return ''
        return `<text x="${x(i)}" y="${betweenTicks ? 317 : 302}" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="700">${i}</text>`
      }).join('')}
      ${Array.from({ length: values.wind }, (_, i) => `<path d="M${157 + i * 65} ${70 + i * 30}h47l-11-8m11 8-11 8" stroke="#66d4ca" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}
      ${route ? routeDetail(route, x, report, hillY, distance) : ''}
      ${complete ? `<path d="M${at} 309v13" stroke="#ffe0a2" stroke-width="5"/><path d="M56 322H${at}" stroke="#ffe0a2" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 6"/>` : ''}
      <g transform="translate(${at} ${hillY(distance)})"><path d="M0 226V${219 - sailHeight}" stroke="#142b40" stroke-width="6" stroke-linecap="round"/>
      <path d="M2 ${223 - sailHeight}Q${sailWidth} ${223 - sailHeight * 0.65} ${sailWidth} 214H2Z" fill="#f7bd4c" stroke="#142b40" stroke-width="3"/>
      ${Array.from({ length: values.load - 1 }, (_, i) => route?.bump ? jar(i) : `<rect x="${10 + i * 17}" y="207" width="17" height="22" rx="7" fill="#c58b42" stroke="#142b40" stroke-width="2"/>`).join('')}
      <rect x="-32" y="226" width="89" height="18" rx="7" fill="#12a595" stroke="#142b40" stroke-width="3"/>
      ${route?.bump ? `<path d="M-25 225l${7 + 7 * values.brake}-${3 + 5 * values.brake}" stroke="#fbdf9b" stroke-width="4" stroke-linecap="round"/>` : ''}
      <path d="M-23 233h70m-46-15l${sailWidth - 8}-10" stroke="#dcebe1" stroke-width="2" opacity=".8"/>
      ${[-16, 40].map((wheel) => `<g transform="translate(${wheel} 247)"><circle r="13" fill="#142b40" stroke="#a3babd" stroke-width="2" ${values.wheels === 1 ? 'stroke-dasharray="4 2"' : ''}/><circle r="6" fill="#f7bd4c"/><circle r="2" fill="#142b40"/></g>`).join('')}
      </g></svg>`
  }
  if (route) controls.classList.add('air-controls')
  controls.innerHTML =
    (route ? `<p>${windBrief(route)}</p>` : `<p style="flex-basis:100%;margin:0;text-align:center">Se silou větru ${wind} dovez ${oneBagOnly ? 'právě 1 pytel' : minimumLoad === 2 ? 'alespoň 1 pytel' : '2 pytle'} a zastav ${min === max ? `přesně na ${min} m` : `mezi ${min} a ${max} m`}. Každý pytel ubere 2 m.${hill ? ` Kopec zkrátí dojezd o ${hill} m.` : ''}</p>`) +
    options
      .map(
        ([key, label, labels]) =>
          `<label>${label} <select name="${key}">${labels
            .map(
              (name, i) =>
                `<option value="${i + 1}" ${i + 1 === values[key] ? 'selected' : ''}>${name}</option>`,
            )
            .join('')}</select></label>`,
      )
      .join('') +
    (route?.bump ? `<fieldset class="air-switch" aria-label="Brzda"><span>Brzda</span>${brakeNames.map((name, i) =>
      `<button type="button" data-air-brake="${i}" aria-pressed="${i === values.brake}">${name}</button>`).join('')}</fieldset>` : '') +
    '<button type="button" class="primary">Rozjeď vozík</button>'
  for (const [key] of options) {
    controls.querySelector(`[name="${key}"]`).addEventListener(
      'change',
      (event) => {
        values[key] = Number(event.target.value)
        change(key, values[key])
        draw()
      },
      { signal },
    )
  }
  const brakes = controls.querySelectorAll('[data-air-brake]')
  brakes.forEach((button, i) => {
    button.onclick = () => {
      if (i === values.brake) return
      values.brake = i
      change('brake', i)
      brakes.forEach((el, index) => el.setAttribute('aria-pressed', String(index === i)))
      draw()
    }
  })
  controls.querySelector('.primary').addEventListener(
    'click',
    () => {
      const state = { ...values }
      const report = route ? driveCourse(route, { ...state, brake: state.brake ?? 0 }) : null
      const distance = report?.distance ?? Math.max(
        0,
        (state.sail + 1) * wind - (state.load - 1) * 2 + (state.wheels - 1) * 2 - hill,
      )
      const rightLoad = oneBagOnly ? state.load === 2 : state.load >= minimumLoad
      const success = distance >= min && distance <= max && rightLoad && !report?.failed
      busy(true)
      let first
      const animate = (now) => {
        if (signal.aborted) return
        first ??= now
        const progress = Math.min(1, (now - first) / 650)
        const position = Math.min(distance, trackEnd) * (1 - (1 - progress) ** 2)
        draw(position, report, progress === 1 && !!route)
        if (progress < 1) return requestAnimationFrame(animate)
        if (route) {
          const message = report.failed || (success ? 'Zásilka dorazila.'
            : !rightLoad ? `Přidej ${route.bump ? 'džbán' : 'pytel'} a počítej s kratším dojezdem.`
            : distance < min ? 'Cíl je ještě kousek před tebou.' : 'Vozík přejel cílovou zónu.')
          finish(success, `Dojezd ${Math.round(distance)} m. ${message}`, state, {
            dojezd: distance, [route.bump ? 'džbány' : 'pytle']: state.load - 1,
          })
        } else finish(
          success,
          `Dojezd ${distance} m. ` +
            (success
              ? 'Zásilka dorazila.'
              : state.load < minimumLoad
                ? 'Nalož ještě jeden pytel a počítej s kratším dojezdem.'
                : !rightLoad
                  ? 'Sundej jeden pytel. Tahle zásilka má jen jeden.'
                  : distance < min
                    ? `Do cíle chybí ${min - distance} m. Zkus větší plachtu nebo hladká kola.`
                    : `Cíl jsi přejel o ${distance - max} m. Zkus menší plachtu nebo drsná kola.`),
          state,
          { dojezd: distance, pytle: state.load - 1 },
        )
      }
      requestAnimationFrame(animate)
    },
    { signal },
  )
  draw()
  world = windScene(stage, signal, { route, x, hillY, wind, min, max, trackEnd })
  world?.(0, values)
}
