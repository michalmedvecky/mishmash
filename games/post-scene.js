import { gameCamera } from './game-camera.js'
import * as T from '../demo/vendor/three.module.min.js'
import { ocean } from './ocean.js'

const position = (x, y) => [x - 3.5, y - 1.5]
const letters = { A: 'A', B: 'B', D: 'A', E: 'B', P: '1', Q: '2' }
const arrows = { '^': 0, '>': -Math.PI / 2, v: Math.PI, '<': Math.PI / 2 }
const tileHeight = 0.34
const greens = ['#42a861', '#4bb466', '#54b66a', '#56af62', '#62b96c'].map((color) => new T.Color(color))
const visitedGreen = new T.Color('#73c998')
const grassColor = (x, y) => greens[(x * 19 + y * 23) % greens.length]
let sharedRenderer

function roundedTile() {
  const shape = new T.Shape()
  shape.moveTo(-.37, -.45)
  shape.lineTo(.37, -.45)
  shape.quadraticCurveTo(.45, -.45, .45, -.37)
  shape.lineTo(.45, .37)
  shape.quadraticCurveTo(.45, .45, .37, .45)
  shape.lineTo(-.37, .45)
  shape.quadraticCurveTo(-.45, .45, -.45, .37)
  shape.lineTo(-.45, -.37)
  shape.quadraticCurveTo(-.45, -.45, -.37, -.45)
  return new T.ExtrudeGeometry(shape, {
    depth: .075, bevelThickness: .022, bevelSize: .022, bevelSegments: 1, curveSegments: 3,
  }).rotateX(-Math.PI / 2)
}

