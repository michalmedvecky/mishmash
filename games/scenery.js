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
    surface(positions, indices, tint) {
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      geometry.setIndex(indices)
      return make(geometry,0xffffff,0,0,0)
    },
    stone(c,x,y,z,a,b,d,angle) {
      const part=make(new T.DodecahedronGeometry(1),c,x,y,z,.22,angle,.18)
      part.scale.set(a,b,d)
      return part
    },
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
        const tint=geo.attributes.color
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(part.matrix)
          pos.push(v.x,v.y,v.z)
          if(tint) colors.push(tint.getX(i),tint.getY(i),tint.getZ(i))
          else colors.push(c.r,c.g,c.b)
        }
        if(geo.index) for(const i of geo.index.array) idx.push(i+base)
        else for(let i=0;i<p.count;i++) idx.push(i+base)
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

const palettes = [
  [0x83a44f,0xadc96c,0x665c4e,0x476d37,0x759d4b,0xf6d26a],
  [0x75a459,0xa9bf71,0x626677,0x3c7254,0x649b60,0xe89cbf],
  [0x84a85e,0xb6cb73,0x777580,0x37674e,0x729e5d,0xc0adff],
  [0xc1a464,0xe1bb79,0x976247,0x687b41,0x98a65a,0xffac67],
  [0x91aa58,0xbdd17c,0x70665b,0x527b43,0x91ad59,0xffe9ad],
  [0x74a355,0xa8bf67,0x686b55,0x38734e,0x77ab5a,0xf29db5],
  [0x8cad59,0xb9c875,0x7d695b,0x507a3b,0x92ad53,0xfae28e],
  [0x72a06b,0xa5bc7b,0x666d6a,0x386f59,0x6ba07a,0xffc284],
  [0x85a459,0xb3b86e,0x787263,0x4a7451,0x7ca561,0xcface9],
  [0x9ca965,0xc3ca83,0x776b66,0x4a784d,0x79a752,0xffd877],
]

function shore(k, i, side, grass, meadow, rock, rand) {
  const count=48, positions=[], indices=[], colors=[]
  const color=new T.Color()
  const bands=[
    [.85,-.54,0xad8768], [.99,-.34,0xd4ac7a], [1,-.23,0xe9c999],
    [.95,-.14,0xefcf9e], [.89,-.081,rock], [.83,-.004,meadow],
    [.70,0,grass], [.37,0,grass],
  ]
  function vertex(x,y,z,tint,variation) {
    positions.push(x,y,z)
    color.set(tint).multiplyScalar(variation)
    colors.push(color.r,color.g,color.b)
  }
  for(let n=0;n<count;n++){
    const a=2*Math.PI*n/count, x=Math.sin(a), z=Math.cos(a)*side
    const radius=1.75+.085*Math.cos(3*a+i*.91)+.076*Math.sin(2*a-i*1.12)
      +.043*Math.sin(5*a+i*.63)+.022*Math.cos(8*a+i)
    const atDock=Math.max(0,1-Math.abs(x)*4)*Math.max(0,z*side)
    for(const [scale,y,tint] of bands){
      const offset=(rand()-.5)*.032
      const rim=radius*scale+offset
      const height=y < -.008 ? y+(rand()-.5)*.045*(1-atDock) : y
      vertex(x*rim,height,z*rim,tint,.91+.14*rand())
    }
  }
  const stride=bands.length
  const face=(a,b,c)=>side>0?indices.push(a,b,c):indices.push(a,c,b)
  for(let n=0;n<count;n++){
    const a=n*stride,b=((n+1)%count)*stride
    for(let j=0;j<stride-1;j++){
      face(a+j,b+j,a+j+1)
      face(a+j+1,b+j,b+j+1)
    }
  }
  const center=positions.length/3
  vertex(0,0,0,grass,1)
  for(let n=0;n<count;n++){
    face(n*stride+stride-1,((n+1)%count)*stride+stride-1,center)
  }
  k.surface(positions,indices,colors)
}

