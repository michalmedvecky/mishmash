const targets = [300, 410, 525]

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const target = targets[level]
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Kuličková dráha s cílovou zónou">
    <defs><radialGradient id="marble-shine" cx=".35" cy=".28"><stop stop-color="#fff5c3"/><stop offset="1" stop-color="#e4802e"/></radialGradient></defs>
    <rect width="720" height="330" rx="26" fill="#def4ec"/>
    <path d="M0 271H720V330H0Z" fill="#8ad0b4"/>
    <path d="M58 258V64" stroke="#aac4ba" stroke-width="5" stroke-dasharray="3 8"/>
    <rect x="${target - 20}" y="230" width="40" height="28" rx="5" fill="#fadb71" stroke="#8a650b" stroke-width="2"/>
    <path d="M${target} 230v-54h35l-11 12 11 12h-35" fill="#eec64e" stroke="#5b4510" stroke-width="3"/>
    <text x="${target}" y="165" text-anchor="middle" fill="#4a3c18" font-family="system-ui" font-weight="700" font-size="19">CÍL</text>
    <path data-track fill="none" stroke="#215856" stroke-width="9" stroke-linecap="round"/>
    <circle data-ball cx="58" cy="0" r="13" fill="url(#marble-shine)" stroke="#914b1c" stroke-width="2"/>
  </svg>`
  controls.innerHTML = `<label>Výška startu <input id="marble-height" type="range" min="1" max="10" value="2"> <output for="marble-height">2</output></label>
    <button type="button" class="primary">Pusť kuličku</button>`
  const height = controls.querySelector('#marble-height')
  const track = stage.querySelector('[data-track]')
  const ball = stage.querySelector('[data-ball]')
  let frame
  function place(x, y) {
    ball.setAttribute('cx', x)
    ball.setAttribute('cy', y - 16)
  }
  function draw() {
    const y = 244 - 17 * Number(height.value)
    track.setAttribute('d', `M58 ${y}Q110 258 190 258H670`)
    place(58, y)
    controls.querySelector('output').value = height.value
  }
  draw()
  height.oninput = () => {
    draw()
    change('výška startu', Number(height.value))
  }
  controls.querySelector('.primary').onclick = () => {
    draw()
    const value = Number(height.value)
    const stop = 190 + 37 * value
    const y = 244 - 17 * value
    const success = Math.abs(stop - target) <= 20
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
        { 'výška startu': value },
        { 'dojezd (cm)': stop - 58, 'od středu cíle (cm)': Math.abs(stop - target) },
      )
    }
    frame = requestAnimationFrame(tick)
  }
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
}
