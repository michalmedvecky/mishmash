import * as T from '../demo/vendor/three.module.min.js'
import { ocean } from './ocean.js'

let backdrop
function create() {
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2')
  if(!context) return null
  const renderer=new T.WebGLRenderer({canvas,context})
  canvas.className='tide'
  canvas.setAttribute('aria-hidden','true')
  const camera=new T.OrthographicCamera(-9,9,6,-6,.1,80)
  camera.position.set(1,12,8)
  camera.lookAt(0,0,0)
  const scene=new T.Scene()
  const water=ocean()
  scene.add(water)
  return {renderer,canvas,camera,scene,water}
}

export function tide(signal){
  if(backdrop===undefined) {
    try { backdrop=create() } catch { backdrop=null }
  }
  if(!backdrop) return
  const {renderer,canvas,scene,water,camera}=backdrop
  document.body.prepend(canvas)
  let timer
  function paint(){
    if(!document.hidden) {
      water.userData.time(performance.now()*.00033)
      renderer.render(scene,camera)
    }
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) timer=setTimeout(paint,80)
  }
  function resize(){
    camera.left=-6*innerWidth/innerHeight
    camera.right=-camera.left
    camera.updateProjectionMatrix()
    renderer.setSize(Math.ceil(innerWidth*.45),Math.ceil(innerHeight*.45),false)
    clearTimeout(timer)
    paint()
  }
  resize()
  window.addEventListener('resize',resize,{signal})
  signal.addEventListener('abort',()=>{clearTimeout(timer);canvas.remove()},{once:true})
}
