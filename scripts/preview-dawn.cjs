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
 try {
  await wait(850)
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
      if(a.bottom>b.top && a.right>b.left && a.left<b.right)throw Error(item+' overlaps '+prop)
    }
  }
  for(let i=0;i<3;i++){await tap('bird');for(let j=0;j<90 && get('bird').disabled;j++) await wait(100)}
  await wait(750);if(get('stage').dataset.phase!=='home')throw Error('missing home')
  await tap('map');await wait(600);await tap('fold');await tap('map')
  await tap('village');await tap('beacon');await tap('secret')
  if(get('stage').dataset.phase!=='done')throw Error('missing ending')
  await tap('crab')
  await tap('again')
  if(get('stage').dataset.phase!=='sleep')throw Error('reset')
  parent.postMessage(innerWidth+' PASS '+success,'*')
 } catch(e){parent.postMessage(innerWidth+' '+e.message,'*')}
}
test()
</script>`
const frames=[[390,844],[768,1024],[1440,900],[844,390],[320,568],[1024,768]]
let html='<meta charset=utf-8><style>body{background:#123;color:white;font:18px system-ui}iframe{transform-origin:top left;position:absolute;border:0}</style><div id="results"></div><script>window.onmessage=e=>document.getElementById("results").append(e.data+" | ")</script>'
for(let [i,[w,h]] of frames.entries()){
 let doc=s+qa
 if(i%2)doc=doc.replaceAll('(prefers-reduced-motion: reduce)','(min-width: 1px)').replaceAll('(prefers-reduced-motion:reduce)','(min-width: 1px)')
 html+='<iframe width="'+w+'" height="'+h+'" style="top:'+(70+Math.floor(i/3)*480)+'px;left:'+([0,370,850][i%3])+'px;transform:scale('+Math.min(450/h,(i%3===0?350:i%3===1?465:700)/w)+')" srcdoc="'+doc.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>'
}
fs.writeFileSync('qa72.html',html)