export function mountPostScene(stage, { start, goal, keys, rocks, tiles }, signal, onFailure) {
  if (signal.aborted) return
  const scene = new T.Scene()
  const horizontal = 5.12
  const vertical = horizontal * 11 / 24
  const camera = new T.OrthographicCamera(-horizontal, horizontal, vertical, -vertical, .1, 150)
  camera.position.set(0, 10, 4.9)
  camera.lookAt(0, 0, 0)
  if (!sharedRenderer) {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
    if (!context) return
    sharedRenderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false })
  }
  const renderer = sharedRenderer
  renderer.setClearColor(0x3eafad)
  const canvas = renderer.domElement
  canvas.className = 'post-canvas'
  canvas.setAttribute('role', 'img')
  const textures = []
  const materials = new Map()
  const shapes = {
    box: new T.BoxGeometry(1, 1, 1),
    sphere: new T.SphereGeometry(.5, 10, 7),
    rock: new T.DodecahedronGeometry(.5),
    cylinder: new T.CylinderGeometry(.5, .5, 1, 16),
    cone: new T.CylinderGeometry(.05, .5, 1, 5),
    ring: new T.TorusGeometry(.5, .105, 8, 24),
    tile: roundedTile(),
  }
  const batches = new Map()
  const updates = []
  const pos = new T.Object3D()
  let observer, frame
  let disposed = false

  function material(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .8 }))
    return materials.get(color)
  }

  function piece(root, shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const geometry = shapes[shape]
    pos.position.set(x, y, z)
    pos.rotation.set(rx, ry, rz)
    pos.scale.set(w, h, d)
    if (root === scene) {
      // Vertex colors on the instances keep scenery draw calls independent of the number of tiles.
      if (!batches.has(shape)) batches.set(shape, [])
      pos.updateMatrix()
      batches.get(shape).push([pos.matrix.clone(), new T.Color(color)])
      return
    }
    const mesh = new T.Mesh(geometry, material(color))
    mesh.position.copy(pos.position)
    mesh.rotation.copy(pos.rotation)
    mesh.scale.copy(pos.scale)
    root.add(mesh)
    return mesh
  }
  const scenery = (...args) => piece(scene, ...args)

  function cell(x, y, height = tileHeight) {
    const group = new T.Group()
    const [a, b] = position(x, y)
    group.position.set(a, height, b)
    scene.add(group)
    return group
  }

  function label(root, value, color, x, y, z, size = .415) {
    const bitmap = document.createElement('canvas')
    bitmap.width = bitmap.height = 96
    const context = bitmap.getContext('2d')
    context.font = '800 73px system-ui'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineJoin = 'round'
    context.lineWidth = 9
    context.strokeStyle = '#162d32'
    context.fillStyle = color
    context.strokeText(value, 48, 48)
    context.fillText(value, 48, 48)
    const texture = new T.CanvasTexture(bitmap)
    texture.colorSpace = T.SRGBColorSpace
    textures.push(texture)
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture }))
    sprite.position.set(x, y, z)
    sprite.scale.set(size, size, 1)
    root.add(sprite)
    return sprite
  }

  function envelope(root, x, y, z, scale) {
    const letter = new T.Group()
    letter.position.set(x, y, z)
    letter.scale.setScalar(scale)
    root.add(letter)
    piece(letter, 'box', '#fff4cc', 0, 0, 0, .35, .23, .046)
    piece(letter, 'box', '#c17d51', -.072, .034, .026, .175, .017, .011, 0, 0, -.55)
    piece(letter, 'box', '#c17d51', .072, .034, .026, .175, .017, .011, 0, 0, .55)
    piece(letter, 'sphere', '#e96849', 0, -.012, .032, .063, .063, .026)
    return letter
  }

  function grass(x, y, z, scale) {
    scenery('cone', '#258949', x, y, z, .065 * scale, .26 * scale, .08 * scale, 0, 0, -.36)
    scenery('cone', '#78cb57', x + .06 * scale, y - .025 * scale, z, .062 * scale, .2 * scale, .07 * scale, .16, 0, .42)
  }

  function tree(x, z, scale) {
    scenery('cylinder', '#9d5a35', x, .27 * scale, z, .15 * scale, .54 * scale, .15 * scale, 0, 0, -.12)
    scenery('rock', '#297848', x + .035 * scale, .66 * scale, z, .55 * scale, .54 * scale, .55 * scale)
    scenery('rock', '#5daf53', x + .17 * scale, .81 * scale, z - .05 * scale, .48 * scale, .5 * scale, .46 * scale, .2, .5)
    scenery('rock', '#3b9c50', x - .13 * scale, .75 * scale, z + .08 * scale, .49 * scale, .43 * scale, .47 * scale)
  }

  function shore() {
    scenery('tile', '#a97949', 0, -.39, 0, 9.46, 4.8, 5.18)
    scenery('tile', '#dcac67', 0, -.065, 0, 9.62, 1.32, 5.3)
    scenery('tile', '#206c45', 0, .11, 0, 8.63, 1.17, 4.42)
    const cells = new T.InstancedMesh(shapes.tile, material('#ffffff'), 32)
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 8; x++) {
        const [a, b] = position(x, y)
        pos.position.set(a, .23, b)
        pos.rotation.set(0, 0, 0)
        pos.scale.set(1, 1, 1)
        pos.updateMatrix()
        cells.setMatrixAt(y * 8 + x, pos.matrix)
        cells.setColorAt(y * 8 + x, grassColor(x, y))
        grass(a + .34, .35, b + .35, .44 + (x % 3) * .1)
        scenery('rock', '#92ca74', a - .37, .33, b + .32, .07, .041, .082, 0, y)
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * .53
      const z = i % 2 ? 2.28 : -2.29
      scenery('rock', i % 3 ? '#eac488' : '#f5da9f', x, .06, z, .22, .09, .12, 0, i)
      if (i % 3 === 1) grass(x + .18, .16, z - Math.sign(z) * .12, .73)
    }
    for (const [x, z] of [[-4.23, -1.86], [4.23, -1.75], [-4.18, 1.66], [4.17, 1.77]]) tree(x, z, .74)
    for (const [x, z] of [[-3.11, 2.19], [-1.9, -2.13], [1.12, 2.17], [2.26, -2.12]]) {
      for (let i = 0; i < 3; i++) {
        const dx = i * .12
        scenery('cylinder', '#52854d', x + dx, .159, z, .023, .16, .022)
        scenery('sphere', i % 2 ? '#f6df72' : '#fff3ce', x + dx, .24, z, .078, .051, .071)
      }
    }
    scene.add(cells)
    return cells
  }

  function barricade(x, y) {
    const [a, b] = position(x, y)
    scenery('rock', '#7d9180', a - .21, .5, b + .04, .52, .43, .58, .12, .55)
    scenery('rock', '#a6a790', a + .2, .46, b - .08, .5, .39, .53, .42, .1)
    scenery('rock', '#91ad64', a - .24, .69, b + .02, .32, .11, .33, .02, .8)
    for (const dx of [-.32, .32]) scenery('box', '#84512e', a + dx, .54, b + .25, .085, .45, .085)
    scenery('box', '#f0a94f', a, .65, b + .28, .75, .2, .11)
    for (const dx of [-.23, 0, .23]) scenery('box', '#754631', a + dx, .65, b + .34, .07, .22, .014, 0, 0, -.42)
  }

  function postOffice() {
    const root = cell(...goal)
    const part = (...args) => piece(root, ...args)
    part('box', '#ab6d45', 0, .04, -.08, .82, .08, .73)
    part('box', '#f5cb83', 0, .29, -.17, .65, .49, .49)
    for (const x of [-.29, .29]) part('box', '#ac6a43', x, .29, .09, .075, .49, .07)
    for (const x of [-.184, .184]) {
      part('box', '#bf553c', x, .56, -.17, .45, .11, .63, 0, 0, Math.sign(x) * -.5)
      part('box', '#dc7247', x, .57, .15, .45, .08, .09, 0, 0, Math.sign(x) * -.5)
    }
    part('box', '#6e4a36', -.14, .21, .087, .19, .29, .035)
    part('box', '#73cad0', .14, .31, .092, .15, .15, .026)
    part('box', '#fff0bd', .14, .31, .11, .025, .15, .02)
    const sign = envelope(root, 0, .776, .046, 1.48)
    sign.rotation.x = -1.12
    part('cylinder', '#874e32', .26, .12, .25, .095, .25, .1)
    part('box', '#197d70', .26, .25, .27, .29, .21, .2)
    part('sphere', '#2eab8e', .26, .34, .27, .29, .16, .2)
    part('box', '#123f3d', .26, .29, .378, .19, .031, .025)
    part('sphere', '#ffcf51', .26, .223, .382, .054, .054, .025)
  }

  function makeKey(pair) {
    const root = cell(...pair, .62)
    const group = new T.Group()
    root.add(group)
    group.rotation.x = -.99
    const gold = '#ffcb36'
    const edge = '#8b5320'
    piece(group, 'ring', edge, -.16, 0, -.018, .28, .28, .29)
    piece(group, 'ring', gold, -.16, 0, .022, .25, .25, .33)
    piece(group, 'box', edge, .085, 0, -.02, .4, .103, .049)
    piece(group, 'box', gold, .085, 0, .024, .376, .079, .044)
    for (const x of [.13, .246]) {
      piece(group, 'box', edge, x, -.07, -.018, .094, .145, .05)
      piece(group, 'box', gold, x, -.07, .027, .072, .13, .047)
    }
    updates.push((state) => { root.visible = !state.collected.has(pair) })
    return root
  }

  function feature({ tile, x, y }) {
    const root = cell(x, y)
    const name = letters[tile]
    const color = { A: '#a5e66d', B: '#f39364', P: '#c19cf8', Q: '#8de8fa' }[tile === 'D' || tile === 'E' ? name : tile]
    const part = (...args) => piece(root, ...args)
    if (tile === 'A' || tile === 'B') {
      part('cylinder', '#565246', 0, .045, 0, .61, .095, .61)
      const cap = part('cylinder', color, 0, .108, 0, .47, .085, .47)
      const badge = label(root, name, '#fff3d4', 0, .194, .04)
      updates.push((state) => {
        cap.position.y = state.enabled.has(name) ? .066 : .108
        badge.position.y = cap.position.y + .086
      })
    } else if (tile === 'D' || tile === 'E') {
      for (const side of [-.34, .34]) {
        part('box', '#704935', side, .27, .08, .127, .54, .13)
        part('sphere', color, side, .56, .08, .16, .15, .16)
      }
      const gate = part('box', color, 0, .3, .11, .64, .22, .10)
      label(root, name, '#fff3d4', 0, .33, .21)
      updates.push((state) => { gate.visible = !state.enabled.has(name) })
    } else if (tile === 'P' || tile === 'Q') {
      part('cylinder', '#43535c', 0, .05, 0, .77, .1, .77)
      part('cylinder', '#42386b', 0, .105, 0, .61, .04, .61)
      const ring = part('ring', color, 0, .13, 0, .64, .64, .42, -Math.PI / 2)
      const flash = part('ring', '#fff2b7', 0, .18, 0, .81, .81, .36, -Math.PI / 2)
      label(root, name, color, 0, .26, .02, .35)
      updates.push(({ jump }) => {
        flash.visible = Boolean(jump && (jump.from.x === x && jump.from.y === y || jump.to?.x === x && jump.to?.y === y))
        ring.position.y = flash.visible ? .23 : .13
      })
    } else {
      part('box', '#5c4c34', 0, .033, 0, .71, .1, .71)
      const arrow = new T.Group()
      arrow.rotation.y = arrows[tile]
      root.add(arrow)
      piece(arrow, 'box', '#ffdf76', 0, .092, .04, .09, .026, .44)
      for (const side of [-1, 1]) {
        piece(arrow, 'box', '#ffdf76', side * .075, .092, -.12, .09, .027, .245, 0, side * .75)
      }
    }
  }

  function courier() {
    const root = cell(...start)
    const body = new T.Group()
    root.add(body)
    const part = (...args) => piece(body, ...args)
    const shadow = piece(root, 'sphere', '#326b47', 0, 0, .04, .48, .026, .34)
    part('sphere', '#f0b37e', 0, .57, 0, .34, .35, .33)
    part('sphere', '#1d8697', 0, .30, 0, .4, .43, .33)
    part('sphere', '#23577b', 0, .714, -.01, .37, .16, .37)
    part('sphere', '#264961', 0, .66, .117, .37, .069, .26)
    part('box', '#f3bd4d', 0, .707, .16, .082, .045, .023)
    const feet = [-.101, .101].map((x) => part('sphere', '#694839', x, .088, .026, .143, .16, .22))
    for (const x of [-.067, .067]) part('sphere', '#382a31', x, .58, .148, .04, .063, .036)
    part('sphere', '#f8bf89', 0, .543, .166, .062, .05, .049)
    part('sphere', '#d48549', -.212, .29, 0, .19, .24, .23)
    envelope(body, .05, .30, .179, .9)
    return { root, body, shadow, feet }
  }

  let cameraControls
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    observer?.disconnect()
    signal.removeEventListener('abort', dispose)
    canvas.removeEventListener('webglcontextlost', fail)
    cameraControls?.dispose()
    canvas.remove()
    const geometry = new Set(Object.values(shapes))
    const materialList = new Set(materials.values())
    scene.traverse((object) => {
      if (object.isLight) object.dispose()
      if (object.isInstancedMesh) object.dispose()
      if (object.geometry) geometry.add(object.geometry)
      if (object.material) materialList.add(object.material)
    })
    for (const item of geometry) item.dispose()
    for (const item of materialList) item.dispose()
    for (const item of textures) item.dispose()
    renderer.renderLists.dispose()
    scene.clear()
  }

  function fail() {
    dispose()
    renderer.dispose()
    sharedRenderer = undefined
    onFailure()
  }

  try {
    const water = ocean([[-3, 0], [-1, 0], [1, 0], [3, 0]])
    // Cover the corners when zoomed out and tilted.
    water.geometry.dispose()
    water.geometry = new T.PlaneGeometry(30, 30, 96, 96).rotateX(-Math.PI / 2)
    scene.add(water)
    const sky = new T.HemisphereLight('#fff0cf', '#328579', 2)
    const sun = new T.DirectionalLight('#ffdfaa', 2.4)
    sun.position.set(-5, 9, 3)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = .016
    sun.shadow.bias = -.00025
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    scene.add(sky, sun)
    const surfaces = shore()
    for (const pair of rocks) barricade(...pair)
    postOffice()
    const treasures = keys.map(makeKey)
    tiles.forEach(feature)
    const { root, body, shadow, feet } = courier()
    for (const [shape, entries] of batches) {
      const mesh = new T.InstancedMesh(shapes[shape], material('#ffffff'), entries.length)
      entries.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
    surfaces.receiveShadow = true
    batches.clear()
    // Reuse a single batch of route dots each time the position changes.
    const marks = new T.InstancedMesh(shapes.sphere, material('#f9ef99'), 21 * 4)
    marks.frustumCulled = false
    marks.count = 0
    scene.add(marks)
    const [fromX, fromZ] = position(...start)
    const origin = new T.Vector2(fromX, fromZ)
    const target = origin.clone()
    const portalEntrance = origin.clone()
    let started = 0
    let teleporting = false
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

    function draw(state) {
      const { x, y, visited, trails, jump, description } = state
      canvas.setAttribute('aria-label', description)
      updates.forEach((update) => update(state))
      for (let i = 0; i < surfaces.count; i++) {
        const a = i % 8
        const b = Math.floor(i / 8)
        const highlighted = visited.some(([u, v]) => u === a && v === b) || a === start[0] && b === start[1]
        surfaces.setColorAt(i, highlighted ? visitedGreen : grassColor(a, b))
      }
      surfaces.instanceColor.needsUpdate = true
      marks.count = 0
      for (const trail of trails) {
        for (let i = 1; i < trail.length; i++) {
          const [a, b] = position(...trail[i - 1])
          const [u, v] = position(...trail[i])
          for (const t of [.2, .4, .6, .8]) {
            pos.position.set(T.MathUtils.lerp(a, u, t), .363, T.MathUtils.lerp(b, v, t))
            pos.rotation.set(0, 0, 0)
            pos.scale.set(.078, .035, .078)
            pos.updateMatrix()
            marks.setMatrixAt(marks.count++, pos.matrix)
          }
        }
      }
      marks.instanceMatrix.needsUpdate = true
      origin.set(root.position.x, root.position.z)
      target.set(...position(x, y))
      started = visited.length && !reducedMotion && !origin.equals(target) ? performance.now() : 0
      teleporting = Boolean(jump && started)
      if (teleporting) portalEntrance.set(...position(jump.from.x, jump.from.y))
    }

    function animate(now) {
      try {
        frame = requestAnimationFrame(animate)
        const t = now / 1000
        water.userData.time?.(reducedMotion ? 0 : t)
        treasures.forEach((treasure, i) => {
          treasure.position.y = .61 + (reducedMotion ? 0 : .05 * Math.sin(t * 3.6 + i))
          treasure.rotation.y = reducedMotion ? 0 : .34 * Math.sin(t * 2.3 + i)
        })
        const progress = started ? T.MathUtils.clamp((now - started) / 160, 0, 1) : 1
        const arriving = teleporting && progress >= .57
        const destination = teleporting && !arriving ? portalEntrance : target
        const fraction = teleporting ? Math.min(1, progress / .57) : progress
        const smooth = fraction * fraction * (3 - 2 * fraction)
        root.position.x = T.MathUtils.lerp(origin.x, destination.x, smooth)
        root.position.z = T.MathUtils.lerp(origin.y, destination.y, smooth)
        body.position.y = .115 * Math.sin(Math.PI * progress)
        body.scale.setScalar(teleporting ? .33 + .67 * Math.abs(progress - .57) / (arriving ? .43 : .57) : 1)
        body.rotation.y = progress === 1 ? 0 : .44 * Math.sign(destination.x - origin.x)
        shadow.scale.set(.48 - .13 * Math.sin(Math.PI * progress), .026, .34)
        feet.forEach((foot, i) => { foot.position.z = .026 + .09 * Math.sin(progress * Math.PI * 2) * (i ? 1 : -1) })
        renderer.render(scene, camera)
      } catch {
        fail()
      }
    }

    function resize() {
      const width = canvas.clientWidth
      if (!width) return
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
      renderer.setSize(width, canvas.clientHeight, false)
    }

    stage.replaceChildren(canvas)
    cameraControls=gameCamera(stage,canvas,camera)
    canvas.addEventListener('webglcontextlost', fail, { once: true })
    signal.addEventListener('abort', dispose, { once: true })
    observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    frame = requestAnimationFrame(animate)
    return { draw, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
