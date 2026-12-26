(() => {
  const $ = id => document.getElementById(id)
  const stage = $('stage'), gem = $('gem'), tower = $('tower'), bird = $('bird')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = stage.querySelector('canvas'), pen = canvas.getContext('2d')
  const clips = {
    call:['games/voice/cs/sleeping.call-c68fea67.mp3','Mimo? Slyšíš mě? Tady Pip. V té mlze nevidím domů.'],
    dark:['games/voice/cs/signal.dark-a3125643.mp3','Mimo! Maják zhasl a já nevidím na cestu.'],
    fit:['games/voice/cs/lens.fit-d11788c4.mp3','Až čočku zasadíš, uvidím světlo i v mlze.'],
    light:['games/voice/cs/home.light-e4bd52e7.mp3','Vidím světlo! Mimo, už tě vidím!'],
    map:['games/voice/cs/home.map-1cf22577.mp3','Díky, Mimo! Nakreslil jsem, co jsem viděl z mlhy.'],
    mark:['games/voice/cs/home.mark-47fd20e1.mp3','Tahle značka je i na tvém amuletu. Kde ještě bude?']
  }
  let ctx, cue, muted=false, subtitles=false, line='', captionTimer, hintTimer
  let phase, drag, steps, target, rayTime, width, height, frame, beamOrigin
  const voice = new Audio()
  const showText = () => {
    const caption = line && (subtitles || muted || voice.error) ? 'Pip · '+clips[line][1] : ''
    $('caption').textContent = $('chart').open ? '' : caption
    $('mapCaption').textContent = $('chart').open ? caption : ''
    const speaking=!!line && (muted || !voice.paused || !!caption)
    stage.classList.toggle('speech',speaking)
    $('caller').hidden=!speaking || !['search','glass','held'].includes(phase)
    $('caller').classList.toggle('talking',speaking)
    bird.classList.toggle('talking',speaking && phase==='sea')
    $('pip').classList.toggle('talking',speaking && !$('chart').open && ['home','done'].includes(phase))
  }
  voice.onplaying=showText
  voice.onended=()=>{ line=''; showText() }
  function speak(id) {
    clearTimeout(captionTimer)
    voice.pause()
    line=id
    if (line) {
      voice.src=clips[id][0]
      if (!muted) voice.play().catch(() => {
        if (line === id) { showText(); $($('chart').open?'mapCaption':'caption').textContent='Pip · '+clips[id][1] }
      })
      captionTimer=setTimeout(() => { line=''; showText() },5000)
    }
    showText()
  }
  function play(name) {
    if (muted) return
    try {
      if (!ctx) {
        ctx=new AudioContext()
        cue=makeSound(ctx)
      }
      if (ctx.state!=='running') ctx.resume().catch(()=>{})
      cue(name)
    } catch { /* The voice and all visual interactions work without Web Audio. */ }
  }
  $('sound').onclick=()=>{
    muted=!muted
    if(muted) day.quiet()
    $('sound').setAttribute('aria-pressed',String(!muted))
    if (muted) { voice.pause(); ctx?.suspend() }
    else { play('tap'); if(line) speak(line) }
    showText()
  }
  $('cc').onclick=()=>{
    subtitles=!subtitles
    $('cc').setAttribute('aria-pressed',String(subtitles))
    showText()
  }

  // Positions from the actual painted scene, including its responsive crop.
  function center(el) {
    const b=el.getBoundingClientRect(), s=stage.getBoundingClientRect()
    return [b.left+b.width/2-s.left,b.top+b.height/2-s.top]
  }
  const motes=Array.from({length:65},()=>[Math.random(),Math.random(),Math.random()*6])
  let sparks=[]
  function burst(el) {
    const [x,y]=center(el)
    if (!reduced.matches) for(let i=0;i<32;i++) {
      const a=i/32*Math.PI*2, v=35+Math.random()*95
      sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-43,born:performance.now()})
    }
    drawOnce()
  }
  function glint(x,y,r,alpha) {
    pen.globalAlpha=alpha
    pen.fillStyle='#ffed9d'
    pen.beginPath()
    pen.arc(x,y,r,0,Math.PI*2)
    pen.fill()
  }
  function drawOnce() {
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(draw)
  }
  let lastFrame=-100
  function draw(now) {
    if(!reduced.matches && now-lastFrame<30) { frame=requestAnimationFrame(draw); return }
    lastFrame=now
    pen.clearRect(0,0,width,height)
    const t=reduced.matches?0:now/1000
    pen.globalCompositeOperation='lighter'
    pen.shadowColor='#ffad3b'
    pen.shadowBlur=0
    for(const [x,y,z] of motes) {
      const a=.5+.46*Math.sin(z*3+t*1.52)
      glint(x*width+10*Math.sin(z+t*.33),y*height+14*Math.cos(z*5+t*.44),.55+a*1.3,a*.83)
    }
    if (!reduced.matches) sparks=sparks.filter(p=>{
      const age=(now-p.born)/1000
      if(age>=1) return false
      glint(p.x+p.vx*age,p.y+p.vy*age+86*age*age,2.4*(1-age),1-age)
      return true
    })
    pen.globalAlpha=1
    pen.shadowBlur=0
    if (!['coast','pool'].includes(phase) && stage.classList.contains('lit')) {
      const [x,y]=beamOrigin
      const [u,v]=target ? center(target) : [width*(.48+.38*Math.sin(t*.62)),height*.54]
      const d=Math.hypot(u-x,v-y), radius=Math.min(width,height)*.1
      pen.save()
      pen.translate(x,y)
      pen.rotate(Math.atan2(v-y,u-x))
      const gradient=pen.createLinearGradient(0,0,d,0)
      gradient.addColorStop(0,'#ffec9ec9')
      gradient.addColorStop(.7,'#ffdb814e')
      gradient.addColorStop(1,'#ffdd7604')
      pen.fillStyle=gradient
      pen.beginPath()
      pen.moveTo(0,-3); pen.lineTo(d,-radius); pen.lineTo(d,radius); pen.lineTo(0,3)
      pen.fill()
      pen.restore()
      const light=pen.createRadialGradient(u,v,0,u,v,radius)
      light.addColorStop(0,'#ffe59166'); light.addColorStop(1,'#ffd99100')
      pen.fillStyle=light
      pen.fillRect(u-radius,v-radius,radius*2,radius*2)
      if (now>rayTime && !reduced.matches) target=null
    }
    if (!reduced.matches && !['coast','pool'].includes(phase)) frame=requestAnimationFrame(draw)
  }
  function resize() {
    width=stage.clientWidth; height=stage.clientHeight
    const ratio=Math.min(devicePixelRatio,1.5,1600/width)
    canvas.width=width*ratio; canvas.height=height*ratio
    pen.setTransform(ratio,0,0,ratio,0,0)
    const land=$('land').getBoundingClientRect()
    const water=land.top-stage.getBoundingClientRect().top+land.height*(height>=width ? .579 : .644)
    stage.style.setProperty('--water',Math.min(water,height*.66)+'px')
    beamOrigin=center(tower)
    drawOnce()
  }
  new ResizeObserver(resize).observe(stage)
  reduced.addEventListener('change',resize)
  function change(next) {
    clearTimeout(hintTimer)
    phase=stage.dataset.phase=next
    if(!restoring) day.save({phase,steps:Math.min(steps,2)})
    stage.querySelectorAll('.guide').forEach(el=>el.classList.remove('guide'))
    const guide={search:'shell',glass:'gem',held:'tower',home:'map',done:'crab'}[phase]
    if (guide) $(guide).classList.add('guide')
    if (phase==='search') hintTimer=setTimeout(()=>speak('dark'),5600)
    $('fox').ariaLabel=phase==='sleep'?'Probudit Mima':'Zopakovat Pipův hlas'
    tower.ariaLabel=phase==='held'?'Zasadit čočku do majáku':'Maják'
    tower.disabled=phase==='sleep'
    showText()
    drawOnce()
  }
  let restoring=true
  const day=createDay({play,reduced,muted:()=>muted,subtitles:()=>subtitles,openPool(){
    $('coast').hidden=true
    change('pool')
    pool.enter(day.state.level,day.state.angles)
  }})
  const pool=createPool({play,reduced,onSave:(level,angles)=>day.save({level,angles}),onExit:()=>shore(false)})
  function shore(crossed){
    speak('')
    pool.reset()
    change('coast')
    day.enter(crossed)
  }
  function restart() {
    pool.reset()
    $('crab').ariaLabel='Krab'
    speak('')
    $('chart').close()
    $('again').hidden=true
    $('chart').querySelectorAll('button').forEach(el=>el.className='')
    steps=0; target=drag=null; sparks=[]
    stage.getAnimations({subtree:true}).forEach(a=>{ if (!a.animationName) a.cancel() })
    for (const id of ['gem','shell','sea','pip','map','crab']) $(id).hidden=true
    for (const el of $('sea').children) { el.className=''; el.hidden=false }
    $('whale').ariaLabel='Prosvítit levou část mlhy'
    $('boat').ariaLabel='Prosvítit pravou část mlhy'
    bird.removeAttribute('style')
    bird.disabled=false
    bird.hidden=false
    $('map').ariaLabel='Prohlédnout Pipovu mapu'
    $('map').className=''
    $('shell').firstElementChild.hidden=false
    $('shell').lastElementChild.hidden=true
    $('shell').ariaLabel='Otevřít mušli'
    gem.removeAttribute('style')
    gem.ariaLabel='Vzít čočku'
    stage.classList.remove('lit')
    change('sleep')
  }
  $('reset').onclick=()=>{if(phase!=='sleep') $('confirmDay').showModal()}
  $('keepDay').onclick=()=>$('confirmDay').close()
  $('newDay').onclick=()=>{
    $('confirmDay').close()
    day.reset()
    restart()
  }
  $('fox').onclick=()=>{
    if (phase!=='sleep') {
      burst($('amulet'))
      speak(({search:'dark',glass:'fit',held:'fit',sea:'call',home:'map'})[phase])
      return
    }
    play('wake')
    $('shell').hidden=false
    $('crab').hidden=false
    change('search'); speak('call')
    burst($('amulet'))
  }
  $('crab').onclick=()=>{
    if(phase==='done') {
      shore(false)
      return
    }
    play('crab'); burst($('crab'))
    if(!reduced.matches) $('crab').animate([{transform:'none'},{transform:'translate(-28%,-20%) rotate(-12deg)'},{transform:'none'}],{duration:570})
  }
  $('shell').onclick=()=>{
    if(phase!=='search') { if(phase==='glass') take(); else play('shell'); return }
    $('shell').firstElementChild.hidden=true
    $('shell').lastElementChild.hidden=false
    $('shell').ariaLabel='Mušle'
    play('shell'); gem.hidden=false
    change('glass')
    burst(gem)
    hintTimer=setTimeout(()=>speak('fit'),4800)
  }
  function take() {
    if(phase!=='glass') return
    change('held')
    gem.ariaLabel='Poslat čočku k majáku'
    play('gem'); speak('fit'); burst(gem)
  }
  function fit() {
    if(phase!=='held' && phase!=='glass') return
    play('fit')
    speak('')
    stage.classList.add('lit')
    const [x,y]=center(gem), [a,b]=center(tower)
    if(!reduced.matches) {
      const flight=gem.animate([{transform:'none'},{transform:'translate('+ (a-x)+'px,'+(b-y)+'px) scale(.2)'}],{duration:550,easing:'ease-in',fill:'forwards'})
      flight.onfinish=()=>{ gem.hidden=true; flight.cancel() }
    } else gem.hidden=true
    $('sea').hidden=false
    change('sea'); burst(tower)
    bird.focus({preventScroll:true})
  }
  tower.onclick=()=>{
    if(phase==='held'||phase==='glass') fit()
    else if(phase==='search') { burst($('shell')); speak('dark') }
    else { play('tap'); burst(tower); target=null }
  }
  gem.onclick=()=>{ if(phase==='glass') take(); else if(phase==='held') fit() }
  gem.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return
    drag={x:e.clientX,y:e.clientY,id:e.pointerId}
    gem.setPointerCapture(e.pointerId)
  }
  gem.onpointermove=e=>{
    if(e.pointerId!==drag?.id) return
    const x=e.clientX-drag.x, y=e.clientY-drag.y
    if(Math.hypot(x,y)<8 && !drag.moved) return
    drag.moved=true
    tower.classList.add('guide')
    gem.style.transform='translate('+x+'px,'+y+'px)'
  }
  gem.onpointerup=gem.onpointercancel=e=>{
    if(e.pointerId!==drag?.id) return
    const moved=drag.moved
    drag=null
    gem.style.transform=''
    if(e.type==='pointercancel' && phase!=='held') tower.classList.remove('guide')
    if(!moved || e.type==='pointercancel') return
    const b=tower.getBoundingClientRect()
    if(e.clientX>b.left-22 && e.clientX<b.right+22 && e.clientY>b.top-25 && e.clientY<b.bottom+95) fit()
    else take()
    // Pointer capture produces a synthetic click even after a drop.
    gem.addEventListener('click',ev=>{if(ev.detail) ev.stopImmediatePropagation()},{once:true,capture:true})
  }

  function illuminate(el) {
    target=el
    rayTime=performance.now()+1900
    el.classList.add('found')
    burst(el)
  }
  for(const id of ['whale','boat']) $(id).onclick=()=>{
    illuminate($(id))
    play(id)
    $(id).ariaLabel=id==='whale'?'Zpívající velryba':'Loďka se zvonkem'
    if(!reduced.matches) $(id).animate([{transform:'none'},{transform:'translateY(-21%) rotate(9deg)'},{transform:'none'}],{duration:950})
  }
  bird.onclick=()=>{
    if(phase!=='sea' || bird.disabled) return
    illuminate(bird)
    play('gem')
    if(!steps) speak('light')
    const path=height>=width ? [[59,30],[54,37],[47,78]] : [[43,29],[56,34],[44,80]]
    const destination=path[steps++]
    if(steps<3 && !restoring) day.save({steps})
    const [x,y]=center(bird)
    bird.style.left=destination[0]+'%'
    bird.style.setProperty('top',destination[1]+'%','important')
    bird.classList.add('flying')
    const land=()=>{
      bird.disabled=false
      if(steps!==3) { bird.classList.add('guide'); drawOnce(); return }
      change('home')
      target=null
      bird.hidden=true
      $('shell').hidden=true
      $('sea').hidden=true
      $('pip').hidden=$('map').hidden=false
      burst($('pip')); play('home'); speak('map')
      $('map').focus({preventScroll:true})
    }
    if(reduced.matches) return land()
    bird.disabled=true
    if(steps===3) {
      $('whale').hidden=$('boat').hidden=true
    }
    const [u,v]=center(bird)
    const fly=bird.animate([{transform:'translate('+(x-u)+'px,'+(y-v)+'px)'},{transform:'none'}],{duration:1050,easing:'ease-in-out'})
    fly.onfinish=()=>{ if (phase==='sea') land() }
    fly.oncancel=()=>{bird.disabled=false}
  }
  $('pip').onclick=()=>{ play('tap'); burst($('pip')); speak(phase==='done'?'light':'map') }
  const chart=$('chart')
  $('map').onclick=()=>{
    $('map').classList.remove('guide')
    chart.showModal()
    play('map'); speak('mark')
    hintTimer=setTimeout(()=>$('secret').classList.add('guide'),6800)
  }
  function fold(){
    clearTimeout(hintTimer)
    chart.close()
    speak('')
    $('map').classList.add('guide')
  }
  $('fold').onclick=fold
  chart.oncancel=e=>{ e.preventDefault(); fold() }
  for(const id of ['village','beacon']) $(id).onclick=()=>{
    play('shell')
    $(id).classList.add('tried')
    if(!reduced.matches) $('sample').animate([{translate:'0'},{translate:'0 -10%'},{translate:'0'}],{duration:500})
  }
  $('secret').onclick=()=>{
    chart.close()
    speak('')
    change('done')
    $('map').hidden=true
    $('crab').ariaLabel='Následovat kraba do zátoky'
    $('crab').focus({preventScroll:true})
    play('home'); burst($('crab')); burst($('pip'))
  }
  $('again').onclick=()=>shore(true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) { day.quiet(); ctx?.suspend(); voice.pause() }
    else if(!muted) { ctx?.resume(); if(line) speak(line) }
  })
  restart()
  const saved=day.state
  if(saved.phase==='coast') shore(false)
  else if(saved.phase==='pool'){
    change('pool')
    pool.enter(saved.level,saved.angles)
  } else if(saved.phase!=='sleep'){
    const p=saved.phase
    $('crab').hidden=false
    $('shell').hidden=!['search','glass','held'].includes(p)
    if(p==='glass'||p==='held'){
      $('shell').firstElementChild.hidden=true
      $('shell').lastElementChild.hidden=false
      gem.hidden=false
    }
    if(['sea','home','done'].includes(p)) stage.classList.add('lit')
    if(p==='sea'){
      $('sea').hidden=false
      steps=saved.steps
      if(steps){
        const path=matchMedia('(orientation:portrait)').matches?[[59,30],[54,37]]:[[43,29],[56,34]]
        bird.style.left=path[steps-1][0]+'%'
        bird.style.setProperty('top',path[steps-1][1]+'%','important')
      }
    }
    if(p==='home'||p==='done'){
      $('pip').hidden=false
      $('map').hidden=p==='done'
    }
    change(p)
  }
  restoring=false
  resize()
})()
