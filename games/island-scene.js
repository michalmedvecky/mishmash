import * as T from '../demo/vendor/three.module.min.js'
import { kit, island } from './scenery.js'
import { ocean, swell } from './ocean.js'
import { diorama } from './diorama.js'

const home = [-4.7, 1.65]
const sites = [[-1.6, .75], [.45, -2.35], [3.8, -.3]]
const wood = 0x9a573d
const brass = 0xf3b84b

function vehicle() {
  const group = new T.Group()
  const make = (draw) => {
    const k = kit()
    draw(k)
    const mesh = k.bake()
    group.add(mesh)
    return mesh
  }
  const bases = [
    make((k) => {
      for (let i = 0; i < 4; i++) k.box(i % 2 ? 0xf2bd7a : 0xe9a969, 0, .13, (i - 1.5) * .145, 1.04, .13, .14)
      for (const x of [-.36, .34]) k.box(wood, x, .09, 0, .067, .12, .62)
    }),
    make((k) => {
      k.ball(0x169b98, 0, .12, 0, .59, .19, .32)
      k.ball(0x67c7b9, .02, .25, 0, .53, .077, .28)
      k.box(wood, -.07, .27, 0, .13, .064, .48)
    }),
    make((k) => {
      k.box(0x70b6c0, 0, .26, 0, 1.04, .16, .63)
      for (const x of [-.31, .31]) for (const z of [-.32, .32]) {
        k.cyl(0x2a364c, x, .13, z, .155, .155, .12, 12, Math.PI / 2)
        k.cyl(brass, x, .13, z * 1.2, .07, .07, .035, 8, Math.PI / 2)
      }
    }),
  ]
  const tops = [
    make((k) => {
      k.cyl(wood, -.11, .65, 0, .025, .036, .89, 8)
      k.surface([-.08,.38,.015, .42,.41,.015, -.08,1.05,.015], [0,1,2,2,1,0],
        Array.from({ length: 3 }, () => new T.Color(0xffcf72).toArray()).flat())
      k.ball(brass, -.11, 1.12, 0, .05)
      k.beam(wood, [-.1,.38,0], [.45,.38,0], .025)
    }),
    make((k) => {
      k.ball(0xf5c265, -.08, .53, 0, .23, .065, .79)
      k.box(0x148984, -.08, .39, 0, .14, .23, .20)
      for (const z of [-.63, .63]) k.ball(0xf38751, -.08, .54, z, .18, .061, .12)
    }),
    make((k) => {
      k.ball(0x29b4a2, -.09, .94, 0, .39, .39, .33)
      for (const z of [-.15, .15]) k.beam(wood, [-.08,.32,z*.6], [-.08,.72,z], .017)
      for (const x of [-.21, .03]) k.ring(0xffde86, x, .94, 0, .327, .023, 0, Math.PI / 2)
    }),
  ]
  const rotor = make((k) => {
    k.box(0xf4d078, 0, 0, 0, .045, .48, .095, .23)
    k.box(0xe4ac4b, 0, 0, 0, .045, .095, .48)
    k.ball(0x67414a, 0, 0, 0, .082)
  })
  rotor.position.set(-.65, .34, 0)
  const drives = [
    make((k) => k.beam(wood, [-.46,.34,0], [-.66,.34,0], .05)),
    make((k) => {
      for (const z of [-1, 1]) {
        k.beam(wood, [.25,.37,.22*z], [-.36,.055,.70*z], .035)
        k.box(0xe4ab60, -.38, .08, .67*z, .23, .067, .18, 0, z*.55)
      }
    }),
    make((k) => {
      k.box(0x416174, -.35, .39, 0, .25, .24, .33)
      for (const z of [-.11, 0, .11]) k.box(0xa6c8c0, -.35, .52, z, .22, .05, .047)
      k.cyl(brass, -.44, .55, .13, .035, .035, .21)
    }),
  ]
  const crate = make((k) => {
    k.box(0xc37a47, .28, .38, .17, .27, .24, .24)
    k.box(0xf5bf70, .28, .39, .30, .32, .05, .04, 0, 0, .65)
    k.box(0xf5bf70, .28, .39, .30, .32, .05, .04, 0, 0, -.65)
  })
  const select = (meshes, index) => meshes.forEach((mesh, i) => { mesh.visible = i === index })
  return {
    group, rotor,
    update(values, parcel) {
      select(bases, values.body)
      select(tops, values.top)
      select(drives, values.drive)
      rotor.visible = values.drive === 0
      crate.visible = parcel
    },
  }
}

