import * as T from '../demo/vendor/three.module.min.js'

// Each island owns a bearing for the pier. The layout stays familiar between visits.
export const ports = [
  [-15.6,-5.1], [-6.1,-8.7], [-8.8,-.4], [1.65,-7.2], [11.4,-8.25],
  [15.7,.9], [6.3,1.05], [11.7,8.55], [-1.4,7.8], [-14.45,7.2],
]
export const angles = [-.12,.62,.75,-.38,.13,.88,.29,-.62,.74,-.08]
export const side = i => i < 5 ? 1 : -1
export function dock(i, r=2.86) {
  const [x,z]=ports[i]
  return new T.Vector3(x+side(i)*r*Math.sin(angles[i]),0,z+side(i)*r*Math.cos(angles[i]))
}

// Visibility graph around headlands and piers. Keep the centre of the raft at
// least a hull radius off the beach and outside the footprint of other piers.
const hazards = ports.flatMap(([x,z],i) => [
  [new T.Vector3(x,0,z),2.53], [dock(i,1.98),.86],
])
const waterMargin=.001
const targetHazards=hazards.map(([center,radius])=>[center,radius+waterMargin])
const waterCorners=[]
for(const [i,[a,r]] of targetHazards.entries()) {
  for(const [b,s] of targetHazards.slice(i+1)) {
    const distance=a.distanceTo(b)
    if(distance>=r+s || distance<=Math.abs(r-s)) continue
    const offset=(r*r-s*s+distance*distance)/(2*distance)
    const height=Math.sqrt(r*r-offset*offset)
    const direction=b.clone().sub(a).divideScalar(distance)
    const mid=a.clone().addScaledVector(direction,offset)
    const perpendicular=new T.Vector3(-direction.z,0,direction.x)
    waterCorners.push(mid.clone().addScaledVector(perpendicular,height),
      mid.addScaledVector(perpendicular,-height))
  }
}

export function waterTarget(point) {
  const target=new T.Vector3(T.MathUtils.clamp(point.x,-19,19),0,T.MathUtils.clamp(point.z,-12,12))
  const inWater=p=>targetHazards.every(([center,radius])=>p.distanceTo(center)>=radius-1e-9)
  if(inWater(target)) return target

  // The closest point on the edge of overlapping circles can be at an intersection.
  const candidates=targetHazards.map(([center,radius])=>{
    const offset=target.clone().sub(center)
    if(offset.lengthSq()===0) offset.x=1
    return center.clone().add(offset.setLength(radius))
  })
  let closest, distance=Infinity
  for(const candidate of [...candidates,...waterCorners]) {
    const next=candidate.distanceToSquared(target)
    if(next>=distance || !inWater(candidate)) continue
    distance=next
    closest=candidate
  }
  return closest.clone()
}

const line=new T.Line3(), near=new T.Vector3()
function clear(a,b) {
  line.set(a,b)
  return hazards.every(([p,r])=>line.closestPointToPoint(p,true,near).distanceToSquared(p)>=r*r-1e-9)
}
const buoys=[]
for(const [p,r] of hazards) {
  for(let j=0;j<20;j++){
    const a=j*Math.PI/10
    const v=p.clone().add(new T.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(r+.08))
    if(hazards.every(([c,d])=>c.distanceTo(v)>d)) buoys.push(v)
  }
}
let graph
function edges(v) {
  return buoys.flatMap((b,i)=>v!==b && clear(v,b) ? [[i,v.distanceTo(b)]] : [])
}
export function crossing(start,end) {
  if(clear(start,end)) return new T.LineCurve3(start,end)
  graph ||= buoys.map(edges)
  const points=[...buoys,start,end]
  const last=points.length-1
  const links=[...graph,edges(start),[]]
  const dist=points.map(()=>Infinity), prev=[]
  const pending=new Set([last-1])
  dist[last-1]=0
  while(pending.size){
    let u
    for(const i of pending) if(u===undefined || dist[i]<dist[u]) u=i
    pending.delete(u)
    if(dist[u]>=dist[last]) continue
    const relax=(v,length)=>{
      const cost=dist[u]+length
      if(cost>=dist[v]) return
      prev[v]=u
      dist[v]=cost
      pending.add(v)
    }
    for(const [v,length] of links[u]) relax(v,length)
    if(clear(points[u],end)) relax(last,points[u].distanceTo(end))
  }
  if(!Number.isFinite(dist[last])) throw Error('Nedostupné molo')
  const path=[]
  for(let v=last;v!==undefined;v=prev[v]) path.unshift(points[v])
  const curve=new T.CurvePath()
  for(let i=1;i<path.length;i++) curve.add(new T.LineCurve3(path[i-1],path[i]))
  return curve
}
