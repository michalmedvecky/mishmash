import * as T from '../demo/vendor/three.module.min.js'
import { kit } from './scenery.js'

export { T, kit }

export function mesh(group, geometry, color, x = 0, y = 0, z = 0, options = {}) {
  const part = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: .75, ...options }))
  part.position.set(x, y, z)
  part.castShadow = part.receiveShadow = true
  group.add(part)
  return part
}

export function plank(group, color, x, y, z, width, height, depth, angle = 0) {
  const part = mesh(group, new T.BoxGeometry(width, height, depth), color, x, y, z)
  part.rotation.z = angle
  return part
}

export function stream(scene, color, length = 400) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(length * 3), 3)
  positions.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  geometry.setDrawRange(0, 0)
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color }))
  line.frustumCulled = false
  scene.add(line)
  return points => {
    const count = Math.min(points.length, length)
    const start = points.length - count
    for (let i = 0; i < count; i++) positions.setXYZ(i, ...points[i + start])
    geometry.setDrawRange(0, count)
    positions.needsUpdate = true
  }
}

export function pine(k, x, y, z, s) {
  k.cyl(0x875b3e, x,y+7*s,z,2*s,4*s,14*s,6)
  for (let j=0;j<3;j++)
    k.cyl([0x39725a,0x4a8867,0x68a977][j], x,y+(16+j*9)*s,z,.8*s,(12-j*2.7)*s,16*s,7)
}

export function horizon(scene, ocean, groundY) {
  const k = kit()
  k.box(ocean,0,groundY-20,-60,1800,31,1000)
  k.ball(0xffe6aa,230,75,-270,37)
  for (const [i,cx,cy,cz] of [[0,-272,65,-220],[1,-114,88,-290],[2,118,72,-310],[3,290,91,-350]]) {
    for (let j=0;j<5;j++) k.ball(0xe4faf7,cx+j*16,cy+Math.sin(j)*5,cz+i*6,28,8+j%3*3,10)
  }
  scene.add(k.bake())
}

export function rockIsland(k,x,y,z,width,height,depth,grass=0x75a772) {
  k.stone(0x756e72,x,y-height*.65,z,width*.88,height,depth,.67)
  k.stone(0x9b8270,x,y-height*.3,z,width,height*.64,depth*1.04,.32)
  k.cyl(grass,x,y-4,z,1,1.04,8,12,.0,.13).scale.set(width,1,depth)
}
