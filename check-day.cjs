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
async function run(){
  boot()
  tap('fox','shell','gem')
  reload()
  phase('held')
  tap('tower','bird','bird')
  reload()
  tap('bird','map','secret','crab')
  phase('coast')
  tap('nextPlace','nextPlace','family','stone1')
  await wait(25)
  tap('nextPool','stone0')
  reload()
  tap('stone1','stone3','stone3')
  await wait(25)
  tap('again')
  assert.ok(state().bridge)
  tap('sprout','bend')
  reload()
  assert.equal(state().bend,1)
  tap('bend','bend')
  await wait(460)
  assert.ok(state().vine&&state().high)
  tap('reflect','cavern')
  await wait(1050)
  tap('rope')
  reload()
  assert.equal(el('detail').dataset.kind,'end')
  tap('continueDay','lift')
  weight(4);weight(2);weight(4)
  reload()
  assert.deepEqual(state().weights,[2])
  weight(1)
  await wait(450)
  assert.ok(state().lift&&state().high)
  tap('reflect','trader')
  await wait(1100)
  tap('reflect','trader','quitDetail','rope')
  assert.deepEqual(state().gifts,['map','cloth'])
  tap('continueDay','reset','keepDay','reset','newDay')
  phase('sleep')
  intro()
  tap('lift')
  weight(1);weight(2)
  await wait(450)
  tap('reflect','trader','quitDetail','rope')
  assert.ok(state().returned&&!state().vine&&!state().bridge)
  boot('{broken')
  intro()
  assert.equal(w.localStorage.getItem(key),'{broken')
  boot(null,true)
  intro()
  assert.ok(!el('unsaved').hidden)
  assert.deepEqual(errors,[])
  console.log('OK · prolog, obě cesty, oba dary, návraty, reset, porucha ukládání')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w?.close())
