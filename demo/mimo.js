import { buildFox } from './fox.js'
import { buildPack } from './pack.js'
export function createMimo(T) {
  const root = new T.Group()
  const cream = mat(0xffe6bd),
    rust = mat(0xc94335),
    leather = mat(0x79503b)
  const sphere = new T.SphereGeometry(1, 20, 16)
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
  const fox = buildFox(T, root)
  const pack = buildPack(T, root)
  // Root-level visible equipment; hidden until selected.
  const attachments = []
  const mushroom = new T.Group()
  mushroom.position.set(-0.36, 1.13, 0.28)
  blob(mushroom, rust, [-0.05, 0.05, 0], [0.28, 0.12, 0.22])
  rod(mushroom, [-0.05, -0.02, 0], [-0.05, -0.3, 0], 0.09, 0.06, cream)
  root.add(mushroom)
  attachments.push(mushroom)
  attachments.push(null)
  const balloon = new T.Group()
  balloon.position.set(-0.12, 1.52, 0)
  rod(balloon, [-0.12, -1, 0], [-0.12, 0.45, 0], 0.012, 0.012, leather)
  blob(balloon, mat(0xf08058, 0.55), [-0.12, 0.58, 0], [0.47, 0.56, 0.47])
  root.add(balloon)
  attachments.push(balloon)
  attachments.push(null)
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
    update(t, parts = [], flying = false, spread) {
      fox(t, flying)
      pack(t, parts, flying, spread)
      attachments.forEach((o, i) => {
        if (o) o.visible = parts.includes(i)
      })
      balloon.position.y = 2.85 + Math.sin(t * 2) * 0.06
    },
  }
}
