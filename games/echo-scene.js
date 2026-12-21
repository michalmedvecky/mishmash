import * as T from '../demo/vendor/three.module.min.js'
import { diorama } from './diorama.js'
import { kit } from './scenery.js'

const channels = {
  sample: { light: 0xffc54f, pale: '#ffe092', name: 'Vzor', z: -1.32 },
  mine: { light: 0x53ead1, pale: '#9cfcec', name: 'Tvoje tóny', z: 1.21 },
}

function cabinet(scene) {
  const k = kit()
  k.box(0x362737,0,-.55,0,10.84,.49,5.55)
  k.box(0x9c5e42,0,-.325,0,11.02,.18,5.65)
  k.box(0xb57951,0,-.218,0,10.88,.085,5.54)
  k.box(0x294052,0,-.137,0,8.20,.13,5.13)
  k.box(0x456479,0,-.047,0,8.04,.046,4.96)
  for (const x of [-5.25, 5.25]) for (const z of [-2.57, 2.57]) {
    k.cyl(0xdac6a0,x,-.163,z,.066,.071,.04,10)
    k.box(0x806650,x,-.137,z,.076,.008,.016,0,.7,0)
  }
  for (const x of [-5.27,5.27]) for (let i=0; i<7; i++) {
    k.box(0x704835,x,-.19,-1.7+i*.49,.035,.01,.23)
  }
  for (const x of [-4.62,4.62]) for (const z of [-1.72,.1,1.77]) {
    k.cyl(0x314454,x,-.14,z,.23,.26,.12,16)
    k.cyl(z===.1?0xe5ae63:0x8598a2,x,-.035,z,.17,.19,.15,16)
    k.box(0x263645,x,.046,z-.074,.025,.01,.12)
  }
  scene.add(k.bake())
}

function speaker(scene, x, z, tint) {
  const k = kit()
  k.box(0x704b47,x,.285,z,1.16,.93,1.37)
  k.box(0x263243,x,.308,z+.69,1.055,.806,.057)
  k.box(0xba866c,x,.763,z,1.21,.062,1.41)
  k.ring(0x684d51,x,.325,z+.739,.307,.040)
  k.ring(0x394756,x,.325,z+.750,.241,.043)
  k.cyl(0x1b253b,x,.325,z+.744,.232,.260,.064,32,Math.PI/2)
  k.ball(tint,x+.432,.578,z+.732,.047)
  for (const dx of [-.47,.47]) for (const y of [.006,.646]) {
    k.ball(0xc0ad9a,x+dx,y,z+.726,.023,.023,.017)
  }
  scene.add(k.bake())
  const cone = new T.Mesh(
    new T.SphereGeometry(1,24,12),
    new T.MeshStandardMaterial({ color:tint, roughness:.49, emissive:tint, emissiveIntensity:.09 }),
  )
  cone.position.set(x,.325,z+.778)
  cone.scale.set(.147,.147,.05)
  scene.add(cone)
  return cone
}

function touch(surface, fn) {
  try {
    fn()
  } catch (error) {
    surface.dispose()
    console.warn('Přepínám Ozvěnu na ilustrovanou scénu.', error)
  }
}