function destination(index) {
  const mesh = island('voyage', [1, 2, 6][index], 1)
  mesh.scale.setScalar(index === 1 ? .78 : .84)
  const details = kit()
  if (index === 0) {
    for (const z of [0, .2, .4, .6]) details.box(0xa56a43, 0, .05, z, 1.16, .12, .18)
    for (const x of [-.51, .51]) details.cyl(0xe2af68, x, .16, .6, .045, .055, .38)
    details.box(0x477d81, -.27, .19, -.19, .45, .29, .45)
    details.cyl(0xe09561, -.27, .41, -.19, 0, .35, .23, 4, 0, Math.PI/4)
  } else if (index === 1) {
    for (let i = 0; i < 5; i++) details.cyl(i % 2 ? 0xd86955 : 0xffe6bf, 0, .12 + i*.20, 0, .28-i*.025, .30-i*.025, .21)
    details.cyl(brass, 0, 1.1, 0, .18, .18, .19)
    details.cyl(0x244b66, 0, 1.27, 0, 0, .26, .21)
    details.ball(0xffefb4, 0, 1.39, 0, .049)
  } else {
    for (const z of [.05, .46, .87]) {
      details.box(wood, 0, .12, z, 1.15, .22, .30)
      for (let i = -2; i < 3; i++) {
        details.ball(0x619c4e, i*.21, .28, z, .096, .13, .091)
        details.ball(i % 2 ? 0xf6a85b : 0xe6ca55, i*.21, .36, z+.04, .062)
      }
    }
  }
  const group = new T.Group()
  group.add(mesh, details.bake())
  return group
}

function passage(center, skill) {
  const k = kit()
  if (skill === 0) {
    for (let i = 0; i < 7; i++) {
      const x = center + (i % 4 - 1.5)*.81, z = (i < 4 ? -.64 : 1.05) + .1*(i % 2)
      k.ball(0x66d4d0, x, .044, z, .24, .034, .065)
      k.ball(0xc8f4e3, x+.12, .063, z+.04,.14,.026,.051)
    }
  } else if (skill === 1) {
    for (let i = 0; i < 3; i++) {
      const x = center + (i - 1)*1.13
      const y = 1.53 + .22*(i % 2)
      for (let j = -1; j <= 1; j++) k.ball(0xeefff2,x+j*.23,y+(j?0:.1),-1.42,.25,.16,.17)
    }
  } else {
    k.box(0xa58c67, center, -.08, .35, 4.84, .34, 1.09)
    k.box(0xe4c28e, center, .13, .35, 4.86,.13,.98)
    for (let i = 0; i < 10; i++) {
      const x = center + (i - 4.5)*.49
      k.box(0xf8e2ac,x,.2,.35,.23,.012,.055)
      k.stone(0x99a56f,x,.18,.84,.16,.105,.15,i)
    }
  }
  return k.bake()
}

