const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const script=fs.readFileSync('workshop.js','utf8')+'\n'+fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
const els={},frames=[]
function el(id){
 return els[id]??={clientWidth:1000,clientHeight:535,style:{},setAttribute(k,v){this[k]=v},append(n){els[n.id]=n},showModal(){},close(){}}
}
const ctx=vm.createContext({URLSearchParams,document:{getElementById:el,createElement:()=>el(Math.random())},window:{addEventListener(){}},localStorage:{},requestAnimationFrame:f=>frames.push(f),setTimeout(){}})
const run=s=>vm.runInContext(s,ctx)
run(script)
if(process.argv[2])fs.writeFileSync(process.argv[2],'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="535" viewBox="'+els.scene.viewBox+'"><rect width="100%" height="100%" fill="#a3e6f4"/>'+els.scene.innerHTML+'</svg>')
function play(read=run){
 els.go.onclick()
 for(let n=0;frames.length&&n<500;n++)frames.shift()(n*16)
 assert.equal(read('flying'),false)
}
play()
assert.equal(run('won'),false)
for(let i=0;i<6;i++){
 const sets=run('Array.from({length:64},(_,i)=>items.map((_,j)=>j).filter(j=>i>>j&1)).filter(k=>k.length<=3 && simulate(k,goal(),level===3).hit)')
 console.log('Challenge',i+1,sets.length,'solutions')
 assert.ok(sets.length>=2)
 sets[0].forEach(n=>els['p'+n].onclick())
 play()
 assert.equal(run('won'),true)
 els.go.onclick()
}
assert.equal(run('free'),true)
assert.ok(JSON.parse(ctx.localStorage.mish1).log.length>1)
els.book.onclick()
els.help.onclick()

els.scene.getBoundingClientRect=()=>({left:0,right:390,top:100,bottom:650,width:390,height:550})
ctx.document.body={append(node){node.remove=()=>{}}}
const part=els.p1
part.setPointerCapture=()=>{}
part.hasPointerCapture=()=>true
part.getBoundingClientRect=()=>({top:670})
function drop(x,y){
 part.onpointerdown({pointerId:1})
 part.onpointermove({pointerId:1,clientX:80,clientY:500})
 part.onpointerup({clientX:x,clientY:y})
 part.onclick({detail:1})
}
drop(80,25)
drop(-1,500)
drop(80,670)
assert.equal(run('kit.length'),0)
drop(80,500)
assert.equal(run('kit.join()'),'1')
part.onpointerdown({pointerId:2})
part.onclick({detail:1})
assert.equal(run('kit.length'),0)

els.scene.onclick({clientX:195,clientY:320})
function reload(saved){
 const fresh=vm.createContext({...ctx,localStorage:{mish1:saved}})
 vm.runInContext(script,fresh)
 return expr=>vm.runInContext(expr,fresh)
}
const freeSave=ctx.localStorage.mish1
els.help.onclick()
els.mode.onclick()
const restored=reload(freeSave)
assert.equal(restored('free'),true)
assert.equal(restored('custom.join()'),run('custom.join()'))
assert.equal(restored('JSON.stringify(log)'),run('JSON.stringify(log)'))
assert.equal(reload(ctx.localStorage.mish1)('free'),false)
const legacy=reload(JSON.stringify({level:2,log:[{key:'1',hits:[]}]}))
assert.equal(legacy('level'),2)
assert.equal(legacy('log.length'),1)
assert.equal(legacy('free'),false)

const successes=[]
for(const [task,target,partId] of [['A','0.68,105',1],['B','0.44,180',5]]){
 const test=vm.createContext({...ctx,window:{...ctx.window,location:{search:'?pilot='+task}},
   get localStorage(){throw Error('Pilot nesmí používat deník')}})
 vm.runInContext(script,test)
 const value=expr=>vm.runInContext(expr,test)
 assert.equal(value('goal().join()'),target)
 assert.ok(els.book.hidden&&els.help.hidden)
 for(const i of [0,partId])els['p'+i].onclick()
 play(value)
 assert.equal(value('won'),true)
 assert.equal(els.go.textContent,'▶ Letět!')
 assert.doesNotMatch(els.tip.textContent,/zkus|další/i)
 els['p'+partId].onclick()
 play(value)
 assert.equal(value('won'),false)
 assert.equal(value('goal().join()'),target)
 assert.equal(value('log.length'),0)
 const hits=value('Array.from({length:64},(_,i)=>items.map((_,j)=>j).filter(j=>i>>j&1)).filter(k=>k.length<=3 && simulate(k,goal()).hit).map(k=>k.join(""))')
 assert.equal(hits.length,7)
 assert.ok(hits.every(k=>k.length>=2))
 successes.push(hits)
}
assert.equal(successes[0].filter(k=>successes[1].includes(k)).length,1)
