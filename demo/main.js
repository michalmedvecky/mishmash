import * as T from './vendor/three.module.min.js'
import { createMimo } from './mimo.js'
import { buildWorld } from './world.js'

const $ = (id) => document.getElementById(id)
const renderer = makeRenderer()
function makeRenderer() {
  try {
    return new T.WebGLRenderer({ canvas: $('sky'), antialias: true })
  } catch (error) {
    $('tip').textContent = '3D vyžaduje WebGL 2. Původní dílnu otevřeš tlačítkem 2D.'
    throw error
  }
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.08, 220)
const world = buildWorld(scene),
  mimo = createMimo(T)
scene.add(mimo.root)
const scale = 22,
  kit = [1, 3],
  buttons = []
let available = 0.65,
  winTime = 0,
  level = 0,
  mode = 'rear',
  run = null,
  won = false
const trail = new T.InstancedMesh(
  new T.SphereGeometry(0.075, 8, 6),
  new T.MeshBasicMaterial({ color: 0xfff5ac }),
  100,
)
trail.frustumCulled = false
scene.add(trail)
function resize() {
  camera.aspect = innerWidth / innerHeight
  const bottom = document.querySelector('footer').getBoundingClientRect().top
  const top = document.querySelector('header').getBoundingClientRect().bottom
  available = (bottom - top) / innerHeight
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    (innerHeight - bottom - top) * 0.5,
    innerWidth,
    innerHeight,
  )
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight, false)
}
resize()
addEventListener('resize', resize)
function sync(tip) {
  $('tip').textContent = tip
  $('mission').textContent =
    level + 1 + ' / 6 · ' + (level === 3 ? 'Přivez kámen k jablku' : 'Chyť jablko')
  $('go').disabled = !!run
  $('go').textContent = run ? 'Letím…' : won ? (level === 5 ? 'Od začátku' : 'Další ➜') : 'Letět ▶'
  buttons.forEach((b, i) => {
    b.disabled = !!run
    b.setAttribute('aria-pressed', kit.includes(i))
  })
  world.apple.visible = !won
}
function reset() {
  won = false
  mimo.root.position.set(0, 0, 0)
}
function mission() {
  reset()
  trail.count = 0
  const [x, y] = levels[level]
  world.goal.position.set(((x - 0.18) * 700) / scale, y / scale, 0)
  sync('Vyber až tři díly a zkus letět.')
}
for (const id of ['side', 'rear']) {
  $(id).onclick = () => {
    mode = id
    for (const name of ['side', 'rear']) $(name).setAttribute('aria-pressed', name === mode)
  }
}
$('rear').click()
items.forEach(([name, hint], i) => {
  const b = document.createElement('button')
  b.innerHTML = '<svg viewBox="0 0 100 100">' + icon(i) + '</svg>' + name
  b.title = hint
  b.onclick = () => {
    const idx = kit.indexOf(i)
    if (idx >= 0) kit.splice(idx, 1)
    else if (kit.length === 3) return sync('Nejdřív jeden díl sundej.')
    else kit.push(i)
    reset()
    sync(idx < 0 ? hint : 'Co zkusíš místo toho?')
  }
  buttons.push(b)
  $('parts').append(b)
})
$('go').onclick = () => {
  if (run) return
  if (won) {
    level = (level + 1) % levels.length
    kit.length = 0
    mission()
    return
  }
  run = { ...simulate(kit, levels[level], level === 3), start: performance.now() }
  // End a failed attempt at the cliff face instead of flying through the rock.
  if (!run.hit) {
    const g = world.goal.position
    const stop = run.points.findIndex(([x, y]) => y / scale < g.y && Math.abs(x / scale - g.x) < 2.65)
    if (stop >= 0) run.points.length = stop + 1
  }
  sync('Fííí!')
}
mission()
function fly(now) {
  const { points, start, hit, hint } = run
  const idx = Math.min(points.length - 1, Math.floor(Math.max(0, now - start) * 0.136))
  const [x, y] = points[idx]
  mimo.root.position.set(x / scale, y / scale, 0)
  if (idx < points.length - 1) return
  trail.count = 0
  for (let i = 0; i < points.length; i += 9) {
    const [u, v] = points[i]
    trail.setMatrixAt(trail.count++, new T.Matrix4().makeTranslation(u / scale, 1 + v / scale, 0))
  }
  trail.instanceMatrix.needsUpdate = true
  run = null
  if (hit) {
    winTime = now
    won = true
    mimo.root.position.copy(world.goal.position)
    mimo.root.position.y += 0.14
    sync(level === 5 ? 'Všech šest jablek je doma!' : 'Mňam! Změň díl, nebo leť dál.')
  } else {
    reset()
    sync(hint)
  }
}
const shadow = new T.Mesh(
  new T.CircleGeometry(0.65, 32),
  new T.MeshBasicMaterial({ color: 0x331d15, transparent: true, opacity: 0.32 }),
)
shadow.rotation.x = -Math.PI / 2
shadow.scale.y = 0.73
scene.add(shadow)
const sparks = new T.InstancedMesh(new T.OctahedronGeometry(0.105), new T.MeshBasicMaterial(), 48)
sparks.frustumCulled = false
for (let i = 0; i < sparks.count; i++) sparks.setColorAt(i, new T.Color(items[i % 6][2]))
scene.add(sparks)
const spark = new T.Object3D()
function celebrate(seconds) {
  sparks.visible = won && seconds < 1.6
  if (!sparks.visible) return
  for (let i = 0; i < sparks.count; i++) {
    const r = seconds * (1 + (i % 7) * 0.31)
    spark.position.copy(world.goal.position)
    spark.position.x += Math.cos(i * 2.4) * r
    spark.position.z += Math.sin(i * 2.4) * r
    spark.position.y += 1 + (5 + (i % 5)) * seconds - 6 * seconds * seconds
    spark.scale.setScalar(1 - seconds / 1.6)
    spark.updateMatrix()
    sparks.setMatrixAt(i, spark.matrix)
  }
  sparks.instanceMatrix.needsUpdate = true
}
const focus = new T.Vector3(),
  eye = new T.Vector3()
