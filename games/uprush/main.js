import { Game, width } from './engine.js'
import { paint, preview, decorate, resizeBoard } from './paint.js'
import { unlock, play } from './audio.js'

const $ = id => document.getElementById(id)
const board = $('board'), run = $('run'), home = $('home')
const modal = document.querySelector('dialog')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const key = 'mishmash.uprush.v1'
let game, gesture, impact, impactTime, last, frame, notice
let best = 0, sound = true
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (Number.isSafeInteger(saved?.best) && saved.best > 0) best = saved.best
  if (saved?.sound === false) sound = false
} catch { /* Missing or invalid settings use defaults. */ }
function save() {
  try { localStorage.setItem(key, JSON.stringify({best, sound})) } catch { /* Session only. */ }
}
function cue(name) { if (sound) play(name) }
function syncSettings() {
  $('best').textContent = best
  for (const button of document.querySelectorAll('.audio')) {
    button.setAttribute('aria-pressed',String(sound))
    button.onclick = () => {
      sound = !sound
      if (sound) { unlock(); cue('on') }
      syncSettings()
      save()
    }
  }
}
syncSettings()
function draw() {
  paint(board,game,reduced.matches ? null : impact, performance.now()-impactTime)
}
function update() {
  $('score').textContent = game.score
  $('level').textContent = game.level
  const charge = game.lines % 5
  $('stars').innerHTML = '<b>' + '★'.repeat(charge) + '</b>' + '★'.repeat(5-charge)
  $('stars').setAttribute('aria-label', charge + ' z 5 hvězd')
  preview($('next'),game.next)
  draw()
}
new ResizeObserver(() => {
  if (!run.hidden) { resizeBoard(board); draw() }
}).observe(board)
new ResizeObserver(() => {
  if (!home.hidden) decorate($('decor'))
}).observe(home)

function announce(text) {
  clearTimeout(notice)
  $('reward').textContent = text
  if (text) notice = setTimeout(() => announce(''), 900)
}
function landed(event) {
  impact = event
  impactTime = performance.now()
  gesture = null
  cue(event.piece.y === event.y ? 'lock' : 'shoot')
  if (event.count) {
    cue(event.nova ? 'nova' : 'clear')
    const label = event.nova ? 'Supernova!' : game.combo > 1 ? 'Kombo ×' + game.combo : ''
    announce(label + ' +' + event.points)
  }
  update()
  const record = game.score > best
  if (record) {
    best = game.score
    $('best').textContent = best
    save()
  }
  if (game.over) {
    cue('over')
    dialog('over', record ? 'Nový rekord!' : 'Konec hry', 'Hrát znovu')
  }
}
function playing() { return !run.hidden && !modal.open && !game.over }
function loop(now) {
  if (!playing()) return
  const y = game.active.y
  const event = game.tick(Math.min(100,now-last))
  last = now
  if (event) landed(event)
  else if (impact || game.active.y !== y) {
    if (reduced.matches || now-impactTime >= 460) impact = null
    draw()
  }
  if (playing()) frame = requestAnimationFrame(loop)
}
function resume() {
  if (sound) unlock()
  modal.close()
  last = performance.now()
  frame = requestAnimationFrame(loop)
}
function start() {
  game = new Game()
  impact = null
  home.hidden = true
  run.hidden = false
  announce('')
  resizeBoard(board)
  update()
  resume()
  cue('start')
}
function dialog(mode, title, action) {
  cancelAnimationFrame(frame)
  gesture = null
  $('rules').hidden = mode !== 'help'
  $('install').hidden = mode !== 'install'
  $('options').hidden = $('summary').hidden = !home.hidden
  if (home.hidden) {
    $('summary').innerHTML = 'Skóre<b>' + game.score + '</b>Řádky · ' + game.lines + ' &nbsp; Rekord · ' + best
  }
  $('heading').textContent = title
  $('proceed').textContent = action
  $('proceed').onclick = mode === 'pause' ? resume : mode === 'over' ? start : () => modal.close()
  modal.showModal()
}
modal.oncancel = e => {
  e.preventDefault()
  if (!home.hidden) modal.close()
  else if (game.over) $('menu').click()
  else resume()
}
$('pause').onclick = () => dialog('pause','Pauza','Pokračovat')
$('start').onclick = start
$('help').onclick = () => dialog('help','Jak hrát','Jasně!')
$('menu').onclick = () => {
  modal.close()
  run.hidden = true
  home.hidden = false
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    dialog('install','Celá obrazovka','Rozumím')
  }
}
document.onfullscreenchange = () => {
  const full = !!document.fullscreenElement
  $('full').querySelector('use').setAttribute('href',full ? '#shrink' : '#expand')
  $('full').setAttribute('aria-label',full ? 'Ukončit celou obrazovku' : 'Celá obrazovka')
}
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: fullscreen)').matches) $('full').style.visibility = 'hidden'
function autoPause() { if (playing()) $('pause').click() }
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause() })
window.addEventListener('pagehide', autoPause)
window.addEventListener('blur', autoPause)

function steer(dx) {
  if (dx ? game.move(dx) : game.rotate()) {
    cue(dx ? 'move' : 'turn')
    draw()
  }
}
run.onpointerdown = e => {
  if (!playing() || gesture || e.button !== 0 || e.target.closest('button')) return
  if (sound) unlock()
  run.setPointerCapture(e.pointerId)
  gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, tap:true}
}
function track(e) {
  if (gesture?.id !== e.pointerId) return
  const dx = e.clientX-gesture.x, dy = gesture.y-e.clientY
  const step = Math.max(16,board.clientWidth / width * .8)
  if (Math.hypot(dx,dy)>10) gesture.tap = false
  if (dy > 32 && dy > Math.abs(dx)*1.15) {
    landed(game.lock())
    return
  }
  if (Math.abs(dx) >= step && Math.abs(dx)>Math.abs(dy)) {
    const n = Math.trunc(dx/step)
    for (let i=0; i<Math.abs(n); i++) steer(Math.sign(n))
    gesture.x += n*step
    gesture.y = e.clientY
  }
}
run.onpointermove = track
run.onpointerup = e => {
  if (gesture?.id !== e.pointerId) return
  track(e)
  if (gesture?.tap) steer(0)
  gesture = null
}
run.onlostpointercapture = e => { if (gesture?.id === e.pointerId) gesture = null }
window.addEventListener('keydown', e => {
  if (!playing() || !['ArrowLeft','ArrowRight','ArrowUp',' ','Escape','p'].includes(e.key)) return
  e.preventDefault()
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') steer(e.key === 'ArrowLeft' ? -1 : 1)
  else if (!e.repeat) {
    if (e.key === 'ArrowUp') steer(0)
    else if (e.key === ' ') landed(game.lock())
    else autoPause()
  }
})
