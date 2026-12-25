const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const url=process.argv[2] || pathToFileURL(require('node:path').resolve('Oria.html')).href
async function check(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,args:['--disable-webgl']})
  try{
    for(const [width,height,reduce] of [[390,844,false],[1024,768,true],[1440,900,false],[844,390,true],[768,1024,false],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',err=>errors.push(err.message))
      await p.goto(url)
      const phase=id=>p.waitForSelector('#stage[data-phase='+id+']',{timeout:3500})
      const tap=id=>p.tap('#'+id,{timeout:3500})
      const shot=async n=>{ if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+width+'-'+n+'.png'}) }
      await phase('sleep')
      await shot(0)
      await tap('cc')
      await tap('fox')
      await phase('search')
      assert.match(await p.innerText('#caption'),/Mimo/)
      await tap('crab')
      await tap('shell')
      await phase('glass')
      await shot(1)
      if(reduce){
        await tap('gem')
        await phase('held')
        await tap('tower')
      } else {
        const a=await p.locator('#gem').boundingBox(), b=await p.locator('#tower').boundingBox()
        await p.mouse.move(a.x+a.width/2,a.y+a.height/2)
        await p.mouse.down()
        await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10})
        await p.mouse.up()
      }
      await phase('sea')
      await tap('whale')
      await tap('boat')
      await shot(2)
      for(let i=0;i<3;i++) await tap('bird')
      await phase('home')
      await shot(3)
      await tap('map')
      await p.waitForSelector('#chart[open]')
      await p.keyboard.press('Escape')
      await tap('map')
      await tap('village')
      await tap('beacon')
      await tap('secret')
      await phase('done')
      await tap('crab')
      await tap('again')
      await phase('sleep')
      await tap('sound')
      await tap('fox')
      assert.ok(await p.isVisible('#shell'))
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'OK')
    }
  }finally{ await browser.close() }
}
check().catch(e=>{ console.error(e);process.exitCode=1 })
