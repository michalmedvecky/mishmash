import * as T from '../demo/vendor/three.module.min.js'
import { kit } from './scenery.js'
import { diorama } from './diorama.js'

const inks = [0x56d3e2, 0xf0af57]
const bedX = [-3.55, 0, 3.55]
const tankX = [-3.55, 3.55]

export function waterScene(stage, signal, names, workshop = false) {
  const view = diorama(stage, signal, { width: 12, angle: 34, centerY: .84, background: 0x9edcda })
  if (!view) return
  const k = kit()
  k.box(0x9a775e, 0, -.48, .1, 11.6, .69, 7.6)
  k.box(0x8caa64, 0, -.05, .1, 11.65, .25, 7.6)
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? -1 : 1) * (5.16 + (i % 3)*.17)
    const z = -3.2 + i*.42
    k.stone(i % 3 ? 0x94bc65 : 0xe7be6d, x,.13,z,.16,.13,.17,i)
    k.beam(0x527b48,[x,.04,z],[x+.075,.24,z],.024)
  }
  tankX.forEach((x, i) => {
    const z = -2.52
    for (const dx of [-.61,.61]) for (const dz of [-.35,.35]) {
      k.cyl(0x856548, x+dx,.37,z+dz,.052,.09,.75,7)
      k.box(0xc8915e, x+dx,.06,z+dz,.27,.12,.27)
    }
    k.cyl(i ? 0x466e76 : 0x487a85,x,1.07,z,.91,.81,.69,16)
    for (const y of [.76, 1.03, 1.42]) k.ring(0x9dbfc0,x,y,z,y < .8 ? .82 : .89,.053,Math.PI/2)
    k.cyl(inks[i],x,1.39,z,.82,.82,.043,20)
    k.cyl(0xf4d087,x+.32,1.46,z-.23,.16,.16,.052)
    k.beam(0x546a70,[x,.82,z],[x,.82,-1.23],.125)
  })
  const greens = [[0x559451,0x88b95c], [0x618b4f,0x97a55c], [0x5d927e,0x88b6a0]]
  bedX.forEach((x, i) => {
    const z = 2.25
    k.box(0x9d6947,x,.17,z,2.77,.35,1.30)
    for (const dz of [-.62,.62]) k.box(0xc49163,x,.35,z+dz,2.83,.19,.12)
    for (const dx of [-1.34,1.34]) k.box(0xe4b486,x+dx,.35,z,.12,.19,1.30)
    k.box(0x6a4d39,x,.34,z,2.62,.08,1.13)
    for (let plant = 0; plant < 10; plant++) {
      const px = x+(plant%5-2)*.47
      const pz = z+(Math.floor(plant/5)-.5)*.49
      const h = .46 + .08 * (plant % 3)
      k.beam(0x597154,[px,.34,pz],[px+.035,h+.12,pz],.024)
      for (let leaf = 0; leaf < 4; leaf++) {
        const part = k.ball(greens[i][leaf%2], px + (leaf % 2 ? -.10 : .10), h + .038 * leaf, pz, .14 - i*.015, .048, .075 + i*.011)
        part.rotation.z = leaf % 2 ? -.37 : .36
      }
      if (i === 1) k.ball(0xebbcda, px, h+.16, pz,.045)
    }
  })
  view.scene.add(k.bake())
  const furniture = new T.Group()
  view.scene.add(furniture)
  let streamTime
  let particles = []
  view.frame = (time) => {
    if (!particles.length) return
    streamTime ??= time
    const elapsed = time - streamTime
    particles.forEach(({ mesh, curve, offset }) => {
      const t = elapsed * 1.8 - offset
      mesh.visible = t >= 0 && t <= 1
      if (mesh.visible) mesh.position.copy(curve.getPointAt(t))
    })
  }
  function valve(group, letter, x, y, z, open) {
    const k = kit()
    k.cyl(0x586e73, x,y-.04,z,.23,.23,.13)
    k.cyl(open ? 0x5acbae : 0xd38669, x,y+.05,z,.20,.20,.09)
    k.box(0xffecc0, x,y+.115,z,open?.34:.07,.07,open?.07:.31)
    group.add(k.bake(), view.label(letter, x, y+.22,z-.04,.25, '#fff0d4'))
  }
  function refresh() {
    const items = new Set()
    furniture.traverse((object) => {
      if (object.geometry && !object.isSprite) object.geometry.dispose()
      if (object.material) items.add(object.material)
    })
    for (const material of items) material.dispose()
    furniture.clear()
    particles = []
    streamTime = undefined
  }
  return ({ branches, valves, tanks, beds, animate }) => {
    refresh()
    const pipes = kit()
    for (const { source, bed, open, active } of branches) {
      const x = tankX[source], z = -.89 + .91 * source
      const endX = bedX[bed] + (source ? .13 : -.13)
      const points = [[x,.81,-1.3],[x,.81,z],[endX,.81,z],[endX,.81,1.52],[endX,.54,1.82]]
      const cleanPoints = points.filter((p, i) => i === 0 || p.some((v, j) => v !== points[i-1][j]))
      const color = active ? inks[source] : open && workshop ? (source ? 0xb0875c : 0x548e94) : 0x657879
      cleanPoints.forEach((point, i) => {
        if (i) pipes.beam(color, cleanPoints[i-1], point, .086, 10)
        pipes.ball(i === cleanPoints.length-1 ? 0x9fae9a : color, ...point, .092)
      })
      if (active && animate) {
        const curve = new T.CurvePath()
        for (let i = 1; i < cleanPoints.length; i++) {
          curve.add(new T.LineCurve3(
            new T.Vector3(...cleanPoints[i-1]).add(new T.Vector3(0,.085,0)),
            new T.Vector3(...cleanPoints[i]).add(new T.Vector3(0,.085,0)),
          ))
        }
        const geom = new T.SphereGeometry(.049, 8, 6)
        const material = new T.MeshBasicMaterial({ color: 0xe5ffff })
        for (let i = 0; i < 8; i++) {
          const mesh = new T.Mesh(geom,material)
          mesh.visible = false
          furniture.add(mesh)
          particles.push({ mesh, curve, offset: i*.048 })
        }
      }
    }
    furniture.add(pipes.bake())
    valves.forEach(({ letter, open, source, bed }) => {
      if (source != null) valve(furniture, letter,tankX[source],.91,-1.51,open)
      else valve(furniture, letter,bedX[bed],.88,1.33,open)
    })
    tanks.forEach((text, i) => {
      furniture.add(view.label(text,tankX[i],1.90,-2.16,workshop?.31:.42,'#fff5ce'))
    })
    beds.forEach((lines, i) => {
      furniture.add(view.label(names[i],bedX[i],.40,2.83,.38,'#fdf7d9'))
      lines.forEach(({ text, ink }, j) =>
        furniture.add(view.label(text,bedX[i],.06-j*.28,2.88,.34,ink)),
      )
    })
  }
}
