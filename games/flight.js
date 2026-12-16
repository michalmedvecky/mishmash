export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const target = [
    [0.68, 105],
    [0.44, 180],
    [0.83, 205],
  ][level]
  const x = target[0] * 700,
    y = 255 - target[1]
  const kit = new Set()
  stage.innerHTML = `<svg viewBox="0 0 720 330">
 <path fill="#94d5dc" d="M0 295 Q110 123 280 250 T620 210 Q660 156 720 245 V330H0"/>
 <g fill="#fff" opacity=".8"><ellipse cx="70" cy="68" rx="74" ry="15"/><circle cx="87" cy="51" r="29"/><ellipse cx="455" cy="88" rx="49" ry="12"/><circle cx="447" cy="77" r="20"/></g>
 <path d="M0 282H180L130 330H0" fill="#946246"/><path d="M0 281H177" stroke="#5baf5e" stroke-width="18" stroke-linecap="round"/>
 <g transform="translate(${x} ${y})"><path d="M-65 38H65L25 88L-5 109L-47 76Z" fill="#9c674d"/><path d="M-62 38H62" stroke="#7ab544" stroke-width="16" stroke-linecap="round"/>
 <g id="fruit"><circle r="30" fill="#fff1a4"/><path fill="#ee4943" d="M0 -12C-28 -27 -26 19 -6 18L0 16L7 18C26 19 29 -26 0 -12"/><path d="M0 -9Q0 -30 20 -23Q16 -12 0 -9" fill="#328950"/></g></g>
 <polyline fill="none" stroke="#154263" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/>
 <g id="flyer"><g stroke="#113949" stroke-width="3"><path d="M-23 -7L-29 -32L-9 -21Q0 -25 9 -21L28 -32L23 -7C41 28 -39 31 -23 -7" fill="#1ebbb5"/><path d="M-20 15L-36 24L-7 19H17" fill="#e85235"/></g><circle cx="-6" cy="-4" r="4"/><circle cx="13" cy="-4" r="4"/><g id="gear"/></g></svg>`
  const hero = stage.querySelector('#flyer'),
    fruit = stage.querySelector('#fruit')
  const move = (dx, dy) =>
    hero.setAttribute('transform', `translate(${126 + dx},${Math.max(33, 255 - dy)})`)
  const buttons = items.map(([name], i) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<svg width="26" height="26" style="vertical-align:middle" viewBox="0 0 100 100">' +
      icon(i) +
      '</svg> ' +
      name
    b.setAttribute('aria-pressed', 'false')
    b.onclick = () => {
      if (kit.has(i)) kit.delete(i)
      else if (kit.size < 3) kit.add(i)
      else return
      change(name, Number(kit.has(i)))
      buttons.forEach((btn, n) => btn.setAttribute('aria-pressed', String(kit.has(n))))
      reset()
    }
    controls.append(b)
    return b
  })
  function reset() {
    move(0, 0)
    fruit.style.display = ''
    stage.querySelector('#gear').innerHTML = [...kit]
      .map((i, n) => icon(i, -51 + n * 32, -58, 30))
      .join('')
    buttons.forEach((b, i) => (b.disabled = kit.size === 3 && !kit.has(i)))
  }
  reset()
  const go = document.createElement('button')
  go.className = 'primary'
  go.textContent = 'Letět'
  controls.append(go)
  go.onclick = () => {
    busy(true)
    fruit.style.display = ''
    const { points, hit } = simulate([...kit], target)
    const start = performance.now()
    function frame(t) {
      if (signal.aborted) return
      const i = Math.min(points.length - 1, Math.floor(Math.max(0, t - start) * 0.21))
      move(...points[i])
      if (i < points.length - 1) return requestAnimationFrame(frame)
      stage
        .querySelector('polyline')
        .setAttribute(
          'points',
          points.map(([u, v]) => [126 + u, Math.max(33, 255 - v)].join(',')).join(' '),
        )
      const height = Math.round(Math.max(...points.map((p) => p[1])))
      if (hit) {
        fruit.style.display = 'none'
        move(x - 126, 255 - y)
      }
      finish(
        hit,
        hit ? 'Mimo chytil jablko!' : 'Mimo minul. Tečky ukazují, kudy letěl.',
        Object.fromEntries(items.map(([name], i) => [name, Number(kit.has(i))])),
        { height },
      )
      if (!hit) reset()
      else buttons.forEach((b, i) => (b.disabled = kit.size === 3 && !kit.has(i)))
    }
    requestAnimationFrame(frame)
  }
}
