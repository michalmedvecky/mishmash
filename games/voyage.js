import * as T from '../demo/vendor/three.module.min.js'
import { buildFox } from '../demo/fox.js'
import { island, kit } from './scenery.js'
import { ocean, swell } from './ocean.js'
import { angles, ports, dock, side, crossing, waterTarget } from './sea-routes.js'
import { marineLife, alongside } from './sea-life.js'
import { sound } from './sound.js'

const pi = Math.PI
const clamp = (x, a, b) => Math.min(b,Math.max(a,x))
let cache

function create(sites) {
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
  if(!context) return null
  const renderer = new T.WebGLRenderer({canvas,context})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene()
  scene.background=new T.Color(0x075674)
  scene.add(new T.HemisphereLight(0xfffaff,0xacc5e4,1.74))
  const sun=new T.DirectionalLight(0xffe6bc,2.38)
  sun.position.set(-14,26,10)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:21,bottom:-21,near:.1,far:60})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.018
  sun.shadow.bias=-.0002
  scene.add(sun)
  const water=ocean(ports)
  scene.add(water)
  ports.forEach(([x,z],i)=>{
    const land=island(sites[i].id,i,side(i))
    land.rotation.y=angles[i]
    land.position.set(x,.39,z)
    scene.add(land)
  })
  renderer.shadowMap.needsUpdate=true
  const k=kit()
  for(let i=-2;i<=2;i++){
    k.beam(i%2?0xa35f2c:0xed9a48,[-.65,0,i*.22],[.65,0,i*.22],.119)
    k.beam(0xffcf84,[.64,0,i*.22],[.66,0,i*.22],.095)
  }
  for(const x of [-.47,.47]){
    k.box(0x643423,x,.104,0,.104,.09,1.06)
    for(const z of [-.44,.44]) k.ring(0xffda8c,x,.018,z,.133,.024,0,pi/2)
  }
  const boat=new T.Group(), fox=new T.Group()
  boat.add(k.bake(),fox)
  fox.position.set(.085,.15,0)
  fox.scale.setScalar(.49)
  const pose=buildFox(T,fox,true)
  scene.add(boat)
  const trail=[]
  const bubble=new T.SphereGeometry(1,7,5)
  const foam=new T.MeshBasicMaterial({color:0xc2ffff})
  for(let i=0;i<34;i++){
    const dot=new T.Mesh(bubble,foam)
    scene.add(dot)
    trail.push(dot)
  }
  const marker=new T.Group()
  const flag=kit()
  flag.cyl(0xff7629,0,.14,0,.14,.24,.28,12)
  flag.cyl(0xfffce1,0,.29,0,.14,.17,.1,12)
  flag.beam(0x532e21,[0,.25,0],[0,1.08,0],.035)
  flag.box(0xffbd25,.24,.89,0,.5,.31,.05)
  marker.add(flag.bake())
  const ring=new T.Mesh(new T.RingGeometry(.65,.73,48),new T.MeshBasicMaterial({color:0xffe890}))
  ring.rotation.x=-pi/2
  ring.position.y=.08
  marker.add(ring)
  scene.add(marker)
  return {renderer,scene,boat,fox,pose,water,trail,marker,ring,life:marineLife(scene)}
}

