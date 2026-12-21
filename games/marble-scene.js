import { diorama } from './diorama.js'
import { T, kit, mesh, pine, horizon, rockIsland, plank, stream } from './air-scene.js'

export function marbleScene(stage, signal, route, target, tolerance, rampSites) {
  const view=diorama(stage,signal,{width:720,angle:11,centerY:0,background:0x9bc7c3})
  if (!view) return null
  const {scene,label}=view
  const X=x=>x-360, Y=y=>165-y
  horizon(scene,0x68a9ac,-165)
  const k=kit()
  for(const [i,x] of [-252,-40,176,298].entries()){
    rockIsland(k,x,-112-i%2*13,-160,66,51,43,0x7d9d68)
    for(let n=0;n<4;n++) pine(k,x-37+21*n,-113-i%2*13,-144,.76+n%3*.42)
  }
  k.box(0x825c48,0,-140,0,714,29,100)
  for(let i=0;i<41;i++){
    const x=-344+i*17.4
    k.box(i%3===0?0xc99d69:0xbb895b,x,-123,0,16.9,8,105)
    for(const z of [-44,44]) k.ball(0x895f45,x,-118.5,z,1.3,1,1.3)
  }
  for(const z of [-20,20]){
    for(const dx of [-17,17]) k.beam(0x947257,[-302+dx,-121,z],[-302+dx,109,z],3.4,6)
    for(let i=0;i<9;i++){
      const y=-111+i*24
      const dir=i%2?1:-1
      k.beam(0xb1936f,[-302-17*dir,y,z],[-302+17*dir,y+24,z],2.3,6)
    }
  }
  for(const offset of [-tolerance,tolerance]){
    k.box(0xffdf78,X(target)+offset,-88,0,3,2,53)
    k.box(0xffd164,X(target)+offset,-110,28,3,19,3)
  }
  const tx=X(target)
  k.beam(0xe4c777,[tx,-92,-32],[tx,-14,-32],2.3)
  k.box(0xffd365,tx+15,-23,-32,29,17,1.6,0,0,-.08)
  scene.add(k.bake())
  label('CÍL',tx,-3,-23,24,'#fff2bb')
  const surface=plank(scene,0xc28352,70,-101,0,480,16,46)
  const ball=mesh(scene,new T.SphereGeometry(13,25,17),0xedaa53,0,0,0,{roughness:.27,metalness:.20})
  const stripe=mesh(ball,new T.TorusGeometry(12.45,.65,6,36),0xffd49a,0,0,0)
  stripe.rotation.x=.74
  const routeRail=new T.Group()
  scene.add(routeRail)
  let box, wall, ramp, mat
  if(route?.box){
    const [center,height]=route.box
    box=plank(scene,0xc5784d,X(center),-93+height/2,0,24,height,35)
    for(const angle of [-1,1]) plank(box,0xf4cc87,0,0,18,3,height*.88,1,angle*.39)
    label('Krabice',X(center),height-77,9,23)
    const shape=new T.Shape()
    shape.moveTo(-37,0); shape.lineTo(0,11); shape.lineTo(0,0); shape.closePath()
    ramp=mesh(scene,new T.ExtrudeGeometry(shape,{ depth:38, bevelEnabled:false }),0x52cdb1,0,-93,-19)
    for(const [i,position] of rampSites.entries()) label(String(i+1),X(position),-141,39,23)
  }
  if(route?.mat){
    mat=plank(scene,0xc8699e,0,-90,0,1,6,42)
    label('Brzdná rohož',X(route.mat+60),-141,38,22)
  }
  if(route?.wall){
    wall=plank(scene,0x74bfda,X(route.wall+22),-45,0,18,96,39)
    for(let i=-2;i<=2;i++) plank(wall,0xc3e9ee,0,14*i,20,13,3,2)
    label('Odraz',X(route.wall+23),38,11,23)
  }
  const trace=stream(scene,0xffefb7)
  const stop=mesh(scene,new T.SphereGeometry(5,12,8),0xffe6a3,0,-127,52)
  stop.visible=false
  let lastX=58
  const place=(x,y)=>{
    view.invalidate()
    ball.position.set(X(x),Y(y-16),0)
    ball.rotation.z-=(x-lastX)/13
    lastX=x
  }
  return {
    place,
    draw(y,color,rampX,matLength){
      surface.material.color.set(color)
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(X(58),Y(y),0),new T.Vector3(X(110),-93,0),new T.Vector3(X(190),-93,0))
      const rails=kit()
      let last=curve.getPoint(0)
      for(let i=1;i<=27;i++){
        const next=curve.getPoint(i/27)
        rails.box(0x54a98c,(last.x+next.x)/2,(last.y+next.y)/2-2,0,last.distanceTo(next)+1,5,36,0,0,Math.atan2(next.y-last.y,next.x-last.x))
        for(const z of [-17,17]) rails.beam(0x21786f,[last.x,last.y+3,z],[next.x,next.y+3,z],2.6)
        last=next
      }
      const previous=routeRail.children[0]
      if(previous){
        routeRail.remove(previous)
        previous.geometry.dispose()
        previous.material.dispose()
      }
      routeRail.add(rails.bake())
      ball.rotation.z=0
      lastX=58
      place(58,y)
      if(ramp) ramp.position.x=X(rampX)
      if(mat){
        mat.visible=matLength>0
        mat.scale.x=matLength
        mat.position.x=X(route.mat+matLength/2)
      }
      box?.material.color.set(0xc5784d)
      wall?.material.color.set(0x74bfda)
      stop.visible=false
      trace([])
    },
    trace(points){ trace(points.map(([x,y])=>[X(x),Y(y),3])) },
    end(x,success,fault,bounced){
      view.invalidate()
      stop.position.x=X(x)
      stop.visible=true
      stop.material.color.set(success?0x6fffbc:0xff805b)
      if(fault) box?.material.color.set(0xf98168)
      if(bounced) wall?.material.color.set(0x7fe9d2)
    }
  }
}
