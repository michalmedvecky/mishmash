const START = -9.5
const END = 1.25
const WIDTH = 4.3
const PLANKS = 24
const STEP = (END - START) / PLANKS

function randomSource(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

function deckTexture(T) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 2048)
  const h = (canvas.height = 1024)
  const ctx = canvas.getContext('2d')
  const random = randomSource(3607)
  const plank = w / PLANKS
  const colors = ['#a76840', '#b77749', '#bc8253', '#ae7148', '#c48d5d', '#a16b46']

  for (let i = 0; i < PLANKS; i++) {
    const x = i * plank
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, 0, plank, h)
    ctx.clip()
    ctx.fillStyle = colors[Math.floor(random() * colors.length)]
    ctx.fillRect(x, 0, plank, h)
    const knots = Array.from({ length: 1 + (random() > 0.4) }, () => ({
      x: x + (0.18 + random() * 0.64) * plank,
      y: random() * h,
      r: 5 + random() * 8,
    }))

    for (let j = 0; j < 165; j++) {
      const start = x - 12 + random() * (plank + 24)
      const phase = random() * 8
      const from = random() * 1150 - 100
      const to = from + 25 + random() * 740
      ctx.strokeStyle =
        random() < 0.58
          ? `rgba(47,24,16,${0.05 + random() * 0.22})`
          : `rgba(255,221,157,${0.05 + random() * 0.24})`
      ctx.lineWidth = 0.4 + random() * 1.3
      ctx.beginPath()
      for (let y = from; y <= to; y += 7) {
        let grain = start + 2.8 * Math.sin(y / 51 + phase) + 1.2 * Math.sin(y / 18 + phase)
        for (const knot of knots) {
          const dx = start - knot.x
          const dy = (y - knot.y) * 0.23
          grain += Math.sign(dx) * knot.r * 1.65 * Math.exp(-(dx * dx + dy * dy) / (knot.r * knot.r * 3))
        }
        ctx.lineTo(grain, y)
      }
      ctx.stroke()
    }
    for (const knot of knots) {
      for (let ring = 5; ring > 0; ring--) {
        ctx.beginPath()
        ctx.ellipse(
          knot.x,
          knot.y,
          (ring * knot.r) / 5,
          (ring * knot.r * 2.6) / 5,
          -0.07,
          0,
          Math.PI * 2,
        )
        ctx.strokeStyle = ring === 1 ? '#593624' : '#653d2888'
        ctx.lineWidth = ring === 1 ? 2.5 : 1
        ctx.stroke()
      }
    }
    for (let j = 0; j < 9; j++) {
      const sx = x + random() * plank
      const sy = random() * h
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx + 2, sy + 9)
      ctx.lineTo(sx - 1, sy + 23)
      ctx.lineTo(sx + 1, sy + 30 + random() * 55)
      ctx.strokeStyle = '#532e20a0'
      ctx.lineWidth = 0.6 + random() * 0.8
      ctx.stroke()
    }
    ctx.restore()
  }

  // Weathering chips through the paint to the exact grain below it.
  const pixelJournal = document.createElement('canvas')
  pixelJournal.width = w
  pixelJournal.height = h
  pixelJournal.getContext('2d').drawImage(canvas, 0, 0)
  const paint = (color, draw) => {
    ctx.fillStyle = color
    draw()
    ctx.save()
    ctx.globalAlpha = 0.28
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(pixelJournal, 0, 0)
    ctx.restore()
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(w - 194, 0, 194, h)
  ctx.clip()
  paint('#b94b38', () => ctx.fillRect(w - 194, 0, 194, h))
  paint('#f4dec0', () => {
    for (let i = -1; i < 13; i++) {
      const y = i * 95
      ctx.beginPath()
      ctx.moveTo(w - 194, y)
      ctx.lineTo(w - 194, y + 34)
      ctx.lineTo(w, y + 103)
      ctx.lineTo(w, y + 69)
      ctx.fill()
    }
  })
  for (let i = 0; i < 2100; i++) {
    const x = Math.floor(w - 194 + random() * 194),
      y = Math.floor(random() * h)
    const dx = 1 + Math.floor(random() * 3),
      dy = 1 + Math.floor(random() * (i % 5 === 0 ? 20 : 6))
    ctx.drawImage(pixelJournal, x, y, dx, dy, x, y, dx, dy)
  }
  ctx.restore()
  for (let i = 1; i < PLANKS; i++) {
    ctx.fillStyle = '#341b10b0'
    ctx.fillRect(i * plank - 2, 0, 4, h)
    ctx.fillStyle = '#ffeab078'
    ctx.fillRect(i * plank + 2, 0, 1.5, h)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function buildDeck(T, scene) {
  const group = new T.Group()
  group.name = 'Launch deck'
  scene.add(group)

  const top = new T.MeshStandardMaterial({ map: deckTexture(T), roughness: 0.89 })
  const edge = new T.MeshStandardMaterial({ color: 0x865333, roughness: 0.88 })
  const timber = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93 })
  const iron = new T.MeshStandardMaterial({ color: 0x343b3c, metalness: 0.55, roughness: 0.5 })
  const brass = new T.MeshStandardMaterial({ color: 0xbf8d4a, metalness: 0.54, roughness: 0.48 })
  const rope = new T.MeshStandardMaterial({ color: 0xc49962, roughness: 0.97 })
  const strand = new T.MeshStandardMaterial({ color: 0x9d754a, roughness: 0.94 })
  const random = randomSource(882)
  const dummy = new T.Object3D()

  function mesh(geometry, material) {
    const result = new T.Mesh(geometry, material)
    result.receiveShadow = result.castShadow = true
    group.add(result)
    return result
  }

  const bevel = 0.014
  const shape = new T.Shape()
  const half = STEP / 2 - bevel - 0.005
  const side = WIDTH / 2 - bevel
  shape.moveTo(-half, -side)
  shape.lineTo(half, -side)
  shape.lineTo(half, side)
  shape.lineTo(-half, side)
  shape.closePath()
  const surfaces = Array.from({ length: 2 }, () => ({ position: [], normal: [], uv: [] }))
  for (let i = 0; i < PLANKS; i++) {
    const x = START + (i + 0.5) * STEP
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      steps: 1,
    })
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(x, -0.16 - bevel, 0)
    const { position, normal } = geometry.attributes
    for (let j = 0; j < position.count; j += 3) {
      const surface = surfaces[normal.getY(j) > 0.25 ? 0 : 1]
      for (let k = j; k < j + 3; k++) {
        const x = ((position.getX(k) - START - 0.005) * (END - START)) / (END - START - 0.01) + START
        const z = position.getZ(k)
        surface.position.push(x, position.getY(k), z)
        surface.normal.push(normal.getX(k), normal.getY(k), normal.getZ(k))
        surface.uv.push((x - START) / (END - START), 0.5 - z / WIDTH)
      }
    }
    geometry.dispose()
  }
  for (const [i, surface] of surfaces.entries()) {
    const geometry = new T.BufferGeometry()
    for (const [name, data] of Object.entries(surface)) {
      geometry.setAttribute(name, new T.Float32BufferAttribute(data, name === 'uv' ? 2 : 3))
    }
    mesh(geometry, i === 0 ? top : edge)
  }

  const boxes = []
  const bands = []
  const washers = []
  const heads = []
  const wraps = []
  const box = (list, x, y, z, sx, sy, sz, rotation = 0, color) =>
    list.push({ x, y, z, sx, sy, sz, rotation, color })

  for (const sign of [-1, 1]) {
    const outer = sign * 2.02
    box(boxes, -4.15, -0.29, outer, 10.64, 0.24, 0.19, 0, 0x784c35)
    box(boxes, -4.15, -0.51, sign * 1.35, 10.52, 0.47, 0.29, 0, 0x6d432e)
    for (const x of [-9.07, -7.3, -5.53, -3.76, -2.35]) {
      box(boxes, x, 0.18, outer, 0.17, 1.05, 0.19, 0, 0x89583b)
      box(bands, x, 0.08, outer, 0.21, 0.155, 0.24)
      box(bands, x, 0.66, outer, 0.19, 0.085, 0.21)
      box(heads, x, 0.717, outer, 0.7, 0.8, 0.7)
      for (let layer = 0; layer < 5; layer++) {
        box(wraps, x, 0.52 + layer * 0.023, outer, 1, 1, 1)
      }
    }
    const posts = [-9.07, -7.3, -5.53, -3.76, -2.35]
    for (let i = 1; i < posts.length; i++) {
      const xa = posts[i - 1],
        xb = posts[i]
      const points = Array.from({ length: 11 }, (_, j) => {
        const t = j / 10
        return new T.Vector3(T.MathUtils.lerp(xa, xb, t), 0.56 - 0.18 * 4 * t * (1 - t), outer)
      })
      const curve = new T.CatmullRomCurve3(points)
      mesh(new T.TubeGeometry(curve, 22, 0.026, 7), rope)
      const spiral = Array.from({ length: 114 }, (_, j) => {
        const t = j / 113
        const point = curve.getPoint(t)
        const angle = j * 1.15
        point.y += Math.cos(angle) * 0.025
        point.z += Math.sin(angle) * 0.025
        return point
      })
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral), 113, 0.0038, 4), strand)
    }
    for (let i = 0; i < PLANKS; i++) {
      const x = START + STEP * (i + 0.5)
      for (const inset of [1.71, 1.91]) {
        const z = sign * (inset + (random() - 0.5) * 0.039)
        box(washers, x, 0.0005, z, 1, 1, 1)
        box(heads, x, 0.006, z, 0.55, 0.31, 0.55)
      }
    }
  }
  for (const x of [-8.74, -6.25, -3.75, -1.3, 0.76]) {
    box(boxes, x, -0.43, 0, 0.24, 0.27, 4.33, 0, 0x855536)
    for (const side of [-1, 1]) box(bands, x, -0.4, side * 2.15, 0.105, 0.22, 0.034)
  }
  for (const x of [-7.8, -4.37, -1.05]) {
    for (const side of [-1, 1]) {
      box(boxes, x, -1.18, side * 1.43, 0.29, 1.65, 0.32, 0, 0x65402d)
      box(boxes, x + 0.52, -0.91, side * 1.44, 0.18, 1.44, 0.16, -0.84, 0x95613e)
    }
  }
  function batch(geometry, material, pieces) {
    const result = new T.InstancedMesh(geometry, material, pieces.length)
    pieces.forEach(({ x, y, z, sx, sy, sz, rotation, color }, i) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, 0, rotation)
      dummy.scale.set(sx, sy, sz)
      dummy.updateMatrix()
      result.setMatrixAt(i, dummy.matrix)
      if (color !== undefined) result.setColorAt(i, new T.Color(color))
    })
    result.receiveShadow = result.castShadow = true
    group.add(result)
  }
  batch(new T.BoxGeometry(1, 1, 1), timber, boxes)
  batch(new T.BoxGeometry(1, 1, 1), iron, bands)
  batch(new T.CylinderGeometry(0.029, 0.029, 0.008, 10), iron, washers)
  batch(new T.CylinderGeometry(0.027, 0.035, 0.017, 6), brass, heads)
  batch(new T.TorusGeometry(0.119, 0.014, 5, 14).rotateX(Math.PI / 2), rope, wraps)
  return group
}
