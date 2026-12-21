import * as T from '../demo/vendor/three.module.min.js'
import { kit } from './scenery.js'

function loft(k, sections, colorAt) {
  const count = 16
  const positions = [], colors = [], indices = []
  sections.forEach(([x, y, height, width], section) => {
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count
      const up = Math.cos(angle)
      positions.push(x, y + up * height, Math.sin(angle) * width)
      const color = colorAt(up, section)
      colors.push(color.r, color.g, color.b)
      if (section === sections.length - 1) continue
      const a = section * count + i
      const b = section * count + (i + 1) % count
      indices.push(a, b, a + count, b, b + count, a + count)
    }
  })
  k.surface(positions, indices, colors)
}

function fin(k, outline, peak, color) {
  const center = new T.Vector3()
  const points = outline.map(point => new T.Vector3(...point))
  points.forEach(point => center.add(point))
  center.divideScalar(points.length)
  const tip = new T.Vector3(...peak)
  const offset = tip.clone().sub(center)
  const normal = new T.Vector3()
  points.forEach((point, i) => {
    normal.add(point.clone().sub(center).cross(points[(i + 1) % points.length].clone().sub(center)))
  })
  const rim = normal.dot(offset) < 0 ? [...outline].reverse() : outline
  const positions = [...rim.flat(), ...peak, ...center.clone().sub(offset).toArray()]
  const tint = new T.Color(color)
  const colors = Array.from({length: rim.length + 2}, () => [tint.r, tint.g, tint.b]).flat()
  const indices = []
  rim.forEach((point, i) => {
    const next = (i + 1) % rim.length
    indices.push(i, next, rim.length, next, i, rim.length + 1)
  })
  k.surface(positions, indices, colors)
}

const fishPalettes = [
  [0xff8234, 0xffc951, 0xffefb5],
  [0x9265ed, 0xf985bc, 0xead6ff],
  [0x18b6af, 0xfadd64, 0xacffe1],
  [0xdb4779, 0xffad59, 0xffc8de],
  [0x398ddd, 0x66daf5, 0xffdf78]
]

export function fish(index = 0) {
  const group = new T.Group()
  const k = kit()
  const [body, accent, pale] = fishPalettes[index % fishPalettes.length]
  const stripes = [body, body, accent, accent, body, body, pale].map(color => new T.Color(color))
  const belly = new T.Color(pale)
  const tint = new T.Color()
  loft(k, [
    [-.203, 0, .018, .017], [-.143, 0, .07, .039], [-.083, 0, .106, .052],
    [-.047, 0, .112, .059], [.015, 0, .107, .064], [.11, 0, .077, .057],
    [.19, -.011, .002, .002]
  ], (up, section) => tint.copy(stripes[section]).lerp(belly, Math.max(0, -up) * .55))
  fin(k, [[-.18, 0, 0], [-.36, .116, 0], [-.322, 0, 0], [-.36, -.104, 0]],
    [-.297, 0, .022], accent)
  fin(k, [[.07, .075, 0], [-.076, .17, 0], [-.145, .053, 0]],
    [-.055, .103, .017], accent)
  for (const side of [-1, 1]) {
    const z = side * .054
    k.ball(0xfff9ec, .105, .027, z, .029, .028, .015)
    k.ball(0x172b42, .116, .028, z + side * .01, .016, .017, .011)
    k.ball(0xffffff, .12, .036, z + side * .018, .005)
    k.ball(accent, .025, -.028, z, .046, .022, .017).rotation.z = .35
  }
  group.add(k.bake())
  return group
}

export function dolphin() {
  const group = new T.Group()
  const k = kit()
  const blue = new T.Color(0x548db8)
  const back = new T.Color(0x4077aa)
  const belly = new T.Color(0xccecf1)
  const tint = new T.Color()
  loft(k, [
    [-.94, -.035, .043, .06], [-.72, -.045, .078, .077], [-.5, -.029, .134, .119],
    [-.27, 0, .214, .18], [.02, .014, .26, .222], [.3, .01, .251, .22],
    [.5, .012, .218, .19], [.64, .014, .156, .155], [.71, -.032, .077, .107],
    [.76, -.061, .001, .001]
  ], up => tint.copy(blue).lerp(back, Math.max(0, up) * .6).lerp(belly, Math.max(0, -up) ** 2))
  k.ball(0x6199c2, .794, -.051, 0, .252, .074, .111).rotation.z = -.095
  k.ball(0xb6dce9, .789, -.091, 0, .24, .047, .097).rotation.z = -.062
  fin(k, [[.213,.2,0], [.094,.364,0], [-.211,.463,0], [-.14,.323,0], [-.233,.169,0]],
    [-.064,.285,.06], 0x4a81b2)
  for (const side of [-1, 1]) {
    const oriented = outline => side === 1 ? outline : outline.map(([x, y, z]) => [x, y, -z]).reverse()
    fin(k, oriented([[-.87,-.034,0],[-.936,-.018,.217],[-1.09,-.028,.45],
      [-1.22,-.052,.5],[-1.174,-.061,.274],[-1.132,-.047,.078]]),
    [-1.055,-.005,side * .244], 0x568cb7)
    fin(k, oriented([[.255,-.12,.147],[.112,-.245,.36],[-.141,-.349,.485],
      [-.189,-.267,.32],[-.091,-.141,.135]]), [.036,-.207,side * .273], 0x5b94c0)
    k.ball(0x223650, .539,.057,side * .168,.064,.065,.037)
    k.ball(0xf6fdff, .555,.077,side * .195,.019,.019,.011)
    k.ball(0x8dbcd4, .399,-.058,side * .198,.065,.03,.021)
    for (const [a, b] of [
      [[.468,-.099,.185], [.528,-.125,.173]],
      [[.528,-.125,.173], [.619,-.141,.135]],
      [[.619,-.141,.135], [.73,-.125,.101]]
    ]) k.beam(0x376284, [a[0], a[1], a[2] * side], [b[0], b[1], b[2] * side], .009, 6)
  }
  group.add(k.bake())
  return group
}

