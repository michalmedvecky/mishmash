const pigments = [
  { key: 'red', name: 'červená', rgb: [230, 48, 102] },
  { key: 'yellow', name: 'žlutá', rgb: [255, 213, 59] },
  { key: 'blue', name: 'modrá', rgb: [54, 95, 235] },
]
const recipes = [
  [1, 1, 0],
  [1, 0, 2],
  [1, 2, 1],
]
const capacity = 8
const total = (drops) => drops.reduce((sum, count) => sum + count, 0)
const isMatch = (drops, recipe) =>
  total(drops) > 0 && drops.every((count, i) => count * total(recipe) === recipe[i] * total(drops))

function mixed(drops) {
  const count = total(drops)
  if (!count) return '#f2eefb'
  const rgb = pigments[0].rgb.map((_, channel) =>
    Math.round(pigments.reduce((sum, pigment, i) => sum + pigment.rgb[channel] * drops[i], 0) / count),
  )
  return `rgb(${rgb.join(',')})`
}

export function mount({ stage, controls, level, change, finish }) {
  const recipe = recipes[level]
  const drops = [0, 0, 0]
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="color-title">
    <title id="color-title">Vzor barvy a tvoje směs</title>
    <rect width="720" height="330" rx="26" fill="#eee8fe"/>
    <g font-family="system-ui" text-anchor="middle" fill="#33265a" font-size="24" font-weight="700">
      <text x="190" y="58">Vzor</text><text x="530" y="58">Tvoje směs</text>
    </g>
    <path d="M92 101h196l-23 161q-3 17-22 17H137q-19 0-22-17z" fill="${mixed(recipe)}" stroke="#483674" stroke-width="5"/>
    <path data-mixture d="M432 101h196l-23 161q-3 17-22 17H477q-19 0-22-17z" stroke="#483674" stroke-width="5"/>
    <path d="M116 132l15 105m325-105 15 105" stroke="#ffffff99" stroke-width="9" stroke-linecap="round"/>
    <path d="M350 186h20m-20 14h20" stroke="#695791" stroke-width="5" stroke-linecap="round"/>
    <g data-drop-row stroke="#352858" stroke-width="1.5"></g>
  </svg>`
  controls.innerHTML =
    pigments
      .map(
        (pigment) =>
          `<button type="button" data-color="${pigment.key}">+ ${pigment.name} <span>0</span></button>`,
      )
      .join('') +
    `<button type="button" data-reset>Vylít směs</button><button type="button" class="primary">Porovnat</button>
    <span role="status" data-capacity></span>`
  const status = controls.querySelector('[data-capacity]')
  const mix = stage.querySelector('[data-mixture]')
  const row = stage.querySelector('[data-drop-row]')
  const buttons = pigments.map((pigment) => controls.querySelector(`[data-color="${pigment.key}"]`))
  function draw() {
    mix.setAttribute('fill', mixed(drops))
    const swatches = pigments.flatMap((pigment, i) =>
      Array(drops[i]).fill(`rgb(${pigment.rgb.join(',')})`),
    )
    row.innerHTML = swatches
      .map((color, i) => `<circle cx="${467 + 18 * i}" cy="298" r="6" fill="${color}"/>`)
      .join('')
    buttons.forEach((button, i) => {
      button.querySelector('span').textContent = drops[i]
    })
    status.textContent =
      total(drops) === capacity
        ? 'Nádobka je plná. Směs můžeš porovnat nebo vylít.'
        : `${total(drops)} z 8 kapek`
  }
  buttons.forEach((button, i) => {
    button.onclick = () => {
      if (total(drops) >= capacity) return
      drops[i]++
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
      : count
        ? 'Barvy se ještě liší. Zkus změnit poměr kapek.'
        : 'Přidej do nádobky aspoň jednu kapku.'
    finish(
      success,
      feedback,
      Object.fromEntries(pigments.map((pigment, i) => [pigment.name, drops[i]])),
      { 'počet kapek': count, 'barva směsi': mixed(drops), 'barva vzoru': mixed(recipe) },
    )
  }
  draw()
}
