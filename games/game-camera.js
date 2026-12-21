import { Vector3, MathUtils } from '../demo/vendor/three.module.min.js'

// Side-view courses have scenery behind the track. Keep that scenery behind
// the player, and keep the postman's control arrows aligned with the board.
const limits = {
  bridge: [Infinity, 6, 79], raft: [Infinity, 12, 80], island: [Infinity, 15, 80],
  post: [35, 38, 84], echo: [55, 24, 82], water: [55, 18, 78],
  colors: [38, 4, 38], flight: [40, 4, 35], marble: [48, 4, 50], wind: [48, 4, 50],
}
const { clamp, degToRad, radToDeg } = MathUtils

export function gameCamera(stage, canvas, camera, centerY = 0, invalidate = () => {}) {
  const id = stage.closest('.game').dataset.game
  const [turn, low, high] = limits[id]
  const origin = new Vector3(0,centerY,0)
  const focus = origin.clone()
  const offset = camera.position.clone().sub(origin)
  const radius = offset.length()
  const initial = radToDeg(Math.atan2(offset.y,offset.z))
  const width = camera.right-camera.left
  const controller = new AbortController()
  const { signal } = controller
  const pointers = new Map()
  let yaw = 0, pitch = initial, expanded = false, labels = true, tracking = false

  const panel = document.createElement('div')
  panel.className = 'game-camera'
  panel.innerHTML = `
    <div role="group" aria-label="Pohled na hru">
      <button type="button" data-camera-reset title="Původní pohled" aria-label="Původní pohled" hidden>
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/></svg>
      </button>
      <button type="button" data-view="menu" aria-label="Ovládání kamery" aria-expanded="false" title="Kamera · tažením otoč, kolečkem nebo dvěma prsty přibliž">
        <svg viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>
      </button>
    </div>
    <div class="view-options" role="group" aria-label="Ovládání kamery" hidden>
      <button type="button" data-view="left" aria-label="Otočit doleva">↶</button>
      <button type="button" data-view="right" aria-label="Otočit doprava">↷</button>
      <button type="button" data-view="out" aria-label="Oddálit">−</button>
      <button type="button" data-view="in" aria-label="Přiblížit">+</button>
      ${id==='bridge' ? '<button type="button" data-view="bug" aria-label="Sledovat brouka" title="Sledovat brouka" aria-pressed="false"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="6" ry="7"/><path d="M8 8Q12 1 16 8M9 5 7 2m8 3 2-3M4 8l3 3m10 0 3-3M3 14h3m12 0h3M4 20l3-3m10 0 3 3M12 10v11"/></svg></button>' : ''}
      ${id==='post' ? '' : '<button type="button" data-view="labels" aria-label="Popisky" aria-pressed="true" title="Popisky">Aa</button>'}
    </div>`
  stage.parentElement.append(panel)
  const reset = panel.querySelector('[data-camera-reset]')
  const menu = panel.querySelector('[data-view="menu"]')
  const options = panel.querySelector('.view-options')
  const bug = panel.querySelector('[data-view="bug"]')
  let originalLabels
  function setLabels(on) {
    labels=on
    panel.querySelector('[data-view="labels"]')?.setAttribute('aria-pressed',String(on))
  }
  function track(on) {
    if(on===tracking) return
    if(on) originalLabels=labels
    setLabels(on ? false : originalLabels)
    tracking=on
    bug?.setAttribute('aria-pressed',String(on))
  }
  function open(on) {
    expanded = on
    options.hidden = !on
    menu.setAttribute('aria-expanded',String(on))
  }
  function update() {
    const a=degToRad(yaw), b=degToRad(pitch)
    camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b))
      .multiplyScalar(radius).add(focus)
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    // Sprite labels have their own layer. At the end of the bridge the rows
    // line up behind each other, so don't draw a pile of overlapping numbers.
    if(labels && !(id==='bridge' && Math.abs(Math.cos(a))<.42)) camera.layers.enable(1)
    else camera.layers.disable(1)
    canvas.dataset.yaw=String(yaw)
    canvas.dataset.pitch=String(pitch)
    canvas.dataset.zoom=String(camera.zoom)
    reset.hidden = !yaw && pitch===initial && camera.zoom===1 && focus.equals(origin) && labels
    invalidate()
  }
  function rotate(dx,dy) {
    yaw=clamp(yaw+dx,-turn,turn)%360
    pitch=clamp(pitch+dy,low,high)
    update()
  }
  // Move in the camera plane. Account for the previous and new magnification
  // separately so the point under the cursor or between the fingers stays put.
  function move(x,y,dx,dy,ratio) {
    if(tracking) track(false)
    const rect=canvas.getBoundingClientRect()
    const before=width/rect.width/camera.zoom
    camera.zoom=clamp(camera.zoom*ratio,.8,4.5)
    const after=width/rect.width/camera.zoom
    const u=x-rect.left-rect.width/2, v=y-rect.top-rect.height/2
    const delta=new Vector3(u*(before-after)-dx*after,-v*(before-after)+dy*after,0)
    focus.add(delta.applyQuaternion(camera.quaternion))
    focus.sub(origin).clampLength(0,width*.54).add(origin)
    update()
  }
  panel.onclick=e=>{
    const button=e.target.closest('button')
    if(!button) return
    const op=button.dataset.view
    if(button===reset){
      track(false)
      focus.copy(origin)
      yaw=0
      pitch=initial
      camera.zoom=1
      setLabels(true)
      open(false)
      update()
    } else if(op==='menu') open(!expanded)
    else if(op==='bug'){
      track(!tracking)
      if(tracking){
        yaw=32
        pitch=21
        camera.zoom=3.3
      }
      open(false)
      update()
    } else if(op==='labels'){
      setLabels(!labels)
      update()
    } else if(op==='left'||op==='right') rotate(op==='left' ? -20 : 20,0)
    else {
      camera.zoom=clamp(camera.zoom*(op==='in' ? 1.4 : 1/1.4),.8,4.5)
      update()
    }
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const lines=e.deltaMode===0 ? e.deltaY : e.deltaY*20
    move(e.clientX,e.clientY,0,0,Math.exp(-clamp(lines,-180,180)*.0025))
  },{signal,passive:false})
  canvas.addEventListener('pointerdown',e=>{
    if(pointers.size>=2) return
    open(false)
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId)
    if(!p) return
    const dx=e.clientX-p.x, dy=e.clientY-p.y
    const other=[...pointers.values()].find(point=>point!==p)
    if(other){
      const before=Math.hypot(p.x-other.x,p.y-other.y)
      const after=Math.hypot(e.clientX-other.x,e.clientY-other.y)
      move((p.x+other.x)/2,(p.y+other.y)/2,dx/2,dy/2,before>8 && after>8 ? after/before : 1)
    } else if(e.buttons===2 || e.shiftKey) move(p.x,p.y,dx,dy,1)
    else rotate(-dx*.52,dy*.4)
    p.x=e.clientX
    p.y=e.clientY
  },{signal})
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(name,e=>pointers.delete(e.pointerId),{signal})
  }
  update()
  return {
    follow(point){
      if(!tracking) return
      camera.position.sub(focus)
      focus.copy(point)
      focus.y+=.36
      camera.position.add(focus)
    },
    dispose(){
      controller.abort()
      pointers.clear()
      panel.remove()
    }
  }
}
