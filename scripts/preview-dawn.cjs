const fs=require('fs')
let s=fs.readFileSync('Oria.html','utf8')
let qa=`<script>
async function test(){
 const get=id=>document.getElementById(id)
 let success=0
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const tap=async(id)=>{
  let el=get(id)
  let b=el.getBoundingClientRect()
  let target=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
  if(!el.contains(target)||el.disabled||b.width<43)throw Error(id+' blocked by '+target?.id+' '+b.width)
  el.click()
  success++
 }
 function checkSleep(){
   const frames=Array.from(get('sleep').querySelectorAll('img'))
   if(frames.length!==4 || !frames.every(el=>el.naturalWidth && el.getBoundingClientRect().width>100))throw Error('sleep image missing')
   if(!frames.some(el=>getComputedStyle(el).visibility==='visible' && Number(getComputedStyle(el).opacity)>.4))throw Error('Mimo invisible')
 }
 try {
  await wait(850)
  checkSleep()
  await tap('sound'); await tap('fox')
  await wait(700)
  await tap('crab');await tap('shell');await wait(700)
  await tap('gem');await tap('tower');await wait(1000)
  await tap('whale');await tap('boat')
  await wait(1100)
  for(const item of ['whale','boat']) {
    const a=get(item).getBoundingClientRect()
    for(const prop of ['fox','shell','crab']) {
      const b=get(prop).getBoundingClientRect()
      if(a.bottom>b.top && a.right>b.left && a.left<b.right)throw Error(item+' overlaps '+prop+' '+[a.left,a.bottom,b.right,b.top].map(Math.round))
    }
  }
  for(let i=0;i<3;i++){await tap('bird');for(let j=0;j<90 && get('bird').disabled;j++) await wait(100)}
  await wait(750);if(get('stage').dataset.phase!=='home')throw Error('missing home')
  await tap('map');await wait(600);await tap('fold');await tap('map')
  await tap('village');await tap('beacon');await tap('secret')
  if(get('stage').dataset.phase!=='done')throw Error('missing ending')
  await tap('crab')
  await tap('letter')
  const liftFirst=innerWidth===390||innerWidth===1024||innerWidth===320
  await tap('nextPlace');await wait(1050)
  if(liftFirst){
    await tap('lift')
    for(const [i,el] of [...get('weights').children].entries()) el.id='weight'+i
    await tap('weight0');await tap('weight2');await wait(2100)
    await tap('nextPlace');await wait(1650)
    await tap('reflect');await tap('trader');await wait(3550)
    await tap('lift');await wait(800)
  }
  await tap('nextPlace')
  await wait(1550)
  await tap('family')
  const ready=async id=>{
    for(let i=0;i<100 && get(id).hidden;i++) await wait(100)
    if(get(id).hidden)throw Error(id+' missing')
  }
  function checkLayout(){
    const items=[...document.querySelectorAll('#trail button:not([hidden]), #sibling:not([hidden]), #again:not([hidden]), #nextPool:not([hidden]), #backPier, nav button')].filter(e=>e.getClientRects().length)
    for(let i=0;i<items.length;i++){
      const a=items[i].getBoundingClientRect()
      if(a.left<0 || a.top<0 || a.right>innerWidth || a.bottom>innerHeight)throw Error(items[i].id+' cropped')
      for(let j=0;j<i;j++){
        const b=items[j].getBoundingClientRect()
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
          throw Error(items[i].id+' overlaps '+items[j].id)
      }
    }
  }
  await wait(650)
  checkLayout()
  await tap('backPier')
  await tap('family')
  await wait(650)
  await tap('stone1')
  await ready('nextPool')
  checkLayout()
  await tap('nextPool')
  checkLayout()
  await tap('stone0');await tap('stone1');await tap('stone3');await tap('stone3')
  await ready('again')
  checkLayout()
  await tap('again')
  await wait(1600)
  await tap('nextPlace');await wait(1500)
  await tap('sprout')
  for(let i=0;i<3;i++){await tap('bend');await wait(400)}
  await wait(2100)
  await tap('skyLine')
  if(!liftFirst){
    await wait(1550)
    await tap('reflect');await tap('cavern');await wait(2200)
  }
  await tap(liftFirst?'patch-cloth':'patch-map');await wait(1200)
  await tap('stamp-crab');await tap('seal77');await tap('launch77')
  await wait(3900);await tap('unpack77')
  if(get('detail').dataset.kind!=='end')throw Error('missing ending')
  await tap('tickle');await tap('continueDay')
  await tap('helpDay')
  if(get('detail').dataset.kind!=='end')throw Error('hint loop')
  await tap('continueDay')
  await tap('reset');await tap('newDay')
  if(get('stage').dataset.phase!=='sleep')throw Error('reset')
  checkSleep()
  parent.postMessage(innerWidth+' PASS '+success,'*')
 } catch(e){parent.postMessage(innerWidth+' '+e.message,'*')}
}
test()
</script>`
const frames=[[390,844],[768,1024],[1440,900],[844,390],[320,568],[1024,768]]
let html='<meta charset=utf-8><style>body{background:#123;color:white;font:18px system-ui}iframe{transform-origin:top left;position:absolute;border:0}</style><div id="results"></div><script>window.onmessage=e=>document.getElementById("results").append(e.data+" | ")</script>'
for(let [i,[w,h]] of frames.entries()){
 let doc=s.replace('oria.first-day.v1','oria.qa77.'+i).replace('<main','<script>localStorage.removeItem("oria.qa77.'+i+'")</script><main')+qa
 if(i%2)doc=doc.replaceAll('(prefers-reduced-motion: reduce)','(min-width: 1px)').replaceAll('(prefers-reduced-motion:reduce)','(min-width: 1px)')
 html+='<iframe width="'+w+'" height="'+h+'" style="top:'+(70+Math.floor(i/3)*480)+'px;left:'+([0,370,850][i%3])+'px;transform:scale('+Math.min(450/h,(i%3===0?350:i%3===1?465:700)/w)+')" srcdoc="'+doc.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>'
}
fs.writeFileSync('qa72.html',html)
