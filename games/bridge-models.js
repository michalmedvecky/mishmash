import * as T from '../demo/vendor/three.module.min.js'
import { kit } from './scenery.js'

export function beetle() {
  const group = new T.Group()
  const k = kit()
  const amber = 0xffbd36, gold = 0xffdb63, dark = 0x653a28
  k.ball(dark, -.09, .27, 0, .35, .18, .212)
  for (const side of [-1, 1]) {
    const z = .086 * side
    k.ball(amber, -.14, .362, z, .348, .179, .129)
    k.ball(gold, -.19, .492, z * 1.15, .137, .042, .055)
    for (let i = 0; i < 3; i++) {
      k.ball(0x884222, -.30 + i * .116, .391 + i * .026, side * .196, .044, .044, .026)
    }
  }
  k.ball(0xe9a33b, .174, .315, 0, .177, .152, .178)
  k.ball(gold, .305, .335, 0, .152, .126, .161)
  k.ball(dark, .447, .291, 0, .021, .014, .035)
  for (const side of [-1, 1]) {
    k.ball(0xfff8dd, .375, .371, side * .112, .076, .083, .058)
    k.ball(0x302525, .415, .378, side * .146, .042, .051, .027)
    k.ball(0xffffff, .430, .402, side * .163, .014, .016, .009)
    k.ball(0xf48d5d, .387, .306, side * .135, .033, .018, .017)
    const base = [.32, .423, side * .088]
    const bend = [.369, .545, side * .155]
    const tip = [.448, .626, side * .18]
    k.beam(dark, base, bend, .014)
    k.beam(dark, bend, tip, .012)
    k.ball(amber, ...tip, .024)
  }
  group.add(k.bake())
  const legs = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = kit()
      const reach = (1 - i) * .095
      const knee = [reach * .7, -.079, side * .078]
      const toe = [reach, -.206, side * .115]
      leg.beam(dark, [0, 0, 0], knee, .023)
      leg.ball(0xb46d2e, ...knee, .025)
      leg.beam(dark, knee, toe, .018)
      leg.ball(dark, toe[0] + .023, toe[1], toe[2], .036, .015, .019)
      const mesh = leg.bake()
      mesh.position.set(.182 - i * .191, .221, side * .136)
      group.add(mesh)
      legs.push(mesh)
    }
  }
  group.userData.walk = t => {
    legs.forEach((leg, i) => {
      const swing = Math.sin(t * 16 + i * Math.PI)
      leg.rotation.y = swing * .38
      leg.rotation.z = Math.max(0, swing) * (i < 3 ? .23 : -.23)
    })
  }
  return group
}

export function ferry() {
  const group = new T.Group()
  const k = kit()
  const hull = (color, y, height, scale) => {
    const outline = [[-.31,.69],[.31,.69],[.39,.45],[.395,-.32],[.27,-.55],[0,-.74],[-.27,-.55],[-.395,-.32],[-.39,.45]]
    const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x * scale, -z * scale * 1.034)))
    const geometry = new T.ExtrudeGeometry(shape, {depth:height, bevelEnabled:true, bevelThickness:.021, bevelSize:.018, bevelSegments:1})
    geometry.rotateX(-Math.PI / 2)
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({color, roughness:.74}))
    mesh.position.y = y
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  hull(0xbc4d2a, -.082, .137, .89)
  hull(0xf38937, .038, .132, .94)
  hull(0xffc478, .166, .022, .925)
  k.box(0xd76b36, 0,.255,.025,.486,.15,.51)
  k.box(0xffebbd, 0,.403,.025,.467,.244,.48)
  k.box(0xdf6335, 0,.544,.025,.533,.065,.55)
  k.box(0xed8850, 0,.586,.025,.466,.029,.48)
  for (const x of [-.126, .126]) {
    k.box(0xa05637, x,.424,-.221,.184,.146,.018)
    k.box(0x73c1c5, x,.428,-.234,.143,.111,.014)
    k.box(0xb8e6e3, x-.044,.443,-.242,.022,.064,.007,0,0,-.22)
  }
  for (const side of [-1,1]) {
    k.box(0xa05637, side*.238,.418,.026,.014,.134,.267)
    k.box(0x60abb4, side*.248,.421,.026,.014,.099,.223)
    k.box(0xffebbd, side*.257,.423,.022,.014,.113,.028)
    k.ring(0xffe6bc,side*.365,.242,.426,.068,.018,0,Math.PI/2)
  }
  k.cyl(0xa04d35,.100,.662,.165,.053,.065,.146,12)
  k.cyl(0x5c4640,.100,.738,.165,.067,.067,.029,12)
  k.cyl(0x84533a,0,.481,.566,.013,.018,.645,8)
  k.ball(0xffd457,0,.807,.566,.021)
  k.box(0xffd457,.092,.744,.566,.167,.112,.018,0,0,-.10)
  k.cyl(0xa9704b,0,.224,-.507,.028,.034,.071,8)
  group.add(k.bake())
  return group
}

