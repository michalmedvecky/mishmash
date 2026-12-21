import { gameCamera } from './game-camera.js'
import * as T from '../demo/vendor/three.module.min.js'

// One WebGL context across games. The original, accessible SVG remains mounted
// beneath the scene and becomes visible again if graphics support is lost.
let renderer
function getRenderer() {
  if (renderer !== undefined) return renderer
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  renderer = context ? new T.WebGLRenderer({ canvas, context }) : null
  return renderer
}

export function diorama(stage, signal, { width = 12, angle = 20, centerY = 0, background = 0x85d4e5 } = {}) {
  let gl
  try { gl = getRenderer() } catch { return null }
  if (!gl || signal.aborted || gl.getContext().isContextLost()) return null
  const canvas = gl.domElement
  const scene = new T.Scene()
  scene.background = new T.Color(background)
  const half = width / 2
  const camera = new T.OrthographicCamera(-half, half, half*11/24, -half*11/24, .001*width, 25*width)
  const a = angle * Math.PI / 180
  camera.position.set(0,centerY+Math.sin(a)*width*6,Math.cos(a)*width*6)
  camera.lookAt(0,centerY,0)
  camera.updateMatrixWorld()
  const sky = new T.HemisphereLight(0xfff9f2,0xa0bdd8,1.8)
  const sun = new T.DirectionalLight(0xffedce,2.4)
  sun.position.set(-.58,1,.48).multiplyScalar(width)
  scene.add(sky,sun)
  const textures = new Map()
  function label(text,x,y,z,size,color='#ffffff',background='#103345') {
    const key = JSON.stringify([text,color,background])
    if (!textures.has(key)) {
      const image = document.createElement('canvas')
      const ctx = image.getContext('2d')
      const font = '850 82px system-ui, sans-serif'
      ctx.font = font
      image.width = Math.ceil(ctx.measureText(String(text)).width)+40
      image.height = 112
      ctx.font = font
      if (background && background !== 'transparent') {
        ctx.fillStyle = background
        ctx.beginPath()
        ctx.roundRect(0,0,image.width,112,22)
        ctx.fill()
      }
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text,image.width/2,54)
      cacheTexture(key, image)
    }
    const marker = sprite(textures.get(key),x,y,z,size)
    marker.layers.set(1)
    return marker
  }
  function cacheTexture(key,image) {
    const map = new T.CanvasTexture(image)
    map.colorSpace = T.SRGBColorSpace
    map.minFilter = T.LinearFilter
    map.generateMipmaps = false
    textures.set(key,map)
  }
  function glyph(draw,x,y,z,size) {
    if (!textures.has(draw)) {
      const image = document.createElement('canvas')
      image.width = image.height = 96
      draw(image.getContext('2d'))
      cacheTexture(draw,image)
    }
    return sprite(textures.get(draw),x,y,z,size)
  }
  function sprite(map,x,y,z,size) {
    const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))
    sprite.renderOrder=10
    sprite.position.set(x,y,z)
    sprite.scale.set(size*map.image.width/map.image.height,size,1)
    scene.add(sprite)
    return sprite
  }
  function clear() {
    const meshes=new Set(), materials=new Set()
    for(const obj of [...scene.children]) {
      if(obj===sun || obj===sky) continue
      obj.traverse(child=>{
        if(child.isInstancedMesh) child.dispose()
        if(child.geometry && !child.isSprite) meshes.add(child.geometry)
        if(child.material) for(const m of [child.material].flat()) materials.add(m)
      })
      scene.remove(obj)
    }
    for(const geo of meshes) geo.dispose()
    for(const m of materials) m.dispose()
    for(const map of textures.values()) map.dispose()
    textures.clear()
  }
  // Static activities such as mixing colours need a frame only on input or resize.
  const view={scene,camera,canvas,label,glyph,dispose,frame:null,invalidate}
  function invalidate(){
    if(!disposed && !request) request=requestAnimationFrame(render)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let request, last=-Infinity, disposed=false
  function resize(){
    gl.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)))
    gl.setSize(Math.max(1,stage.clientWidth),Math.max(1,stage.clientHeight),false)
    last=-Infinity
    invalidate()
  }
  const observer=new ResizeObserver(resize)
  function dispose() {
    if(disposed) return
    disposed=true
    observer.disconnect()
    cancelAnimationFrame(request)
    view.controls.dispose()
    canvas.remove()
    canvas.removeEventListener('webglcontextlost',dispose)
    clear()
    gl.renderLists.dispose()
    if(sun.shadow.map) sun.shadow.dispose()
    gl.shadowMap.enabled=false
  }
  function render(now) {
    if(disposed) return
    request=null
    if(view.frame) invalidate()
    if(document.hidden || (view.frame && now-last<1000/45)) return
    last=now
    try {
      view.frame?.(reduced.matches?0:now/1000)
      gl.render(scene,camera)
    } catch (error) {
      console.warn('Přepínám na ilustrovanou scénu.',error)
      dispose()
    }
  }
  canvas.className='diorama'
  canvas.setAttribute('aria-hidden','true')
  stage.after(canvas)
  view.controls=gameCamera(stage,canvas,camera,centerY,invalidate)
  resize()
  observer.observe(stage)
  canvas.addEventListener('webglcontextlost',dispose)
  signal.addEventListener('abort',dispose,{once:true})
  document.addEventListener('visibilitychange',invalidate,{signal})
  return view
}
