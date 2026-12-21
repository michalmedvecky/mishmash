import * as T from '../demo/vendor/three.module.min.js'
import { kit } from './scenery.js'
import { diorama } from './diorama.js'
import { ocean, swell } from './ocean.js'
import { beetle, ferry, banks } from './bridge-models.js'
import { sound } from './sound.js'

const teal = 0x0ccbbc, gold = 0xffb21e
const clamp = x => Math.max(0, Math.min(1, x))
function support(color) {
  const k=kit()
  for (const z of [-.54,.56]) {
    k.box(0x324952,0,.08,z,.54,.24,.46)
    k.box(color,0,.24,z,.48,.12,.38)
    for (const s of [-1,1]) {
      k.beam(color,[s*.18,.26,z],[s*.105,1.67,z],.081)
      k.beam(color,[s*.15,.35,z],[s*-.13,1.22,z],.035)
      k.beam(color,[s*.145,1.16,z],[s*.4,1.66,z],.066)
    }
  }
  k.box(color,0,1.64,0,.86,.12,1.58)
  return k.bake()
}

function crate(width,height,trim,wood) {
  const k=kit()
  k.box(wood,0,0,0,width,height,.68)
  for(const s of [-1,1]) {
    k.box(trim,s*(width/2-.043),0,0,.083,height+.028,.72)
    k.box(trim,0,s*(height/2-.031),.35,width,.06,.04)
    k.beam(0x714124,[-width*.42,height*.52,s*.29],[width*.42,height*.52,-s*.29],.026)
    for(const t of [-1,1]) k.ball(0x453123,s*(width/2-.048),t*(height/2-.069),.372,.026)
  }
  return k.bake()
}

