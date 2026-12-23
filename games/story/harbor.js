import { tikPanel } from './tik.js'

// Coordinates in the painted pier, relative to its width and height.
const pier = { lamp: [60, 60, 24, 21], cell: [85, 65, 24, 13],
  sail: [30, 82, 54, 20], kit: [76, 82, 39, 19] }
const slots = [[49, 30, 24, 14], [77, 30, 24, 14]]
const islands = { fog: [80, 11, 37, 15], detour: [36, 12, 24, 15] }
const place = ([x,y,w,h]) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%`
const art = id => new URL(`./harbor-${id}.webp`, import.meta.url).href

export function harbor(root, { expedition, chapter, tikText, showPacking, showSailing, onLeave, message }) {
  const { cargo, rewards, tik } = expedition.state
  const done = r => rewards.includes(r.reward.id)
  const ready = expedition.availableRoutes().find(r => !done(r))
  const target = chapter.routes.find(r => !done(r) && r.requires.includes(cargo[0])) ??
    chapter.routes.find(r => !done(r))
  const hint = target?.requires.find(id => !cargo.includes(id))
  const full = cargo.length === chapter.capacity
  root.innerHTML = `<section class="harbor" aria-label="Připrav vor na cestu">
    <div class="hb-world">
      <img class="hb-pier" src="${new URL('./harbor.webp', import.meta.url)}" alt="">
      <div class="hb-signal"></div>
      ${chapter.routes.map(r => `<button class="hb-island ${ready === r ? 'hb-ready' : ''}"
        style="${place(islands[r.id])}" data-island="${r.id}"
        aria-label="${done(r) ? r.reward.name.cs : r.name.cs + '. ' + r.forecast.cs}">${done(r) ? '✓' : ''}</button>`).join('')}
      <button class="hb-tik" aria-label="Tikova dílna">${tik.job ? `<img src="${art(tik.job)}" alt="">` : tik.drawings.length ? '✎' : ''}</button>
      <div class="hb-raft"></div>
      ${Object.entries(chapter.items).filter(([id]) => id !== tik.job).map(([id,item]) => {
        const index = cargo.indexOf(id)
        const active = index >= 0
        return `<button data-prop="${id}" aria-pressed="${active}" aria-label="${item.name.cs}, ${active ? 'vyložit' : 'naložit'}"
          class="hb-prop ${hint === id && !full ? 'hb-hint' : ''} ${ready && active ? 'hb-paired' : ''}"
          style="${place(active ? slots[index] : pier[id])}"><img draggable="false" alt="" src="${art(id)}"></button>`
      }).join('')}
      <output class="hb-status" aria-live="polite"></output>
    </div>
    <button class="hb-back" aria-label="Zpět na mapu">←</button>
    <dialog aria-label="Tikova dílna"></dialog>
  </section>`
  const get = selector => root.querySelector(selector)
  const world = get('.hb-world')
  const status = get('.hb-status')
  const dialog = get('dialog')
  get('.hb-back').onclick = onLeave
  const report = text => {
    status.textContent = text
    status.classList.add('hb-visible')
    status.onclick = () => status.classList.remove('hb-visible')
  }
  if (message) report(message)
  function refresh(selector) {
    showPacking()
    get(selector)?.focus({ preventScroll: true })
  }
  function workshop(open = null) {
    dialog.innerHTML = `<button class="hb-close" aria-label="Zpět na molo">×</button>` +
      tikPanel({ tik, cargo, items: chapter.items, text: tikText, open })
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('.hb-close').onclick = () => dialog.close()
    dialog.querySelectorAll('[data-tik-drawing]').forEach(btn => btn.onclick = () => {
      const id = btn.dataset.tikDrawing
      workshop(id === open ? null : id)
      dialog.querySelector(`[data-tik-drawing="${id}"]`).focus()
    })
    dialog.querySelectorAll('[data-tik-give]').forEach(btn => btn.onclick = () => {
      expedition.delegate(btn.dataset.tikGive)
      refresh('.hb-tik')
    })
    const take = dialog.querySelector('[data-tik-take]')
    if (take) take.onclick = () => { expedition.recall(); refresh('.hb-tik') }
  }
  get('.hb-tik').onclick = () => workshop()
  function emphasize(element) {
    element.classList.remove('hb-call')
    void element.offsetWidth
    element.classList.add('hb-call')
  }
  root.querySelectorAll('[data-island]').forEach(btn => btn.onclick = () => {
    const route = chapter.routes.find(r => r.id === btn.dataset.island)
    if (done(route)) return report(route.reward.home.cs)
    if (route === ready && expedition.depart(route.id)) return showSailing()
    for (const id of route.requires.filter(id => !cargo.includes(id)))
      emphasize(get(`[data-prop="${id}"]`) ?? get('.hb-tik'))
    if (full) emphasize(get('.hb-raft'))
    status.textContent = route.hint.cs
  })
  root.querySelectorAll('[data-prop]').forEach(btn => {
    const id = btn.dataset.prop
    const loaded = cargo.includes(id)
    function move() {
      if (loaded) expedition.unloadItem(id)
      else if (!expedition.loadItem(id)) {
        emphasize(get('.hb-raft'))
        status.textContent = 'Vor je plný. Klepnutím na věc ji vyložíš.'
        return
      }
      refresh(`[data-prop="${id}"]`)
    }
    let start, dragged = false
    btn.onclick = e => { if (!dragged || !e.detail) move() }
    btn.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return
      dragged = false
      start = e
      btn.setPointerCapture(e.pointerId)
    }
    btn.onpointermove = e => {
      if (start?.pointerId !== e.pointerId) return
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY
      if (!dragged && Math.hypot(dx, dy) < 9) return
      dragged = true
      btn.style.translate = `${dx}px ${dy}px`
      btn.style.zIndex = '5'
    }
    btn.onpointerup = btn.onpointercancel = e => {
      if (start?.pointerId !== e.pointerId) return
      start = null
      btn.style.translate = btn.style.zIndex = ''
      if (!dragged || e.type === 'pointercancel') return
      const box = world.getBoundingClientRect()
      const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height
      if (x < 0 || x > 1 || y < 0 || y > 1) return
      if (x < .25 && y > .14 && y < .30) {
        if (expedition.delegate(id)) refresh('.hb-tik')
        else workshop(id)
      } else if (loaded ? y > .44 : x > .22 && y > .22 && y < .43) move()
    }
  })
}
