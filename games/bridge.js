import { bridgeScene } from './bridge-scene.js'
const levels = [
  { loads: [1, 3, 2, 1, 4, 1], limit: 5 },
  { loads: [3, 1, 1, 4, 2, 1], limit: 5 },
  { loads: [2, 3, 1, 2, 4, 2], limit: 6 },
  { loads: [4, 2, 2, 4, 3, 3], limit: 6 },
  { loads: [3, 2, 3, 5, 3, 2, 6], limit: 8 },
  { loads: [5, 6, 7, 1, 3, 2, 5, 4], limit: 11 },
  { loads: [5, 1, 1, 1, 1, 6], limit: 7, channel: [3] },
  { loads: [6, 2, 2, 2, 2, 2, 6], limit: 10, channel: [4, 5] },
  { loads: [1, 1, 3, 2, 3, 6, 1, 5], limit: 10, channel: [2, 3, 4] },
  { loads: [2, 1, 6, 5, 3, 4], limit: 10, crate: { weight: 2, slot: 2 } },
  { loads: [6, 3, 1, 6, 5, 3, 2], limit: 10, crate: { weight: 3, slot: 5 } },
  { loads: [6, 1, 5, 1, 3, 3, 2, 5], limit: 11, crate: { weight: 4, slot: 2 } },
  { loads: [1, 2, 6, 6, 2, 3, 1], limit: 12, alternate: [6, 3, 5, 5, 2, 2, 2] },
  { loads: [3, 5, 1, 5, 1, 2, 4, 3], limit: 10, alternate: [3, 1, 2, 1, 2, 4, 5, 2] },
  {
    loads: [5, 6, 1, 2, 2, 2, 3, 6],
    limit: 13,
    channel: [4, 5],
    crate: { weight: 5, slot: 6 },
    alternate: [6, 1, 1, 4, 6, 1, 2, 2],
  },
]
const colors = ['#12a595', '#f7bd4c']

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const { loads, limit, channel = [], crate, alternate } = levels[level]
  const loadCases = alternate ? [loads, alternate] : [loads]
  const supportSlots = Array.from({ length: loads.length - 1 }, (_, slot) => slot)
  const availableSlots = supportSlots.filter((slot) => !channel.includes(slot + 1))
  const positions = availableSlots.slice(0, 2)
  let crateSlot = crate?.slot
  const instruction = document.createElement('p')
  instruction.style.cssText = 'flex-basis:100%;margin:0;text-align:center'
  instruction.textContent = level < 6
    ? `Podpěry rozdělí most na úseky. Sečti náklad v každém úseku. Žádný nesmí nést víc než ${limit} kg. Čísla na bednách ukazují jejich váhu.`
    : [
        `Každý úsek unese ${limit} kg.`,
        channel.length && 'Nech lodi volnou cestu pod mostem.',
        crate && 'Přesuň modrou bednu na jiné místo.',
        alternate && 'Stejné podpěry musí unést náklad A i B.',
      ].filter(Boolean).join(' ')
  controls.append(instruction)

  const panel = document.createElement('div')
  panel.className = level < 6 ? 'bridge-panel' : 'bridge-panel bridge-panel-advanced'
  controls.append(panel)
  const buttons = colors.map((color, support) => {
    const row = document.createElement('div')
    row.className = 'bridge-bank'
    row.style.setProperty('--beam', color)
    row.style.setProperty('--slots', loads.length - 1)
    const name = support === 0 ? 'Tyrkysová' : 'Zlatá'
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', name + ' podpěra')
    row.innerHTML = `<strong>${name} podpěra</strong>`
    const group = supportSlots.map((i) => {
      const button = document.createElement('button')
      button.type = 'button'
      const blocked = channel.includes(i + 1)
      const icon = blocked
        ? '<svg viewBox="0 0 34 31" aria-hidden="true"><path d="M10 8l14 14m0-14L10 22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
        : `<svg viewBox="0 0 34 31" aria-hidden="true">
        <path d="M8 27L12 6H22L26 27M12 8L24 25M22 8L10 25" stroke="currentColor" fill="none" stroke-width="2.6"/>
        <path d="M3 3H31M5 28H29" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
        <path d="M4 2H30M6 27H28" stroke="white" opacity=".45"/>
      </svg>`
      button.innerHTML = `${icon}<span>${i + 1}</span>`
      button.dataset.support = support
      button.dataset.slot = i
      button.setAttribute('aria-label', blocked
        ? `Místo ${i + 1} musí zůstat volné pro loď`
        : `${name} podpěra na místo ${i + 1}`)
      button.disabled = blocked
      if (blocked) button.dataset.channel = ''
      else button.onclick = () => {
        positions[support] = i
        change(name + ' podpěra', i + 1)
        draw()
      }
      row.append(button)
      return button
    })
    panel.append(row)
    return group
  })
  const crateButtons = []
  if (crate) {
    const row = document.createElement('div')
    row.className = 'bridge-bank bridge-crate-bank'
    row.style.setProperty('--beam', '#79dcff')
    row.style.setProperty('--slots', loads.length)
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', 'Přesun modré bedny')
    row.innerHTML = `<strong>Modrá bedna · ${crate.weight} kg</strong>`
    loads.forEach((_, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = i + 1
      button.dataset.crateSlot = i
      button.setAttribute('aria-label', `Modrá bedna na pozici ${i + 1}`)
      button.onclick = () => {
        crateSlot = i
        change('Místo modré bedny', i + 1)
        draw()
      }
      row.append(button)
      crateButtons.push(button)
    })
    panel.append(row)
  }
  const testStatus = document.createElement('div')
  if (alternate) {
    testStatus.className = 'bridge-test-status'
    testStatus.setAttribute('role', 'status')
    panel.append(testStatus)
  }
  const go = document.createElement('button')
  go.type = 'button'
  go.className = 'primary'
  go.textContent = alternate ? 'Vyzkoušej oba náklady' : 'Zatěž most'
  controls.append(go)

  const x = (i) => 90 + i * 540 / loads.length
  const caseNames = ['A', 'B']
  function drawChannel() {
    if (!channel.length) return ''
    const left = x(channel[0]) - 29
    const right = x(channel.at(-1)) + 29
    const middle = (left + right) / 2
    return `<path d="M${left} 168H${right}V310H${left}Z" fill="#204b65" opacity=".8"/>
      <path d="M${left} 168v139m${right - left} 0V168" stroke="#90dbf6" stroke-width="2" stroke-dasharray="6 6" opacity=".85"/>
      <g data-bridge-boat><g transform="translate(${middle} 228)">
        <path d="M-21 56h42m-30 6h18" stroke="#8adcf5" stroke-width="2" stroke-linecap="round" opacity=".65"/>
        <path d="M0 0Q31 13 26 44l-9 10h-34l-9-10Q-31 13 0 0Z" fill="#ffb267" stroke="#0f2d43" stroke-width="3"/>
        <path d="M0 6Q24 19 21 41l-7 9h-28l-7-9Q-24 19 0 6Z" fill="#f3d9ac"/>
        <rect x="-13" y="24" width="26" height="19" rx="4" fill="#315469" stroke="#fff1d2" stroke-width="2"/>
        <path d="M-8 29H8M0 9v10" stroke="#94dbf3" stroke-width="3" stroke-linecap="round"/>
      </g></g>
      <text x="${middle}" y="307" text-anchor="middle" fill="#e1f8ff" font-size="17" font-weight="800" paint-order="stroke" stroke="#143246" stroke-width="5">LOĎ</text>`
  }
  function drawLoads(activeCase) {
    return loadCases.map((weights, index) => {
      const ink = alternate && index === 1 ? '#f2bce7' : '#f7bd4c'
      const y = alternate ? 73 + index * 36 : 80
      const height = alternate ? 34 : 64
      const active = activeCase === index
      const label = alternate
        ? `<rect x="55" y="${y + 3}" width="30" height="28" rx="6" fill="${active ? ink : '#182f44'}" stroke="${ink}" stroke-width="2"/>
          <text x="70" y="${y + 24}" text-anchor="middle" fill="${active ? '#122b40' : ink}" font-size="21" font-weight="850">${caseNames[index]}</text>`
        : ''
      return label + weights.map((load, i) => {
        const p = x(i + 0.5)
        const edge = y + height
        if (!alternate) {
          return `<g transform="translate(${p} 0)"><rect x="-32" y="80" width="64" height="64" rx="5" fill="url(#bridge-crate)" stroke="#f7bd4c" stroke-width="3"/><path d="M-28 97h56m-56 30h56" stroke="#8ba4ab" opacity=".25"/><path d="M-25 87h11m28 0h11m-50 49h11m28 0h11" stroke="#b48136" stroke-width="2"/><text y="120" text-anchor="middle" fill="#f7bd4c" font-size="29" font-weight="800">${load}</text></g>`
        }
        return `<g transform="translate(${p} 0)"><rect x="-32" y="${y}" width="64" height="${height}" rx="5" fill="url(#bridge-crate)" stroke="${ink}" stroke-width="${active ? 4 : 2.5}"/>
          <path d="M-27 ${y + 7}h11m32 0h11m-54 ${height - 14}h11m32 0h11" stroke="${ink}" opacity=".55" stroke-width="2"/>
          <text y="${edge - 8}" text-anchor="middle" fill="${ink}" font-size="25" font-weight="800">${load}</text></g>`
      }).join('')
    }).join('')
  }
  function drawCrate() {
    if (!crate) return ''
    const crateX = x(crateSlot + 0.5)
    const crateY = alternate ? 44 : 49
    return `<g transform="translate(${crateX} 0)">
        <rect x="-22" y="${crateY}" width="44" height="27" rx="5" fill="#a5e8ff" stroke="#224d6c" stroke-width="2"/>
        <text y="${crateY + 20}" text-anchor="middle" fill="#143a57" font-size="21" font-weight="850">+${crate.weight}</text>
      </g>
      ${loads.map((_, i) => {
        const p = x(i + 0.5)
        return `<g transform="translate(${p} 0)">
          <path d="M0 169v9" stroke="#a5e8ff" stroke-width="2"/>
          <rect x="-13" y="178" width="26" height="23" rx="6" fill="${i === crateSlot ? '#a5e8ff' : '#173b53'}" stroke="#a5e8ff"/>
          <text y="195" text-anchor="middle" fill="${i === crateSlot ? '#143a57' : '#e5f8ff'}" font-size="16" font-weight="750">${i + 1}</text></g>`
      }).join('')}`
  }
  const render = bridgeScene(stage,signal,levels[level])
  function draw(sections = [], activeCase = -1, ms) {
    render?.(positions,crateSlot,sections,activeCase,ms)
    const caption = [
      'Most.',
      ...loadCases.map((weights, i) => `${alternate ? 'Náklad ' + caseNames[i] + ' má' : 'Bedny zleva váží'} ${weights.join(', ')} kg.`),
      crate && `Přidaná modrá bedna váží ${crate.weight} kg a je na pozici ${crateSlot + 1}.`,
      `Podpěry jsou na místech ${positions.map((i) => i + 1).join(' a ')}.`,
      channel.length && `Místa pro průjezd lodi zůstanou volná (${channel.join(', ')}).`,
    ].filter(Boolean).join(' ')
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${caption}">
      <defs><linearGradient id="bridge-sky" x2="0" y2="1"><stop stop-color="#193550"/><stop offset="1" stop-color="#557d8b"/></linearGradient>
      <linearGradient id="bridge-river" x2="0" y2="1"><stop stop-color="#205d71"/><stop offset="1" stop-color="#153146"/></linearGradient>
      <linearGradient id="bridge-crate" x2="0" y2="1"><stop stop-color="#3d5664"/><stop offset="1" stop-color="#192e42"/></linearGradient>
      <pattern id="bridge-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" fill="none" stroke="#1b374e"/></pattern>
      <pattern id="bridge-water" width="78" height="28" patternUnits="userSpaceOnUse"><path d="M5 10h39m9 10h18" stroke="#216377" stroke-width="2" stroke-linecap="round"/></pattern>
      <pattern id="bridge-hatch" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0v18" stroke="#426479" stroke-width="4"/></pattern></defs>
      <rect width="720" height="330" rx="22" fill="url(#bridge-sky)"/><rect width="720" height="330" rx="22" fill="url(#bridge-grid)" opacity=".34"/>
      <path d="M18 224 80 192l52 26 75-44 66 44 64-31 81 39 82-47 61 39 73-36 68 39v50H18Z" fill="#537d86"/>
      <path d="M18 231 111 206l48 32 89-25 43 23 105-22 60 22 107-9 68-17 71 23v47H18Z" fill="#345c70"/>
      <path d="M30 245H690V310H30Z" fill="url(#bridge-river)"/><path d="M30 245H690V310H30Z" fill="url(#bridge-water)"/>
      <path d="M18 146h72v164H18zm612 0h72v164h-72z" fill="#25495d" stroke="#52758a" stroke-width="2"/>
      <path d="M18 146h72v164H18zm612 0h72v164h-72z" fill="url(#bridge-hatch)"/>
      ${drawChannel()}
      ${positions
        .map((i, j) => {
          const p = x(i + 1) + (positions[0] === positions[1] ? j * 20 - 10 : 0)
          return `<path d="M${p} 152v128m-24 0h48m-42-34 18-31 18 31" fill="none" stroke="${colors[j]}" stroke-width="8" stroke-linecap="round"/>`
        })
        .join('')}
      <path d="M17 290l17-18 17 20 21-12 18 15v20H17zm614 6 22-18 22 12 12-17 16 15v27h-72z" fill="#203849"/>
      <path d="M62 145H658v22H62Z" fill="#557689" stroke="#86a4b3" stroke-width="2"/>
      ${drawLoads(activeCase)}
      ${drawCrate()}
      ${supportSlots.map((i) => channel.includes(i + 1)
        ? `<g transform="translate(${x(i + 1)} 156)"><circle r="13" fill="#553a37" stroke="#ffd19e"/><path d="M-5-5 5 5m0-10-10 10" stroke="#ffd19e" stroke-width="3" stroke-linecap="round"/></g>`
        : `<circle cx="${x(i + 1)}" cy="156" r="13" fill="#142b40" stroke="#86a4b3"/><text x="${x(i + 1)}" y="163" text-anchor="middle" fill="#fff" font-size="19" font-weight="700">${i + 1}</text>`).join('')}
      ${sections.map(({ left, right, weight }) => {
        const bottom = crate ? 41 : 64
        const color = weight > limit ? '#ff8b76' : '#52e1ce'
        return `<path d="M${x(left) + 5} ${bottom}v-10H${x(right) - 5}v10" fill="none" stroke="${color}" stroke-width="3"/><text x="${(x(left) + x(right)) / 2}" y="${bottom - 20}" text-anchor="middle" fill="${color}" font-size="23" font-weight="800">${weight} kg</text>`
      }).join('')}
      <g data-bug><g transform="translate(${alternate ? -21 : 0} 0)"><ellipse cx="46" cy="117" rx="19" ry="13" fill="#f7bd4c" stroke="#070f18" stroke-width="2"/><path d="M46 105v23m-12-5-7 11m19-8-3 10m12-11 5 9" stroke="#192634" stroke-width="3"/><circle cx="62" cy="115" r="7" fill="#121e2c"/><circle cx="65" cy="112" r="2" fill="#fff"/></g></g>
      <path d="M670 138V89l28 9-28 11" fill="#f7bd4c" stroke="#f7bd4c" stroke-width="3"/>
    </svg>`
    buttons.forEach((row, support) =>
      row.forEach((button, i) => {
        button.setAttribute('aria-pressed', positions[support] === i)
      }),
    )
    crateButtons.forEach((button, i) => button.setAttribute('aria-pressed', crateSlot === i))
    if (alternate) testStatus.textContent = activeCase >= 0 ? `Zkouška nákladu ${caseNames[activeCase]}` : ''
  }
  go.onclick = () => {
    busy(true)
    const boundaries = [0, ...[...new Set(positions)].sort((a, b) => a - b).map((i) => i + 1), loads.length]
    const tests = loadCases.map((weights) => {
      const sections = boundaries.slice(1).map((right, i) => {
        const left = boundaries[i]
        const added = crate && crateSlot >= left && crateSlot < right ? crate.weight : 0
        return { left, right, weight: weights.slice(left, right).reduce((a, b) => a + b, added) }
      })
      return {
        sections,
        overloaded: sections.find(({ weight }) => weight > limit),
        max: Math.max(...sections.map(({ weight }) => weight)),
      }
    })
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduceMotion ? 480 : render ? 1480 : 840
    let timer
    const stop = () => clearTimeout(timer)
    signal.addEventListener('abort', stop, { once: true })
    function run(index) {
      const { sections, overloaded } = tests[index]
      draw(sections, alternate ? index : -1, duration)
      const distance = (overloaded ? (x(overloaded.left) + x(overloaded.right)) / 2 : 650) - (alternate ? 25 : 46)
      const bug = stage.querySelector('[data-bug]')
      if (reduceMotion) {
        bug.setAttribute('transform', `translate(${distance} ${overloaded ? 130 : 0})`)
      } else {
        bug.animate(
          overloaded
            ? [
                { transform: 'translateX(0)' },
                { transform: `translateX(${distance}px)`, offset: 0.76 },
                { transform: `translate(${distance}px, 130px)` },
              ]
            : [{ transform: 'translateX(0)' }, { transform: `translateX(${distance}px)` }],
          { duration, fill: 'forwards' },
        )
        stage.querySelector('[data-bridge-boat]')?.animate(
          [{ transform: 'translateY(0)' }, { transform: 'translateY(-42px)' }],
          { duration, fill: 'forwards' },
        )
      }
      timer = setTimeout(() => {
        if (index + 1 < tests.length) run(index + 1)
        else complete()
      }, duration)
    }
    function complete() {
      signal.removeEventListener('abort', stop)
      const success = tests.every(({ overloaded }) => !overloaded)
      const { overloaded } = tests[0]
      let message
      if (alternate) {
        message = success
          ? 'Most vydržel oba náklady. Brouk je na druhé straně!'
          : tests.map(({ sections, overloaded }, index) => overloaded
            ? `Náklad ${caseNames[index]} přetížil ${sections.indexOf(overloaded) + 1}. úsek (${overloaded.weight} kg).`
            : `Náklad ${caseNames[index]} prošel.`).join(' ') + ` Limit je ${limit} kg.`
      } else {
        message = overloaded
          ? `Žbluňk! Červený úsek nese ${overloaded.weight} kg, limit je ${limit} kg.`
          : 'Všechny úseky vydržely. Brouk je na druhé straně!'
      }
      finish(
        success,
        message,
        {
          'Tyrkysová podpěra': positions[0] + 1,
          'Zlatá podpěra': positions[1] + 1,
          ...(crate && { 'Místo modré bedny': crateSlot + 1 }),
        },
        alternate
          ? { 'Nejtěžší úsek A (kg)': tests[0].max, 'Nejtěžší úsek B (kg)': tests[1].max }
          : { 'Nejtěžší úsek (kg)': tests[0].max },
      )
    }
    run(0)
  }
  draw()
}
