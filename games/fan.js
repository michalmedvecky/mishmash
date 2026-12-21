import * as T from '../demo/vendor/three.module.min.js'
import { buildFox } from '../demo/fox.js'

const width = 168
const height = 190
let sharedRenderer

function getRenderer() {
  if (sharedRenderer !== undefined) return sharedRenderer
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
    sharedRenderer = context ? new T.WebGLRenderer({ canvas, context }) : null
    if (sharedRenderer) {
      sharedRenderer.setClearColor(0, 0)
      sharedRenderer.setSize(width, height, false)
    }
  } catch {
    sharedRenderer = null
  }
  return sharedRenderer
}

const durations = { change: .55, start: .65, win: 1.15, miss: .95 }

export function fan(element, signal) {
  if (!element || signal.aborted) return () => {}

  const fallback = document.createElement('img')
  fallback.src = new URL('./mimo.webp', import.meta.url).href
  fallback.alt = ''
  const mediaStyle = 'display:block;width:100%;height:100%;object-fit:contain;pointer-events:none'
  fallback.style.cssText = mediaStyle
  element.append(fallback)
  signal.addEventListener('abort', () => fallback.remove(), { once: true })

  const renderer = getRenderer()
  if (!renderer) return () => {}

  // Copy each view immediately so several mounts can share one WebGL context.
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.style.cssText = mediaStyle
  canvas.setAttribute('aria-hidden', 'true')
  const view = canvas.getContext('2d')
  if (!view) return () => {}
  canvas.style.display = 'none'
  element.append(canvas)

  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xfff6e5, 0xc3b5a2, 1.95))
  const key = new T.DirectionalLight(0xffe6bc, 2.3)
  key.position.set(1, 4, 5)
  scene.add(key)
  const rim = new T.DirectionalLight(0xccfff5, 1.2)
  rim.position.set(-2, 3, -4)
  scene.add(rim)

  const mimo = new T.Group()
  scene.add(mimo)
  const pose = buildFox(T, mimo, true)
  const halfHeight = 1.77
  const halfWidth = halfHeight * width / height
  const camera = new T.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, .1, 20)
  camera.position.set(-.50, 2, 6)
  camera.lookAt(-.50, 1.51, 0)

  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const origin = performance.now()
  let reaction, reactionStart, timer

  function paint() {
    clearTimeout(timer)
    if (signal.aborted || document.hidden) return
    const now = performance.now()
    const still = preference.matches
    const t = still ? 0 : (now - origin) / 1000
    const progress = reaction ? Math.min(1, (now - reactionStart) / (1000 * durations[reaction])) : 1
    const lift = still ? 0 : Math.sin(Math.PI * progress)
    const win = reaction === 'win' ? lift : 0
    const miss = reaction === 'miss' ? lift : 0
    const focus = reaction === 'change' || reaction === 'start' ? lift : 0
    mimo.rotation.y = -.59 - .25 * miss + .08 * focus
    mimo.rotation.z = .045 * miss - .045 * focus
    mimo.position.y = .32 * win
    mimo.scale.y = 1 + .014 * Math.sin(t * 3)
    pose(t, false, {
      raise: 2.08 * win + .56 * focus,
      wave: miss * (1.22 + .36 * Math.sin(progress * Math.PI * 4)),
      tilt: .11 * win + .15 * miss - .1 * focus,
    })
    if (!renderer.getContext().isContextLost()) {
      renderer.render(scene, camera)
      view.clearRect(0, 0, width, height)
      view.drawImage(renderer.domElement, 0, 0)
      canvas.style.display = 'block'
      fallback.style.display = 'none'
    } else {
      canvas.style.display = 'none'
      fallback.style.display = 'block'
    }
    if (!still) timer = setTimeout(paint, 50)
  }

  preference.addEventListener('change', paint, { signal })
  document.addEventListener('visibilitychange', paint, { signal })
  renderer.domElement.addEventListener('webglcontextrestored', paint, { signal })
  renderer.domElement.addEventListener('webglcontextlost', () => {
    canvas.style.display = 'none'
    fallback.style.display = 'block'
  }, { signal })
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    canvas.remove()
    const geometries = new Set()
    const materials = new Set()
    mimo.traverse(part => {
      if (part.geometry) geometries.add(part.geometry)
      if (part.material) materials.add(part.material)
    })
    geometries.forEach(geometry => geometry.dispose())
    materials.forEach(material => material.dispose())
  }, { once: true })

  paint()
  return event => {
    if (signal.aborted || preference.matches || !Object.hasOwn(durations, event)) return
    reaction = event
    reactionStart = performance.now()
    paint()
  }
}
