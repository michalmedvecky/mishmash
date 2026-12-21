import { diorama } from './diorama.js'
import { T, kit, mesh, pine, horizon, rockIsland, stream } from './air-scene.js'
import { drawLens } from './home/icons.js'

export function flightScene(stage, signal, route, x, dropSites, title, reduced, storyLens) {
  const view = diorama(stage,signal,{ width:720, angle:7, centerY:0, background:0x84bfd3 })
  if (!view) return null
  const { scene, label } = view
  const X = p => p-360
  const Y = p => 165-p
  horizon(scene,0x65aeba,-154)
  const terrain=kit()
  for (const [i,px,py] of [[0,-300,-49],[1,-182,-95],[2,-61,-70],[3,91,-94],[4,213,-57],[5,343,-80]]) {
    const depth=-152-i%2*34
    rockIsland(terrain,px,py,depth,68+i%3*16,88,54,0x668d79)
    terrain.stone(0x7d9395,px,py+27,depth-9,44,55+i%3*7,37,i)
    terrain.stone(0xd5e5e0,px,py+66,depth-10,23,20+i%3*5,24,i)
    for (let n=0;n<6;n++) pine(terrain,px-43+n*14,py-2,depth+21+n%2*9,.52+n%3*.15)
  }
  rockIsland(terrain,-286,-125,0,95,52,55,0x699653)
  terrain.box(0x9a653d,-300,-106,0,135,13,63,0,0,.1)
  for(let i=0;i<9;i++){
    terrain.box(0xc99558,-364+i*15,-98+i*1.5,0,14,5,64,0,0,.1)
    if(i%2===0) terrain.box(0xffda8b,-364+i*15,-94+i*1.5,0,9,2,4,0,0,.1)
  }
  for(const z of [-24,24]) for(const p of [-329,-259]) terrain.beam(0x714e3b,[p,-100,z],[p-7,-149,z],4,6)
  scene.add(terrain.bake())
  label(title,-248,139,32,24, '#fff3cd')
  const reports = route.alternate ? [
    label('Vítr A · '+route.wind,213,135,25,23,'#fff3cd'),
    label('Vítr B · '+route.alternate,213,109,25,23,'#eadeff'),
  ] : []
  const gates = route.gates.map(([u,h],i) => {
    const px=X(x(u)), py=Y(h), r=route.radius
    mesh(scene,new T.TorusGeometry(r,5,8,34),0x244d62,px,py,-7)
    const ring=mesh(scene,new T.TorusGeometry(r,3,8,42),0xffca51,px,py,0,{metalness:.18})
    const rivets=kit()
    for(let n=0;n<12;n++){
      const a=n*Math.PI/6
      rivets.ball(0xffedb5,px+Math.cos(a)*r,py+Math.sin(a)*r,3,1.4)
    }
    scene.add(rivets.bake())
    label(String(i+1),px,py-r-18,8,23)
    return ring
  })
  const beacons=[]
  let parcel, platform
  if(route.cargo){
    const [target,r]=route.cargo
    const base=kit()
    rockIsland(base,X(target),-122,-5,r+12,27,34)
    for(let i=-1;i<=1;i++) base.beam(0x946549,[X(target)+i*r*.6,-147,0],[X(target)+i*r*.6,-112,0],3)
    scene.add(base.bake())
    platform=mesh(scene,new T.BoxGeometry(r*2,9,38),0xffce68,X(target),-111,0)
    label('Cíl',X(target),-144,21,23)
    for(const [i,u] of dropSites.entries()){
      const px=X(x(u))
      stream(scene,0xdaeae4)([[px,92,-8],[px,-109,-8]])
      beacons.push(mesh(scene,new T.SphereGeometry(12,16,10),0x1c4d5e,px,105,-2))
      label(String(i+1),px,105,14,22,'#fff3cd','transparent')
    }
    const cargo=kit()
    cargo.box(0xc89152,0,0,0,14,14,13)
    for(const a of [-.78,.78]) cargo.box(0xffd68c,0,0,6.6,17,2,1,0,0,a)
    parcel=cargo.bake()
    scene.add(parcel)
  }
  const gustArrows=[]
  if(route.gust){
    const px=X(x(route.gust))
    mesh(scene,new T.BoxGeometry(162,213,3),0x76fff0,px+81,5,-36,{ transparent:true,opacity:.18,depthWrite:false })
    label('Stoupavý proud',px+78,-84,-8,21)
    for(const [i,dx] of [15,52,111,144].entries()){
      const arrow=kit()
      arrow.beam(0x9df9e4,[0,-10,0],[0,16,0],2.2)
      arrow.beam(0x9df9e4,[0,16,0],[-7,7,0],2.2)
      arrow.beam(0x9df9e4,[0,16,0],[7,7,0],2.2)
      const fly=arrow.bake()
      fly.position.set(px+dx,-57+i*28,-31)
      scene.add(fly)
      gustArrows.push(fly)
    }
  }
  const plane=new T.Group()
  plane.scale.setScalar(.78)
  scene.add(plane)
  const k=kit()
  k.ball(0xf6b94c,-9,0,0,39,9,12)
  k.ball(0xe06336,25,0,0,14,8,11)
  k.ball(0x95dce1,3,8,0,15,8,9)
  k.box(0xf5c354,-7,-2,0,23,3.8,75,0,.16,.03)
  k.box(0xcb713c,-7,-2,33,18,4,9,0,.16)
  k.box(0xcb713c,-7,-2,-33,18,4,9,0,.16)
  k.box(0xf3b24c,-38,3,0,14,3,35)
  k.box(0xe18746,-38,9,0,13,14,3,0,0,.29)
  k.cyl(0x3f5360,40,0,0,5,5,8,9,0,0,Math.PI/2)
  plane.add(k.bake())
  if (storyLens) plane.add(view.glyph(drawLens, 6, -8, 24, 30))
  const propeller=kit()
  propeller.box(0x613e37,0,0,0,2.4,39,5)
  propeller.box(0xe8c982,0,16,0,2.5,6,5)
  propeller.box(0xe8c982,0,-16,0,2.5,6,5)
  const prop=propeller.bake()
  prop.position.x=44
  plane.add(prop)
  const flaps=[-1,1].map(s=>mesh(plane,new T.BoxGeometry(7,3,21),0x63e1c2,-19,-2,s*21))
  for(const flap of flaps) flap.visible=Boolean(route.gust)
  const paths=[stream(scene,0xfffcdd),stream(scene,0xe3c7ff),stream(scene,0xffc478)]
  const trace=(index,points)=>paths[index](points.map(([px,py])=>[X(px),Y(py),5]))
  view.frame=t=>{
    if (reduced?.matches) return
    prop.rotation.x=t*28
    gustArrows.forEach((arrow,i)=>arrow.position.y=-57+i*28+10*Math.sin(t*2+i))
  }
  return {
    plane(u,y,angle){ plane.position.set(X(x(u)),Y(y),8); plane.rotation.z=-angle*Math.PI/180 },
    parcel(px,py){ parcel?.position.set(X(px),Y(py),9) },
    trace,
    gate(i,color){ gates[i].material.color.set(color) },
    target(color){ platform?.material.color.set(color) },
    status(i,passed){ reports[i]?.material.color.set(passed ? 0x9effc2 : 0xff9b85) },
    reset(state,clear){
      gates.forEach(g=>g.material.color.set(0xffca51))
      for(const flap of flaps) flap.rotation.z=(state.flaps??0)*.32
      beacons.forEach((b,i)=>b.material.color.set(i===state.drop?0xf7bc4c:0x1c4d5e))
      platform?.material.color.set(0xffce68)
      reports.forEach(report=>report.material.color.set(0xffffff))
      if(clear) paths.forEach(path=>path([]))
    }
  }
}
