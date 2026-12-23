import { width, height } from './engine.js'

const colors = [
  ['#a7ffff','#10edff','#007fdc'], ['#ffbada','#ff3994','#b90060'],
  ['#fff8a0','#ffe227','#f36900'], ['#b2ffdd','#1ff59a','#008365'],
  ['#e8c1ff','#bb60ff','#5721c2'], ['#ffd598','#ff8844','#da2936'],
  ['#ffbcfc','#fa51ec','#9609bc'], ['#c5ff88','#93f529','#329410'],
  ['#acdeff','#568fff','#2822ce'], ['#ffa0aa','#ff4667','#b51a4c']
]
function tile([light, mid, dark]) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 120
  const c = sprite.getContext('2d')
  function rect(x,y,w,h,r,...stops) {
    const fill = c.createLinearGradient(x,y,x+w*.25,y+h)
    stops.forEach((v,i) => fill.addColorStop(i / stops.length, v))
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  rect(0,0,120,120,27,'#100935')
  rect(3,3,114,114,24,light,mid,dark)
  rect(6,5,108,99,21,'#fff',light,mid)
  rect(9,9,102,91,19,light,mid,mid)
  rect(15,49,90,54,17,mid,'#ffffff25')
  rect(22,13,39,7,4,'#ffffffcf','#ffffff47')
  rect(10,25,7,13,4,'#fff','#ffffff86')
  rect(88,86,10,6,3,'#ffffffa6')
  return sprite
}
const tiles = colors.map(tile)
function fit(canvas) {
  const dpr = Math.min(3, devicePixelRatio)
  const {width:w, height:h} = canvas.getBoundingClientRect()
  canvas.width = Math.round(dpr*w)
  canvas.height = Math.round(dpr*h)
  const c = canvas.getContext('2d')
  c.scale(dpr,dpr)
  return [c, w, h]
}

export function decorate(canvas) {
  const [c,w,h] = fit(canvas)
  const wide = w > h && h > 540
  const size = Math.min(w/10, h/14, 88)
  function cluster(x,y,angle,id,cells,scale) {
    c.save()
    c.translate(x*w,y*h)
    c.rotate(angle)
    c.scale(size*scale,size*scale)
    for (const [i,j] of cells) c.drawImage(tiles[id],i,j,1,1)
    c.restore()
  }
  if (wide) {
    cluster(.13,.5,-.35,0,[[0,0],[1,0],[2,0],[1,1]],.93)
    cluster(.8,.33,.36,1,[[0,0],[0,1],[1,1]],1.03)
    cluster(.74,.7,-.21,3,[[0,0],[1,0],[1,-1],[2,-1]],.72)
    cluster(.25,.78,.26,2,[[0,0],[1,0]],.6)
  } else if (w < h) {
    cluster(-.07,1,-.28,0,[[0,0],[0,-1],[0,-2],[1,-1],[2,-1],[2,0]],1.15)
    cluster(.8,.965,.35,1,[[0,0],[1,0],[1,-1],[2,-1],[2,-2]],1.2)
  }
}

export function preview(canvas, a) {
  const c = canvas.getContext('2d')
  c.clearRect(0,0,144,90)
  const s = Math.min(40,84/a.h)
  for (const [x,y] of a.cells) c.drawImage(tiles[a.id],72+(x-a.w/2)*s,45+(y-a.h/2)*s,s,s)
}

export function paint(canvas, game, impact, age) {
  const c = canvas.getContext('2d')
  const s = canvas.width / width
  c.setTransform(s,0,0,s,0,0)
  c.clearRect(0,0,width,height)
  const a = game.active
  const target = game.target
  if (!game.over) {
    const beam = c.createLinearGradient(0,target,0,a.y+a.h)
    beam.addColorStop(0,colors[a.id][1]+'08')
    beam.addColorStop(1,colors[a.id][1]+'23')
    c.fillStyle = beam
    c.fillRect(a.x,target,a.w,a.y+a.h-target)
  }
  game.rows.forEach((row,y) => row.forEach((id,x) => {
    if (id !== null) c.drawImage(tiles[id],x,y,1,1)
    else {
      c.fillStyle = (x+y)%2 ? '#817bff12' : '#817bff08'
      c.fillRect(x+.02,y+.02,.96,.96)
      c.fillStyle = '#9b9eff47'
      c.beginPath()
      c.arc(x+.5,y+.5,.035,0,Math.PI*2)
      c.fill()
    }
  }))
  if (!game.over) {
    c.lineWidth = .045
    for (const [x,y] of a.cells) {
      c.fillStyle = colors[a.id][1]+'36'
      c.strokeStyle = colors[a.id][0]
      c.beginPath()
      c.roundRect(a.x+x+.07,target+y+.07,.86,.86,.18)
      c.fill()
      c.stroke()
    }
    for (const [x,y] of a.cells) c.drawImage(tiles[a.id],a.x+x,a.y+y,1,1)
  }
  if (!impact || age >= 460) return
  const {piece:p, y, cleared} = impact
  c.save()
  const fade = Math.max(0,1-age/180)
  c.globalAlpha = fade * .56
  c.fillStyle = colors[p.id][0]
  if (p.y > y) {
    for (const [dx,dy] of p.cells) {
      c.fillRect(p.x+dx+.36,y+dy+.5,.28,(p.y-y)*fade)
    }
  }
  c.fillStyle = '#fff'
  for (const row of cleared) c.fillRect(0,row,width,1)
  const t = age/460
  c.globalAlpha = 1-t
  for (const row of cleared) {
    for (let i=0;i<45;i++) {
      c.fillStyle = colors[i%colors.length][0]
      const x = i/5+t*Math.sin(17*i), py = row+.4+t*3*Math.cos(7*i)+t*t*2
      c.fillRect(x,py,.14,.14)
    }
  }
  c.restore()
}

export function resizeBoard(canvas) {
  const size = Math.round(canvas.clientWidth / width * Math.min(devicePixelRatio,3))
  canvas.width = size * width
  canvas.height = size * height
}