export function echoScene(stage, signal, count, { rhythm = false } = {}) {
  const view = diorama(stage,signal,{ width:11.85, angle:41, centerY:.04, background:0x40415e })
  if (!view) return null
  const rows = new Map()
  const colorMismatch = 0xff917d
  let playback
  let circleLabel
  let speakers = []
  touch(view, () => {
    cabinet(view.scene)
    speakers = [speaker(view.scene,-4.65,-.79,channels.sample.light),speaker(view.scene,4.65,-.79,channels.mine.light)]
    const staticKit = kit()
    for (const [which, channel] of Object.entries(channels)) {
      const row = { notes:[], pitchLabels:[] }
      const step = 7.72/count
      view.label(channel.name,-3.18,.27,channel.z-.85,.39,channel.pale,'#28364d')
      for (let i=0; i<count; i++) {
        const x = (i-(count-1)/2)*step
        staticKit.box(0x162c42,x,.008,channel.z+.21,step-.12,.09,1.63)
        staticKit.box(0x223d54,x,.057,channel.z+.21,step-.18,.018,1.54)
        for (let j=-2; j<=2; j++) {
          staticKit.box(0x2c4b60,x,.069,channel.z+.16+j*.244,step-.28,.008,.012)
        }
        const pad = new T.Group()
        pad.position.set(x,.12,channel.z+.18)
        view.scene.add(pad)
        row.notes.push(pad)
        row.pitchLabels.push(null)
      }
      rows.set(which,row)
    }
    view.scene.add(staticKit.bake())
  })

  function disposeNote(note) {
    for (const part of [...note.children]) {
      part.geometry.dispose()
      part.material.dispose()
      note.remove(part)
    }
  }

  view.frame = frame
  return {
    draw(which,pitches,lengths,mismatch=-1,circle) {
      if (!view.canvas.isConnected) return
      touch(view, () => {
        if (circle && circleLabel?.userData.text !== circle) {
          if (circleLabel) {
            view.scene.remove(circleLabel)
            circleLabel.material.dispose()
          }
          circleLabel = view.label(circle,1.53,.27,channels.mine.z-.85,.34,'#c6e6f4','#28364d')
          circleLabel.userData.text = circle
        }
        const row = rows.get(which)
        const channel = channels[which]
        const width = 7.72/count
        row.notes.forEach((pad,i) => {
          const value = pitches[i]
          const duration = lengths?.[i] ?? 1
          const color = i===mismatch ? colorMismatch : channel.light
          const key = [value,duration,color].join(',')
          if (pad.userData.key === key) return
          pad.userData.key = key
          disposeNote(pad)
          const waveWidth = (width-.31)*(rhythm && duration===1?.58:1)
          const points = Array.from({length:113},(_,j) => {
            const t=j/112
            const wave=Math.sin(t*value*Math.PI*2)
            return new T.Vector3((t-.5)*waveWidth,.11+wave*.043,-.02+wave*.36)
          })
          const path = new T.CatmullRomCurve3(points)
          const tube = new T.Mesh(
            new T.TubeGeometry(path,112,.032,7,false),
            new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.33,roughness:.48}),
          )
          pad.userData.wave = tube
          pad.add(tube)
          const rail = kit()
          rail.box(0x4a6779,0,-.025,-.02,width-.32,.021,.022)
          if (rhythm) rail.box(color,0,.035,.62,waveWidth,.065,.09)
          if (i===mismatch) rail.box(color,0,-.031,-.774,width-.24,.028,.053)
          pad.add(rail.bake())
          const previous = row.pitchLabels[i]
          if (previous) {
            view.scene.remove(previous)
            previous.material.dispose()
          }
          row.pitchLabels[i] = view.label(value,pad.position.x-width*.38,.24,pad.position.z-.53,.32,
            i===mismatch?'#ffd3c5':channel.pale,'#172a40')
        })
      })
    },
    play(which,lengths) {
      playback = { which, lengths, start:performance.now()/1000+.015 }
    },
  }

  function frame(t) {
    let current = -1
    let pulse = 0
    if (playback) {
      let remaining = (t || performance.now()/1000)-playback.start
      for (const [i,length] of playback.lengths.entries()) {
        if (remaining>=0 && remaining<length) {
          current=i
          pulse=Math.sin(Math.PI*remaining/length)**.6
          break
        }
        remaining-=length+.10
      }
      if (remaining>=0 && current<0) playback=undefined
    }
    for (const [which,row] of rows) {
      row.notes.forEach((note,i) => {
        const wave=note.userData.wave
        if (!wave) return
        const glow=playback?.which===which && i===current ? .45+pulse*.45 : 0
        wave.material.emissiveIntensity=.33+glow
        wave.position.y=t?glow*.115:0
      })
    }
    speakers.forEach((cone,i) => {
      const active=playback?.which===(i===0?'sample':'mine') ? pulse : 0
      const bounce=t ? active*(.5+.5*Math.sin(t*44)) : 0
      cone.scale.set(.147+.027*bounce,.147+.027*bounce,.05+.08*bounce)
      cone.material.emissiveIntensity=.09+.77*active
    })
  }
}