function frame(now) {
  const t = now / 1000
  if (run) fly(now)
  mimo.update(t, kit, !!run)
  const p = mimo.root.position,
    g = world.goal.position
  shadow.visible = !run
  shadow.position.copy(p)
  shadow.position.y += 0.035
  celebrate((now - winTime) / 1000)
  if (mode === 'rear') {
    // Fit both the ramp and the apple between the toolbar and the camera controls.
    const height = g.y + 2.35 - 3.4
    let d = Math.max(6.6, 5.25 / camera.aspect)
    const span = () => Math.atan2(height, g.x + d) + Math.atan2(3.4, d)
    while (span() > available * 0.94 && d < 24) d += 0.25
    const tilt = (Math.atan2(height, g.x + d) - Math.atan2(3.4, d)) / 2
    const zoom = run || won ? Math.min(1, p.x / g.x) : 0
    d += (Math.max(6.6, 5.25 / camera.aspect) - d) * zoom
    eye.set(p.x - d, p.y + 3.4, d * 0.31)
    focus.set(p.x + 5, eye.y + (d + 5) * Math.tan(tilt * (1 - zoom) - 0.27 * zoom), -0.4)
  } else {
    const d = Math.max(19, ((g.x + 8) / camera.aspect) * 1.14, g.y * 2.7)
    eye.set(g.x / 2 - 2, 6 + d * 0.15, d)
    focus.set(g.x / 2, Math.max(3, g.y * 0.5) + 1, 0)
  }
  camera.position.copy(eye)
  camera.lookAt(focus)
  world.update(t, camera)
  renderer.render(scene, camera)
}
renderer.setAnimationLoop(frame)
