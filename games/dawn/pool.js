// Each stone is a straight or curved channel. Light only flows between matching ends.
// Directions in painting coordinates: east, south, west, north. Portrait swaps axes.
const poolPaths = [
  {points:[[0,1],[1,1],[2,1],[3,1],[4,1]], turns:[0,1,0]},
  {points:[[0,2],[1,2],[2,2],[2,1],[2,0],[3,0],[4,0]], turns:[1,3,0,2,0]}
]
function poolRoute(level) {
  const {points, turns}=poolPaths[level]
  const direction=([x,y],[u,v])=>u>x?0:v>y?1:u<x?2:3
  const cells=turns.map((angle,i)=>({
    angle, entry:direction(points[i+1],points[i]), exit:direction(points[i+1],points[i+2])
  }))
  function litCount() {
    const i=cells.findIndex(c=>c.angle%4!==0 && !(c.angle%2===0 && Math.abs(c.entry-c.exit)===2))
    return i<0?cells.length:i
  }
  return {points,cells,litCount}
}

function createPool({play,reduced,onExit,onSave}) {
  const $=id=>document.getElementById(id)
  const pool=$('pool'), stones=$('stones'), baby=$('baby')
  const adult=$('parentCrab'), next=$('nextPool'), again=$('again')
  let level=0, route, state, timer, help
  function place(el,[x,y]) {
    el.style.setProperty('--across',((x+.5)*20)+'%')
    el.style.setProperty('--down',((y+.5)*100/3)+'%')
  }
  function stop(){
    clearTimeout(timer)
    clearTimeout(help)
  }
  function call() {
    play('crab')
    if(state==='ready') {
      const first=stones.children[route.litCount()]
      first?.classList.add('guide')
    }
  }
  function status(text){
    $('poolStatus').textContent=text
  }
  function turn(i){
    if(state!=='ready') return
    const before=route.litCount()
    route.cells[i].angle++
    refresh()
    onSave(level,route.cells.map(c=>c.angle%4))
    const after=route.litCount()
    if(after===route.cells.length) cross()
    else play(after>before?'gem':'tap')
  }
  function refresh(){
    clearTimeout(help)
    const lit=route.litCount()
    route.cells.forEach(({angle},i)=>{
      const el=stones.children[i]
      el.style.setProperty('--turn',angle*90+'deg')
      el.classList.toggle('on',i<lit)
      el.classList.toggle('edge',i===lit)
      el.classList.remove('guide')
      el.setAttribute('aria-label','Otočit kámen '+(i+1)+(i<lit?', svítí':i===lit?', tady světlo končí':''))
    })
    status('Svítí '+lit+' z '+route.cells.length+' kamenů.')
    if(!level && lit<route.cells.length) help=setTimeout(call,5500)
  }
  function cross(){
    state='moving'
    pool.classList.add('crossing')
    play('fit')
    for(const stone of stones.children) stone.disabled=true
    let i=route.points.length-2
    const step=()=>{
      if(i>0 && !reduced.matches){
        place(baby,route.points[i--])
        play('tap')
        timer=setTimeout(step,390)
        return
      }
      state='won'
      pool.classList.add('reunion')
      stones.hidden=true
      adult.setAttribute('aria-label','Krabí rodina')
      $('sibling').hidden=level===0
      next.hidden=level!==0
      again.hidden=level===0
      status(level?'Obě krábata jsou doma.':'První krábě je doma.')
      play('home')
      ;(level?again:next).focus({preventScroll:true})
    }
    timer=setTimeout(step,reduced.matches?0:450)
  }
  function setup(n,angles){
    stop()
    level=n
    route=poolRoute(n)
    if(angles) route.cells.forEach((c,i)=>c.angle=angles[i])
    onSave(n,route.cells.map(c=>c.angle%4))
    state='ready'
    pool.classList.remove('reunion','crossing')
    $('sibling').hidden=next.hidden=again.hidden=true
    adult.setAttribute('aria-label','Zavolat krábě')
    stones.hidden=false
    stones.replaceChildren()
    place(adult,route.points[0])
    place(baby,route.points.at(-1))
    const ends=['100 50','50 100','0 50','50 0']
    route.cells.forEach(({entry,exit},i)=>{
      const el=document.createElement('button')
      el.id='stone'+i
      el.className='pebble'
      place(el,route.points[i+1])
      const path='M'+ends[entry]+' Q50 50 '+ends[exit]
      el.innerHTML='<img src="games/dawn/stone.webp" alt=""><svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+path+'"/><path d="'+path+'"/></svg>'
      el.onclick=()=>turn(i)
      stones.append(el)
    })
    refresh()
    if(route.litCount()===route.cells.length) return cross()
    stones.children[route.litCount()].focus({preventScroll:true})
    play('map')
  }
  function reset(){
    stop()
    pool.hidden=again.hidden=true
    state=null
    level=0
  }
  function leave(){
    reset()
    onExit()
  }
  next.onclick=()=>setup(1)
  adult.onclick=baby.onclick=call
  $('backPier').onclick=leave
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !pool.hidden) leave() })
  return {reset,enter(n,angles){
    pool.hidden=false
    setup(n,angles)
  }}
}
