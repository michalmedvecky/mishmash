import * as T from './vendor/three.module.min.js'
import { createMimo } from './mimo.js'
import { buildDeck } from './deck.js'
const $ = (s) => document.querySelector(s)
const canvas = $('canvas')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 1, 0.04, 90)
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
scene.background = new T.Color(0x9acaec)
const sky = new T.TextureLoader().load('./horizon.png')
sky.mapping = T.EquirectangularReflectionMapping
sky.colorSpace = T.SRGBColorSpace
scene.background = sky
scene.environment = sky
scene.environmentIntensity = 0.35
scene.backgroundRotation.y = 0.59
scene.environmentRotation.y = 0.59
const key = new T.DirectionalLight(0xffdfaa, 2.55)
key.position.set(3.2, 5, -3)
key.castShadow = true
Object.assign(key.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.1, far: 16 })
key.shadow.mapSize.set(1536, 1536)
key.shadow.bias = -0.0002
key.shadow.normalBias = 0.008
const rim = new T.DirectionalLight(0xffc777, 2.15)
rim.position.set(-4, 2, -1)
scene.add(key, rim, new T.HemisphereLight(0xe4f6ff, 0xffccb3, 0.88))
buildDeck(T, scene)
const mimo = createMimo(T)
mimo.root.traverse((o) => {
  if (o.isMesh) {
    o.castShadow = !o.userData.hair
    o.receiveShadow = true
  }
})
scene.add(mimo.root)
// Diffuse contact shadow under the paws.
const shadowCanvas = document.createElement('canvas')
shadowCanvas.width = shadowCanvas.height = 128
const ctx = shadowCanvas.getContext('2d')
const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
fade.addColorStop(0, '#2d110ac7')
fade.addColorStop(1, '#2d110a00')
ctx.fillStyle = fade
ctx.fillRect(0, 0, 128, 128)
const shade = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(shadowCanvas),
  transparent: true,
  depthWrite: false,
})
for (const z of [-0.175, 0.175]) {
  const o = new T.Mesh(new T.PlaneGeometry(0.76, 0.52), shade)
  o.rotation.x = -Math.PI / 2
  o.position.set(0.03, 0.012, z)
  scene.add(o)
}
const parts = [1, 3]
let yaw = 1.04,
  pitch = 0.18,
  zoom = 1,
  goal = yaw
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1900 / innerWidth))
  renderer.setSize(innerWidth, innerHeight, false)
}
resize()
addEventListener('resize', resize)
const clamp = T.MathUtils.clamp
const pointers = new Map()
function measure() {
  const [a, b] = pointers.values()
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}
function hide() {
  $('#tip').style.opacity = 0
}
function magnify(f) {
  hide()
  zoom = clamp(zoom * f, 0.49, 1.52)
}
canvas.onpointerdown = (e) => {
  hide()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  goal = yaw
}
canvas.onpointermove = (e) => {
  const prev = pointers.get(e.pointerId)
  if (!prev) return
  const d = measure()
  pointers.set(e.pointerId, e)
  if (d > 0) {
    magnify(d / Math.max(1, measure()))
    return
  }
  yaw = goal = yaw + (e.x - prev.x) * 0.009
  pitch = clamp(pitch + (e.y - prev.y) * 0.006, -0.086, 1.08)
}
canvas.onlostpointercapture =
  canvas.onpointercancel =
  canvas.onpointerup =
    (e) => pointers.delete(e.pointerId)
canvas.onwheel = (e) => {
  e.preventDefault()
  magnify(Math.exp(e.deltaY * 0.001))
}
function view(a) {
  hide()
  goal = yaw + Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw))
  zoom = 1
  pitch = 0.145
}
$('#front').onclick = () => view(0)
$('#back').onclick = () => view(Math.PI)
$('#in').onclick = () => magnify(0.81)
$('#out').onclick = () => magnify(1 / 0.81)
let spread = 0,
  open = false
$('#wings').onclick = () => {
  hide()
  open = !open
  $('#wings').setAttribute('aria-pressed', open)
}
let prev = 0
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.12, (now - prev) / 1000)
  prev = now
  yaw += (goal - yaw) * (1 - Math.exp(-7 * dt))
  spread += (Number(open) - spread) * (1 - Math.exp(-5 * dt))
  const d =
    Math.max(5.58 + 0.76 * Math.max(0, -Math.cos(yaw)), (5.82 + 0.77 * spread) / camera.aspect) * zoom
  const y = 1.225 + Math.max(0, 1 - zoom) * 0.61
  camera.position.set(
    Math.cos(yaw) * d * Math.cos(pitch),
    y + d * Math.sin(pitch),
    Math.sin(yaw) * d * Math.cos(pitch),
  )
  camera.lookAt(0, y, 0)
  mimo.update(now / 1000, parts, false, spread)
  renderer.render(scene, camera)
})