export function islandScene(stage, signal, destinations, journey = false) {
  const view = diorama(stage, signal, { width: 12, angle: journey ? 35 : 48, centerY: .64, background: 0x91d9e8 })
  if (!view) return
  const sea = ocean(journey ? [[0, .3], [4.85, .3], [-4.65,.3]] : [home, ...sites])
  view.scene.add(sea)
  const machine = vehicle()
  view.scene.add(machine.group)
  const dynamicLabels = new Map()
  function label(key, text, x, y, z, size, ink) {
    const old = dynamicLabels.get(key)
    if (old?.text === text) return
    if (old) {
      old.sprite.removeFromParent()
      old.sprite.material.dispose()
    }
    const sprite = view.label(text, x, y, z, size, ink)
    dynamicLabels.set(key, { text, sprite })
  }
  const dots = Array.from({length: 19}, () => {
    const dot = new T.Mesh(new T.SphereGeometry(.052, 6, 5), new T.MeshBasicMaterial({ color: 0xffdfa0 }))
    view.scene.add(dot)
    return dot
  })
  const origin = island('voyage', 1, 1)
  origin.scale.setScalar(.68)
  origin.position.set(journey ? -5.15 : home[0], .04, journey ? .3 : home[1] + .55)
  view.scene.add(origin)
  const lands = destinations.map(({ name }, i) => {
    const land = destination(i)
    const [x,z] = journey ? [4.7,.26] : sites[i]
    land.position.set(x, .07, z)
    view.scene.add(land)
    if (!journey) view.label(name, x, .43, z + 1.21, .39, '#fff0cc')
    return land
  })
  let goalRing
  if (!journey) {
    goalRing = new T.Mesh(new T.TorusGeometry(1.02, .036, 7, 42), new T.MeshBasicMaterial({ color: 0xffd77d }))
    goalRing.rotation.x = -Math.PI / 2
    view.scene.add(goalRing)
  }
  let stopCrate
  const passages = journey ? [-2.4,2.4].map((center) => [0,1,2].map((skill) => passage(center,skill))) : []
  if (journey) view.scene.add(...passages.flat())
  if (journey) {
    const k = kit()
    for (let i = -4; i <= 4; i++) k.box(0xd19a61, i * .18, .24, .26, .17, .13, 1.04)
    for (const x of [-.72,.72]) for (const z of [-.18,.68]) k.cyl(wood, x,.13,z,.057,.063,.56)
    view.scene.add(k.bake())
    const crate = kit()
    crate.box(0xe4a460, 0, .48, .05, .43, .35, .38)
    crate.box(wood, 0, .49, .248, .41, .049, .045, 0,0,.62)
    stopCrate = crate.bake()
    view.scene.add(stopCrate)
    view.label('Zastávka', 0,.39,1.58,.34,'#fff0cc')
  }
  let x, z, height, moving
  view.frame = (time) => {
    sea.userData.time(time)
    if (x == null) return
    machine.group.position.set(x, height + swell(x,z,time), z)
    if (moving) machine.rotor.rotation.x = time * 28
  }
  return ({ values, progress, legs, cost, budget, penalty, parcel }) => {
    const goal = values.goal
    moving = progress > 0 && progress < 1
    machine.update(values, Boolean(parcel && progress >= .5))
    if (journey) {
      const current = legs[progress >= .5 ? 1 : 0]
      x = -4.85 + 9.55 * progress
      z = .35
      height = .28 + Math.sin(Math.PI * (progress * 2 % 1)) * (current.skill === 1 ? 1.15 : .17)
      lands.forEach((land, i) => { land.visible = i === goal })
      stopCrate.visible = Boolean(parcel && progress < .5)
      legs.forEach(({ skill, need, have }, i) => {
        passages[i].forEach((mesh, kind) => { mesh.visible = kind === skill })
        label('leg' + i, destinations[skill].skill + ' · ' + have + ' / ' + need + ' bodů',
          i ? 3.26 : -3.26, 2.73, -.85, .40, have < need ? '#ffd0bd' : '#dcffd9')
      })
      label('cost', cost + ' / ' + budget + ' mincí', 0, 2.22, -.82, .37, '#ffdc88')
      label('goal', destinations[goal].name, 4.7, .43, 1.58, .34, '#fff0cc')
      if (parcel) label('parcel', 'Zásilka −' + penalty, 0, .08, 2.02, .31, '#fff0cc')
    } else {
      const [tx,tz] = sites[goal]
      goalRing.position.set(tx, .124, tz)
      x = home[0] + (tx-home[0])*progress
      z = home[1] + (tz-home[1])*progress
      height = .24 + Math.sin(Math.PI * progress)*.82
    }
    dots.forEach((dot, i) => {
      const t = (i + 1) / (dots.length + 1)
      const [startX,startZ] = journey ? [-4.85,.35] : home
      const [endX,endZ] = journey ? [4.7,.35] : sites[goal]
      dot.position.set(startX+(endX-startX)*t, .12, startZ+(endZ-startZ)*t)
    })
  }
}
