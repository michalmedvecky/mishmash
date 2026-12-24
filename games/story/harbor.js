import { tikPanel } from './tik.js'

// Centre and size in percent of each painting (portrait, landscape).
const pier = {
  lamp: [[61,60,21,19],[36,78,13,31]], cell: [[85,63,18,13],[50,81,12,22]],
  sail: [[29,83,52,21],[66,79,19,29]], kit: [[77,83,39,19],[87,79,19,29]]
}
const slots = [[[50,27,23,13],[47,34,13,24]], [[77,27,23,13],[62.5,34,13,24]]]
const islands = { fog: [[80,11,37,15],[79,19,22,22]], detour: [[36,12,24,15],[39,19,17,21]] }
const place = pair => pair.map(([x,y,w,h], i) =>
  `--box${i}:${y-h/2}% ${100-x-w/2}% ${100-y-h/2}% ${x-w/2}%`).join(';')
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
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcset="${art('wide')}">
        <img class="hb-pier" src="${new URL('./harbor.webp', import.meta.url)}" alt="">
      </picture>
      <div class="hb-water" aria-hidden="true">${Array.from({length: 9}, (_,i) =>
        `<i style="top:${i*11}%;left:${(i*37)%57}%;animation-delay:-${i*.73}s"></i>`).join('')}</div>
      <div class="hb-signal"></div>
      ${chapter.routes.map(r => `<button class="hb-island ${ready === r ? 'hb-ready' : ''}"
        style="${place(islands[r.id])}" data-island="${r.id}"
        aria-label="${done(r) ? r.reward.name.cs : r.name.cs + '. ' + r.forecast.cs}">${done(r) ? '✓' : ''}</button>`).join('')}
      <button class="hb-tik" aria-label="Tikova dílna" aria-haspopup="dialog">
        <span aria-hidden="true">${tik.job ? `<img src="${art(tik.job)}" alt="">` :
          `<svg viewBox="0 0 48 48" fill="#ffb331" stroke="#653315" stroke-width="2.5" stroke-linejoin="round">
            <path d="M7 39h33" fill="none" stroke-dasharray="33"/>
            <g><path d="M8 34l3-10L30 5q3-3 6 0l4 4q3 3 0 6L21 34l-13 3z"/>
            <path d="M11 24l10 10-13 3z" fill="#ffe2aa"/><path d="M27 8l10 10M16 28l16-15"/></g>
          </svg>`}</span>
      </button>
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
  const inside = (el, e) => {
    const { left, right, top, bottom } = el.getBoundingClientRect()
    return e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom
  }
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
      world.classList.add('hb-dragging')
      btn.style.translate = `${dx}px ${dy}px`
      btn.style.zIndex = '5'
    }
    btn.onpointerup = btn.onpointercancel = e => {
      if (start?.pointerId !== e.pointerId) return
      start = null
      world.classList.remove('hb-dragging')
      btn.style.translate = btn.style.zIndex = ''
      if (!dragged || e.type === 'pointercancel') return
      if (!inside(world, e)) return
      const raft = get('.hb-raft')
      if (inside(get('.hb-tik'), e) || inside(get('.hb-tik span'), e)) {
        if (expedition.delegate(id)) refresh('.hb-tik')
        else workshop(id)
      } else if (loaded ? e.clientY > raft.getBoundingClientRect().bottom : inside(raft, e)) move()
    }
  })
}