export function banks() {
  const k = kit()
  let seed = 17293
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (const side of [-1, 1]) {
    const x = 5.44 * side
    k.box(0x81786e,x,.83,0,1.92,1.86,5.5)
    k.box(0x9b8064,x,1.78,0,1.92,.17,5.5)
    k.box(0x8caa53,x,1.9325,0,1.92,.135,5.5)
    k.box(0xdcb279,x,1.994,0,1.92,.015,1.60)
    for (let i = 0; i < 37; i++) {
      const z = (rand() - .5) * 5.49
      const y = .092 + rand() * 1.64
      k.stone([0x9d8b77,0x897c71,0xaf9981,0x766e68][i % 4],
        side * (4.53 + rand() * .11), y, z, .16 + rand() * .21, .074 + rand() * .23, .15 + rand() * .31, rand() * 6)
    }
    for (let i = 0; i < 45; i++) {
      const tx = side * (4.56 + rand() * 1.73)
      const z = (rand() - .5) * 5.3
      if (Math.abs(z) < .81) {
        k.stone(0xc39664,tx,2.008,z,.024 + rand() * .040,.009,.023,i)
        continue
      }
      const green = [0x668940,0xa7ba57,0x547b46][i % 3]
      for (let blade = -1; blade <= 1; blade++) {
        const height = .044 + rand() * .095
        k.cyl(green, tx + blade * .026, 2 + height / 2, z, 0, .019, height, 4, .14, i, blade * -.29)
      }
      if (i % 4 === 0) k.ball(i % 8 ? 0xf6d687 : 0xf4eee0,tx,2.098,z,.032,.019,.032)
      if (i % 7 === 0) k.stone(0xc1aa88,tx,2.028,z,.091,.065,.081,i)
    }
    for (const [offset,z,size] of [[.98,-1.34,.83],[1.45,-2.14,1.05],[.45,-2.41,.63],[1.58,2.04,.71]]) {
      const tx = side * (4.48 + offset)
      k.cyl(0x825c40,tx,2+.161*size,z,.043*size,.064*size,.322*size,7)
      for (let i = 0; i < 3; i++) {
        const r = (.254 - .052*i)*size
        k.cyl([0x4f7a45,0x658e4a,0x86a75a][i],tx,2+(.329+i*.152)*size,z,.01,r,.33*size,7,.08,i*.51)
      }
    }
  }
  k.cyl(0xb78251,5.64,2.392,-.71,.017,.024,.784,10)
  k.ball(0xffda49,5.64,2.798,-.71,.035)
  k.box(0xffd244,5.84,2.664,-.71,.39,.217,.024,0,0,-.067)
  k.box(0xffeb8c,5.83,2.726,-.691,.336,.021,.015,0,0,-.067)
  return k.bake()
}
