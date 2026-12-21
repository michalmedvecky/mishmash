import * as T from '../demo/vendor/three.module.min.js'
import { fish, dolphin, treasure } from './marine-models.js'
import { ports, dock } from './sea-routes.js'
import { swell } from './ocean.js'
import { sound } from './sound.js'

const caches = [
  [0,0,'Perla přílivu'], [-12.7,2.4,'Jantarová mušle'], [-11.2,-7.3,'Kompas kapitána'],
  [7.6,-4.8,'Safírová hvězda'], [6.8,7.7,'Zlatá kotva'],
]
const key='mishmash.treasures.v1'
export function forgetTreasures(){
  try { localStorage.removeItem(key) } catch {}
}

// Leave a little water between the raft and the lid when aiming at a gleam.
export function alongside(point,boat){
  for(const [x,z] of caches){
    if(Math.hypot(point.x-x,point.z-z)>1.3) continue
    const bearing=Math.atan2(boat.z-z,boat.x-x)
    point.set(x+1.65*Math.cos(bearing),0,z+1.65*Math.sin(bearing))
    break
  }
  return point
}

function shoals(scene) {
  const pools=[[-12.7,-1.7],[-4.5,-3],[-6.3,5.4],[2.5,4.1],[5.9,-4.2],[11.3,.2],[16.4,6.1]]
  const schools=pools.map(([x,z],i)=>{
    const members=Array.from({length:5},(_,j)=>{
      const model=fish(i+(j===4?1:0))
      model.traverse(part=>{
        if(!part.isMesh) return
        part.castShadow=false
        part.material.transparent=true
        part.material.opacity=.83
        part.material.depthWrite=false
      })
      scene.add(model)
      return model
    })
    return {members,x,z}
  })
  return (t,boat,scale)=>{
    schools.forEach(({members,x,z},i)=>{
      const speed=(i%2 ? -.52 : .44)
      members.forEach((model,j)=>{
        const a=t*speed+i*1.7-j*.35
        const r=1.38+(j%2)*.49
        const px=x+r*Math.cos(a), pz=z+r*.8*Math.sin(a)
        const d=Math.hypot(boat.x-px,boat.z-pz)
        const dive=1-T.MathUtils.smoothstep(d,.6,1.8)
        model.position.set(px,swell(px,pz,t)+.065+.055*Math.sin(t*2+j)-.38*dive,pz)
        model.rotation.y=Math.atan2(-.8*speed*Math.cos(a),-speed*Math.sin(a))+.14*Math.sin(t*9+j)
        model.rotation.x=.18*Math.sin(t*4+j)
        model.scale.setScalar(scale*(j===0?1.32:1))
      })
    })
  }
}

// Plan a clear arc near the raft, preferably across the camera's field of view.
function leap(boat,yaw,now) {
  for(const angle of [yaw,yaw+.84,yaw-.84,yaw+1.57]){
    const dx=Math.cos(angle), dz=-Math.sin(angle)
    for(const side of [1,-1]){
      const x=boat.x-dz*side*2.52, z=boat.z+dx*side*2.52
      const clear=ports.every(([px,pz],i)=>{
        const u=T.MathUtils.clamp((px-x)*dx+(pz-z)*dz,-3.3,3.3)
        const pier=dock(i,2)
        return Math.hypot(x+u*dx-px,z+u*dz-pz)>2.35 &&
          Math.hypot(x+u*dx-pier.x,z+u*dz-pier.z)>1.35
      })
      if(clear) return {x,z,dx,dz,angle,now}
    }
  }
}

