import { diorama } from './diorama.js'
import { T, kit, mesh, pine, horizon, rockIsland, plank, stream } from './air-scene.js'

export function windScene(stage, signal, {route, x, hillY, wind, min,max,trackEnd}) {
  const view=diorama(stage,signal,{width:720,angle:12,centerY:0,background:0x9bc7c3})
  if (!view) return null
  const {scene,label}=view
  const X=d=>x(d)-360
  const ground=-91
  horizon(scene,0x6daeb4,-158)
  const k=kit()
  for(const [i,px] of [-291,-115,75,246,371].entries()){
    rockIsland(k,px,-109,-131-i%2*34,86,64,65,0x749e6d)
    k.stone(0x89a286,px,-91,-154,46,49,39,i)
    for(let n=0;n<6;n++) pine(k,px-57+n*21,-110,-108-i%2*34,.53+n%3*.4)
  }
  k.box(0x655956,0,-146,0,704,62,82)
  k.box(0x75665a,0,ground-14,0,704,19,88)
  for(let i=0;i<60;i++){
    const px=-345+i*11.7
    k.box(i%4===0?0xc7b293:0xbbaa8f,px,ground-3,0,11.4,6,76)
    k.stone(i%3===0?0xd4c38d:0x6b8760,px,ground-2,-44-i%4*3,3+i%3,4,5,i)
  }
  const span=X(max)-X(min)
  k.box(0x4ab79a,X((min+max)/2),ground+.5,0,span+38,2,70)
  for(const distance of [min,max]){
    const px=X(distance)
    k.box(0xf8de8d,px,ground+2,0,3,2,73)
  }
  for(let i=0;i<=trackEnd;i++){
    k.box(0xddcfad,X(i),ground+1,36,2,2,7)
    if(trackEnd>18&&i%2!==0&&i!==min&&i!==max) continue
    label(String(i),X(i),-125,39,23)
  }
  for(let i=0;i<wind;i++){
    const px=-205+i*65, y=92-i*24
    k.beam(0x417e87,[px,y,-21],[px+43,y,-21],2)
    k.beam(0x417e87,[px+43,y,-21],[px+34,y+7,-21],2)
    k.beam(0x417e87,[px+43,y,-21],[px+34,y-7,-21],2)
  }
  scene.add(k.bake())
  label('VÍTR ×'+wind,-266,132,22,22,'#fff0ae')
  label('CÍL',X((min+max)/2),ground+40,-38,24,'#fff5cd')
  let hill, bump, fan
  if(route?.slope){
    const [foot,top]=route.slope
    const a=X(foot), b=X(top), c=X(top+2)
    const shape=new T.Shape()
    shape.moveTo(a,0);shape.lineTo(b,40);shape.lineTo(c,0);shape.closePath()
    hill=mesh(scene,new T.ExtrudeGeometry(shape,{depth:70,bevelEnabled:false}),0x92745b,0,ground,-35)
    const flag=kit()
    flag.beam(0xba9b70,[b,ground+40,-31],[b,ground+73,-31],2)
    flag.box(0xf4ca6f,b+9,ground+67,-31,17,12,2)
    scene.add(flag.bake())
    label('Kopec',b,ground+90,-24,23)
  }
  if(route?.bump){
    const px=X(route.bump[0])
    bump=mesh(scene,new T.SphereGeometry(1,20,12),0xe7ac58,px,ground-3,0)
    bump.scale.set(18,15,33)
    label('Hrbol',px,ground+(hill?121:73),-9,23)
  }
  if(route?.gust){
    const px=X(route.gust[0])
    const windmill=kit()
    windmill.beam(0x806758,[px,ground,-36],[px,29,-36],4.5)
    windmill.ring(0x50898a,px,23,-26,20,2)
    scene.add(windmill.bake())
    const blades=kit()
    blades.ball(0xebbe74,0,0,0,5)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      blades.box(0x83ead7,9*Math.cos(a),9*Math.sin(a),0,17,5,3,0,0,a+.13)
    }
    fan=blades.bake()
    fan.position.set(px,23,-24)
    scene.add(fan)
    label(`${route.gust[1]>0?'+':'−'}${Math.abs(route.gust[1])} × plachta`,px,59,-23,22)
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
    view.frame=t=>{ if(!reduced?.matches) fan.rotation.z=t*(route.gust[1]>0?2:-2) }
  }
  const cart=new T.Group()
  scene.add(cart)
  const wood=kit()
  wood.box(0x268e7a,12,23,0,88,15,42)
  for(const z of [-19,19]) {
    wood.box(0x78b29b,12,27,z,86,6,3)
    for (const dx of [-28,47]) wood.ball(0xffcf78,dx,26,z*1.1,2.4)
  }
  for(const dx of [-16,40]) wood.beam(0x795b44,[dx,12,-28],[dx,12,28],3)
  wood.beam(0x855b3d,[0,24,0],[0,131,0],3.7)
  const body=wood.bake()
  cart.add(body)
  const wheels=[]
  for(const z of [-26,26]) for(const dx of [-16,40]){
    const tire=kit()
    tire.cyl(0x283e45,0,0,0,13,13,8,18,Math.PI/2)
    for(const side of [-1,1]) {
      tire.cyl(0xc29263,0,0,4.7*side,9,9,2,15,Math.PI/2)
      tire.cyl(0xeec47c,0,0,6.1*side,5,5,2,12,Math.PI/2)
      tire.cyl(0x3e4d4b,0,0,7.3*side,2,2,1.3,9,Math.PI/2)
    }
    const tread=kit()
    for(let i=0;i<14;i++){
      const a=2*Math.PI*i/14
      tread.box(0x819694,12.8*Math.cos(a),12.8*Math.sin(a),0,2.2,3,8,0,0,a)
    }
    const wheel=tire.bake(), grip=tread.bake()
    wheel.position.set(dx,13,z)
    wheel.add(grip)
    cart.add(wheel)
    wheels.push({wheel,grip})
  }
  const sailShape=new T.Shape()
  sailShape.moveTo(0,0)
  sailShape.lineTo(1,0)
  sailShape.quadraticCurveTo(.83,.69,0,1)
  sailShape.closePath()
  const sail=new T.Group()
  mesh(sail,new T.ExtrudeGeometry(sailShape,{depth:2.4,bevelEnabled:false}),0xffce61)
  for(let i=0;i<3;i++){
    const rib=new T.Shape()
    const y=.17+i*.17
    rib.moveTo(.04,y)
    rib.quadraticCurveTo(.37,y+.038,.77-i*.13,y+.075)
    rib.lineTo(.77-i*.13,y+.10)
    rib.quadraticCurveTo(.37,y+.063,.04,y+.024)
    rib.closePath()
    mesh(sail,new T.ShapeGeometry(rib),0xffe6a3,0,0,2.51)
  }
  sail.position.set(1,37,0)
  cart.add(sail)
  const load=[]
  for(let i=0;i<2;i++){
    const cx=16+i*18, z=10-i*11
    const parcel=kit()
    if(route?.bump){
      parcel.cyl(0xb86776,cx,33,z,7,5,12,12)
      parcel.ball(0xe4a1a1,cx,40,z,8,9,8)
      parcel.cyl(0xaf627c,cx,48,z,4,3.8,5,12)
      parcel.cyl(0xf2bdac,cx,51,z,5,5,2,12)
      parcel.cyl(0xb66e81,cx,39,z,8.2,8.2,2,12)
    }else{
      parcel.ball(0xc98d55,cx,35,z,8,10,9)
      parcel.ball(0xe4bb80,cx,44,z,3.4,3.5,3.2)
      parcel.cyl(0x966546,cx,43,z,3.1,3.1,1,8)
    }
    const item=parcel.bake()
    cart.add(item)
    const crack = route?.bump && stream(item, 0x653d51, 5)
    load.push({item,crack,cx,z})
  }
  const lever=route?.bump&&plank(cart,0xffd574,-21,34,17,18,3,4)
  const marker=plank(scene,0xffe0a2,X(0),-134,32,4,13,5)
  const trace=stream(scene,0xffe0a2)
  return (distance,values,report,complete)=>{
    view.invalidate()
    const reached=key=>report?.reached[key]&&distance>=report.reached[key]
    cart.position.set(X(distance),ground-hillY(distance),2)
    const slope=hillY(distance+.035)-hillY(distance)
    cart.rotation.z=-Math.atan2(slope,x(distance+.035)-x(distance))*.68
    sail.scale.set(34+values.sail*13,42+values.sail*19,1)
    const broken = complete && report?.failed && reached('bump')
    for(const [i,{item,crack,cx,z}] of load.entries()){
      item.visible=i<values.load-1
      item.position.y=broken ? -5-i*2 : 0
      item.rotation.y=broken ? .4 : 0
      crack?.(broken ? [[cx,49,z+4],[cx-2,44,z+7],[cx+2,41,z+8],[cx-1,37,z+8],[cx+1,34,z+6]] : [])
    }
    for(const {wheel,grip} of wheels){
      wheel.rotation.z=-(X(distance)-X(0))/13
      grip.visible=values.wheels===1
    }
    if(lever) lever.rotation.z=.2+values.brake*.29
    fan?.material.color.set(reached('gust')?0xa9ffe4:0xffffff)
    hill?.material.color.set(reached('slope')?0x78966c:0x92745b)
    bump?.material.color.set(reached('bump')?(report.failed?0xff8b67:0x8af6bd):0xe7ac58)
    marker.visible=complete
    marker.position.x=X(distance)
    trace(complete?[[X(0),-143,31],[X(distance),-143,31]]:[])
  }
}