export function treasure(index) {
  const group = new T.Group()
  const lid = new T.Group()
  const base = kit()
  const top = kit()
  const bronze = 0xb77a37, gold = 0xf7c464, wood = 0x743c26
  const boards = [0xa65a34, 0x94502d, 0xb56a3e]
  base.box(wood, 0,.045,0,1.08,.09,.69)
  base.box(0x4b2d25, 0,.095,0,.98,.08,.57)
  for (let i = 0; i < 3; i++) {
    const y = .123 + i * .108
    for (const side of [-1, 1]) {
      base.box(boards[i], side * .503,y,0,.075,.102,.665)
      base.box(boards[2 - i], 0,y,side * .303,.945,.102,.075)
    }
  }
  for (const y of [.039, .382]) {
    for (const side of [-1, 1]) {
      base.box(bronze, side * .537,y,0,.043,.053,.717)
      base.box(bronze, 0,y,side * .347,1.13,.053,.039)
    }
  }
  for (const x of [-.51, .51]) {
    for (const z of [-.331, .331]) {
      base.box(gold, x,.212,z,.105,.315,.049)
      for (const y of [.106,.306]) base.ball(0xffde9c, x,y,z * 1.08,.019)
    }
  }
  base.box(bronze, .552,.295,0,.047,.155,.132)
  base.box(gold, .582,.295,0,.018,.1,.092)
  base.ball(0x352926, .595,.31,0,.01,.018,.017)
  base.box(0x352926, .597,.29,0,.011,.026,.014)

  base.box(0xcf8e28, 0,.212,0,.85,.117,.49)
  for (let i = 0; i < 31; i++) {
    const x = ((i * 13) % 31 / 30 - .5) * .82
    const z = ((i * 7) % 31 / 30 - .5) * .48
    const y = .268 + .077 * (1 - 1.7 * Math.abs(x) - 2 * Math.abs(z))
    const radius = .045 + i % 4 * .006
    base.cyl(i % 3 ? 0xfbc64d : 0xe7a629, x,y,z,radius,radius,.019,12,
      Math.sin(i * 6) * .31, 0, Math.cos(i * 3) * .25)
  }

  // Each find has a distinct keepsake resting on top of the coins.
  if(index===0){
    base.ball(0xc8faff,.06,.47,0,.16)
    base.ball(0xffffff,.168,.578,.045,.035)
  } else if(index===1){
    for(let i=-3;i<=3;i++){
      const a=i*.26
      base.ball(i%2 ? 0xf66d34 : 0xffb74b,.09,.46,Math.sin(a)*.11,.07,.07,.18).rotation.y=a+Math.PI/2
    }
  } else if(index===2){
    base.cyl(0xa4642e,0,.416,0,.21,.21,.08,16)
    base.cyl(0x134257,0,.46,0,.18,.18,.02,16)
    base.beam(0xff5142,[0,.49,0],[.12,.49,.09],.025)
    base.beam(0xffead1,[0,.49,0],[-.12,.49,-.09],.025)
  } else if(index===3){
    for(let i=0;i<5;i++){
      const a=2*i*Math.PI/5
      base.beam(0x38afff,[0,.42,0],[.22*Math.cos(a),.48,.22*Math.sin(a)],.064)
    }
    base.ball(0x0667d1,0,.48,0,.1)
  } else {
    base.ring(gold,-.15,.47,0,.055,.022,Math.PI/2)
    base.beam(gold,[-.1,.47,0],[.2,.47,0],.028)
    for(const s of [-1,1]){
      base.beam(gold,[.2,.47,0],[.09,.47,s*.14],.028)
      base.beam(gold,[0,.47,0],[0,.47,s*.095],.021)
    }
  }
  lid.position.set(-.546,.409,0)
  const lidWidth = 1.092
  const curve = x => .045 + Math.sin(x / lidWidth * Math.PI) * .237
  for (let i = 0; i < 9; i++) {
    const left = i * lidWidth / 9
    const right = (i + 1) * lidWidth / 9
    const slope = Math.atan2(curve(right) - curve(left), right - left)
    const length = Math.hypot(right - left, curve(right) - curve(left))
    const x = (left + right) / 2
    const y = (curve(left) + curve(right)) / 2
    top.box(boards[i % 3], x,y,0,length,.052,.678,0,0,slope)
    for (const side of [-1, 1]) {
      top.box(bronze, x,y + .027,side * .315,length + .016,.029,.082,0,0,slope)
      top.box(wood, x,y / 2,side * .321,lidWidth / 9 + .001,y,.022)
    }
  }
  for (const z of [-.226,.226]) {
    base.beam(gold, [-.557,.409,z - .065],[-.557,.409,z + .065], .034)
    top.box(bronze, .063,.055,z,.121,.046,.09,0,0,.31)
  }
  top.box(gold, 1.078,.049,0,.086,.055,.107,0,0,-.52)
  lid.add(top.bake())
  group.add(base.bake(), lid)
  group.userData.open = u => { lid.rotation.z = T.MathUtils.clamp(u, 0, 1) * 1.86 }
  return group
}
