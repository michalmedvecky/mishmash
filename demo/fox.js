// Local coordinates use +X for the nose and +Y for up.
export function buildFox(T, root, miniature = false) {
  const V = (...xyz) => new T.Vector3(...xyz)
  const mat = (color, roughness = 0.7, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const fur = mat(miniature ? 0xf07424 : 0x087e82),
    cream = mat(0xffe6bc),
    chin = mat(0xfdeac6),
    dark = mat(0x10232b),
    skin = mat(0xe58c69)
  const brass = mat(0xd58a35, 0.29, 0.72),
    leather = mat(0x48251b),
    red = mat(miniature ? 0x00646c : 0xb7190e),
    orange = mat(miniature ? 0x05bcb7 : 0xe03413)
  const glass = mat(0x153950, 0.12, 0.48),
    pupil = mat(0x0d1218, 0.16),
    amber = mat(0xb9691a, 0.27)
  const white = new T.MeshBasicMaterial({ color: 0xfff9df })
  const sphere = new T.SphereGeometry(1, 36, 24)
  const group = (parent, x, y, z) => {
    const o = new T.Group()
    parent.add(o)
    o.position.set(x, y, z)
    return o
  }
  function put(parent, geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function oval(parent, m, x, y, z, a, b, c) {
    const o = put(parent, sphere, m, x, y, z)
    o.scale.set(a, b, c)
    return o
  }
  function tube(parent, m, r, ...p) {
    return put(parent, new T.TubeGeometry(new T.CatmullRomCurve3(p.map((a) => V(...a))), 20, r, 8), m)
  }
  // Tapered cross sections follow a curved spine. The same surface drives the coat.
  function sweep(parent, m, rows) {
    const path = new T.CatmullRomCurve3(rows.map((row) => V(...row.slice(0, 3))))
    const geo = new T.BufferGeometry(),
      pts = [],
      idx = []
    const N = 32,
      K = 24
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        f = t * (rows.length - 1),
        lo = Math.min(rows.length - 2, Math.floor(f))
      const r = T.MathUtils.lerp(rows[lo][3], rows[lo + 1][3], f - lo)
      const pos = path.getPoint(t),
        u = path
          .getTangent(t)
          .cross(V(0, 0, 1))
          .normalize(),
        v = u.clone().cross(path.getTangent(t))
      for (let j = 0; j < K; j++) {
        const a = (2 * Math.PI * j) / K
        pts.push(
          ...pos
            .clone()
            .addScaledVector(u, r * Math.cos(a))
            .addScaledVector(v, r * Math.sin(a))
            .toArray(),
        )
        const b = i * K + j,
          c = i * K + ((j + 1) % K)
        if (i < N) idx.push(b, b + K, c, c, b + K, c + K)
      }
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return put(parent, geo, m)
  }
  let seed = 68
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Each lock has a wide root and a fine tip. Normals follow the underlying skin.
  const hairMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide })
  function coat(parent, skinMesh, count, len, comb, color) {
    // Individual strands would be subpixel noise on the map.
    if (miniature) return
    skinMesh.updateMatrix()
    const mesh = skinMesh.geometry,
      pos = mesh.attributes.position,
      nor = mesh.attributes.normal
    const transform = new T.Matrix3().getNormalMatrix(skinMesh.matrix)
    const verts = [],
      normals = [],
      colors = []
    const N = mesh.index.count / 3
    const read = (attr, i) => V().fromBufferAttribute(attr, mesh.index.getX(i))
    for (let i = 0; i < count; i++) {
      const j = 3 * Math.floor(rand() * N),
        a = rand(),
        b = rand() * (1 - a)
      const mix = (attr) =>
        read(attr, j)
          .multiplyScalar(a)
          .addScaledVector(read(attr, j + 1), b)
          .addScaledVector(read(attr, j + 2), 1 - a - b)
      const p = mix(pos).applyMatrix4(skinMesh.matrix),
        n = mix(nor).applyNormalMatrix(transform)
      const tint = color(p)
      if (!tint) continue
      const c = new T.Color(tint).multiplyScalar(0.64 + 0.65 * rand())
      const d = comb(p).normalize(),
        L = len * (0.55 + rand() * 0.65)
      d.addScaledVector(n, -n.dot(d) + 0.35 + rand() * 0.32).normalize()
      const w = d
        .clone()
        .cross(n)
        .normalize()
        .multiplyScalar(L * (0.055 + 0.065 * rand()))
      p.addScaledVector(n, -0.005)
      const end = p.clone().addScaledVector(d, L)
      for (const [k, q] of [
        [-1, 0.83],
        [0, 1.3],
        [1, 0.83],
      ]) {
        verts.push(...(k ? p.clone().addScaledVector(w, k) : end).toArray())
        normals.push(...n.toArray())
        colors.push(c.r * q, c.g * q, c.b * q)
      }
    }
    const geo = new T.BufferGeometry()
    for (const [key, data] of [
      ['position', verts],
      ['normal', normals],
      ['color', colors],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(data, 3))
    const o = put(parent, geo, hairMat)
    o.userData.hair = true
  }
  const body = oval(root, fur, 0, 0.98, 0, 0.36, 0.53, 0.348)
  coat(
    root,
    body,
    4800,
    0.065,
    () => V(-0.3, -1, 0),
    (p) => (p.x > 0.22 ? null : 0x088d91),
  )
  oval(root, cream, 0.274, 1.02, 0, 0.153, 0.395, 0.266)
  const head = group(root, 0.18, 1.825, 0)
  const skull = oval(head, fur, 0, 0, 0, 0.48, 0.455, 0.543)
  coat(
    head,
    skull,
    17500,
    0.056,
    (p) => V(-1, 0.38, p.z * 0.75),
    (p) => (p.x > 0.23 || (p.y < -0.21 && p.x > -0.14) ? null : 0x0a8f93),
  )
  const tail = group(root, -0.21, 0.61, 0)
  const plume = sweep(tail, fur, [
    [0, 0, 0, 0.09],
    [-0.27, -0.17, 0.03, 0.13],
    [-0.57, -0.25, 0.12, 0.19],
    [-0.89, -0.24, 0.23, 0.197],
    [-1.21, -0.13, 0.33, 0.15],
    [-1.51, -0.08, 0.38, 0.085],
    [-1.72, -0.1, 0.41, 0.002],
  ])
  const tailGeo = plume.geometry,
    tailColors = []
  for (let i = 0; i < tailGeo.attributes.position.count; i++)
    tailColors.push(
      ...new T.Color(tailGeo.attributes.position.getX(i) < -1.11 ? 0xf9dfaa : miniature ? 0xe96b1a : 0x07797c).toArray(),
    )
  tailGeo.setAttribute('color', new T.Float32BufferAttribute(tailColors, 3))
  plume.material = new T.MeshStandardMaterial({ vertexColors: true })
  coat(
    tail,
    plume,
    12500,
    0.127,
    () => V(-1, 0.08, 0.23),
    (p) => (p.x < -1.11 + 0.12 * Math.sin(p.y * 47) ? 0xffe7b5 : 0x0a8c91),
  )
  const legs = [], arms = []
  for (const s of [-1, 1]) {
    const leg = group(root, -0.03, 0.69, s * 0.175)
    legs.push(leg)
    const shank = sweep(leg, fur, [
      [0, 0.11, 0, 0.05],
      [0.015, -0.04, 0, 0.164],
      [0.07, -0.21, 0, 0.131],
      [-0.034, -0.4, 0, 0.095],
      [-0.013, -0.6, 0, 0.084],
    ])
    coat(
      leg,
      shank,
      1300,
      0.046,
      () => V(-0.1, -1, 0),
      () => 0x087678,
    )
    oval(leg, fur, 0.052, -0.584, 0, 0.177, 0.104, 0.119)
    for (let j = -1; j <= 1; j++)
      oval(leg, cream, 0.166 - 0.016 * Math.abs(j), -0.609, j * 0.063, 0.081, 0.072, 0.052)
    const shoulder = group(root, 0.045, 1.27, s * 0.26)
    arms.push(shoulder)
    const sleeve = group(shoulder, -0.045, -1.27, -s * 0.26)
    const arm = sweep(sleeve, fur, [
      [0.045, 1.27, s * 0.26, 0.08],
      [0.084, 1.15, s * 0.35, 0.129],
      [0.05, 0.94, s * 0.407, 0.093],
      [0.186, 0.778, s * 0.413, 0.09],
    ])
    coat(
      sleeve,
      arm,
      1400,
      0.047,
      () => V(-0.2, -1, 0),
      () => 0x0a8888,
    )
    oval(sleeve, cream, 0.205, 0.74, s * 0.414, 0.106, 0.133, 0.094)
    for (let i = 0; i < 2; i++)
      oval(
        sleeve,
        leather,
        0.158 + i * 0.022,
        0.822 + i * 0.031,
        s * 0.41,
        0.115,
        0.045,
        0.112,
      ).rotation.z = 0.51
    oval(sleeve, brass, 0.163, 0.847, s * 0.524, 0.028, 0.028, 0.014)
    const ear = group(head, -0.095, 0.229, s * 0.32)
    ear.rotation.x = s * 0.51
    ear.rotation.z = 0.28
    const outer = sweep(ear, fur, [
      [0, 0, 0, 0.155],
      [0, 0.14, 0, 0.19],
      [0, 0.32, 0, 0.133],
      [-0.04, 0.52, 0, 0.052],
      [-0.071, 0.63, 0, 0.002],
    ])
    coat(
      ear,
      outer,
      2100,
      0.055,
      () => V(-0.12, 1, 0),
      (p) => (p.y > 0.47 ? 0x164653 : 0x108e8e),
    )
    const inside = sweep(ear, skin, [
      [0.138, 0.061, 0, 0.03],
      [0.144, 0.17, 0, 0.111],
      [0.099, 0.305, 0, 0.076],
      [0.025, 0.47, 0, 0.016],
      [0.012, 0.49, 0, 0.001],
    ])
    inside.scale.z = 1.09
    const cheek = oval(head, chin, 0.225, -0.188, s * 0.245, 0.248, 0.18, 0.246)
    coat(
      head,
      cheek,
      1700,
      0.068,
      () => V(-1, -0.22, s * 0.8),
      (p) => (p.x < 0.22 ? 0xffeac3 : null),
    )
    const face = group(head, 0.389, -0.027, s * 0.242)
    face.rotation.y = -s * 0.55
    oval(face, dark, 0, 0, 0, 0.065, 0.148, 0.127)
    oval(face, chin, 0.012, -0.007, 0, 0.068, 0.134, 0.116)
    oval(face, amber, 0.047, -0.008, -s * 0.014, 0.049, 0.12, 0.098)
    oval(face, pupil, 0.069, 0.004, -s * 0.018, 0.047, 0.104, 0.079)
    oval(face, white, 0.112, 0.053, s * 0.004, 0.015, 0.029, 0.026)
    oval(face, white, 0.113, -0.035, -s * 0.045, 0.008, 0.012, 0.011)
    tube(
      face,
      dark,
      0.018,
      [0.013, 0.126, -s * 0.08],
      [0.02, 0.16, s * 0.016],
      [0.008, 0.144, s * 0.098],
    )
    for (let i = 0; i < 3; i++) {
      const y = -0.217 + i * 0.028
      tube(
        head,
        chin,
        0.003,
        [0.46, y, 0.24 * s],
        [0.484, y + 0.006, s * 0.4],
        [0.44, y + 0.04 * (i - 1), s * (0.55 + i * 0.04)],
      )
    }
  }
  oval(head, chin, 0.434, -0.189, 0, 0.195, 0.122, 0.215)
  oval(head, dark, 0.601, -0.132, 0, 0.064, 0.045, 0.078)
  oval(head, white, 0.643, -0.109, 0.023, 0.009, 0.006, 0.02)
  for (const s of [-1, 1])
    tube(
      head,
      leather,
      0.007,
      [0.609, -0.217, 0],
      [0.585, -0.234, s * 0.088],
      [0.545, -0.215, s * 0.156],
    )
  // Pilot goggles sit up on the forehead.
  const band = put(head, new T.CylinderGeometry(0.502, 0.525, 0.084, 64, 1, true), leather, 0, 0.164, 0)
  band.scale.set(0.926, 1, 1.034)
  for (const s of [-1, 1]) {
    const g = group(head, 0.316, 0.311, s * 0.195)
    g.rotation.y = -s * 0.39
    g.rotateZ(0.69)
    const rim = (x, r, w, m) => {
      put(g, new T.TorusGeometry(r, w, 12, 44), m, x, 0, 0).rotation.y = Math.PI / 2
    }
    oval(g, leather, 0, 0, 0, 0.091, 0.204, 0.204)
    rim(0.045, 0.17, 0.029, brass)
    rim(0.084, 0.159, 0.017, brass)
    oval(g, glass, 0.076, 0, 0, 0.052, 0.147, 0.147)
    for (let i = 0; i < 10; i++)
      oval(
        g,
        brass,
        0.097,
        0.174 * Math.sin(i * 0.628),
        0.174 * Math.cos(i * 0.628),
        0.011,
        0.011,
        0.011,
      )
    oval(head, brass, 0.054, 0.165, s * 0.53, 0.056, 0.055, 0.021)
  }
  // Rear buckle, keeper and punched holes on the goggles strap.
  const buckle = group(head, -0.478, 0.165, 0)
  tube(
    buckle,
    brass,
    0.009,
    [0, 0.047, -0.077],
    [0, 0.05, 0.077],
    [0, -0.05, 0.077],
    [0, -0.05, -0.077],
    [0, 0.047, -0.077],
  )
  tube(buckle, brass, 0.007, [-0.008, 0, -0.072], [-0.016, 0, 0], [-0.01, 0, 0.038])
  for (let i = 0; i < 5; i++) {
    const a = 0.23 + 0.089 * i
    oval(head, dark, -0.477 * Math.cos(a), 0.164, 0.533 * Math.sin(a), 0.008, 0.01, 0.01)
  }
  tube(head, brass, 0.024, [0.403, 0.315, -0.102], [0.432, 0.328, 0], [0.403, 0.315, 0.102])
  for (let i = 0; i < 3; i++) {
    const wrap = put(
      root,
      new T.TorusGeometry(0.317 + i * 0.014, 0.072, 12, 52),
      i === 1 ? red : orange,
      0.042,
      1.313 + i * 0.059,
      0,
    )
    wrap.rotation.x = Math.PI / 2 + 0.065 * i
    wrap.rotation.y = 0.12
  }
  const scarf = group(root, -0.15, 1.42, -0.295)
  oval(scarf, orange, 0, 0, 0, 0.135, 0.117, 0.124)
  const ribbons = [red, orange].map((m) => {
    const geo = new T.PlaneGeometry(1, 1, 32, 4)
    m.side = T.DoubleSide
    return put(scarf, geo, m)
  })
  return (t, flying, { tilt = 0, raise = 0, wave = 0, stride = 0 } = {}) => {
    head.rotation.y = 0.13 * Math.sin(t * 1.24)
    head.rotation.z = 0.036 * Math.sin(t * 1.8) + tilt
    head.position.y = 1.825 + 0.014 * Math.sin(2.4 * t)
    tail.rotation.y = 0.27 + 0.14 * Math.sin(t * 2.6)
    tail.rotation.z = 0.062 * Math.cos(t * 2)
    legs.forEach((l, i) => (l.rotation.z = flying ? -0.62 + 0.14 * Math.sin(t * 6 + i * 3) : (i ? stride : -stride)))
    arms[0].rotation.z = raise
    arms[1].rotation.z = raise + wave
    ribbons.forEach((mesh, i) => {
      const p = mesh.geometry.attributes.position
      for (let j = 0; j < p.count; j++) {
        const u = (j % 33) / 32,
          v = Math.floor(j / 33) / 4 - 0.5
        p.setXYZ(
          j,
          -u * (1.53 - i * 0.36) + 0.074 * v,
          0.13 * u + u * 0.098 * Math.sin(u * 8 - t * 5 + i) + v * 0.188 + i * 0.08 * u,
          -0.52 * u + 0.05 * Math.sin(t * 4 - u * 8) + v * v * 0.06,
        )
      }
      p.needsUpdate = true
      mesh.geometry.computeVertexNormals()
    })
  }
}
