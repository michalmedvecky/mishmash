// One local adventure. Persist decisions, not timers or in-flight animations.
function createDay({play,reduced,openPool}) {
  const $=id=>document.getElementById(id)
  const key='oria.first-day.v1'
  const coast=$('coast'), shore=$('shore'), detail=$('detail'), bench=$('bench')
  detail.style.setProperty('--coast-image','url("games/dawn/coast.webp")')
  const fresh=()=>({phase:'sleep',steps:0,level:0,angles:null,x:33,high:false,
    bridge:false,lift:false,vine:false,weights:[],bend:0,gifts:[],panel:'',returned:false})
  let s=fresh(), protectedSave=false, timer, walkTimer, noteTimer
  try {
    const raw=localStorage.getItem(key)
    if(raw){
      const a=JSON.parse(raw)
      const allowed=['sleep','search','glass','held','sea','home','done','coast','pool']
      if(!allowed.includes(a.phase)||![0,1,2].includes(a.steps)||![0,1].includes(a.level)||
        !(a.x>=12 && a.x<=265)||!['','garden','balance','mirror','end'].includes(a.panel)||
        !Array.isArray(a.weights)||!a.weights.every(w=>[1,2,4].includes(w))||
        !Array.isArray(a.gifts)||!a.gifts.every(g=>['cloth','map'].includes(g))||
        ![0,1,2,3].includes(a.bend)|| (a.angles!==null&&(!Array.isArray(a.angles)||
          a.angles.length!==(a.level?5:3)||!a.angles.every(n=>[0,1,2,3].includes(n))))) throw Error()
      s={...s,...a}
    }
  } catch {protectedSave=true;$('unsaved').hidden=false}
  function save(patch={}) {
    Object.assign(s,patch)
    if(protectedSave) return
    try {localStorage.setItem(key,JSON.stringify(s));$('unsaved').hidden=true}
    catch {$('unsaved').hidden=false}
  }
  const pos={rope:28,lift:61,family:106,reflect:178,vine:244,sprout:244}
  const items=Object.keys(pos)
  for(const id of items) $(id).style.left=pos[id]+'cqh'
  $('crossing').innerHTML=Array.from({length:6},(_,i)=>`<img src="games/dawn/stone.webp" style="rotate:${i*55}deg" alt="">`).join('')
  $('fireflies').innerHTML=Array.from({length:35},(_,i)=>`<i style="left:${(i*47)%100}%;top:${(i*37)%95}%;animation-delay:-${i*.47}s"></i>`).join('')
  function camera(){
    const w=coast.clientWidth,h=coast.clientHeight
    if(!w||!h) return
    const pan=Math.max(0,Math.min(284*h/100-w,s.x*h/100-w*.5))
    shore.style.transform=`translateX(${-pan}px)`
    $('horizon').style.transform=`translateX(${-pan*($('horizon').clientWidth-w)/(2.84*h-w)}px)`
  }
  new ResizeObserver(camera).observe(coast)
  function targets(){
    if(s.high) return [28,61,178,244]
    return s.bridge?[28,61,106,153,244]:[28,61,106]
  }
  function focusId(){
    if(s.high) return s.gifts.length?'rope':'reflect'
    if(s.x>120) return s.vine?'vine':'sprout'
    return s.bridge?'sprout':'family'
  }
  function paint(){
    coast.classList.toggle('high',s.high)
    coast.classList.toggle('evening',s.returned)
    $('crossing').hidden=!s.bridge
    $('vine').hidden=!s.vine
    $('sprout').hidden=s.vine
    $('rope').hidden=$('reflect').hidden=!s.high
    $('family').hidden=s.high
    $('lift').disabled=s.high&&!s.lift
    $('sprout').disabled=s.high
    // Leave the object silhouette unobstructed when Mimo stops beside it.
    const near=(s.high?[28,178,244]:[61,106,244]).find(x=>Math.abs(x-s.x)<16)
    const feet=near===undefined?(s.x<43&&!s.high?39:s.x):near-(near===61?19:near===244&&s.vine?20:14)
    $('walker').style.left=feet+'cqh'
    $('pal').style.left=(feet+5)+'cqh'
    $('loot').innerHTML=s.gifts.map(g=>`<img alt="" src="${g==='map'?'games/dawn/map.webp':'games/dawn/cloth.webp'}">`).join('')
    $('loot').hidden=!s.returned
    $('family').innerHTML='<img src="games/dawn/crab.webp" alt="">'+(s.bridge?'<img src="games/dawn/baby.webp" alt="">':'')
    $('family').ariaLabel=s.bridge?'Přejít přes kameny':'Pomoci kráběti'
    $('lift').ariaLabel=s.lift?'Svézt se výtahem':'Vyvážit výtah'
    $('returnBoat').hidden=!s.returned||!s.gifts.includes('cloth')
    $('returnStars').hidden=!s.returned||!s.gifts.includes('map')
    const goal=focusId()
    for(const id of items) $(id).classList.toggle('starred',id===goal)
    const stops=targets()
    const delta=pos[goal]-s.x
    $('prevPlace').classList.toggle('direction',delta< -16)
    $('nextPlace').classList.toggle('direction',delta>16)
    $('prevPlace').hidden=s.x<=stops[0]
    $('nextPlace').hidden=s.x>=stops.at(-1)
    $('journey').textContent=s.high?'Horní stezka':s.x<80?'Molo':s.x<200?'Krabí zátoka':'Zahrada'
    camera()
  }
  function walk(x,high=s.high){
    const from=s.x
    clearTimeout(walkTimer)
    $('walker').classList.toggle('left',x<from)
    const duration=reduced.matches?0:Math.min(1450,300+Math.abs(from-x)*11)
    coast.style.setProperty('--time',duration+'ms')
    coast.classList.add('walking')
    save({x,high})
    paint()
    walkTimer=setTimeout(()=>coast.classList.remove('walking'),duration)
    play('tap')
  }
  function step(dir){
    const t=targets()
    const to=dir>0?t.find(x=>x>s.x):t.reverse().find(x=>x<s.x)
    if(to) walk(to)
    else suggest()
  }
  $('prevPlace').onclick=()=>step(-1)
  $('nextPlace').onclick=()=>step(1)
  shore.onclick=e=>{
    if(e.target.closest('button')) return
    const x=(e.clientX-shore.getBoundingClientRect().left)*100/coast.clientHeight
    const max=s.high||s.bridge?254:110
    walk(Math.round(Math.min(max,Math.max(20,x))))
  }
  function note(text){
    clearTimeout(noteTimer)
    $('dayNote').textContent=text
    $('dayNote').hidden=false
    noteTimer=setTimeout(()=>$('dayNote').hidden=true,4600)
  }
  function suggest(){
    const id=focusId()
    const hints={family:'Klep čeká u kamenů. Pomůžeme mu?',sprout:'Za kameny čeká žíznivá rostlinka.',vine:'Po liáně se dostaneme nahoru!',reflect:'Kam až dosvítí zrcadlo?',rope:'Po zlatém laně zpátky domů!'}
    walk(pos[id],s.high)
    note(hints[id])
    $(id).focus({preventScroll:true})
  }
  $('helpDay').onclick=suggest
  document.addEventListener('keydown',e=>{
    if(coast.hidden||document.querySelector('dialog[open]')) return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      if(!e.repeat) step(e.key==='ArrowRight'?1:-1)
    }
  })
  function close(){
    clearTimeout(timer)
    detail.close()
    bench.replaceChildren()
    save({panel:''})
    paint()
  }
  detail.oncancel=e=>{e.preventDefault();close()}
  $('quitDetail').onclick=close
  function panel(name){
    clearTimeout(timer)
    save({panel:name})
    detail.dataset.kind=name
    $('hintDay').textContent=''
    $('dayNote').hidden=true
    $('assist').hidden=name==='end'
    detail.ariaLabel={garden:'Zaveď vodu k rostlince',balance:'Vyvaž Mima',mirror:'Kam posvítíš?',end:'Doma na molu'}[name]
    if(!detail.open) detail.showModal()
    ;({garden,balance,mirror,end})[name]()
  }
  function finishPuzzle(flag,x){
    save({[flag]:true})
    play('fit')
    bench.classList.add('solved')
    timer=setTimeout(()=>{
      close()
      walk(x,true)
    },reduced.matches?380:1150)
  }
  function garden(){
    bench.className='garden'
    bench.innerHTML=`<svg viewBox="0 0 360 320" aria-hidden="true">
      <path class="trough" d="M25 108H125 M180 163V258"/>
      <path class="flow" d="M25 108H125"/><path id="outflow" class="flow" d="M180 163V258"/>
      <path fill="#84ffff" stroke="#fff8d5" stroke-width="3" d="M27 44Q-7 87 27 88Q61 87 27 44"/>
    </svg>
    <button id="bend" aria-label="Otočit žlab"><svg viewBox="0 0 110 110">
    <path class="trough" d="M0 55 Q55 55 55 0"/><path id="wet" class="flow" d="M0 55 Q55 55 55 0"/></svg></button>
    <img id="plant" src="games/dawn/sprout.webp" alt="Rostlinka">`
    const update=()=>{
      $('bend').style.rotate=s.bend*90+'deg'
      $('wet').style.opacity=s.bend===0||s.bend===3?1:0
      $('outflow').style.opacity=s.bend===3?1:0
      $('bend').ariaLabel='Otočit žlab, otvory '+['vlevo a nahoře','nahoře a vpravo','vpravo a dole','dole a vlevo'][s.bend]
      if(s.bend===3){
        $('bend').disabled=true
        $('plant').src='games/dawn/vine.webp'
        finishPuzzle('vine',244)
      }
    }
    $('bend').onclick=()=>{save({bend:s.bend+1});play('gem');update()}
    update()
  }
  function balance(){
    bench.className='balance'
    bench.innerHTML=`<div id="scale"><div class="pan"><img src="games/dawn/mimo1.webp" alt="Mimo"><b>● ● ●</b></div>
      <div class="pan"><b id="mass"></b></div></div>
      <div id="weights">${[2,4,1].map(n=>`<button data-w="${n}" aria-label="Závaží ${n}">${'●'.repeat(n)}</button>`).join('')}</div>`
    const update=()=>{
      const sum=s.weights.reduce((a,b)=>a+b,0)
      $('mass').textContent=sum?'●'.repeat(sum):'＋'
      $('scale').style.rotate=Math.sign(sum-3)*10+'deg'
      for(const el of $('weights').children){
        el.setAttribute('aria-pressed',String(s.weights.includes(+el.dataset.w)))
        el.disabled=sum===3
      }
      if(sum===3) finishPuzzle('lift',61)
    }
    for(const el of $('weights').children) el.onclick=()=>{
      const n=+el.dataset.w
      save({weights:s.weights.includes(n)?s.weights.filter(v=>v!==n):[...s.weights,n]})
      play('tap');update()
    }
    update()
  }
  function mirror(){
    bench.className='mirror'
    bench.innerHTML=`<button id="cavern" aria-label="Posvítit na malbu v jeskyni"><img src="games/dawn/cave.webp" alt=""></button>
      <button id="trader" aria-label="Posvítit lodi do úžiny"><img src="games/dawn/boat.webp" alt=""></button>
      <div id="ray"></div><img id="glassDay" src="games/dawn/mirror.webp" alt="Zrcadlo">`
    for(const [id,gift] of [['cavern','map'],['trader','cloth']]){
      if(s.gifts.includes(gift)) $(id).classList.add('visited')
      $(id).onclick=()=>{
        if(bench.classList.contains('litDay')) return
        bench.classList.add('litDay',id)
        $(id).classList.add('visited')
        if(!s.gifts.includes(gift)) save({gifts:[...s.gifts,gift]})
        play('fit')
        $(id).insertAdjacentHTML('beforeend',`<img class="prize" alt="" src="${gift==='map'?'games/dawn/map.webp':'games/dawn/cloth.webp'}">`)
        timer=setTimeout(()=>{close();walk(51,true)},reduced.matches?1000:1900)
      }
    }
  }
  function end(){
    bench.className='finale'
    bench.innerHTML=`<div id="constellation">✦　✧　✦</div><img class="pair" src="games/dawn/friends.webp" alt="Mimo a Pip">
      <div class="keepsakes">${$('loot').innerHTML}</div>
      <button id="continueDay" aria-label="Pokračovat na pobřeží">☾</button>`
    $('continueDay').onclick=close
    $('continueDay').focus({preventScroll:true})
    play('home')
  }
  $('assist').onclick=()=>{
    play('crab')
    const help={balance:'Mimo váží tři tečky. Zkus dvě a jednu. Klepnutím závaží vrátíš.',garden:'Otáčej kolenem, až voda poteče dolů ke kořínkům.',mirror:'Klepni na jeskyni nebo na loď. Můžeš se sem vrátit.'}
    $('hintDay').textContent=help[s.panel]
    if(s.panel==='balance') for(const el of $('weights').children) el.classList.toggle('advice',s.weights.includes(+el.dataset.w)===(+el.dataset.w===4))
    if(s.panel==='garden') $('bend').classList.add('advice')
    if(s.panel==='mirror') $('trader').classList.add('advice')
  }
  $('lift').onclick=()=>s.lift?walk(61,!s.high):panel('balance')
  $('family').onclick=()=>s.bridge?walk(207):openPool()
  $('sprout').onclick=()=>s.bridge?panel('garden'):suggest()
  $('vine').onclick=()=>walk(244,!s.high)
  $('reflect').onclick=()=>panel('mirror')
  $('rope').onclick=()=>{
    walk(28,false)
    if(s.gifts.length){
      save({returned:true})
      paint()
      panel('end')
    }
  }
  return {
    get state(){return s},save,
    enter(crossed=false){
      coast.hidden=false
      if(crossed) save({bridge:true,x:106})
      paint()
      if(crossed) walk(218)
      if(s.panel) panel(s.panel)
    },
    reset(){
      clearTimeout(timer);clearTimeout(noteTimer);clearTimeout(walkTimer)
      coast.hidden=$('dayNote').hidden=true
      detail.close()
      s=fresh()
      save()
    }
  }
}