function dolphinJumps(scene){
  const body=dolphin()
  const shadow=new T.Mesh(new T.CircleGeometry(1,24),
    new T.MeshBasicMaterial({color:0x013a53,transparent:true,opacity:.38,depthWrite:false}))
  shadow.scale.set(.95,.27,1)
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xc2ffff}),24)
  spray.frustumCulled=false
  const drop=new T.Object3D()
  scene.add(body,spray,shadow)
  let jump, next, splashed
  return (t,boat,yaw,reset)=>{
    if(reset) { jump=null; next=t+3.4 }
    body.visible=spray.visible=shadow.visible=false
    if(!t) return
    if(t>=next && !jump){
      jump=leap(boat,yaw,t)
      splashed=false
      next=t+(jump ? 13+Math.random()*10 : 2)
    }
    if(!jump) return
    const {x,z,dx,dz,angle,now}=jump
    const u=(t-now)/1.85
    if(u>1.17){jump=null;return}
    const distance=6.4*(u-.5)
    body.visible=u<1
    body.position.set(x+dx*distance,11*u*(1-u)-.98,z+dz*distance)
    body.rotation.set(0,angle,Math.atan2(11*(1-2*u),6.4),'YXZ')
    body.rotateX(-.48*Math.sin(Math.PI*u))
    shadow.visible=body.position.y>0
    shadow.position.set(body.position.x,.052,body.position.z)
    shadow.rotation.set(-Math.PI/2,angle,0,'YXZ')
    if(!splashed && u>.88){
      if(u<1) sound('sail')
      splashed=true
    }
    const v=(u-(u<.5 ? .07 : .87))/.30
    if(v<0 || v>1) return
    spray.visible=true
    const offset=u<.5 ? -2.55 : 2.55
    for(let i=0;i<spray.count;i++){
      const radius=.17+v*(.54+i%5*.11)
      drop.position.set(x+dx*offset+Math.cos(i*2.4)*radius,
        .03+v*(1-v)*(1.2+i%4*.67),z+dz*offset+Math.sin(i*2.4)*radius)
      drop.scale.set(.05,.13,.05).multiplyScalar(1-v*.78)
      drop.updateMatrix()
      spray.setMatrixAt(i,drop.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
  }
}

function gleam(){
  const shape=new T.Shape()
  shape.moveTo(0,.52)
  for(const [x,y] of [[.105,.12],[.4,0],[.105,-.12],[0,-.52],[-.105,-.12],[-.4,0],[-.105,.12]]) shape.lineTo(x,y)
  shape.closePath()
  return new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xffe364}))
}

// Models belong to the cached world. UI and collection state belong to this visit.
export function marineLife(scene){
  const swim=shoals(scene), jump=dolphinJumps(scene)
  const sites=caches.map(([x,z,name],index)=>{
    const chest=treasure(index), star=gleam(), tiny=star.clone()
    scene.add(chest,star,tiny)
    return {x,z,name,chest,star,tiny}
  })
  return (sea,batch,signal)=>{
    let saved
    try { saved=JSON.parse(localStorage.getItem(key)) } catch {}
    const names=saved?.batch===batch && Array.isArray(saved.found) ? saved.found : []
    const found=new Set(names.filter(name=>sites.some(site=>site.name===name)))
    const status=document.createElement('div')
    status.className='sea-find'
    status.setAttribute('role','status')
    const notice=document.createElement('div')
    notice.className='sea-discovery'
    notice.setAttribute('role','status')
    sea.append(status,notice)
    const count=()=>{ status.textContent='✦ '+found.size+' / '+sites.length }
    count()
    let timer, first=true
    signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
    for(const site of sites) site.since=-Infinity
    function discover(site,t){
      found.add(site.name)
      site.since=t
      try {localStorage.setItem(key,JSON.stringify({batch,found:[...found]}))} catch {}
      count()
      notice.textContent='✦ '+site.name+(found.size===sites.length?' · Všechny poklady objeveny!':'')
      clearTimeout(timer)
      timer=setTimeout(()=>{notice.textContent=''},3400)
      sound(found.size===sites.length?'win':'key')
    }
    return (t,boat,camera,yaw,size,exploring)=>{
      const scale=T.MathUtils.clamp(22/size,1,1.52)
      swim(t,boat,scale)
      jump(t,boat,yaw,first)
      first=false
      sites.forEach((site,i)=>{
        const {x,z,name,chest,star,tiny}=site
        const d=Math.hypot(x-boat.x,z-boat.z)
        if(exploring && d<1.85 && !found.has(name)) discover(site,t)
        chest.visible=found.has(name)
        const age=t ? t-site.since : Infinity
        const wave=swell(x,z,t)
        if(chest.visible){
          const u=Math.min(1,age/.6)
          const submerged=1-T.MathUtils.smoothstep(d,.75,1.56)
          chest.position.set(x,wave+.04-Math.max((1-u)*(1-u),submerged)*1.6,z)
          chest.rotation.set(.04*Math.sin(t*2+i),yaw-1.25,.04*Math.cos(t*2+i))
          chest.userData.open(T.MathUtils.smoothstep(age,.35,1))
        }
        star.visible=tiny.visible=!chest.visible || age<2.2
        if(!star.visible) return
        const bright=chest.visible ? 1 : 1-T.MathUtils.smoothstep(d,3,11)
        const pulse=t ? .74+.26*Math.cos(t*3+i*2) : .93
        star.scale.setScalar(scale*(.51+.46*bright)*pulse)
        star.position.set(x,wave+(chest.visible ? 1.2+age*.64 : .41),z)
        star.quaternion.copy(camera.quaternion)
        tiny.quaternion.copy(camera.quaternion)
        tiny.position.copy(star.position).addScaledVector(camera.up,.23)
        tiny.translateX(.39*scale)
        tiny.scale.setScalar(scale*(.55-.33*pulse))
      })
    }
  }
}
