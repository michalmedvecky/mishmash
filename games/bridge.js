const levels = [
  { joints: [1, 4], title: 'Rovný most' },
  { joints: [0, 3], title: 'Most přes peřej' },
  { joints: [2, 4], title: 'Dlouhý most' },
]

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const { joints, title } = levels[level]
  const positions = [0, 2]
  const buttons = []
  for (let support = 0; support < 2; support++) {
    const row = document.createElement('div')
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', 'Podpěra ' + (support + 1))
    row.style.cssText = 'display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:center'
    row.append(support === 0 ? 'Fialová' : 'Zelená')
    buttons[support] = Array.from({ length: 5 }, (_, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = i + 1
      button.dataset.support = support
      button.dataset.slot = i
      button.setAttribute(
        'aria-label',
        (support === 0 ? 'Fialová' : 'Zelená') + ' podpěra na místo ' + (i + 1),
      )
      button.onclick = () => {
        positions[support] = i
        change(support === 0 ? 'Fialová podpěra' : 'Zelená podpěra', i + 1)
        draw()
      }
      row.append(button)
      return button
    })
    controls.append(row)
  }
  const go = document.createElement('button')
  go.className = 'primary'
  go.textContent = 'Pusť brouka'
  controls.append(go)

  function draw() {
    const x = (i) => 200 + i * 80
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${title}. Zlaté spoje jsou na místech ${joints.map((i) => i + 1).join(' a ')}.">
      <rect width="720" height="330" rx="26" fill="#dcf4ff"/>
      <circle cx="605" cy="72" r="34" fill="#ffd377"/>
      <path d="M0 235Q165 200 330 239T720 229V330H0Z" fill="#63bdeb"/>
      <path d="M155 278q55-23 110 0m55 23q55-23 110 0m36-50q55-23 110 0" fill="none" stroke="#bceeff" stroke-width="7" stroke-linecap="round"/>
      <path d="M0 150H153L175 330H0ZM567 150H720V330H544Z" fill="#85ba7b"/>
      <path d="M0 153H155M567 153H720" stroke="#487f55" stroke-width="10"/>
      ${positions.map((i, j) => `<path d="M${x(i) + (positions[0] === positions[1] ? j * 16 - 8 : 0)} 157v127" stroke="${j ? '#157f67' : '#8246aa'}" stroke-width="14" stroke-linecap="round"/>`).join('')}
      <rect x="131" y="126" width="458" height="39" rx="12" fill="#925335"/>
      <path d="M144 136H576" stroke="#c48658" stroke-width="10" stroke-linecap="round"/>
      ${Array.from({ length: 5 }, (_, i) => `<circle cx="${x(i)}" cy="147" r="13" fill="${joints.includes(i) ? '#ffd56c' : '#f1c5a5'}"/><text x="${x(i)}" y="152" text-anchor="middle" fill="#45281e" font-size="15" font-weight="800">${i + 1}</text>`).join('')}
      <g data-bug><ellipse cx="93" cy="113" rx="24" ry="15" fill="#ea6352" stroke="#49283a" stroke-width="3"/><path d="M93 100v26" stroke="#49283a" stroke-width="3"/><circle cx="115" cy="112" r="8" fill="#49283a"/><circle cx="117" cy="109" r="2" fill="white"/><circle cx="82" cy="111" r="3" fill="#49283a"/></g>
      <path d="M626 147v-46l36 10-36 13" fill="#f69736" stroke="#714b3e" stroke-width="4" stroke-linejoin="round"/>
    </svg>`
    buttons.forEach((row, support) =>
      row.forEach((button, i) => {
        button.setAttribute('aria-pressed', positions[support] === i)
        button.style.outline =
          positions[support] === i ? `2px solid ${support ? '#157f67' : '#8246aa'}` : ''
      }),
    )
  }

  go.onclick = () => {
    busy(true)
    draw()
    const missing = joints.filter((i) => !positions.includes(i))
    const success = missing.length === 0
    const distance = success ? 519 : 107 + 80 * missing[0]
    stage
      .querySelector('[data-bug]')
      .animate(
        success
          ? [{ transform: 'translateX(0)' }, { transform: `translateX(${distance}px)` }]
          : [
              { transform: 'translateX(0)' },
              { transform: `translateX(${distance}px)`, offset: 0.77 },
              { transform: `translate(${distance}px, 145px) rotate(12deg)` },
            ],
        { duration: 850, fill: 'forwards' },
      )
    const stop = () => clearTimeout(timeout)
    const timeout = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      finish(
        success,
        success ? 'Brouk přešel suchou nohou!' : 'Žbluňk! U zlatého spoje se most prohnul.',
        { 'Fialová podpěra': positions[0] + 1, 'Zelená podpěra': positions[1] + 1 },
        { 'Podepřené zlaté spoje': joints.length - missing.length },
      )
    }, 850)
    signal.addEventListener('abort', stop, { once: true })
  }
  draw()
}
