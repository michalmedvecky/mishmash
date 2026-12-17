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

function mixed(drops) {
  const count = total(drops)
  if (!count) return '#f2eefb'
  const rgb = pigments[0].rgb.map((_, channel) =>
    Math.round(pigments.reduce((sum, pigment, i) => sum + pigment.rgb[channel] * drops[i], 0) / count),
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

export function mount({ stage, controls, level, change, finish }) {
  const recipe = recipes[level]
  const capacity = total(recipe)
  const drops = [0, 0, 0]
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="color-title">
    <title id="color-title">Vzor barvy a tvoje směs</title>
    <defs>
      <radialGradient id="color-room" cx=".5" cy=".2" r=".75"><stop stop-color="#335775"/><stop offset="1" stop-color="#101c33"/></radialGradient>
      <linearGradient id="color-shelf" x2="0" y2="1"><stop stop-color="#355a6d"/><stop offset="1" stop-color="#152a40"/></linearGradient>
      <pattern id="color-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#90b4cc" stroke-opacity=".24"/></pattern>
      <linearGradient id="glass-shade"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#142b40" stop-opacity=".35"/></linearGradient>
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
    <path d="M92 101h196l-23 161q-3 17-22 17H137q-19 0-22-17z" fill="${mixed(recipe)}" stroke="#12a595" stroke-width="5"/>
    <path data-mixture d="M432 101h196l-23 161q-3 17-22 17H477q-19 0-22-17z" stroke="#12a595" stroke-width="5"/>
    <path d="M92 101h196l-23 161q-3 17-22 17H137q-19 0-22-17zM432 101h196l-23 161q-3 17-22 17H477q-19 0-22-17z" fill="url(#glass-shade)"/>
    <path d="M91 102h198m142 0h198" stroke="#deffff" stroke-width="5" stroke-linecap="round" opacity=".75"/>
    <path d="M257 135h24m-20 27h16m-24 27h20m-20 27h16m-22 27h17M597 135h24m-20 27h16m-24 27h20m-20 27h16m-22 27h17" stroke="#142b40" stroke-width="3" opacity=".65"/>
    <path d="M116 132l15 105m325-105 15 105" stroke="#ffffff99" stroke-width="9" stroke-linecap="round"/>
    <path d="M40 232q15-24 33 0m574 0q16-24 33 0" fill="none" stroke="#77a2b9" stroke-width="2" opacity=".48"/>
    <path d="M350 186h20m-20 14h20" stroke="#f7bd4c" stroke-width="5" stroke-linecap="round"/>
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
  const row = stage.querySelector('[data-drop-row]')
  const buttons = pigments.map((pigment) => controls.querySelector(`[data-color="${pigment.key}"]`))
  const removeButtons = pigments.map((pigment) => controls.querySelector(`[data-remove-color="${pigment.key}"]`))
  const counters = pigments.map((pigment) => controls.querySelector(`[data-pigment-count="${pigment.key}"]`))
  function draw() {
    mix.setAttribute('fill', mixed(drops))
    const swatches = pigments.flatMap((pigment, i) =>
      Array(drops[i]).fill(`rgb(${pigment.rgb.join(',')})`),
    )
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
