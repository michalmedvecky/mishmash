import { buildDeck } from './deck.js'
import * as T from './vendor/three.module.min.js'
import { makeIsland } from './islands.js'

export function buildWorld(scene) {
  const mist = 0xffeed2
  scene.fog = new T.FogExp2(0xc0e0ec, 0.017)
  scene.add(new T.HemisphereLight(0xfffaff, 0xbbbee4, 1.95))
  const sun = new T.DirectionalLight(0xffe2ab, 2.1)
  sun.position.set(6, 10, 5)
  scene.add(sun)
  const sky = new T.TextureLoader().load('./horizon.png')
  sky.mapping = T.EquirectangularReflectionMapping
  sky.colorSpace = T.SRGBColorSpace
  scene.background = sky
  scene.backgroundRotation.y = 0.59
  let seed = 217
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const mills = []
  function island(x, y, z, r, kind) {
    const obj = makeIsland(T, r, ++seed, kind)
    obj.position.set(x, y, z)
    obj.rotation.y = kind === 'mill' || kind === 'tower' ? -0.85 : 0
    if (obj.userData.rotor) mills.push(obj.userData.rotor)
    scene.add(obj)
    return obj
  }
  island(-6, -0.65, 0, 6, 'start')
  const goal = island(16, 4, 0, 2.8, 'goal')
  island(42, -1, -21, 6, 'mill')
  island(46, -2, 22, 7, 'tower')
  island(-6, 1, -29, 6, 'tower')
  island(20, -3, -35, 7, 'mill')
  for (let i = 0; i < 16; i++) {
    const a = i * 0.38,
      d = 57 + rand() * 32
    island(d * Math.cos(a), rand() * 16 - 16, d * Math.sin(a), 3 + rand() * 5, 'distant')
  }
  const mats = new Map()
  function mesh(geo, color, x, y, z, parent = scene) {
    if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, flatShading: true }))
    const m = new T.Mesh(geo, mats.get(color))
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  function box(x, y, z, w, h, d, color) {
    return mesh(new T.BoxGeometry(w, h, d), color, x, y, z)
  }
  buildDeck(T, scene)
  // Striped windsock on a brass-capped mast.
  box(-1.6, 1.6, -2, 0.1, 3.2, 0.1, 0x69402c)
  const sock = new T.Group()
  sock.position.set(-1.6, 3, -2)
  scene.add(sock)
  for (let i = 0; i < 6; i++)
    mesh(
      new T.CylinderGeometry(0.26 - i * 0.025, 0.235 - i * 0.025, 0.31, 12),
      i % 2 ? mist : 0xe2412c,
      -0.15 - i * 0.3,
      0,
      0,
      sock,
    ).rotation.z = -Math.PI / 2
  const apple = new T.Group()
  scene.add(apple)
  for (const s of [-1, 1])
    mesh(new T.SphereGeometry(0.46, 20, 16), 0xe61d13, s * 0.18, 0, 0, apple).scale.y = 1.18
  mesh(new T.CylinderGeometry(0.04, 0.05, 0.44), 0x6d3924, 0, 0.54, 0, apple).rotation.z = -0.24
  mesh(new T.SphereGeometry(0.19), 0x67bb21, 0.24, 0.68, 0, apple).scale.set(1.35, 0.55, 0.5)
  const ring = new T.Mesh(
    new T.TorusGeometry(1.02, 0.042, 8, 64),
    new T.MeshBasicMaterial({ color: 0xffdf62 }),
  )
  apple.add(ring)
  const pad = mesh(new T.CylinderGeometry(1.25, 1.3, 0.12, 24), 0xffbd3d, 0, 0.07, 0, goal)
  mesh(new T.CylinderGeometry(1.05, 1.05, 0.14, 24), 0x925332, 0, 0.015, 0, pad)
  return {
    goal,
    apple,
    update(t, camera) {
      sock.rotation.z = 0.13 + 0.075 * Math.sin(t * 4)
      for (const m of mills) m.rotation.z = t * 0.55
      apple.position.copy(goal.position)
      apple.position.y += 1.2 + 0.1 * Math.sin(t * 3)
      apple.quaternion.copy(camera.quaternion)
    },
  }
}
