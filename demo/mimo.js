export function createMimo(T) {
  const root = new T.Group()
  const fur = mat(0x20b9b2),
    dark = mat(0x147c80),
    cream = mat(0xffe6bd),
    rust = mat(0xc94335),
    leather = mat(0x79503b),
    gold = mat(0xe9b854),
    eye = mat(0x172b32),
    white = mat(0xfffaf0),
    cloth = mat(0xf4d99e)
  const sphere = new T.SphereGeometry(1, 12, 9),
    cone = new T.ConeGeometry(1, 1, 10),
    cyl = new T.CylinderGeometry(1, 1, 1, 10)
  function mat(c, rough = 0.78) {
    return new T.MeshStandardMaterial({ color: c, roughness: rough })
  }
  function blob(parent, material, pos, scale, geom = sphere) {
    const m = new T.Mesh(geom, material)
    m.position.set(...pos)
    m.scale.set(...scale)
    parent.add(m)
    return m
  }
  function rod(parent, a, b, r1, r2, material) {
    const v1 = new T.Vector3(...a),
      v2 = new T.Vector3(...b),
      d = v2.clone().sub(v1),
      m = new T.Mesh(new T.CylinderGeometry(r2, r1, d.length(), 9), material)
    m.position.copy(v1.add(v2).multiplyScalar(0.5))
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    parent.add(m)
    return m
  }
  // Body faces +X; Z is the visible side.
  blob(root, fur, [0, 0.94, 0], [0.38, 0.56, 0.31])
  blob(root, cream, [0.28, 0.88, 0.015], [0.22, 0.39, 0.27])
  const head = new T.Group()
  head.position.set(0.13, 1.57, 0)
  root.add(head)
  blob(head, fur, [0, 0, 0], [0.37, 0.36, 0.33])
  blob(head, cream, [0.23, -0.13, 0.01], [0.28, 0.2, 0.25]) // muzzle
  blob(head, eye, [0.48, -0.1, 0.015], [0.075, 0.055, 0.09])
  // Tall fox ears, with inset warm inner ears.
  for (const z of [-0.22, 0.22]) {
    const e = blob(head, fur, [-0.09, 0.34, z], [0.16, 0.33, 0.13], cone)
    e.rotation.z = -0.12
    blob(head, rust, [-0.005, 0.35, z + 0.055], [0.075, 0.21, 0.035], cone)
  }
  // Aviator goggles and eyes, aimed along +X.
  rod(head, [0.17, 0.1, -0.18], [0.17, 0.1, 0.18], 0.035, 0.035, leather)
  for (const z of [-0.14, 0.14]) {
    blob(head, gold, [0.245, 0.075, z], [0.12, 0.13, 0.115])
    blob(head, eye, [0.32, 0.07, z + 0.008], [0.045, 0.073, 0.065])
    blob(head, white, [0.35, 0.105, z + 0.035], [0.018, 0.025, 0.023])
    blob(head, leather, [0.25, 0.075, z], [0.087, 0.094, 0.084])
  }
  const strap = new T.Mesh(new T.TorusGeometry(0.343, 0.047, 8, 24), leather)
  strap.rotation.x = Math.PI / 2
  strap.position.y = 0.085
  head.add(strap)
  blob(head, gold, [-0.35, 0.09, 0], [0.035, 0.068, 0.07])
  // Fluffy sweeping tail.
  const tail = new T.Group()
  tail.position.set(-0.25, 0.66, 0)
  root.add(tail)
  rod(tail, [0, 0, 0], [-0.38, -0.16, 0], 0.17, 0.14, fur)
  rod(tail, [-0.33, -0.14, 0], [-0.63, 0.02, 0], 0.14, 0.025, cream)
  // Backpack with visible straps and compact rotor attachment.
  blob(root, leather, [-0.28, 1.05, 0], [0.18, 0.29, 0.28])
  for (const z of [-0.22, 0.22]) rod(root, [0.0, 1.34, z], [0.08, 0.77, z], 0.035, 0.035, gold)
  const rotor = new T.Group()
  rotor.position.set(-0.64, 1.16, 0)
  rotor.rotation.z = Math.PI / 2
  root.add(rotor)
  rotor.visible = false
  rod(rotor, [0, -0.17, 0], [0, 0.17, 0], 0.055, 0.055, leather)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3,
      b = blob(rotor, gold, [Math.cos(a) * 0.38, 0.18, Math.sin(a) * 0.38], [0.32, 0.035, 0.075])
    b.rotation.y = -a
  }
  // Scarf knot and two fluttering tails.
  blob(root, rust, [0.02, 1.31, 0], [0.17, 0.13, 0.18])
  const scarf = new T.Group()
  scarf.position.set(-0.08, 1.36, -0.17)
  scarf.rotation.y = -0.83
  root.add(scarf)
  const s1 = blob(scarf, rust, [-0.75, 0.12, 0.02], [0.85, 0.115, 0.09])
  s1.rotation.z = 0.12
  const s2 = blob(scarf, rust, [-0.52, -0.08, 0.11], [0.52, 0.06, 0.075])
  s2.rotation.z = -0.2
  // Limbs are articulated as tiny swing groups.
  const limbs = []
  for (const z of [-0.22, 0.22]) {
    const arm = new T.Group()
    arm.position.set(0.02, 1.18, z)
    root.add(arm)
    rod(arm, [0, 0, 0], [0.05, -0.28, z > 0 ? 0.02 : -0.02], 0.085, 0.06, fur)
    blob(arm, cream, [0.06, -0.31, z > 0 ? 0.02 : -0.02], [0.09, 0.08, 0.08])
    limbs.push(arm)
  }
  for (const z of [-0.17, 0.17]) {
    const leg = new T.Group()
    leg.position.set(-0.03, 0.52, z)
    root.add(leg)
    rod(leg, [0, 0, 0], [0.02, -0.35, 0], 0.095, 0.07, fur)
    blob(leg, leather, [0.04, -0.35, 0.04], [0.15, 0.075, 0.11])
    limbs.push(leg)
  }
  // Root-level visible equipment; hidden until selected.
  const attachments = []
  const mushroom = new T.Group()
  mushroom.position.set(-0.36, 1.13, 0.28)
  blob(mushroom, rust, [-0.05, 0.05, 0], [0.28, 0.12, 0.22])
  rod(mushroom, [-0.05, -0.02, 0], [-0.05, -0.3, 0], 0.09, 0.06, cream)
  root.add(mushroom)
  attachments.push(mushroom)
  const propeller = rotor
  attachments.push(propeller)
  const balloon = new T.Group()
  balloon.position.set(-0.12, 1.52, 0)
  rod(balloon, [-0.12, -1, 0], [-0.12, 0.45, 0], 0.012, 0.012, leather)
  blob(balloon, mat(0xf08058, 0.55), [-0.12, 0.58, 0], [0.47, 0.56, 0.47])
  root.add(balloon)
  attachments.push(balloon)
  const wings = new T.Group()
  wings.position.set(-0.28, 1.08, 0)
  for (const z of [-1, 1]) {
    const panel = blob(wings, cloth, [-0.05, 0.18, z * 0.89], [0.72, 0.045, 0.91])
    panel.rotation.y = z * 0.16
    for (const band of [0.65, 1.38]) {
      const stripe = blob(wings, rust, [-0.04, 0.18, z * band], [0.64, 0.055, 0.09])
      stripe.rotation.y = z * 0.16
    }
    rod(wings, [-0.08, 0.18, 0], [-0.05, 0.2, z * 1.8], 0.025, 0.025, rust)
    for (let j = 0; j < 7; j++) {
      const q = j / 6
      rod(
        wings,
        [-0.08, 0.18, z * q * 1.8],
        [-0.05, 0.2, z * Math.min(1.8, q * 1.8 + 0.18)],
        0.012,
        0.012,
        gold,
      )
    }
  }
  root.add(wings)
  attachments.push(wings)
  const stone = blob(root, mat(0x687078), [-0.37, 0.67, 0.25], [0.18, 0.16, 0.17])
  stone.visible = false
  attachments.push(stone)
  const dew = new T.Group()
  for (let i = 0; i < 3; i++) blob(dew, mat(0x91e8e9, 0.22), [0, i * 0.09, 0], [0.065, 0.08, 0.065])
  dew.position.set(0.17, 0.69, 0.27)
  dew.visible = false
  root.add(dew)
  attachments.push(dew)
  return {
    root,
    update(t, parts = [], flying = false) {
      const f = flying ? 1 : 0
      root.rotation.z = f * Math.sin(t * 3) * 0.045
      head.rotation.z = Math.sin(t * 2) * 0.018
      tail.rotation.z = Math.sin(t * 5) * 0.18
      scarf.rotation.z = Math.sin(t * 8) * 0.16
      rotor.visible = parts.includes(1)
      rotor.rotation.y = t * 12
      limbs.forEach((l, i) => {
        l.rotation.z = Math.sin(t * (f ? 9 : 3) + i * 2) * (0.12 + f * 0.42)
      })
      attachments.forEach((o, i) => {
        o.visible = parts.includes(i)
      })
      if (parts.includes(2)) {
        balloon.position.y = 2.36 + Math.sin(t * 2) * 0.06
      }
    },
  }
}
