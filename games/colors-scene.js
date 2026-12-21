import * as T from '../demo/vendor/three.module.min.js'
import { diorama } from './diorama.js'
import { kit } from './scenery.js'

export function laboratory(stage, signal, capacities) {
  const view = diorama(stage, signal, { width:720, angle:10, background:0x15344a })
  if (!view) return
  const {scene, label} = view
  const double = capacities.length === 2
  const k = kit()
  const brass = 0xffba57, steel = 0x416579, nickel = 0xafdbda
  k.box(0x254557,0,-118,0,750,20,550)
  for (const x of [-354,0,354]) {
    k.box(steel,x,20,-154,12,390,16)
    for (const y of [-70,30,130]) k.ball(nickel,x,y,-144,4)
  }
  for (const y of [63,80]) {
    k.beam(y===63 ? brass : steel,[-370,y,-128],[370,y,-128],6)
    for (const x of [-320,-40,40,320]) k.box(nickel,x,y,-128,10,19,18)
  }
  const pairs = capacities.map((capacity,i) => {
    const center = double ? i*350-175 : 0
    const space = double ? 78 : 170
    const radius = double ? 54 : 86
    const header = label((double ? 'AB'[i]+' · ' : '')+capacity+' kapek',center,141,0,35)
    const liquids = [-1,1].map(side => {
      const x = center+space*side
      label(side<0 ? 'Vzor' : 'Tvoje směs',x,99,0,double ? 31 : 39,'#fff6dc')
      k.cyl(steel,x,-99,0,radius+4,radius+12,17,40)
      k.ring(brass,x,-94,0,radius+4,4,Math.PI/2)
      k.ring(nickel,x,64,0,radius+1,6,Math.PI/2)
      k.ring(steel,x,57,0,radius+1,4,Math.PI/2)
      for (let j=0;j<6;j++) {
        k.box(0xfaffff,x-radius*.79,-63+j*20,radius*.7,j%2 ? 9 : 15,3,3)
      }
      // The comparison area must reproduce the exact sRGB mixture, independent of lighting.
      const liquid = new T.Mesh(new T.CylinderGeometry(radius,radius-4,158,48),new T.MeshBasicMaterial())
      liquid.position.set(x,-14,0)
      scene.add(liquid)
      return liquid
    })
    const verdicts = ['?','=','≠'].map((sign,j)=>label(sign,center,-19,0,double ? 37 : 56,
      ['#ffcc6d','#64ffcd','#ff9780'][j]))
    const dots = Array.from({length:capacity},(_,j)=>{
      const dot = new T.Mesh(new T.SphereGeometry(double ? 5 : 7,12,8),new T.MeshBasicMaterial())
      dot.position.set(center+space+(j-(capacity-1)/2)*(double ? 12 : 17),-104,175)
      scene.add(dot)
      return dot
    })
    return {header,liquids,verdicts,dots}
  })
  scene.add(k.bake())
  return (i,goal,mix,swatches,sign,selected=0)=>{
    view.invalidate()
    const {header,liquids,verdicts,dots} = pairs[i]
    header.material.color.set(selected===i ? 0xffffff : 0x8496ac)
    liquids[0].material.color.set(goal)
    liquids[1].material.color.set(mix)
    verdicts.forEach((v,j)=>v.visible=j===(sign==='=' ? 1 : sign==='≠' ? 2 : 0))
    dots.forEach((dot,j)=>{
      dot.visible=j<swatches.length
      if(dot.visible) dot.material.color.set(swatches[j])
    })
  }
}
