import { laboratory } from './colors-scene.js'

const pigments = [
  { key: 'red', name: 'červená', rgb: [230, 48, 102] },
  { key: 'yellow', name: 'žlutá', rgb: [255, 213, 59] },
  { key: 'blue', name: 'modrá', rgb: [54, 95, 235] },
]
const recipes = [
  [3, 2, 0],
  [2, 0, 4],
  [2, 3, 3],
  [1, 5, 3],
  [4, 1, 5],
  [5, 4, 3],
]
const total = (drops) => drops.reduce((sum, count) => sum + count, 0)
const isMatch = (drops, recipe) => drops.every((count, i) => count === recipe[i])

function mixed(drops, palette = pigments) {
  const count = total(drops)
  if (!count) return '#f2eefb'
  const rgb = palette[0].rgb.map((_, channel) =>
    Math.round(palette.reduce((sum, pigment, i) => sum + pigment.rgb[channel] * drops[i], 0) / count),
  )
  return `rgb(${rgb.join(',')})`
}

function dispenser({ key, name, rgb }) {
  return `<div class="pigment" style="--pigment:rgb(${rgb.join(',')})">
    <strong>${name}</strong>
    <button type="button" class="pigment-add" data-color="${key}" aria-label="Přidat kapku: ${name}">
      <svg viewBox="0 0 94 74" aria-hidden="true">
        <defs>
          <linearGradient id="pigment-${key}"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".47" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#142539" stop-opacity=".45"/></linearGradient>
        </defs>
        <ellipse cx="46" cy="68" rx="28" ry="4" fill="#081722"/>
        <path d="M37 9V5h20v4M28 52h38l-8 9H36z" stroke="#7097a9" stroke-width="2" fill="#243f52"/>
        <rect x="22" y="9" width="50" height="44" rx="11" fill="#122536" stroke="#7097a9" stroke-width="2"/>
        <rect x="28" y="14" width="38" height="34" rx="7" fill="var(--pigment)"/>
        <rect x="28" y="14" width="38" height="34" rx="7" fill="url(#pigment-${key})"/>
        <path d="M34 22v17m24-15h6m-9 7h9m-6 7h6" stroke="#fff" stroke-opacity=".57" stroke-width="2" stroke-linecap="round"/>
        <path d="M43 57h8v9h-8z" fill="#94afbb" stroke="#263b4b" stroke-width="2"/>
        <circle cx="74" cy="55" r="13" fill="#163a49" stroke="#65dccc" stroke-width="2"/>
        <path d="M69 55h10m-5-5v10" stroke="#e0fff8" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </button>
    <div class="pigment-meter">
      <button type="button" data-remove-color="${key}" aria-label="Ubrat kapku: ${name}">−</button>
      <output data-pigment-count="${key}" aria-label="Počet kapek: ${name}" aria-live="off">0</output>
    </div>
  </div>`
}