export function bridgeScene(stage, signal, {loads,alternate,channel=[],crate:extra,limit}) {
  const view=diorama(stage,signal,{width:12.8,angle:19,centerY:2})
  if (!view) return
  const {scene,label}=view
  const water=ocean([[-6,0],[6,0],[-6,-3],[6,-3]])
  const bug=beetle(), boat=channel.length ? ferry() : null
  bug.scale.setScalar(1.24)
  const supports=[support(teal),support(gold)]
  scene.add(water,banks(),bug,...supports)
  const n=loads.length, width=9/n
  const x=i=>-4.5+i*width
  const rows=alternate?[loads,alternate]:[loads]
  const parts=[],summaries=[],slots=[]
  const rowColors=['#ffdc76','#ffd0ed']
  const badges=alternate?['A','B'].map((letter,i)=>label(letter,-4.88,3.01-i*.66,-.02,.52,rowColors[i])):[]
  const loadBox=extra ? crate(.84,.43,0xaceeff,0x168fd2) : null
  const plus=extra ? label('+'+extra.weight,0,3.74,-.05,.48,'#072e48','#a3eaff') : null
  if(extra) scene.add(loadBox)
  for(let i=0;i<n;i++) {
    const group=new T.Group()
    group.position.x=x(i+.5)
    scene.add(group)
    const timber=kit()
    for(const z of [-.69,0,.69]) timber.box(0x703820,0,1.79,z,width,.18,.16)
    const count=Math.ceil(width/.27)
    for(let j=0;j<count;j++){
      timber.box([0xe39c4d,0xc3783c,0xecad62][j%3],(j+.5)*width/count-width/2,1.94,0,width/count-.012,.12,1.65)
    }
    const deck=new T.Group()
    group.add(deck)
    deck.add(timber.bake())
    const edge=new T.Mesh(new T.BoxGeometry(width-.022,.106,.064),new T.MeshStandardMaterial())
    edge.position.set(0,1.86,.8)
    deck.add(edge)
    const numbers=rows.map((row,j)=>{
      const box=crate(width*.88,alternate? .61:.91,j?0xeb97be:0xffbe55,j?0x984578:0xa35524)
      box.position.set(0,alternate?3.00-j*.66:2.48,-.39)
      group.add(box)
      const tag=label(row[i],0,box.position.y,-.02,alternate? .57:.7,rowColors[j])
      group.add(tag)
      return tag
    })
    if(extra){
      const number=label(i+1,0,1.79,.9,.32,'#c7eeff','#23485b')
      group.add(number)
      slots.push(number)
    }
    parts.push({group,deck,edge,numbers})
    if(i<n-1){
      const blocked=channel.includes(i+1)
      slots.push(label(blocked?'×':i+1,x(i+1),1.42,.84,.49,'white',blocked?'#982f28':'#102d44'))
    }
  }
  if(boat){
    boat.position.x=(x(channel[0])+x(channel.at(-1)))/2
    scene.add(boat)
    const buoys=kit()
    for(const end of [x(channel[0])-.48,x(channel.at(-1))+.48]){
      for(const z of [1.55,2.4,-1.55,-2.4]){
        buoys.cyl(0xff673a,end,.10,z,.08,.13,.21)
        buoys.cyl(0xfff5dc,end,.16,z,.094,.1,.07)
      }
    }
    scene.add(buoys.bake())
  }
  // The labels follow the planks. The load test uses the very same sections
  // as scoring, including a moved crate and coincident supports.
  let start, duration, failed, weights=[],slot, splash=false
  const drops=Array.from({length:14},()=>{
    const k=kit()
    k.ball(0xd0ffff,0,0,0,.047,.094,.047)
    const drop=k.bake()
    scene.add(drop)
    return drop
  })
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function draw(positions,crateSlot,sections,active,ms){
    slot=crateSlot
    weights=sections
    failed=sections.find(s=>s.weight>limit)
    duration=ms
    start=performance.now()
    splash=false
    supports.forEach((s,j)=>{
      s.position.x=x(positions[j]+1)+(positions[0]===positions[1]?(j-.5)*.42:0)
      s.scale.x=positions[0]===positions[1]? .56:1
    })
    badges.forEach((b,j)=>b.material.opacity=active<0||active===j?1:.6)
    for(const old of summaries){
      old.removeFromParent()
      if(!old.isSprite) old.geometry.dispose()
      old.material.dispose()
    }
    summaries.length=0
    for(const {left,right,weight} of sections){
      const bad=weight>limit
      const bar=new T.Mesh(new T.BoxGeometry(width*(right-left)-.05,.085,.08),new T.MeshBasicMaterial({color:bad?0xff4933:0x45ffbc}))
      bar.position.set(x((left+right)/2),4.09,0)
      scene.add(bar)
      const text=label(weight+' kg',bar.position.x,4.42,0,.48,'white',bad?'#a22219':'#04604e')
      summaries.push(bar,text)
    }
    parts.forEach(({edge,numbers},i)=>{
      const section=sections.find(s=>s.left<=i&&i<s.right)
      edge.material.color.set(!section?0xf9bd69:section.weight>limit?0xff3421:0x1af890)
      numbers.forEach((num,j)=>num.material.opacity=active<0 || active===j ? 1 : .68)
    })
    animate(0)
  }
  function animate(t){
    const p=!weights.length ? 0 : reduced.matches ? 1 : clamp((performance.now()-start)/duration)
    water.userData.time(t)
    const sag=(i)=>{
      if(!failed || i<=failed.left || i>=failed.right) return 0
      return -.61*Math.sin(Math.PI*(i-failed.left)/(failed.right-failed.left))*clamp((p-.36)*2.65)
    }
    // Tilt the timber around the road surface, keeping adjacent ends joined
    // and the stacks of cargo upright and readable.
    // Keep numbers on the visible face of the cargo and supports.
    const side=view.camera.matrixWorld.elements[10]>=0 ? 1 : -1
    const face=-.39+side*.37
    for(const slot of slots) slot.position.z=side*Math.abs(slot.position.z)
    for(const badge of badges) badge.position.z=face
    parts.forEach(({group,deck,numbers},i)=>{
      for(const tag of numbers) tag.position.z=face
      const left=sag(i), right=sag(i+1)
      const angle=Math.atan2(right-left,width)
      group.position.y=(left+right)/2
      deck.position.set(1.94*Math.sin(angle),1.94*(1-Math.cos(angle)),0)
      deck.rotation.z=angle
      deck.scale.x=1/Math.cos(angle)
    })
    if(extra){
      loadBox.position.set(x(slot+.5),3.58+parts[slot].group.position.y,-.39)
      plus.position.set(loadBox.position.x,loadBox.position.y,face)
    }
    if(boat){
      const z=2.12-p*5.45
      boat.position.set(boat.position.x,swell(boat.position.x,z,t),z)
      boat.rotation.z=.055*Math.sin(2.3*t)
    }
    const target=failed?x((failed.left+failed.right)/2):5.16
    const fall=failed?clamp((p-.63)/.26):0
    const bx=T.MathUtils.lerp(-5.41,target,clamp(p/(failed? .63:1)))
    bug.position.set(bx,2.01+sag((bx+4.5)/width),.54+fall*.94)
    if(fall) bug.position.y=T.MathUtils.lerp(bug.position.y,.04,fall*fall)
    view.controls.follow(bug.position)
    bug.rotation.z=fall*(.28+.07*Math.sin(3*t))
    if(p>0&&p<1) bug.userData.walk(t*2.6)
    if(fall===1&&!splash) {splash=true;sound('sail')}
    drops.forEach((dot,i)=>{
      dot.visible=fall===1
      if(!dot.visible) return
      const u=clamp((p-.89)/.11)
      dot.position.set(bx+.69*u*Math.cos(i*2.4),.1+(.42+i%3*.15)*Math.sin(u*2.5),1.5+.42*u*Math.sin(i*2.4))
    })
  }
  view.frame=animate
  return draw
}
