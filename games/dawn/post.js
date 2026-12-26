// The basket is carried with Mimo. Every durable beat can be resumed on its own.
function makePost({get,save,play,say,close,panel,reduced,suggest,home,after}){
  const $=id=>document.getElementById(id)
  const bench=$('bench')
  const art={
    torn:'games/dawn/torn.webp',fixed:'games/dawn/fixed.webp',post:'games/dawn/post.webp',
    print:'games/dawn/print.webp',plume:'games/dawn/plume.webp',loop:'games/dawn/loop.webp',
    crab:'games/dawn/crab.webp',cloth:'games/dawn/cloth.webp',map:'games/dawn/map.webp',
    pip:'games/dawn/pip.webp',pair:'games/dawn/friends.webp',shell:'games/dawn/closed.webp'
  }
  const image=k=>`<img src="${art[k]}" alt="">`
  const shadow=`<svg class="skyShadow" viewBox="0 0 280 100" aria-hidden="true">
    <path d="M4 54Q40 77 103 43Q71 29 63 1Q110 4 151 37Q170 25 187 26L199 13L201 25L216 18L212 30L241 38Q227 55 203 48Q181 48 164 61Q151 78 109 98L128 64Q66 90 4 54Z"/>
  </svg>`
  const labels={start:'Pošta z nebe',patch:'Sprav košík',draw:'Nakresli vzkaz',send:'Pošli vzkaz',reply:'Odpověď z mraků',end:'První večer'}
  const tips={
    start:'Otevři obálku u Klepa. Někdo nám shodil košík!',
    patch:'Klepni na plátno nebo na mapu. Zakryjeme díru v košíku.',
    draw:'Nakresli něco na papír nebo vyber obrázek. Pak klepni na obálku.',
    send:'Zatáhni za lano nad košíkem.',
    reply:'Podívej se, co se vrátilo v košíku!'
  }
  const marks=['crab','shell','pip']
  function begin(){
    bench.innerHTML=shadow+`<div class="falling">${image('torn')}<span>${image('crab')}</span></div>
      <button id="letter" aria-label="Otevřít potrhanou obálku">${image('post')}</button>`
    play('arrive')
    say('Mimo! Tam nahoře někdo je! Podívej, spadl nám košík!')
    $('letter').onclick=()=>{
      const s=get()
      save({introduced:true})
      close()
      play('shell')
      if(s.vine||s.bridge) suggest()
      else if(s.gifts.length) say('Záplatu máme. Klep nám ukáže cestu k lanu!')
      else say('Košík má díru. Kde vezmeme záplatu? A co to zlaté lano v zahradě?')
    }
  }
  function patch(){
    const s=get()
    bench.innerHTML=`<div class="mend">${image('torn')}</div><div class="scraps">${s.gifts.map(g=>
      `<button id="patch-${g}" aria-label="${g==='map'?'Vypodložit dno mapou':'Přišít plátno'}">${image(g)}</button>`).join('')}</div>`
    say(s.gifts.length===2?'Čím spravíme díru?':s.gifts[0]==='cloth'?'To plátno by se hodilo na záplatu!':'Co kdybychom dno vyložili tou pevnou mapou?')
    for(const g of s.gifts) $('patch-'+g).onclick=()=>{
      if(get().patch) return
      save({patch:g,panel:'draw'})
      play('fit')
      bench.querySelector('.mend').innerHTML=basket()
      bench.classList.add('stitched')
      after(()=>panel('draw'),reduced.matches?240:950)
    }
  }
  function basket(){
    return get().patch==='map'?image('torn')+`<span class="paperPatch">${image('map')}</span>`:image('fixed')
  }
  // Strokes are bounded local SVG geometry. No network request or analytics.
  function picture(){
    const {ink,mark}=get()
    return `${mark?image(mark):''}<svg viewBox="0 0 240 150" preserveAspectRatio="none" aria-hidden="true">
      ${ink.map(points=>`<polyline points="${points.join(' ')}"/>`).join('')}</svg>`
  }
  function card(){return `<div class="card77">${picture()}</div>`}
  function draw(){
    bench.innerHTML=`${card()}<button id="undo77" aria-label="Vrátit poslední tah">↶</button>
      <div class="stamps">${marks.map((k,i)=>`<button id="stamp-${k}" aria-label="${['Klep','Mušle','Pip'][i]}">${image(k)}</button>`).join('')}</div>
      <button id="seal77" aria-label="Vložit vzkaz do košíku">${image('post')}</button>`
    const paper=bench.querySelector('.card77')
    const seal=$('seal77')
    const update=()=>{
      const {mark,ink}=get()
      seal.disabled=$('undo77').disabled=!mark&&!ink.length
      paper.classList.toggle('blank',seal.disabled)
    }
    function repaint(){
      paper.innerHTML=picture()
      update()
    }
    let pointer=null,points,line
    function point(e){
      if(pointer!==e.pointerId||points.length>=600) return
      const box=paper.getBoundingClientRect()
      const unit=t=>Math.max(0,Math.min(1,t))
      points.push(Math.round(240*unit((e.clientX-box.left)/box.width)),Math.round(150*unit((e.clientY-box.top)/box.height)))
      line.setAttribute('points',points.join(' '))
    }
    paper.onpointerdown=e=>{
      if(pointer!==null||get().ink.length>=48) return
      pointer=e.pointerId
      paper.setPointerCapture(pointer)
      points=[]
      line=document.createElementNS('http://www.w3.org/2000/svg','polyline')
      paper.querySelector('svg').append(line)
      point(e);point(e)
    }
    paper.onpointermove=point
    paper.onlostpointercapture=paper.onpointerup=paper.onpointercancel=e=>{
      if(pointer!==e.pointerId) return
      pointer=null
      save({ink:[...get().ink,points]})
      update()
    }
    for(const k of marks) $('stamp-'+k).onclick=()=>{
      save({mark:k});play(k==='crab'?'crab':'tap');repaint()
    }
    $('undo77').onclick=()=>{
      const s=get()
      save(s.ink.length?{ink:s.ink.slice(0,-1)}:{mark:''})
      repaint()
    }
    update()
    say('Co jim pošleme? Nakresli vzkaz nebo vyber obrázek.')
    seal.onclick=()=>{play('map');panel('send')}
  }
  function send(){
    bench.innerHTML=`<button id="launch77" aria-label="Vytáhnout košík do mraků">
      <span class="pull77">↑</span><span class="parcel77">${basket()}${image('post')}</span></button>`
    say('Zatáhni za lano. Haló, je tam někdo?')
    $('launch77').onclick=()=>{
      $('launch77').disabled=true
      save({sent:true,panel:'reply'})
      play('up')
      bench.classList.add('away')
      after(()=>panel('reply'),reduced.matches?350:2650)
    }
  }
  function reply(){
    bench.innerHTML=`<button id="unpack77" aria-label="Prozkoumat odpověď z nebe">${basket()}<span class="tip77">${image('plume')}</span></button>`
    play('answer')
    say('Oni nám odpověděli!')
    $('unpack77').onclick=()=>{
      home()
      panel('end')
    }
  }
  function end(){
    bench.innerHTML=shadow+`<div class="returnedCard">${card()}<span>${image('print')}</span></div>
    <div class="pair77">${image('pair')}</div>
    <button id="tickle" aria-label="Kde se schovává Klep?">${image('crab')}${image('plume')}</button>
    <button id="continueDay" aria-label="Zůstat na molu">☾</button>`
    play('home')
    say('Mimo… tohle rozhodně není moje pírko!')
    $('tickle').onclick=()=>{
      $('tickle').classList.toggle('peek')
      play('crab')
    }
    $('continueDay').onclick=close
  }
  function render(name){
    $('detail').ariaLabel=labels[name]
    bench.className='sky77 '+name
    ;({start:begin,patch,draw,send,reply,end})[name]()
  }
  return {render,tips,labels}
}
