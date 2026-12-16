const el = (tag) => document.querySelector(tag)
const ctx = el('canvas').getContext('2d')
const power = el('input'),
  go = el('button'),
  message = el('output')
const sky = new Image(),
  fox = new Image()
sky.src = 'sky.png'
fox.src = 'mimo.png'
await Promise.all([sky.decode(), fox.decode()])
const dust = Array.from({ length: 105 }, () => [
  Math.random() * 1672,
  Math.random() * 941,
  Math.random(),
])
const targetX = 1335,
  targetY = 333
let start = null,
  result = null,
  trace = [],
  burst = null
power.oninput = () => {
  el('b').textContent = power.value + ' %'
  if (result) reset()
  message.value = ''
}
function reset() {
  result = null
  burst = null
  message.value = ''
  go.textContent = 'LETĚT ▸'
}
go.onclick = () => {
  if (result === 'hit') {
    reset()
    return
  }
  reset()
  start = performance.now()
  power.disabled = go.disabled = true
  go.textContent = 'LETÍM…'
}
function dot(x, y, r, color) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}
function glow(x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, '#ffb11b00')
  dot(x, y, r, g)
}
function apple(t) {
  ctx.save()
  ctx.translate(targetX, targetY + 5 * Math.sin(2 * t))
  glow(0, 0, 111, '#fffed6')
  ctx.shadowColor = '#ffad17'
  ctx.shadowBlur = 15
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + t * 0.45
    ctx.beginPath()
    ctx.arc(0, 0, 59, a, a + 1.29)
    ctx.strokeStyle = '#c97012'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.strokeStyle = '#fff5ac'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  ctx.shadowColor = '#ffd15c'
  ctx.shadowBlur = 23
  const red = ctx.createRadialGradient(-13, -12, 1, 1, 4, 36)
  red.addColorStop(0, '#fff3bb')
  red.addColorStop(0.14, '#ffab50')
  red.addColorStop(0.43, '#fa3b18')
  red.addColorStop(0.82, '#a6160a')
  red.addColorStop(1, '#ff8230')
  ctx.fillStyle = red
  ctx.fill(new Path2D('M0 -19 C-39 -36 -35 15 -14 28 Q-7 32 0 28 C20 39 36 -7 25 -17 Q16 -26 0 -19'))
  ctx.shadowBlur = 0
  ctx.fillStyle = '#65320e'
  ctx.fill(new Path2D('M-2 -15 Q-2 -28 -10 -35 L-5 -38 Q4 -29 2 -15Z'))
  ctx.fillStyle = '#558425'
  ctx.fill(new Path2D('M1 -24 Q5 -42 29 -35 Q18 -23 1 -24'))
  ctx.restore()
}
function stand(x, y) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.083)
  ctx.scale(1, 0.17)
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 139)
  shade.addColorStop(0, '#331400de')
  shade.addColorStop(1, '#220e0000')
  dot(0, 0, 139, shade)
  ctx.restore()
  ctx.drawImage(fox, 0, 0, 887, 887, x - 248, y - 316, 410, 410)
}
// Parameter u reaches 1 over the apple. The slider changes only the initial vertical speed.
function point(u) {
  return [485 + 850 * u, 425 - (445 + power.valueAsNumber * 4.1) * u + 620 * u * u]
}
function frame(now) {
  const t = now / 1000
  ctx.drawImage(sky, 0, 0)
  glow(107, 231, 74 + 6 * Math.sin(t * 7), '#ffb32394')
  for (const [x, y, z] of dust) {
    const px = (x + t * (18 + 22 * z)) % 1672,
      py = y + 18 * Math.sin(t + z * 85)
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(x + t * 2)
    dot(px, py, 1 + z * 2, '#fff7b2')
  }
  ctx.globalAlpha = 1
  for (const [x, y] of trace) dot(x, y, 4, '#ffffe5db')
  if (result !== 'hit') apple(t)
  if (start !== null) {
    const u = Math.max(0, (now - start) / 1780)
    const [x, y] = point(u)
    const end = point(1)[1]
    const hit = Math.abs(end - targetY) < 44
    const stop = hit ? 1 : end > targetY ? 0.87 : 1.35
    if (u >= stop) {
      result = hit ? 'hit' : 'miss'
      start = null
      trace = Array.from({ length: Math.floor(stop * 29) }, (_, i) => point(i / 29))
      message.value = hit
        ? 'Mňam! Jablko je tvoje.'
        : end > targetY
          ? 'Chybí výška. Zkus silnější odraz.'
          : 'Moc vysoko! Uber sílu.'
      if (hit) burst = t
      power.disabled = go.disabled = false
      go.textContent = hit ? 'ZNOVU ↺' : 'LETĚT ▸'
    } else {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(1240 * u - 445 - power.valueAsNumber * 4.1, 850) * 0.62)
      ctx.drawImage(fox, 887, 0, 887, 887, -242, -202, 392, 392)
      ctx.restore()
    }
  }
  if (start === null) {
    if (result === 'hit') stand(1340, 429)
    else stand(485, 535)
  }
  if (burst !== null && t - burst < 1.6) {
    const s = t - burst
    ctx.globalAlpha = 1 - s / 1.6
    for (let i = 0; i < 70; i++) {
      const r = (80 + (i % 10) * 33) * s
      dot(
        targetX + Math.cos(i * 2.4) * r,
        targetY + Math.sin(i * 2.4) * r + 160 * s * s,
        3 + (i % 5),
        ['#ffbf35', '#fffad3', '#e64422'][i % 3],
      )
    }
    ctx.globalAlpha = 1
  }
  requestAnimationFrame(frame)
}
go.disabled = false
requestAnimationFrame(frame)
