// Stylised low-poly floating islands. T is the THREE namespace; no imports required.
export function makeIsland(T, r, seed = 1, kind = 'start') {
  const group = new T.Group()
  let state = seed >>> 0 || 1
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
  const mat = (color, roughness = 1) =>
    new T.MeshStandardMaterial({ color, roughness, flatShading: true })
  const rockMats = [mat('#735d59'), mat('#786057'), mat('#594943')]
  const grass = mat('#69a94e'),
    darkGrass = mat('#4c873f'),
    water = mat('#54cce0', 0.35)
  const add = (geo, material, x, y, z, sx = 1, sy = 1, sz = 1, rot = 0) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.rotation.y = rot
    group.add(m)
    return m
  }
  // Faceted broad cap, with irregular rim and a tapered jagged underside.
  const rings = 5,
    seg = 12
  const verts = [],
    indices = []
  const ringData = [
    { y: 0, f: 1 },
    { y: -0.48 * r, f: 0.88 },
    { y: -1.05 * r, f: 0.62 },
    { y: -1.72 * r, f: 0.35 },
    { y: -2.48 * r, f: 0.1 },
  ]
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < seg; i++) {
      const a = (2 * Math.PI * i) / seg,
        wobble = 0.88 + rand() * 0.23
      const f = ringData[j].f * wobble
      verts.push(
        Math.cos(a) * r * f,
        ringData[j].y + (rand() - 0.5) * 0.12 * r - 0.12 * r,
        Math.sin(a) * r * f,
      )
    }
  for (let j = 0; j < rings - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i,
        b = j * seg + ((i + 1) % seg),
        c = (j + 1) * seg + i,
        d = (j + 1) * seg + ((i + 1) % seg)
      indices.push(a, b, c, b, d, c)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const rock = new T.Mesh(g, rockMats[0])
  group.add(rock)
  const ledges = new T.InstancedMesh(new T.DodecahedronGeometry(1), rockMats[1], 18)
  const transform = new T.Object3D()
  for (let i = 0; i < 18; i++) {
    const a = (2 * Math.PI * i) / 18
    transform.position.set(Math.sin(a) * r * 0.77, -r * 0.42, Math.cos(a) * r * 0.77)
    transform.scale.set(0.24 * r, (0.27 + rand() * 0.13) * r, 0.24 * r)
    transform.rotation.y = a
    transform.updateMatrix()
    ledges.setMatrixAt(i, transform.matrix)
  }
  group.add(ledges)
  // grassy polygonal surface
  const capGeo = new T.CylinderGeometry(r * 1.03, r * 0.94, 0.18 * r, 12, 1)
  add(capGeo, grass, 0, -0.09 * r, 0, 1, 1, 1, Math.PI / 12)
  const shrubGeo = new T.IcosahedronGeometry(0.22 * r, 0)
  const treeGeo = new T.ConeGeometry(0.46, 1, 7)
  const trunkGeo = new T.CylinderGeometry(0.036, 0.054, 0.46, 6)
  const flowerGeo = new T.IcosahedronGeometry(0.11, 0)
  // Instances keep the garden inexpensive on mobile.
  const placeInstances = (geo, material, items) => {
    if (!items.length) return
    const im = new T.InstancedMesh(geo, material, items.length)
    const o = new T.Object3D()
    items.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2])
      o.scale.setScalar(p[3])
      o.rotation.y = p[4] || 0
      o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
    })
    group.add(im)
  }
  const trees = [],
    trunks = [],
    flowers = [],
    stones = []
  const clearRadius = kind === 'start' ? r * 0.48 : kind === 'goal' ? r * 0.56 : 0
  for (let i = 0; i < 45; i++) {
    const a = rand() * Math.PI * 2,
      d = Math.sqrt(rand()) * r * 0.82
    const x = Math.cos(a) * d,
      z = Math.sin(a) * d
    if (
      d < clearRadius ||
      (kind === 'start' && (x > 0 || z > -2)) ||
      (kind === 'goal' && (x < 0 || z > 0))
    )
      continue
    if (rand() < 0.33 && ((kind !== 'tower' && kind !== 'mill') || d > r * 0.45)) {
      const h = (0.38 + rand() * 0.48) * r
      trunks.push([x, 0.23 * h, z, h])
      trees.push([x, 0.43 * h, z, h * 0.55], [x, 0.63 * h, z, h * 0.47], [x, 0.82 * h, z, h * 0.36])
    } else if (rand() < 0.48) flowers.push([x, 0.06, z, 0.65 + rand() * 0.8])
    else stones.push([x, 0.018 * r, z, 0.18 + rand() * 0.37])
  }
  placeInstances(trunkGeo, mat('#72503a'), trunks)
  placeInstances(treeGeo, darkGrass, trees)
  placeInstances(flowerGeo, mat('#ffd66e'), flowers)
  placeInstances(shrubGeo, rockMats[1], stones)
  // Waterfall ribbons on the visible front (+Z), each as a slim faceted sheet.
  if (kind === 'tower' || kind === 'mill')
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * r * 0.11,
        length = r * (1.85 + rand() * 0.55),
        width = r * (0.09 + rand() * 0.12)
      const ribbonMat = water.clone()
      ribbonMat.transparent = true
      ribbonMat.opacity = 0.68
      ribbonMat.side = T.DoubleSide
      const geo = new T.PlaneGeometry(width, length, 1, 5)
      const mesh = add(geo, ribbonMat, x, -length * 0.48, 1.01 * r, 1, 1, 1, 0)
      mesh.rotation.x = -0.04
    }
  if (kind === 'mill' || kind === 'tower') {
    const tower = kind === 'mill'
    const height = r * (tower ? 1.05 : 1.55)
    add(
      new T.CylinderGeometry(0.22 * r, 0.32 * r, height, 7),
      mat(tower ? '#d8c49b' : '#eee6cc'),
      0,
      height / 2,
      0,
    )
    if (tower) {
      add(new T.ConeGeometry(0.38 * r, 0.42 * r, 7), mat('#b94d3b'), 0, height + 0.18 * r, 0)
      add(new T.BoxGeometry(0.12 * r, 0.12 * r, 0.12 * r), mat('#6a4536'), 0, height * 0.68, 0.34 * r)
      const rotor = new T.Group()
      rotor.position.set(0, height * 0.68, 0.36 * r)
      group.add(rotor)
      group.userData.rotor = rotor
      const bladeMat = mat('#f2e7c9')
      for (let i = 0; i < 4; i++) {
        const blade = new T.Mesh(new T.BoxGeometry(0.1 * r, 0.82 * r, 0.035 * r), bladeMat)
        blade.rotation.z = (i * Math.PI) / 2
        blade.translateY(0.48 * r)
        rotor.add(blade)
      }
      add(new T.BoxGeometry(0.2 * r, 0.2 * r, 0.08 * r), mat('#c5533c'), 0, height * 0.35, 0.27 * r)
    } else {
      add(
        new T.CylinderGeometry(0.12 * r, 0.12 * r, 0.24 * r, 8),
        mat('#f6d46b'),
        0,
        height + 0.12 * r,
        0,
      )
      add(new T.SphereGeometry(0.15 * r, 8, 5), mat('#ffe99b'), 0, height + 0.27 * r, 0)
      add(
        new T.CylinderGeometry(0.13 * r, 0.13 * r, 0.07 * r, 8),
        mat('#d64f3f'),
        0,
        height + 0.25 * r,
        0,
      )
      add(new T.CylinderGeometry(0.266 * r, 0.29 * r, 0.23 * r, 7), mat('#cd4731'), 0, height * 0.54, 0)
      add(new T.ConeGeometry(0.22 * r, 0.15 * r, 8), mat('#b53d2b'), 0, height + 0.34 * r, 0)
      add(new T.BoxGeometry(0.38 * r, 0.08 * r, 0.04 * r), mat('#d64f3f'), 0, height * 0.63, 0.24 * r)
      add(new T.BoxGeometry(0.32 * r, 0.08 * r, 0.04 * r), mat('#e6b94f'), 0, height * 0.4, 0.27 * r)
      add(new T.BoxGeometry(0.3 * r, 0.08 * r, 0.04 * r), mat('#55a9c5'), 0, height * 0.18, 0.3 * r)
    }
  }
  return group
}
