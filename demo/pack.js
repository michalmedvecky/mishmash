export function buildPack(T, root) {
  const brass = new T.MeshStandardMaterial({ color: 0xe6a751, metalness: 0.58, roughness: 0.32 })
  const copper = new T.MeshStandardMaterial({ color: 0x9d5034, metalness: 0.46, roughness: 0.44 })
  const leather = new T.MeshStandardMaterial({ color: 0x924c2c, roughness: 0.75, vertexColors: true })
  const trim = new T.MeshStandardMaterial({ color: 0x613321, roughness: 0.74 })
  const thread = new T.MeshStandardMaterial({ color: 0xffca86, roughness: 0.82 })
  const canvas = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.91 })
  const wood = new T.MeshStandardMaterial({ color: 0x9c461e, vertexColors: true, roughness: 0.43 })
  const sphere = new T.SphereGeometry(1, 16, 10)
  const pin = new T.CylinderGeometry(1, 1, 1, 14)
  const vertical = new T.Vector3(0, 1, 0)
  const v = (p) => new T.Vector3(...p)

  function mesh(parent, material, geometry, position, scale) {
    const item = new T.Mesh(geometry, material)
    if (position) item.position.set(...position)
    if (scale) item.scale.set(...scale)
    parent.add(item)
    return item
  }

  function line(parent, points, radius, material, closed = false) {
    const path = new T.CatmullRomCurve3(points.map(v), closed, 'centripetal')
    return mesh(parent, material, new T.TubeGeometry(path, points.length * 4, radius, 6, closed))
  }

  function enamel(geometry, shade) {
    const positions = geometry.attributes.position
    const colors = []
    for (let i = 0; i < positions.count; i++) {
      const gain = shade(positions.getX(i), positions.getY(i), positions.getZ(i))
      colors.push(gain, gain * 0.975, gain * 0.94)
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return geometry
  }

  function rounded(width, height, radius) {
    const x = width / 2,
      y = height / 2
    const s = new T.Shape()
    s.moveTo(-x + radius, -y)
    s.lineTo(x - radius, -y)
    s.quadraticCurveTo(x, -y, x, -y + radius)
    s.lineTo(x, y - radius)
    s.quadraticCurveTo(x, y, x - radius, y)
    s.lineTo(-x + radius, y)
    s.quadraticCurveTo(-x, y, -x, y - radius)
    s.lineTo(-x, -y + radius)
    s.quadraticCurveTo(-x, -y, -x + radius, -y)
    return s
  }

  function extrude(shape, depth, bevel) {
    return new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      steps: 1,
      curveSegments: 9,
    })
  }

  const bag = new T.Group()
  bag.position.set(-0.365, 1.075, 0)
  bag.rotation.y = -Math.PI / 2
  root.add(bag)
  const grain = (x, y, z) => 0.83 + 0.07 * Math.sin(x * 97 + y * 36) + 0.07 * Math.cos(y * 148 - z * 123)
  mesh(bag, leather, enamel(extrude(rounded(0.52, 0.52, 0.115), 0.19, 0.048), grain))
  mesh(bag, leather, enamel(extrude(rounded(0.46, 0.25, 0.08), 0.035, 0.029), grain), [0, 0.11, 0.191])

  // Embossed piping around the flap.
  line(
    bag,
    [
      [-0.235, 0.027, 0.25],
      [-0.18, -0.013, 0.253],
      [0, -0.034, 0.254],
      [0.18, -0.013, 0.253],
      [0.235, 0.027, 0.25],
    ],
    0.011,
    trim,
  )
  const border = rounded(0.515, 0.51, 0.11).getSpacedPoints(72)
  const stitches = new T.InstancedMesh(pin, thread, 72)
  const stitch = new T.Object3D()
  for (let i = 0; i < stitches.count; i++) {
    const a = border[i],
      b = border[i + 1]
    stitch.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.258)
    stitch.quaternion.setFromUnitVectors(vertical, new T.Vector3(b.x - a.x, b.y - a.y, 0).normalize())
    stitch.scale.set(0.005, a.distanceTo(b) * 0.59, 0.005)
    stitch.updateMatrix()
    stitches.setMatrixAt(i, stitch.matrix)
  }
  bag.add(stitches)
  line(
    bag,
    [
      [-0.123, 0.262, 0.13],
      [-0.12, 0.343, 0.11],
      [0, 0.377, 0.11],
      [0.12, 0.343, 0.11],
      [0.123, 0.262, 0.13],
    ],
    0.026,
    trim,
  )

  for (const z of [-0.174, 0.174]) {
    mesh(bag, trim, extrude(rounded(0.065, 0.39, 0.026), 0.023, 0.008), [z, 0.035, 0.231])
    const buckle = new T.Shape()
    buckle.copy(rounded(0.1, 0.088, 0.021))
    buckle.holes.push(new T.Path(rounded(0.057, 0.047, 0.011).getPoints(8).reverse()))
    mesh(bag, brass, extrude(buckle, 0.012, 0.004), [z, -0.035, 0.256])
    mesh(bag, brass, sphere, [z, 0.147, 0.263], [0.019, 0.019, 0.0085])
    line(
      root,
      [
        [-0.37, 1.26, z],
        [-0.18, 1.44, z * 1.23],
        [0.035, 1.43, z * 1.28],
        [0.23, 1.28, z * 1.48],
        [0.27, 1.07, z * 1.46],
        [0.19, 0.82, z * 1.44],
        [-0.28, 0.86, z * 1.53],
      ],
      0.032,
      trim,
    )
  }

  // The wing spars pivot at the brass cylinders on the sides of the satchel.
  const wings = []
  for (const side of [-1, 1]) {
    const wing = new T.Group()
    wing.position.set(-0.51, 1.185, side * 0.25)
    root.add(wing)
    wings.push(wing)
    const hinge = mesh(wing, brass, pin, [0, 0, side * 0.015], [0.085, 0.16, 0.085])
    hinge.rotation.x = Math.PI / 2
    mesh(wing, copper, sphere, [-0.069, 0.013, side * 0.024], [0.027, 0.058, 0.058])

    const fade = [0.26, 0.44, 0.58, 0.72, 0.85, 0.95, 1]
    function point(s, chord) {
      const edge = 0.075 + 0.17 * Math.sin(Math.PI * s) - 0.42 * s * s
      const width = (0.32 + 0.66 * Math.sin(Math.PI * s * 0.91)) * (1 - 0.97 * s ** 4)
      return [
        edge - chord * width,
        0.13 * Math.sin(Math.PI * s) +
          0.16 * s +
          0.11 * Math.sin(Math.PI * chord) * Math.sin(Math.PI * s) -
          0.08 * chord * chord,
        side * (0.08 + 1.52 * s),
      ]
    }
    const sail = new T.BufferGeometry()
    const vertices = [],
      colors = [],
      indices = []
    const ivory = new T.Color(0xf5dba3)
    const brick = new T.Color(0xb84536)
    const pigment = new T.Color()
    const rows = 58,
      columns = 64
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= columns; j++) {
        const s = i / rows,
          c = j / columns
        const stripe = c + 0.27 * s - 0.13 * Math.sin(s * Math.PI)
        const pattern = stripe > 0.28 && Math.floor(stripe * 8) % 2 === 0
        vertices.push(...point(s, c))
        pigment
          .copy(pattern ? brick : ivory)
          .multiplyScalar(0.88 + 0.07 * Math.sin(i * 1.1 + j * 2.7) + 0.07 * s)
        colors.push(pigment.r, pigment.g, pigment.b)
        if (i && j) {
          const a = i * (columns + 1) + j
          indices.push(a, a - 1, a - columns - 2, a, a - columns - 2, a - columns - 1)
        }
      }
    }
    sail.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    sail.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    sail.setIndex(indices)
    sail.computeVertexNormals()
    mesh(wing, canvas, sail)
    const steps = Array.from({ length: 15 }, (_, j) => j / 14)
    for (const c of [0, 1])
      line(
        wing,
        steps.map((s) => point(s, c)),
        c === 0 ? 0.023 : 0.011,
        copper,
      )
    for (const s of fade.slice(0, -1)) {
      line(
        wing,
        steps.map((c) => {
          const p = point(s - 0.11 * c * Math.sin(Math.PI * s), c)
          p[1] += 0.009
          return p
        }),
        0.012,
        brass,
      )
    }
  }

  const mount = new T.Group()
  mount.position.set(-0.666, 1.15, 0)
  root.add(mount)
  const rotor = new T.Group()
  mount.add(rotor)
  const shaft = mesh(mount, copper, pin, [-0.034, 0, 0], [0.068, 0.16, 0.068])
  shaft.rotation.z = Math.PI / 2
  const blade = new T.Shape()
  blade.moveTo(-0.025, 0.028)
  blade.bezierCurveTo(-0.02, 0.13, -0.048, 0.27, -0.065, 0.36)
  blade.bezierCurveTo(-0.067, 0.428, -0.003, 0.425, 0.034, 0.377)
  blade.bezierCurveTo(0.069, 0.294, 0.044, 0.207, 0.024, 0.028)
  blade.closePath()
  const bladeGeo = enamel(
    extrude(blade, 0.016, 0.008),
    (x, y) => 0.87 + 0.12 * Math.sin(230 * x + 7 * y + 0.9 * Math.sin(12 * y)),
  )
  bladeGeo.rotateY(-Math.PI / 2)
  for (let i = 0; i < 3; i++) {
    const element = mesh(rotor, wood, bladeGeo, [-0.102, 0, 0])
    element.rotation.x = (i * Math.PI * 2) / 3
  }
  mesh(rotor, brass, sphere, [-0.129, 0, 0], [0.051, 0.079, 0.079])
  mesh(rotor, copper, sphere, [-0.174, 0, 0], [0.012, 0.031, 0.031])

  return function update(t, parts = [1, 3], flying = false, spread = flying ? 1 : 0) {
    mount.visible = parts.includes(1)
    rotor.rotation.x = t * (flying ? 27 : 0.85)
    wings.forEach((wing, i) => {
      const side = i === 0 ? -1 : 1
      wing.visible = parts.includes(3)
      wing.rotation.x = side * (0.28 - spread * 0.32 + (flying ? 0.055 * Math.sin(t * 11) : 0))
      wing.rotation.y = side * (-0.58 + spread * 0.5)
    })
  }
}
