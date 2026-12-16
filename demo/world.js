import * as T from './vendor/three.module.min.js'
import { makeIsland } from './islands.js'

export function buildWorld(scene) {
  const mist = 0xffeed2
  scene.fog = new T.FogExp2(0xc0e0ec, 0.017)
  scene.add(new T.HemisphereLight(0xfffaff, 0xbbbee4, 1.95))
  const sun = new T.DirectionalLight(0xffe2ab, 2.1)
  sun.position.set(6, 10, 5)
  scene.add(sun)
  const sky = new T.Mesh(
    new T.SphereGeometry(160, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
  void main(){
   vec3 d=normalize(dir);
   vec3 c=mix(vec3(.52,.81,.93),vec3(.012,.29,.65),smoothstep(-.18,.4,d.y));
   float s=max(0.,dot(d,normalize(vec3(.83,.33,.32))));
   gl_FragColor=vec4(c+vec3(1.,.74,.35)*(.45*pow(s,28.)+2.*pow(s,1100.)),1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(sky)
  let seed = 217
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Puffy cloud banks with soft edges, drawn once and reused across the horizon.
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')
  for (let i = 0; i < 70; i++) {
    const x = 75 + rand() * 362,
      y = 155 - rand() * 80 * Math.sin(((x - 75) / 362) * Math.PI),
      r = 24 + rand() * 46
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, '#fffdf4')
    g.addColorStop(0.7, '#fffaf0df')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const clouds = []
  for (let i = 0; i < 95; i++) {
    const a = rand() * Math.PI * 2,
      d = 24 + rand() * 75,
      w = 12 + rand() * 33
    const cloud = new T.Sprite(
      new T.SpriteMaterial({ map, opacity: 0.76, depthWrite: false, fog: false }),
    )
    cloud.scale.set(w, w * 0.4, 1)
    cloud.position.set(Math.cos(a) * d, i < 65 ? -11 - rand() * 14 : rand() * 22 + 3, Math.sin(a) * d)
    cloud.userData.x = cloud.position.x
    clouds.push(cloud)
    scene.add(cloud)
  }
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
  for (let i = 0; i < 22; i++) {
    box(
      0.6 - i * 0.47,
      -0.09,
      0,
      0.45,
      0.18,
      4.2 + rand() * 0.16,
      [0xad6037, 0xc57844, 0xd18a52, 0xb96c3e][i % 4],
    )
  }
  for (const s of [-1, 1]) {
    box(-4, -0.31, s * 1.65, 10, 0.35, 0.23, 0x653525)
    for (let i = 0; i < 5; i++) {
      const x = -1.1 - i * 1.8
      box(x, -0.1, s * 2, 0.24, 1.45, 0.24, 0x78442f)
      box(x, 0.59, s * 2, 0.27, 0.12, 0.27, 0xeeb452)
      if (i < 4) box(x - 0.9, 0.38, s * 2, 1.8, 0.08, 0.08, 0xffcf8a)
    }
    for (let i = 0; i < 3; i++)
      box(0.48 - i * 0.55, 0.01, s * 0.54, 0.15, 0.025, 1.15, 0xffefbf).rotation.y = -s * 0.38
  }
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
      sky.position.copy(camera.position)
      sock.rotation.z = 0.13 + 0.075 * Math.sin(t * 4)
      for (const m of mills) m.rotation.z = t * 0.55
      for (let i = 0; i < clouds.length; i++)
        clouds[i].position.x = clouds[i].userData.x + 2 * Math.sin(i + t * 0.05)
      apple.position.copy(goal.position)
      apple.position.y += 1.2 + 0.1 * Math.sin(t * 3)
      apple.quaternion.copy(camera.quaternion)
    },
  }
}
