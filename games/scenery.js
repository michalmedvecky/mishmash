import * as T from '../demo/vendor/three.module.min.js'
import { landmarkA } from './landmarks-a.js'
import { landmarkB } from './landmarks-b.js'

// Bake static scenery into a single coloured mesh per island.
export function kit() {
  const pieces = []
  const material = new T.MeshStandardMaterial({vertexColors:true, roughness:.83, flatShading:true})
  const make = (geometry,color,x,y,z,rx=0,ry=0,rz=0) => {
    const mesh = new T.Mesh(geometry,material)
    mesh.position.set(x,y,z)
    mesh.rotation.set(rx,ry,rz)
    pieces.push([mesh,new T.Color(color)])
    return mesh
  }
  return {
    box:(c,x,y,z,w,h,d,...angles)=>make(new T.BoxGeometry(w,h,d),c,x,y,z,...angles),
    cyl:(c,x,y,z,a,b,h,n=12,...angles)=>make(new T.CylinderGeometry(a,b,h,n),c,x,y,z,...angles),
    ring:(c,x,y,z,r,w,...angles)=>make(new T.TorusGeometry(r,w,6,32),c,x,y,z,...angles),
    ball(c,x,y,z,a,b=a,d=a) {
      const part=make(new T.SphereGeometry(1,12,8),c,x,y,z)
      part.scale.set(a,b,d)
      return part
    },
    beam(c,a,b,r,n=8){
      const diff=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a))
      const part=make(new T.CylinderGeometry(r,r,diff.length(),n),c,...a.map((v,i)=>(v+b[i])/2))
      part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize())
      return part
    },
    bake(){
      const pos=[], colors=[], idx=[]
      const v=new T.Vector3()
      for(const [part,c] of pieces){
        part.updateMatrix()
        const geo=part.geometry, p=geo.attributes.position, base=pos.length/3
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(part.matrix)
          pos.push(v.x,v.y,v.z)
          colors.push(c.r,c.g,c.b)
        }
        for(const i of geo.index.array) idx.push(i+base)
        geo.dispose()
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      const mesh=new T.Mesh(geo,material)
      mesh.castShadow=mesh.receiveShadow=true
      pieces.length=0
      return mesh
    }
  }
}

export function island(id,i,side) {
  const k=kit(), {box,cyl,ball,beam}=k
  let seed=i+43
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const sand=id==='wind'
  const grass=sand ? 0xf3b65a : [0x90ba47,0x679e43,0x86bc50][i%3]
  cyl(0xffda8b,0,-.32,0,1.58,1.81,.32,16)
  cyl(0xb77b50,0,-.18,0,1.48,1.55,.18,16)
  cyl(grass,0,-.08,0,1.43,1.49,.16,18)
  for(let n=0;n<28;n++){
    const a=2*Math.PI*n/28, x=Math.sin(a), z=Math.cos(a)
    const r=1.44+rand()*.16, h=.16+rand()*.33
    if(rand()<.7) cyl(sand?0xb76735:[0x647580,0x847563,0xb7a286][n%3],x*r,-.4+h/2,z*r,.08+rand()*.14,.25,h,6,.12,a,.12)
    if(Math.abs(x)<.31 && z*side>0) continue
    const scale=.5+rand()*.55
    const X=x*1.29,Z=z*1.29
    if(n%3===0 && z<.57) {
      cyl(0x753f27,X,.19,Z,.046,.066,.4)
      for(let j=0;j<3;j++) cyl([0x125842,0x148357,0x50ac53][j],X,(.39+j*.22)*scale,Z,0,(.28-j*.04)*scale,.58*scale,8)
    } else {
      ball(n%2?0x4d9634:0x9fca3c,X,.06,Z,.18*scale,.19*scale,.18*scale)
      if(n%3) for(let j=0;j<3;j++) ball([0xff6470,0xffcf39,0xfff4ce][n%3],X+.12*rand(),.1+rand()*.14,Z+.12*rand(),.045)
    }
  }
  for(let j=0;j<7;j++) box(j%2?0xc8803e:0xf9bd6c,0,-.13,side*(1.37+.116*j),.65,.085,.105)
  for(const x of [-.29,.29])for(const z of [1.42,2.03]){
    cyl(0x7d4929,x,-.225,z*side,.052,.059,.5)
    cyl(0xffebbe,x,-.03,z*side,.056,.056,.05)
  }
  if(i<5) landmarkA(id,k)
  else landmarkB(id,k)
  return k.bake()
}