export function voyage(sea,sites,buttons,index,signal,onWater,batch) {
  if(cache === undefined) cache=create(sites)
  if(!cache) return
  const {renderer,scene,boat,fox,pose,water,trail,marker,ring}=cache
  marker.visible=false
  const animateLife=cache.life(sea,batch,signal)
  const canvas=renderer.domElement
  const compass=document.createElement('div')
  compass.className='bearings'
  const raftIcon='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h18l-3 4H6Zm8 0V3l8 8h-8M3 21q2 2 5 0 4 2 8 0 3 2 5 0"/></svg>'
  compass.innerHTML=[['raft','Přiblížit vor',raftIcon],['left','Otočit doleva','↶'],['right','Otočit doprava','↷'],['out','Oddálit','−'],['in','Přiblížit','+'],['reset','Celá mapa','⌖']]
    .map(([id,title,icon])=>`<button data-camera="${id}" title="${title}" aria-label="${title}">${icon}</button>`).join('')
  sea.prepend(canvas)
  const hint=document.createElement('span')
  hint.className='sail-hint'
  hint.textContent='Klepni na vodu a vypluj'
  sea.append(compass,hint)
  sea.classList.add('sailing')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,110)
  let w,h,portrait,yaw,tilt,zoom,span,ride,frame,dirty=true,last=0
  const focus=new T.Vector3()
  const origin=new T.Vector3()
  const coords=ports.map(([x,z])=>new T.Vector3(x,.58,z))
  const projected=coords.map(()=>new T.Vector3())
  let active=index, landing, free=false, manual=false
  function reset(){
    yaw=portrait?pi/2:0
    tilt=portrait?1.06:.93
    zoom=1
    focus.set(0,0,0)
    manual=false
    dirty=true
  }
  function resize(){
    w=Math.max(1,sea.clientWidth)
    h=Math.max(1,sea.clientHeight)
    if(portrait!==(w<h*.95)){
      portrait=w<h*.95
      reset()
    }
    renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,1650/w))
    renderer.setSize(w,h,false)
    dirty=true
  }
  function cameraUpdate(){
    const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw))
    const viewHeight=h-(h<415?32:44)
    span=Math.max(38*a+24*b,((38*b+24*a)*Math.sin(tilt)+2.5*Math.cos(tilt))*w/viewHeight)/zoom
    camera.left=-span/2
    camera.right=span/2
    camera.top=span*viewHeight/w/2
    camera.bottom=camera.top-span*h/w
    camera.updateProjectionMatrix()
    camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
      .multiplyScalar(44).add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    const size=w/span
    marker.scale.setScalar(clamp(16/size,1,1.8))
    const compact=size<32
    const shown=[]
    // Project the HTML hit targets along with their islands, prioritising the selected label.
    for(const i of [active,...coords.keys()]){
      if(shown.includes(i)) continue
      const p=projected[i].copy(coords[i]).project(camera)
      const x=w*(1+p.x)/2, y=h*(1-p.y)/2
      const offset=clamp(size*1.45,22,h*.24)
      const el=buttons[i]
      const overlap=shown.some(j=>Math.abs(p.x-projected[j].x)*w/2<(compact?Math.min(112,Math.max(74,w*.24)):145) &&
        Math.abs(p.y-projected[j].y)*h/2<27)
      el.style.left=x+'px'
      el.style.top=y+'px'
      el.style.width=clamp(size*3,40,230)+'px'
      el.style.height=clamp(size*3,40,h*.47)+'px'
      el.style.setProperty('--drop',offset+'px')
      el.classList.toggle('pin',compact || overlap)
      el.classList.toggle('short-name',compact && !overlap && size>9)
      shown.push(i)
    }
    dirty=false
  }
  function magnify(ratio) {
    zoom=clamp(zoom*ratio,.8,4.5)
    manual=false
    if(free || ride) origin.set(boat.position.x,0,boat.position.z)
    else origin.copy(coords[active]).lerp(dock(active),.44)
    focus.copy(origin).multiplyScalar(clamp((zoom-1)*1.25,0,1))
    ride?.from.copy(focus)
    dirty=true
  }
  function pan(dx,dy){
    manual=true
    const u=-dx*span/w,v=-dy*span/w/Math.sin(tilt)
    focus.x=clamp(focus.x+Math.cos(yaw)*u+Math.sin(yaw)*v,-19,19)
    focus.z=clamp(focus.z-Math.sin(yaw)*u+Math.cos(yaw)*v,-12,12)
    dirty=true
  }
  compass.onclick=e=>{
    const op=e.target.closest('button')?.dataset.camera
    if(op==='reset') reset()
    if(op==='raft'){
      manual=false
      zoom=4.5
      focus.set(boat.position.x,0,boat.position.z)
      ride?.from.copy(focus)
    }
    if(op==='left'||op==='right') yaw+=(op==='left'?-1:1)*pi/6
    if(op==='in'||op==='out') magnify(op==='in'?1.45:1/1.45)
    dirty=true
  }
  const pointers=new Map()
  let dragged=false
  function listen(type,handler,extra={}){
    sea.addEventListener(type,handler,{signal,...extra})
  }
  listen('wheel',e=>{
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY,-150,150)*.0025))
  },{passive:false})
  listen('contextmenu',e=>e.preventDefault())
  listen('pointerdown',e=>{
    if(compass.contains(e.target)) return
    if(!pointers.size) dragged=false
    e.target.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pointers.size>1) dragged=true
  })
  listen('pointermove',e=>{
    const prev=pointers.get(e.pointerId)
    if(!prev) return
    const dx=e.clientX-prev.x, dy=e.clientY-prev.y
    if(!dragged && Math.hypot(dx,dy)<5) return
    dragged=true
    if (!sea.hasPointerCapture(e.pointerId)) sea.setPointerCapture(e.pointerId)
    const other=[...pointers.values()].find(p=>p!==prev)
    if(other){
      const before=Math.hypot(prev.x-other.x,prev.y-other.y)
      const after=Math.hypot(e.clientX-other.x,e.clientY-other.y)
      if(before>8 && after>8){
        const center=focus.clone()
        magnify(after/before)
        focus.copy(center)
        pan(dx/2,dy/2)
      }
    } else if(e.buttons===2 || e.shiftKey) pan(dx,dy)
    else {
      yaw-=dx*.009
      tilt=clamp(tilt+dy*.007,.61,1.53)
      dirty=true
    }
    prev.x=e.clientX;prev.y=e.clientY
  })
  for(const type of ['pointerup','pointercancel']) listen(type,e=>pointers.delete(e.pointerId))
  listen('click',e=>{
    if(dragged && e.detail && !compass.contains(e.target)){
      e.stopPropagation()
      dragged=false
    }
  },{capture:true})
  const ray=new T.Raycaster()
  const surface=new T.Plane(new T.Vector3(0,1,0),0)
  listen('click',e=>{
    if(e.target!==canvas || landing) return
    if(dirty) cameraUpdate()
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
    const point=ray.ray.intersectPlane(surface,new T.Vector3())
    if(!point) return
    const end=waterTarget(alongside(point,boat.position))
    free=true
    hint.hidden=true
    marker.position.copy(end)
    marker.visible=true
    sea.classList.add('cruising')
    startRide(end,finishFree,false)
    onWater(true)
  })
  function finishFree(){
    ride=null
    marker.visible=false
    sea.classList.remove('cruising')
    const here=new T.Vector3(boat.position.x,0,boat.position.z)
    let nearest=0
    for(const i of ports.keys()) if(dock(i).distanceToSquared(here)<dock(nearest).distanceToSquared(here)) nearest=i
    active=nearest
    onWater(false,nearest)
    dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(sea)
  resize()
  boat.add(fox)
  fox.position.set(.085,.15,0)
  fox.rotation.set(0,0,0)
  boat.position.copy(dock(index))
  boat.rotation.y=-.7-yaw
  function travel(dest,arrive,enter){
    active=dest
    free=false
    marker.visible=false
    sea.classList.remove('cruising')
    startRide(dock(dest),arrive,enter)
  }
  function startRide(end,arrive,enter){
    manual=false
    const start=boat.position.clone()
    start.y=0
    const instant=reduced.matches || start.distanceTo(end)<.01
    const curve=instant ? null : crossing(start,end)
    if(!instant) sound('sail')
    const duration=instant ? 0 : Math.min(7800,550+curve.getLength()*(free ? 205 : 155))
    ride={curve,end,arrive,enter,begin:performance.now(),duration,from:focus.clone()}
    dirty=true
  }
  function disembark(now,arrive){
    scene.attach(fox)
    fox.rotation.set(0,angles[active]+side(active)*pi/2,0)
    const bearing=angles[active]+(side(active)<0?pi:0)
    const delta=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw))
    landing={begin:now,arrive,start:fox.position.clone(),zoom,focus:focus.clone(),yaw,tilt,
      turn:Math.sign(delta)*Math.max(0,Math.abs(delta)-1.04)}
    sea.classList.add('landing')
    sound('step')
  }
  function walk(now){
    const u=clamp((now-landing.begin)/1100,0,1)
    const v=Math.min(1,u*1.25)
    const jetty=dock(active,1.96)
    jetty.y=.34
    const shore=dock(active,1.23)
    shore.y=.40
    if(v<.45) fox.position.lerpVectors(landing.start,jetty,v/.45)
    else fox.position.lerpVectors(jetty,shore,(v-.45)/.55)
    fox.position.y+=v<.45 ? .42*Math.sin(pi*v/.45) : .102*Math.abs(Math.sin(2*pi*(v-.45)/.55))
    const smooth=u*u*(3-2*u)
    yaw=landing.yaw+landing.turn*smooth
    tilt=T.MathUtils.lerp(landing.tilt,.78,smooth)
    zoom=T.MathUtils.lerp(landing.zoom,Math.max(landing.zoom,4.5),smooth)
    focus.lerpVectors(landing.focus,shore,smooth)
    dirty=true
    if(u===1){
      landing.arrive()
      landing=null
    }
  }
  function render(now){
    frame=requestAnimationFrame(render)
    if(!dirty && !ride && !landing && (reduced.matches || now-last<1000/45)) return
    last=now
    const t=reduced.matches?0:now/1000
    let progress=0
    if(ride){
      progress=ride.duration?clamp((now-ride.begin)/ride.duration,0,1):1
      const u=progress*progress*(3-2*progress)
      if(ride.curve){
        const dir=ride.curve.getPointAt(Math.min(1,u+.025)).sub(ride.curve.getPointAt(Math.max(0,u-.025)))
        boat.position.copy(ride.curve.getPointAt(u))
        boat.rotation.y=Math.atan2(-dir.z,dir.x)
      } else boat.position.copy(ride.end)
      if(!manual && (zoom>1 || focus.lengthSq())){
        origin.copy(boat.position)
        if(!free) origin.lerp(coords[active],.56*u*u*u)
        origin.y=0
        origin.multiplyScalar(clamp((zoom-1)*1.25,0,1))
        focus.lerpVectors(ride.from,origin,Math.min(1,progress*5))
        dirty=true
      }
      if(progress>=1){
        const ended=ride
        ride=null
        if(ended.duration) sound('arrive')
        if(ended.enter && !reduced.matches) disembark(now,ended.arrive)
        else ended.arrive()
      }
    }
    if(marker.visible){
      marker.rotation.y=yaw
      marker.position.y=swell(marker.position.x,marker.position.z,t)
      ring.scale.setScalar(1+.18*Math.sin(t*5))
    }
    if(landing) walk(now)
    if(dirty) cameraUpdate()
    const {x,z}=boat.position
    boat.position.y=.075+swell(x,z,t)
    boat.rotation.x=.043*Math.sin(t*2.7+x)
    boat.rotation.z=.034*Math.sin(t*1.9-z)
    const stride=landing ? Math.sin((now-landing.begin)*.021)*.58 : 0
    pose(t,false,{stride,raise:landing ? .4 : 0})
    trail.forEach((dot,i)=>{
      const f=(i+1)/trail.length
      dot.visible=!!ride && progress>f*.16
      if(!dot.visible) return
      const u=progress-f*.16
      const p=ride.curve.getPointAt(u*u*(3-2*u)),dir=ride.curve.getTangentAt(u*u*(3-2*u))
      const side=(i%2?1:-1)*(.28+f*.46)
      dot.position.set(p.x-dir.z*side,.044+.02*Math.sin(t*6+i),p.z+dir.x*side)
      dot.scale.setScalar((1-f)*.09+.02)
    })
    animateLife(t,boat.position,camera,yaw,w/span,free)
    water.userData.time(t)
    renderer.render(scene,camera)
  }
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);observer.disconnect();canvas.remove()},{once:true})
  render(performance.now())
  return {travel,stop:finishFree}
}
