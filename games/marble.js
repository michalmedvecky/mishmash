const targets = [271, 442, 498]
const surfaces = {
  gum: { name: 'Guma', distance: 27, color: '#f7bd4c' },
  wood: { name: 'Dřevo', distance: 36, color: '#df905d' },
  metal: { name: 'Kov', distance: 44, color: '#74bfda' },
}

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const target = targets[level]
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Kuličková dráha s cílovou zónou">
    <defs><radialGradient id="marble-shine" cx=".35" cy=".28"><stop stop-color="#fff5c3"/><stop offset="1" stop-color="#e4802e"/></radialGradient></defs>
    <defs>
      <pattern id="marble-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#90b4cc" stroke-opacity=".23"/></pattern>
      <pattern id="marble-hatch" width="10" height="10" patternUnits="userSpaceOnUse"><path d="m0 10 10-10" stroke="#142b40" stroke-width="2" opacity=".66"/></pattern>
    </defs>
    <rect width="720" height="330" rx="26" fill="#142b40"/>
    <path d="M21 21H699V315H21Z" fill="url(#marble-grid)"/>
    <path d="M0 271H720V330H0Z" fill="#1f4057"/>
    <path d="M58 258V64" stroke="#aac4ba" stroke-width="5" stroke-dasharray="3 8"/>
    <rect data-surface x="190" y="258" width="480" height="16" rx="4"/>
    <rect x="190" y="258" width="480" height="16" fill="url(#marble-hatch)"/>
    <path d="M190 288H670M190 283V293M270 283V293M350 283V293M430 283V293M510 283V293M590 283V293M670 283V293" stroke="#90b4cc" stroke-width="2"/>
    <path d="M${target - 6} 258v22m12 -22v22" stroke="#f7bd4c" stroke-width="3"/>
    <path d="M${target} 230v-54h35l-11 12 11 12h-35" fill="#f7bd4c" stroke="#f7bd4c" stroke-width="3"/>
    <text x="${target}" y="165" text-anchor="middle" fill="#f7bd4c" font-family="system-ui" font-weight="700" font-size="28">CÍL</text>
    <path data-track fill="none" stroke="#12a595" stroke-width="9" stroke-linecap="round"/>
    <circle data-ball cx="58" cy="0" r="13" fill="url(#marble-shine)" stroke="#914b1c" stroke-width="2"/>
  </svg>`
  controls.innerHTML = `<p style="flex-basis:100%;margin:0;text-align:center">Změň výšku rampy i povrch dráhy. Dostaň střed kuličky mezi zlaté rysky.</p><label>Výška startu <input id="marble-height" type="range" min="1" max="10" value="2"> <output for="marble-height">2</output></label>
    <label>Povrch <select id="marble-surface"><option value="gum"${level === 1 ? ' selected' : ''}>Guma</option><option value="wood"${level !== 1 ? ' selected' : ''}>Dřevo</option><option value="metal">Kov</option></select></label>
    <button type="button" class="primary">Pusť kuličku</button>`
  const height = controls.querySelector('#marble-height')
  const surface = controls.querySelector('#marble-surface')
  const track = stage.querySelector('[data-track]')
  const ball = stage.querySelector('[data-ball]')
  let frame
  function place(x, y) {
    ball.setAttribute('cx', x)
    ball.setAttribute('cy', y - 16)
  }
  function draw() {
    const y = 244 - 17 * Number(height.value)
    track.setAttribute('d', `M58 ${y}Q110 258 190 258`)
    place(58, y)
    controls.querySelector('output').value = height.value
    stage.querySelector('[data-surface]').setAttribute('fill', surfaces[surface.value].color)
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
  controls.querySelector('.primary').onclick = () => {
    draw()
    const value = Number(height.value)
    const material = surfaces[surface.value]
    const stop = 190 + material.distance * value
    const y = 244 - 17 * value
    const success = Math.abs(stop - target) <= 6
    const start = performance.now()
    busy(true)
    function tick(now) {
      if (signal.aborted) return
      const t = Math.min(1, (now - start) / 1250)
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