function tree(k,x,z,s,kind,leaves,tips,angle) {
  const {cyl,stone,beam}=k
  const bark=0x77523c
  if(kind===0){
    cyl(bark,x,.21*s,z,.029*s,.058*s,.43*s,6)
    for(let tier=0;tier<3;tier++){
      const radius=(.27-tier*.052)*s
      cyl(tier===2?tips:leaves,x,(.43+tier*.2)*s,z,.025*s,radius,.35*s,7,0,angle+tier*.3,.04)
    }
    return
  }
  const tip=[x+.09*s,.54*s,z-.025*s]
  beam(bark,[x,-.01,z],tip,.05*s,6)
  beam(bark,[x+.04*s,.27*s,z],[x-.16*s,.47*s,z+.07*s],.025*s,5)
  const lift=kind===2?.06:0
  stone(leaves,x-.12*s,(.51+lift)*s,z,.25*s,.25*s,.24*s,angle)
  stone(tips,x+.11*s,(.58+lift)*s,z-.07*s,.24*s,.27*s,.22*s,angle+.8)
  stone(leaves,x+.02*s,(.72+lift)*s,z+.04*s,.24*s,.25*s,.21*s,angle+1.6)
}

export function island(id,i,side) {
  const k=kit(), {box,cyl,stone}=k
  let seed=(i+43)*92821
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const [grass,meadow,rock,leaves,tips,flower]=palettes[i%palettes.length]
  shore(k,i,side,grass,meadow,rock,rand)

  const turn=i*.79
  for(let patch=0;patch<5;patch++){
    const angle=turn+patch*1.32
    for(let n=0;n<3;n++){
      const a=angle+(rand()-.5)*.42
      if(Math.abs(Math.sin(a))<.32 && Math.cos(a)>0) continue
      const r=1.40+rand()*.28, size=.064+rand()*.135
      stone(n===0?rock:0xb39c82,Math.sin(a)*r,-.15+rand()*.09,
        side*Math.cos(a)*r,size,size*(.58+rand()*.55),size*.77,a)
    }
  }

  const groves=[
    [[-.99,-.61],[.99,-.76],[1.24,-.28]],
    [[-1.10,-.66],[-1.28,-.35],[1.09,-.54]],
    [[-.88,-.88],[-1.16,-.64],[1.23,.09]],
    [[-1.20,-.35],[1.18,-.52]],
    [[.98,-.84],[1.23,-.52],[-1.16,.21]],
    [[-.93,-.90],[-1.18,-.62],[1.18,.34]],
    [[1.14,-.38],[.91,-.77],[-1.06,.36]],
    [[-1.14,-.58],[1.12,-.56],[1.25,-.21]],
    [[-.98,-.88],[.99,-.85]],
    [[-1.18,-.42],[1.16,-.52],[.9,-.85]],
  ]
  groves[i%groves.length].forEach(([x,z], n)=>{
    const scale=.78+rand()*.46
    for (let j=0;j<3;j++){
      const radius=.08+.07*rand()
      stone(j===1 ? flower : tips,x+.26*Math.sin(j*2.1),.065,z*side+.26*Math.cos(j*2.1),radius,.14,radius,j)
    }
    tree(k,x,z*side,scale,id==='wind'?2:(i+n)%3,leaves,tips,rand()*6.28)
  })

  for(let patch=0;patch<5;patch++){
    const a=turn+patch*1.55
    const x=1.24*Math.sin(a), z=side*1.24*Math.cos(a)
    if(Math.abs(x)<.45 && z*side>0) continue
    for(let n=0;n<5;n++){
      const dx=x+(rand()-.5)*.25, dz=z+(rand()-.5)*.25
      const height=.035+rand()*.047
      cyl(leaves,dx,height/2,dz,.009,.014,height,4,.2,0,-.17)
      if(n%3!==0) stone(n%2?flower:0xffe4af,dx+.006,height,dz,.025,.014,.026,a)
    }
  }

  for(let n=0;n<8;n++){
    const x=(n%2?1:-1)*(.33+rand()*.10)
    const z=side*(.80+rand()*.48)
    stone(n%3?0xc2b286:0xd9c397,x,.008,z,.035+rand()*.03,.016,.029+rand()*.025,n)
  }
  for(let j=0;j<7;j++){
    const y=[-.032,-.059,-.091,-.118,-.13,-.13,-.13][j]
    box([0xcc9356,0xe4ac6a,0xd6a169][j%3],0,y,side*(1.30+.122*j),.65,.075,.113)
  }
  for(const x of [-.29,.29])for(const z of [1.71,2.03]){
    cyl(0x86563d,x,-.225,z*side,.043,.053,.46,7)
    cyl(0xe8c083,x,.007,z*side,.047,.048,.045,7)
  }
  if(i<5) landmarkA(id,k)
  else landmarkB(id,k)
  return k.bake()
}
