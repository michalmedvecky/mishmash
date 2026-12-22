import * as T from '../demo/vendor/three.module.min.js'
import { kit } from './scenery.js'
import { ocean, swell } from './ocean.js'
import { diorama } from './diorama.js'
import { drawLens } from './home/icons.js'

export function raftScene(stage, signal, { cargo, slots, anchor, tank, shallow, limit, storyLens }) {
  const view = diorama(stage, signal, { width: 12, angle: 26, centerY: .9, background: 0x9bdde3 })
  if (!view) return
  const sea = ocean([[-4.8, -3.4], [4.8, -3.4]])
  view.scene.add(sea)
  const banks = kit()
  for (const x of [-5, -2.6, 2.8, 5]) {
    banks.stone(0x77955d, x, -.24, -4.3, 1.65, .64, .88, x)
    for (let i = 0; i < 4; i++) {
      const px = x + (i - 1.5) * .38
      const h = .46 + .12 * (i % 3)
      banks.cyl(0x8c6441, px, .49, -4.3, .035, .06, .38, 6)
      banks.cyl(i % 2 ? 0x487757 : 0x688f4e, px, .65 + h / 3, -4.3, .035, .24, h, 7)
    }
  }
  if (shallow) {
    for (let i = 0; i < 8; i++) {
      banks.stone(i % 2 ? 0xe7bd87 : 0xb79176, shallow * (4.1 + (i % 4) * .38), .04, 1.12 + Math.floor(i / 4) * .55, .28, .13 + .09 * (i % 3), .25, i)
    }
    view.label('Mělčina · max. ' + limit, shallow * 4.65, .45, 2.2, .34)
  }
  view.scene.add(banks.bake())
  const raft = new T.Group()
  view.scene.add(raft)
  const deck = kit()
  for (let row = 0; row < 7; row++) {
    const z = (row - 3) * .25
    deck.cyl([0xa65d39, 0xc07d48, 0xae663a][row % 3], 0, .13, z, .158, .158, 7.28, 12, 0, 0, Math.PI / 2)
    for (const x of [-3.61, 3.61]) deck.cyl(0xe4b577, x, .13, z, .107, .107, .12, 12, 0, 0, Math.PI / 2)
  }
  for (const x of [-3.25, 0, 3.25]) {
    deck.box(0xd39b59, x, .29, 0, .14, .105, 1.8)
    for (const z of [-.68, .68]) deck.ring(0xffdaaa, x, .26, z, .175, .025, 0, Math.PI / 2)
  }
  for (const slot of slots) {
    deck.cyl(0x38504a, slot * .99, .32, .78, .192, .192, .06)
    raft.add(view.label(String(Math.abs(slot)), slot * .99, .39, .87, .28, '#fff0b6', '#314c48'))
  }
  if (anchor) {
    const x = Math.sign(anchor) * 3.94
    deck.beam(0xe0b75e, [x, -.26, .03], [x, .41, .03], .053)
    deck.ring(0xe0b75e, x, .44, .03, .14, .043)
    deck.ring(0xe0b75e, x, -.16, .03, .21, .033)
    deck.box(0xd4a652, x, .16, .03, .38, .075, .082)
    raft.add(view.label('+' + Math.abs(anchor), x, .8, .03, .31, '#fff2bf'))
  }
  let water
  const tankLabels = []
  if (tank) {
    const x = tank * .99
    deck.box(0x275666, x, .11, 1.06, .66, .72, .36)
    deck.box(0x629ca8, x, -.19, 1.16, .7, .12, .39)
    deck.box(0x8ec5bd, x, .47, 1.06, .67, .10, .36)
    water = new T.Mesh(new T.BoxGeometry(.53, .49, .08), new T.MeshStandardMaterial({ color: 0x44d0df }))
    water.position.set(x, .12, 1.27)
    raft.add(water)
    for (let i = 0; i < 4; i++) {
      tankLabels.push(view.label(i + ' l', x, -.36, 1.52, .31))
      raft.add(tankLabels[i])
    }
  }
  raft.add(deck.bake())
  const loads = cargo.map(({ key, mass, color }) => {
    const load = new T.Group(), k = kit()
    if (key === 'crate') {
      k.box(0x9e5e37, 0, .65, -.05, .73, .67, .64)
      for (let i = 0; i < 4; i++) k.box(color, (i - 1.5) * .177, .65, .255, .16, .63, .075)
      for (const y of [.39, .87]) k.box(0xd18741, 0, y, .30, .74, .10, .07)
      k.box(0xeaa75e, 0, .64, .34, .075, .69, .06, 0, 0, .7)
    } else if (key === 'stone') {
      k.stone(color, 0, .61, -.08, .39, .35, .37, 1.2)
      k.stone(0x697f89, .14, .49, .17, .23, .15, .12, .8)
    } else {
      k.cyl(0xc28648, 0, .51, -.06, .34, .25, .38, 12)
      for (const y of [.4, .49, .59, .69]) k.ring(0xf0bc71, 0, y, -.06, .25 + (y - .38) * .3, .025, Math.PI / 2)
      k.ring(0x986039, 0, .68, -.06, .275, .029)
      if (storyLens) load.add(view.glyph(drawLens, 0, .68, .3, .53))
      else for (let i = 0; i < 6; i++) k.ball(i % 2 ? 0x73a94e : 0xf0ac41, .21 * Math.sin(i), .72, -.05 + .21 * Math.cos(i), .08)
    }
    load.add(k.bake(), view.label(String(mass), 0, 1.20, .09, .3, '#fff6db'))
    raft.add(load)
    return load
  })
  let currentLabel
  let lastCurrent = ''
  let targetX = 0, targetTilt = 0
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  view.frame = (time) => {
    sea.userData.time(reduced ? 0 : time)
    raft.position.y = reduced ? 0 : swell(raft.position.x, 0, time)
    raft.position.x += (targetX - raft.position.x) * (reduced ? 1 : .16)
    raft.rotation.z += (targetTilt - raft.rotation.z) * (reduced ? 1 : .18)
  }
  return ({ positions, ballast, tilt, travelled, current }) => {
    loads.forEach((load, i) => {
      load.position.x = positions[i] * .99 + (i - 1) * .13
      load.position.z = (i - 1) * -.23
    })
    if (water) {
      water.visible = ballast > 0
      water.scale.y = ballast / 3
      water.position.y = -.13 + .245 * ballast / 3
      tankLabels.forEach((label, i) => { label.visible = ballast === i })
    }
    targetX = travelled ? .57 : 0
    targetTilt = -tilt * Math.PI / 180
    if (current !== lastCurrent) {
      lastCurrent = current
      if (currentLabel) {
        currentLabel.removeFromParent()
        currentLabel.material.dispose()
      }
      currentLabel = current ? view.label(current, 0, 2.85, -.95, .42, '#d5faff') : null
    }
  }
}
