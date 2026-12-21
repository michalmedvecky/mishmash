// Polar scale measured clockwise from twelve o'clock.
const sweep = 124
function point(angle, radius) {
  const rad = angle * Math.PI / 180
  return [90 + Math.sin(rad) * radius, 84 - Math.cos(rad) * radius]
}

function face(key, steps) {
  const marks = Array.from({ length: steps * 4 + 1 }, (_, i) => {
    const angle = -sweep + (2 * sweep * i) / (steps * 4)
    const major = i % 4 === 0
    const [x, y] = point(angle, 71)
    return `<path d="M${point(angle, 59)}L${point(angle, major ? 50 : 56)}"
      stroke="${major ? '#f5f8ee' : '#7395a3'}" stroke-width="${major ? 2.4 : 1.4}"/>
      ${major ? `<text x="${x}" y="${y + 5}">${1 + i / 4}</text>` : ''}`
  }).join('')
  return `<svg viewBox="0 0 180 145" aria-hidden="true">
    <defs>
      <linearGradient id="${key}-rim" x2="0" y2="1">
        <stop stop-color="#f3f5e6"/><stop offset=".32" stop-color="#9cafb9"/>
        <stop offset=".74" stop-color="#405461"/><stop offset="1" stop-color="#9fb4be"/>
      </linearGradient>
      <radialGradient id="${key}-cap" cx=".35" cy=".2" r=".82">
        <stop stop-color="#416378"/><stop offset="1" stop-color="#122738"/>
      </radialGradient>
    </defs>
    <g text-anchor="middle" fill="#e1edef" font-size="15" font-weight="700">${marks}</g>
    <g fill="none" stroke-width="5" stroke-linecap="round">
      <path d="M${point(-sweep,46)}A46 46 0 1 1 ${point(sweep,46)}" stroke="#435d6b"/>
      <path class="lit" stroke="currentColor"/>
    </g>
    <circle cx="90" cy="88" r="39" fill="#071624"/>
    <circle cx="90" cy="84" r="38" fill="url(#${key}-rim)"/>
    <circle cx="90" cy="84" r="34" fill="url(#${key}-cap)" stroke="#0f2436" stroke-width="2"/>
    <g class="needle">
      <path d="M84 55L90 32L96 55Z" fill="currentColor" stroke="#102737" stroke-width="1.5"/>
      <path d="M90 55V60" stroke="currentColor" stroke-linecap="round" stroke-width="4"/>
    </g>
    <text class="reading" x="90" y="95" text-anchor="middle" font-size="32" fill="#fffdf3" font-weight="800"/>
  </svg>`
}

function dial(input, signal) {
  const label = input.parentElement
  const name = label.firstChild.textContent.trim()
  const key = input.id || input.name
  const min = +input.min, max = +input.max
  const box = document.createElement('div')
  box.className = 'dial'
  box.dataset.dial = key
  box.innerHTML = `${face(key, max - min)}
    <strong>${name}</strong>
    <button type="button" aria-label="${name} ubrat">−</button>
    <button type="button" aria-label="${name} přidat">+</button>`
  label.replaceWith(box)
  box.append(label)
  input.setAttribute('aria-label', name)
  const svg = box.querySelector('svg')
  const [less, more] = box.querySelectorAll('button')
  function refresh() {
    const value = input.valueAsNumber
    const angle = -sweep + (2 * sweep * (value - min)) / (max - min)
    svg.querySelector('.needle').setAttribute('transform', 'rotate(' + angle + ' 90 84)')
    svg.querySelector('.lit').setAttribute('d',
      `M${point(-sweep,46)}A46 46 0 ${angle + sweep > 180 ? 1 : 0} 1 ${point(angle,46)}`)
    svg.querySelector('.reading').textContent = value
    less.disabled = value === min
    more.disabled = value === max
  }
  function set(value) {
    if (input.disabled || value === input.valueAsNumber) return
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  less.addEventListener('click', () => set(input.valueAsNumber - 1), { signal })
  more.addEventListener('click', () => set(input.valueAsNumber + 1), { signal })
  input.addEventListener('input', refresh, { signal })
  refresh()

  // Tap any tick or turn the knob. Ignore the centre and the gap under the scale.
  function turn(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    const x = p.x - 90, y = 84 - p.y
    if (Math.hypot(x, y) < 14) return
    const angle = Math.atan2(x, y) * 180 / Math.PI
    if (Math.abs(angle) > 153) return
    const ratio = Math.max(0, Math.min(1, (angle + sweep) / (2 * sweep)))
    set(min + Math.round(ratio * (max - min)))
  }
  svg.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || input.disabled) return
    svg.setPointerCapture(e.pointerId)
    input.focus({ preventScroll: true })
    turn(e)
  }, { signal })
  svg.addEventListener('pointermove', e => {
    if (svg.hasPointerCapture(e.pointerId)) turn(e)
  }, { signal })
}

export function upgradeDials(controls, signal) {
  const inputs = controls.querySelectorAll('input[type=range]')
  if (!inputs.length) return
  const rack = document.createElement('div')
  rack.className = 'rack'
  controls.prepend(rack)
  for (const input of inputs) {
    dial(input, signal)
    rack.append(input.closest('.dial'))
  }
}