export function mount({ stage, controls, level, change, finish, signal }) {
  if (level >= recipes.length) return mountWorkshop({ stage, controls, level, change, finish, signal })
  const recipe = recipes[level]
  const capacity = total(recipe)
  const drops = [0, 0, 0]
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="color-title">
    <title id="color-title">Vzor barvy a tvoje směs</title>
    <defs>
      <radialGradient id="color-room" cx=".5" cy=".2" r=".75"><stop stop-color="#335775"/><stop offset="1" stop-color="#101c33"/></radialGradient>
      <linearGradient id="color-shelf" x2="0" y2="1"><stop stop-color="#355a6d"/><stop offset="1" stop-color="#152a40"/></linearGradient>
      <pattern id="color-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#90b4cc" stroke-opacity=".24"/></pattern>
    </defs>
    <rect width="720" height="330" rx="26" fill="url(#color-room)"/>
    <path d="M20 20H700V309H20Z" fill="url(#color-grid)"/>
    <path d="M34 84h36m-36 16h21m613-16h18m-30 16h30M345 97h30m-20 13h10" stroke="#88acbc" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>
    <path d="M28 263h664v22H28z" fill="url(#color-shelf)"/>
    <ellipse cx="190" cy="275" rx="119" ry="12" fill="#0b1629" opacity=".6"/><ellipse cx="530" cy="275" rx="119" ry="12" fill="#0b1629" opacity=".6"/>
    <path d="M70 282H310M410 282H650" stroke="#12a595" stroke-width="7" stroke-linecap="round"/>
    <g font-family="system-ui" text-anchor="middle" fill="#fff" font-size="30" font-weight="700">
      <text x="190" y="58">Vzor</text><text x="530" y="58">Tvoje směs</text>
    </g>
    <!-- Keep both comparison areas flat. A shared gradient changes the visible colours. -->
    <path d="M92 101h196l-23 161q-3 17-22 17H137q-19 0-22-17z" fill="${mixed(recipe)}" stroke="#12a595" stroke-width="5"/>
    <path data-mixture d="M432 101h196l-23 161q-3 17-22 17H477q-19 0-22-17z" stroke="#12a595" stroke-width="5"/>
    <path d="M91 102h198m142 0h198" stroke="#deffff" stroke-width="5" stroke-linecap="round" opacity=".75"/>
    <path d="M257 135h24m-20 27h16m-24 27h20m-20 27h16m-22 27h17M597 135h24m-20 27h16m-24 27h20m-20 27h16m-22 27h17" stroke="#142b40" stroke-width="3" opacity=".65"/>
    <path d="M116 132l15 105m325-105 15 105" stroke="#ffffff99" stroke-width="9" stroke-linecap="round"/>
    <path d="M40 232q15-24 33 0m574 0q16-24 33 0" fill="none" stroke="#77a2b9" stroke-width="2" opacity=".48"/>
    <text data-verdict x="360" y="205" font-size="46" font-weight="800" text-anchor="middle" fill="#f7bd4c">?</text>
    <g data-drop-row stroke="#adc9df" stroke-width="1.5"></g>
  </svg>`
  controls.innerHTML = `
    <p class="pigment-instruction">Namíchej barvu vzoru z přesně ${capacity} kapek.</p>
    <div class="pigment-rack">${pigments.map(dispenser).join('')}</div>
    <span role="status" data-capacity></span>
    <button type="button" data-reset>Vylít směs</button>
    <button type="button" class="primary">Porovnat</button>`
  const status = controls.querySelector('[data-capacity]')
  const mix = stage.querySelector('[data-mixture]')
  const verdict = stage.querySelector('[data-verdict]')
  const row = stage.querySelector('[data-drop-row]')
  const buttons = pigments.map((pigment) => controls.querySelector(`[data-color="${pigment.key}"]`))
  const removeButtons = pigments.map((pigment) => controls.querySelector(`[data-remove-color="${pigment.key}"]`))
  const counters = pigments.map((pigment) => controls.querySelector(`[data-pigment-count="${pigment.key}"]`))
  const render = laboratory(stage, signal, [capacity])
  function draw(sign = "?") {
    verdict.textContent = sign
    mix.setAttribute('fill', mixed(drops))
    const swatches = pigments.flatMap((pigment, i) =>
      Array(drops[i]).fill(`rgb(${pigment.rgb.join(',')})`),
    )
    render?.(0, mixed(recipe), mixed(drops), swatches, sign)
    row.innerHTML = swatches
      .map((color, i) => `<circle cx="${530 + (i - (swatches.length - 1) / 2) * 16}" cy="298" r="6" fill="${color}"/>`)
      .join('')
    const full = total(drops) === capacity
    buttons.forEach((button, i) => {
      button.setAttribute('aria-disabled', String(full))
      removeButtons[i].setAttribute('aria-disabled', String(drops[i] === 0))
      counters[i].textContent = drops[i]
    })
    status.textContent =
      full
        ? `${capacity} z ${capacity} kapek · plná nádobka`
        : `${total(drops)} z ${capacity} kapek`
  }
  buttons.forEach((button, i) => {
    button.onclick = () => {
      if (total(drops) >= capacity) return
      drops[i]++
      change(pigments[i].name, drops[i])
      draw()
    }
  })
  removeButtons.forEach((button, i) => {
    button.onclick = () => {
      if (!drops[i]) return
      drops[i]--
      change(pigments[i].name, drops[i])
      draw()
    }
  })
  controls.querySelector('[data-reset]').onclick = () => {
    drops.forEach((count, i) => {
      if (count) change(pigments[i].name, 0)
    })
    drops.fill(0)
    draw()
  }
  controls.querySelector('.primary').onclick = () => {
    const success = isMatch(drops, recipe)
    const count = total(drops)
    draw(success ? '=' : count === capacity ? '≠' : '?')
    const feedback = success
      ? 'Obě směsi mají stejnou barvu!'
      : count < capacity
        ? `Do předepsaného počtu zbývá ${capacity - count} kapek.`
        : 'Barvy se ještě liší. Zkus ubrat jednu kapku a přidat jinou.'
    finish(
      success,
      feedback,
      Object.fromEntries(pigments.map((pigment, i) => [pigment.name, drops[i]])),
      { 'počet kapek': count, 'barva směsi': mixed(drops), 'barva vzoru': mixed(recipe) },
    )
  }
  draw()
}

const white = { key: 'white', name: 'bílá', rgb: [249, 246, 238] }
const purple = { key: 'purple', name: 'fialová ×2', rgb: [142, 72, 169] }
const palette = [...pigments, white]
const workshop = [
  { goals: [[2, 0, 2, 2]], tint: true },
  { goals: [[0, 2, 3, 3]], tint: true },
  { goals: [[3, 2, 2, 4]], tint: true },
  { goals: [[2, 3, 3, 0]], stock: { red: 1, yellow: 3, blue: 4, purple: 2 } },
  { goals: [[4, 2, 3, 0]], stock: { red: 1, yellow: 2, blue: 2, purple: 3 } },
  { goals: [[4, 3, 5, 0]], stock: { red: 2, yellow: 3, blue: 2, purple: 3 } },
  { goals: [[2, 3, 0, 0], [1, 0, 4, 0]] },
  { goals: [[1, 3, 2, 0], [4, 1, 1, 0]] },
  { goals: [[2, 2, 2, 2], [4, 1, 3, 2]], tint: true,
    stock: { red: 1, yellow: 3, blue: 1, white: 4, purple: 5 } },
]
const jars = ['A', 'B']

function mountWorkshop({ stage, controls, level, change, finish, signal }) {
  const { goals, tint, stock } = workshop[level - recipes.length]
  const available = [...pigments, ...(tint ? [white] : []), ...(stock ? [purple] : [])]
  const portions = goals.map(() => Object.fromEntries(available.map(({ key }) => [key, 0])))
  const capacities = goals.map(total)
  const double = goals.length > 1
  let selected = 0

  const instruction = [
    stock && 'Fialová dávka přidá 1 červenou a 1 modrou. Číslo pod lahví ukazuje zásobu.',
    tint && 'Bílá zesvětlí směs.',
    double ? 'Namíchej oba vzory.' : `Namíchej vzor z ${capacities[0]} kapek.`,
  ].filter(Boolean).join(' ')
  controls.classList.add('color-workshop')
  controls.innerHTML = `<p class="mix-instruction">${instruction}</p>
    ${double ? `<div class="mix-switch" role="group" aria-label="Vyber nádobku"><strong>Nádobka</strong>
      ${jars.map((jar, i) => `<button type="button" data-color-jar="${i}">${jar}</button>`).join('')}</div>` : ''}
    <div class="pigment-rack" style="--pigments:${available.length}">${available.map(dispenser).join('')}</div>
    <span role="status" data-capacity></span>
    <button type="button" data-reset>Vylít směs</button>
    <button type="button" class="primary">${double ? 'Porovnat obě' : 'Porovnat'}</button>`

  const status = controls.querySelector('[data-capacity]')
  const selection = [...controls.querySelectorAll('[data-color-jar]')]
  const countDrops = ({ red, yellow, blue, white = 0, purple = 0 }) =>
    [red + purple, yellow, blue + purple, white]
  const remaining = (key) => stock[key] - portions.reduce((sum, jar) => sum + jar[key], 0)
  const dispensers = available.map(({ key, name }, i) => {
    const add = controls.querySelector(`[data-color="${key}"]`)
    const remove = controls.querySelector(`[data-remove-color="${key}"]`)
    const counter = controls.querySelector(`[data-pigment-count="${key}"]`)
    const stockText = document.createElement('span')
    if (stock) {
      stockText.className = 'mix-stock'
      controls.querySelectorAll('.pigment')[i].append(stockText)
    }
    const width = key === 'purple' ? 2 : 1
    function update(step) {
      portions[selected][key] += step
      change(`${double ? jars[selected] + ' · ' : ''}${name}`, portions[selected][key])
      draw()
    }
    add.onclick = () => {
      if (add.getAttribute('aria-disabled') === 'true') return
      update(1)
    }
    remove.onclick = () => {
      if (portions[selected][key] > 0) update(-1)
    }
    return { key, add, remove, counter, stockText, width }
  })
  selection.forEach((button, i) => {
    button.onclick = () => {
      selected = i
      draw(verdicts)
    }
  })
  controls.querySelector('[data-reset]').onclick = () => {
    available.forEach(({ key, name }) => {
      if (!portions[selected][key]) return
      portions[selected][key] = 0
      change(`${double ? jars[selected] + ' · ' : ''}${name}`, 0)
    })
    draw()
  }
  controls.querySelector('.primary').onclick = () => {
    const mixes = portions.map(countDrops)
    const checks = mixes.map((drops, i) => isMatch(drops, goals[i]))
    const success = checks.every(Boolean)
    const first = checks.indexOf(false)
    const missing = first < 0 ? 0 : capacities[first] - total(mixes[first])
    const jar = double ? `Směs ${jars[first]}` : 'Směs'
    const message = success
      ? double ? 'Obě směsi mají stejnou barvu jako své vzory!' : 'Obě směsi mají stejnou barvu!'
      : missing
        ? `${jar} potřebuje ještě ${missing} kapek.`
        : `${jar} má jinou barvu. Zkus vyměnit jednu dávku.`
    draw(checks)
    finish(success, message,
      Object.fromEntries(portions.flatMap((portion, i) => available.map(({ key, name }) =>
        [`${double ? jars[i] + ' · ' : ''}${name}`, portion[key]]))),
      Object.fromEntries(mixes.map((mix, i) => [double ? `Barva ${jars[i]}` : 'Barva směsi', mixed(mix, palette)])),
    )
  }

  const render = laboratory(stage, signal, capacities)
  let verdicts
  function draw(checks) {
    verdicts = checks
    const mixes = portions.map(countDrops)
    const filled = total(mixes[selected])
    const left = capacities[selected] - filled
    const glass = (center, color, outline, label, name, yours) => `<g transform="translate(${center} 0)">
      <text y="83" text-anchor="middle" fill="#fff9eb" font-size="${double ? 23 : 29}" font-weight="800">${label}</text>
      <title>${label} ${name}</title>
      <path ${yours ? 'data-mixture' : 'data-sample'}="${name}" d="M${double ? -62 : -98} 103H${double ? 62 : 98}L${double ? 47 : 75} 256Q${double ? 45 : 73} 272 ${double ? 32 : 54} 272H${double ? -32 : -54}Q${double ? -45 : -73} 272 ${double ? -47 : -75} 256Z"
        fill="${color}" stroke="${outline}" stroke-width="5"/>
      <path d="M${double ? -62 : -98} 103H${double ? 62 : 98}" stroke="#e9fff8" stroke-opacity=".8" stroke-width="5" stroke-linecap="round"/>
      <path d="M${double ? -49 : -79} 125l8 86" stroke="#fff9eb" stroke-opacity=".56" stroke-width="6" stroke-linecap="round"/>
    </g>`
    const description = mixes.map((mix, i) =>
      `${double ? 'Nádobka ' + jars[i] + ', ' : ''}${total(mix)} z ${capacities[i]} kapek${checks ? (checks[i] ? ', barva sedí' : ', barva se liší') : ''}.`).join(' ')
    stage.innerHTML = `<svg viewBox="0 0 720 330" role="img" aria-label="${description}">
      <defs><pattern id="workshop-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 22V0H22" fill="none" stroke="#edf9ff" stroke-opacity=".14"/></pattern></defs>
      <rect width="720" height="330" rx="26" fill="#243f59"/>
      <rect x="11" y="11" width="698" height="308" rx="20" fill="url(#workshop-grid)" stroke="#7195ab"/>
      ${double ? `<rect x="${selected ? 369 : 20}" y="19" width="331" height="292" rx="16" stroke="#7ee1d2" fill="#112d3f" fill-opacity=".72"/>
        <path d="M360 26V306" stroke="#80a2b3" stroke-dasharray="6 8" stroke-width="2"/>` : ''}
      ${goals.map((goal, i) => {
        const name = jars[i]
        const outline = checks ? (checks[i] ? '#51edd0' : '#ff927d') : '#71bcae'
        const center = double ? 185 + 350 * i : 360
        const space = double ? 78 : 170
        const drops = mixes[i]
        const dots = palette.flatMap((pigment, j) => Array(drops[j]).fill(`rgb(${pigment.rgb.join(',')})`))
        render?.(i, mixed(goal, palette), mixed(drops, palette), dots, checks ? (checks[i] ? '=' : '≠') : '?', selected)
        return `${double ? `<text x="${center}" y="49" text-anchor="middle" font-size="27" font-weight="800" fill="#f7bd4c">${name} · ${capacities[i]} kapek</text>` : ''}
          <path d="M${center - (double ? 154 : 286)} 277h${double ? 308 : 572}" stroke="#7296ac" stroke-width="6" stroke-linecap="round"/>
          ${glass(center - space, mixed(goal, palette), outline, 'Vzor', name, false)}
          ${glass(center + space, mixed(drops, palette), outline, 'Tvoje směs', name, true)}
          <text x="${center}" y="204" text-anchor="middle" fill="#f7bd4c" font-size="${double ? 30 : 46}" font-weight="800">${checks ? (checks[i] ? '=' : '≠') : '?'}</text>
          ${dots.map((color, j) => `<circle cx="${center + space + (j - (dots.length - 1) / 2) * (double ? 12 : 16)}" cy="296" r="${double ? 5 : 6}" fill="${color}" stroke="#adccde"/>`).join('')}`
      }).join('')}
    </svg>`
    selection.forEach((button, i) => button.setAttribute('aria-pressed', selected === i))
    dispensers.forEach(({ key, add, remove, counter, stockText, width }) => {
      const current = portions[selected][key]
      const supply = stock ? remaining(key) : Infinity
      add.setAttribute('aria-disabled', String(left < width || supply === 0))
      remove.setAttribute('aria-disabled', String(current === 0))
      counter.textContent = current
      if (stock) stockText.textContent = `zbývá ${supply}`
    })
    status.textContent = `${double ? jars[selected] + ' · ' : ''}${filled} z ${capacities[selected]} kapek`
  }
  draw()
}
