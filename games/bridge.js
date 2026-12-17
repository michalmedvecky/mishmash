const levels = [
  { loads: [1, 3, 2, 1, 4, 1], limit: 5 },
  { loads: [3, 1, 1, 4, 2, 1], limit: 5 },
  { loads: [2, 3, 1, 2, 4, 2], limit: 6 },
  { loads: [4, 2, 2, 4, 3, 3], limit: 6 },
  { loads: [3, 2, 3, 5, 3, 2, 6], limit: 8 },
  { loads: [5, 6, 7, 1, 3, 2, 5, 4], limit: 11 },
]
const colors = ['#12a595', '#f7bd4c']

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const { loads, limit } = levels[level]
  const positions = [0, 1]
  const instruction = document.createElement('p')
  instruction.style.cssText = 'flex-basis:100%;margin:0;text-align:center'
  instruction.textContent = `Podpěry rozdělí most na úseky. Sečti náklad v každém úseku. Žádný nesmí nést víc než ${limit} kg. Čísla na bednách ukazují jejich váhu.`
  controls.append(instruction)

  const panel = document.createElement('div')
  panel.className = 'bridge-panel'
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
    const group = Array.from({ length: loads.length - 1 }, (_, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.innerHTML = `<svg viewBox="0 0 34 31" aria-hidden="true">
        <path d="M8 27L12 6H22L26 27M12 8L24 25M22 8L10 25" stroke="currentColor" fill="none" stroke-width="2.6"/>
        <path d="M3 3H31M5 28H29" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
        <path d="M4 2H30M6 27H28" stroke="white" opacity=".45"/>
      </svg><span>${i + 1}</span>`
      button.dataset.support = support
      button.dataset.slot = i
      button.setAttribute('aria-label', name + ' podpěra na místo ' + (i + 1))
      button.onclick = () => {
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
  const go = document.createElement('button')
  go.type = 'button'
  go.className = 'primary'
  go.textContent = 'Zatěž most'
  controls.append(go)

  const x = (i) => 90 + i * 540 / loads.length
  function draw(sections = []) {
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Most. Bedny zleva váží ${loads.join(', ')} kg. Podpěry jsou na místech ${positions.map((i) => i + 1).join(' a ')}.">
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
      ${positions
        .map((i, j) => {
          const p = x(i + 1) + (positions[0] === positions[1] ? j * 20 - 10 : 0)
          return `<path d="M${p} 152v128m-24 0h48m-42-34 18-31 18 31" fill="none" stroke="${colors[j]}" stroke-width="8" stroke-linecap="round"/>`
        })
        .join('')}
      <path d="M17 290l17-18 17 20 21-12 18 15v20H17zm614 6 22-18 22 12 12-17 16 15v27h-72z" fill="#203849"/>
      <path d="M62 145H658v22H62Z" fill="#557689" stroke="#86a4b3" stroke-width="2"/>
      ${loads
        .map((load, i) => {
          const p = x(i + 0.5)
          return `<g transform="translate(${p} 0)"><rect x="-32" y="80" width="64" height="64" rx="5" fill="url(#bridge-crate)" stroke="#f7bd4c" stroke-width="3"/><path d="M-28 97h56m-56 30h56" stroke="#8ba4ab" opacity=".25"/><path d="M-25 87h11m28 0h11m-50 49h11m28 0h11" stroke="#b48136" stroke-width="2"/><text y="120" text-anchor="middle" fill="#f7bd4c" font-size="29" font-weight="800">${load}</text></g>`
        })
        .join('')}
      ${buttons[0].map((_, i) => `<circle cx="${x(i + 1)}" cy="156" r="13" fill="#142b40" stroke="#86a4b3"/><text x="${x(i + 1)}" y="163" text-anchor="middle" fill="#fff" font-size="19" font-weight="700">${i + 1}</text>`).join('')}
      ${sections.map(({ left, right, weight }) => `<path d="M${x(left) + 5} 64v-10H${x(right) - 5}v10" fill="none" stroke="${weight > limit ? '#ff8b76' : '#52e1ce'}" stroke-width="3"/><text x="${(x(left) + x(right)) / 2}" y="44" text-anchor="middle" fill="${weight > limit ? '#ff8b76' : '#52e1ce'}" font-size="23" font-weight="800">${weight} kg</text>`).join('')}
      <g data-bug><ellipse cx="46" cy="117" rx="19" ry="13" fill="#f7bd4c" stroke="#070f18" stroke-width="2"/><path d="M46 105v23m-12-5-7 11m19-8-3 10m12-11 5 9" stroke="#192634" stroke-width="3"/><circle cx="62" cy="115" r="7" fill="#121e2c"/><circle cx="65" cy="112" r="2" fill="#fff"/></g>
      <path d="M670 138V89l28 9-28 11" fill="#f7bd4c" stroke="#f7bd4c" stroke-width="3"/>
    </svg>`
    buttons.forEach((row, support) =>
      row.forEach((button, i) => {
        button.setAttribute('aria-pressed', positions[support] === i)
      }),
    )
  }
  go.onclick = () => {
    busy(true)
    const boundaries = [0, ...[...new Set(positions)].sort((a, b) => a - b).map((i) => i + 1), loads.length]
    const sections = boundaries.slice(1).map((right, i) => {
      const left = boundaries[i]
      return { left, right, weight: loads.slice(left, right).reduce((a, b) => a + b, 0) }
    })
    const overloaded = sections.find(({ weight }) => weight > limit)
    draw(sections)
    const distance = overloaded ? (x(overloaded.left) + x(overloaded.right)) / 2 - 46 : 604
    stage
      .querySelector('[data-bug]')
      .animate(
        overloaded
          ? [
              { transform: 'translateX(0)' },
              { transform: `translateX(${distance}px)`, offset: 0.76 },
              { transform: `translate(${distance}px, 130px)` },
            ]
          : [{ transform: 'translateX(0)' }, { transform: `translateX(${distance}px)` }],
        { duration: 840, fill: 'forwards' },
      )
    const stop = () => clearTimeout(timer)
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      finish(
        !overloaded,
        overloaded
          ? `Žbluňk! Červený úsek nese ${overloaded.weight} kg, limit je ${limit} kg.`
          : 'Všechny úseky vydržely. Brouk je na druhé straně!',
        { 'Tyrkysová podpěra': positions[0] + 1, 'Zlatá podpěra': positions[1] + 1 },
        { 'Nejtěžší úsek (kg)': Math.max(...sections.map((section) => section.weight)) },
      )
    }, 840)
    signal.addEventListener('abort', stop, { once: true })
  }
  draw()
}
