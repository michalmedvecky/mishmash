// Functional DOM checks with real handlers, stubbed audio/canvas and reduced motion.
// Run node scripts/probuzeni.mjs first. Requires jsdom.
const {JSDOM}=require('jsdom')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('Oria.html','utf8')
const key='oria.first-day.v1'
let w, errors=[]
function boot(saved,blocked=false){
  w?.close()
  w=new JSDOM(html,{url:'http://localhost/Oria.html',runScripts:'dangerously',beforeParse(win){
    win.addEventListener('error',e=>errors.push(e.message))
    if(saved) win.localStorage.setItem(key,saved)
    if(blocked) Object.defineProperty(win,'localStorage',{get(){throw Error('blocked')}})
    win.ResizeObserver=class{observe(){}}
    win.matchMedia=()=>({matches:true,addEventListener(){}})
    win.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){}})
    win.requestAnimationFrame=()=>1
    win.cancelAnimationFrame=()=>{}
    win.HTMLMediaElement.prototype.play=()=>Promise.resolve()
    win.HTMLMediaElement.prototype.pause=()=>{}
    win.HTMLDialogElement.prototype.showModal=function(){this.open=true}
    win.HTMLDialogElement.prototype.close=function(){this.open=false}
    win.HTMLElement.prototype.getAnimations=()=>[]
  }}).window
  assert.deepEqual(errors,[])
}
const el=id=>w.document.getElementById(id)
const state=()=>JSON.parse(w.localStorage.getItem(key))
const reload=()=>boot(w.localStorage.getItem(key))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
function tap(...ids){
  for(const id of ids){
    const target=el(id)
    assert.ok(target&&!target.closest('[hidden]')&&!target.disabled,id+' unavailable')
    target.click()
    assert.deepEqual(errors,[])
  }
}
function phase(name){assert.equal(el('stage').dataset.phase,name)}
function weight(n){w.document.querySelector('[data-w="'+n+'"]').click()}
function intro(){
  tap('fox','shell','gem','tower','bird','bird','bird','map','secret','crab')
  phase('coast')
}
async function finish(material){
  assert.equal(state().panel,'patch')
  tap('patch-'+material)
  reload()
  assert.equal(state().panel,'draw')
  assert.ok(el('seal77').disabled)
  tap('stamp-pip','undo77','stamp-crab')
  const paper=w.document.querySelector('.card77')
  paper.setPointerCapture=()=>{}
  paper.getBoundingClientRect=()=>({left:0,top:0,width:240,height:150})
  for(const [event,x] of [['pointerdown',30],['pointermove',44],['pointerup',50]]){
    const e=new w.MouseEvent(event,{clientX:x,clientY:20})
    Object.defineProperty(e,'pointerId',{value:1})
    paper.dispatchEvent(e)
  }
  reload()
  assert.deepEqual(state().ink,[[30,20,30,20,44,20]])
  tap('seal77','launch77')
  reload()
  assert.equal(state().panel,'reply')
  tap('unpack77')
  assert.equal(state().mark,'crab')
  assert.ok(w.document.querySelector('.returnedCard polyline'))
  assert.ok(state().answered)
  tap('tickle','continueDay','helpDay')
  assert.equal(state().panel,'end')
  assert.ok(!w.document.querySelector('.starred'))
  tap('continueDay')
}
async function garden(){
  tap('family','stone1')
  await wait(35)
  tap('nextPool','stone0')
  reload()
  tap('stone1','stone3','stone3')
  await wait(35)
  tap('again','nextPlace','sprout','bend')
  reload()
  assert.equal(state().bend,1)
  tap('bend','bend')
  await wait(480)
  assert.ok(state().vine&&state().high)
  assert.ok(el('skyLine').classList.contains('starred'))
}
async function run(){
  boot()
  tap('fox','shell','gem')
  reload()
  phase('held')
  tap('tower','bird','bird')
  reload()
  tap('bird','map','secret','crab','letter','nextPlace','lift')
  weight(4);weight(2);weight(4)
  reload()
  assert.deepEqual(state().weights,[2])
  weight(1)
  await wait(450)
  tap('nextPlace','reflect','trader')
  await wait(1150)
  assert.ok(el('lift').classList.contains('starred'))
  tap('lift','nextPlace')
  await garden()
  tap('skyLine')
  await finish('cloth')
  console.log('OK · výtah první, loď, liána, vlastní kresba, odpověď')
  tap('reset','keepDay','reset','newDay')
  phase('sleep')
  intro()
  tap('letter','nextPlace','nextPlace')
  await garden()
  tap('skyLine')
  assert.equal(state().x,178)
  tap('reflect','cavern')
  await wait(1100)
  await finish('map')
  console.log('OK · liána první, jeskyně, oprava mapou')
  const old={phase:'coast',level:1,angles:[0,0,0,0,0],steps:2,bend:3,bridge:true,vine:true,
    x:244,high:true,weights:[1,2],lift:true,gifts:['map','cloth'],returned:true,panel:''}
  boot(JSON.stringify(old))
  tap('letter','skyLine','quitDetail','mission77')
  assert.equal(state().panel,'patch')
  assert.deepEqual(state().gifts,old.gifts)
  boot(JSON.stringify({...old,panel:'end',high:false,x:28}))
  tap('letter','helpDay')
  assert.equal(state().x,244)
  assert.ok(!el('dayNote').textContent.includes('žíznivá'))
  tap('vine','skyLine')
  assert.equal(state().panel,'patch')
  boot('{broken')
  intro()
  assert.equal(w.localStorage.getItem(key),'{broken')
  boot(null,true)
  intro()
  assert.ok(!el('unsaved').hidden)
  assert.deepEqual(errors,[])
  console.log('OK · starý postup, opuštění, nápověda, reset a nedostupné ukládání')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w?.close())
