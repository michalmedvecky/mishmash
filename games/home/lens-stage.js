// Phase lens as a played scene (issue #58): the lens won on the trip lies on the pier and the lamp room of the
// painted lighthouse has an empty place of the same shape. A tap on that place, a drag of the lens onto it or the
// keyboard all press the phase's own place-lens button, so home.js reports the same intent as before.
// The stage never lights the lighthouse and stores nothing: that follows only from the home state.
import { lensIcon } from './icons.js'

const CSS = new URL('./lens-stage.css', import.meta.url).href
const PLACE = '.hm-choice[data-intent="place-lens"]'
const DRAG = 8       // px of movement that turns a tap into a drag
const REPEAT = { ms: 350, px: 18 } // as in home.js: a second tap on the same spot
const DOTS = 7

// The last click anywhere, so that a double tap on the previous screen (the activity) cannot fit the lens.
let lastClick = null
if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    if (event.detail > 0) lastClick = { x: event.clientX, y: event.clientY, time: event.timeStamp }
  }, true)
}

function ensureStyle() {
  if (document.querySelector(`link[href="${CSS}"]`)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = CSS
  document.head.append(link)
}

function el(tag, className) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/** lensStage(view, signal) -> { sync(phase) }, called by home.js after every render. */
export function lensStage(view, signal) {
  let stage = null

  function mount() {
    ensureStyle()
    const events = new AbortController()
    const options = { signal: events.signal }
    const layer = el('div', 'ls')
    layer.setAttribute('aria-hidden', 'true')
    const art = el('div', 'ls-art')
    const tower = el('div', 'ls-tower') // shown only when the painting cannot be loaded
    const mimo = el('img', 'ls-mimo')
    mimo.src = new URL('../mimo.webp', import.meta.url).href
    mimo.alt = ''
    const vehicle = el('span', 'ls-vehicle')
    const trail = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    trail.setAttribute('class', 'ls-trail')
    const dots = Array.from({ length: DOTS }, (_, i) => {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
      dot.setAttribute('r', String(3 + i * .8))
      dot.style.animationDelay = `${i * .16}s`
      trail.append(dot)
      return dot
    })
    const lens = el('div', 'ls-lens')
    lens.innerHTML = `<span class="ls-lens-glow">${lensIcon(64)}</span>`
    layer.append(art, tower, mimo, vehicle, trail, lens)
    view.append(layer)
    view.dataset.stage = 'lens'

    // Taken at mount: only a click made on the previous screen counts.
    const before = lastClick
    let drag = null
    let placed = false

    const socket = () => view.querySelector(PLACE)
    const center = (node) => {
      const box = node.getBoundingClientRect()
      const origin = view.getBoundingClientRect()
      return { x: box.x + box.width / 2 - origin.x, y: box.y + box.height / 2 - origin.y, r: box.width / 2 }
    }

    // Dots from the lens to the empty place, growing toward the goal, so the direction reads without motion.
    function guide() {
      const target = socket()
      if (!target) return
      const from = center(lens), to = center(target)
      const bend = { x: from.x + (to.x - from.x) * .2, y: to.y - 20 }
      dots.forEach((dot, i) => {
        const t = .2 + i * .1, u = 1 - t
        dot.setAttribute('cx', String(u * u * from.x + 2 * u * t * bend.x + t * t * to.x))
        dot.setAttribute('cy', String(u * u * from.y + 2 * u * t * bend.y + t * t * to.y))
      })
    }

    const over = () => {
      const target = socket()
      if (!target) return false
      const a = center(lens), b = center(target)
      return Math.hypot(a.x - b.x, a.y - b.y) <= b.r + a.r * .4
    }

    // Ends a drag without fitting: the lens goes back to the pier.
    function release() {
      const held = drag
      drag = null
      lens.style.transform = ''
      lens.removeAttribute('data-dragging')
      view.removeAttribute('data-over')
      if (held && lens.hasPointerCapture(held.id)) lens.releasePointerCapture(held.id)
      if (held) guide()
    }

    lens.addEventListener('pointerdown', (event) => {
      if (drag || placed || !event.isPrimary || event.button !== 0) return
      event.preventDefault()
      lens.setPointerCapture(event.pointerId)
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
    }, options)
    lens.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < DRAG) return
      drag.moved = true
      lens.setAttribute('data-dragging', '')
      lens.style.transform = `translate(${dx}px, ${dy}px)`
      view.toggleAttribute('data-over', over())
      guide()
    }, options)
    lens.addEventListener('pointerup', (event) => {
      if (drag?.id !== event.pointerId) return
      const { moved } = drag
      const fits = moved && over()
      release()
      if (fits) socket().click()
      // A tap on the lens itself does not fit it; it points at the place where it belongs.
      else if (!moved) {
        view.removeAttribute('data-hint')
        void view.offsetWidth
        view.setAttribute('data-hint', '')
      }
    }, options)
    for (const type of ['pointercancel', 'lostpointercapture']) {
      lens.addEventListener(type, (event) => { if (drag?.id === event.pointerId) release() }, options)
    }

    // Capture on the view runs before the button's own listener in home.js.
    view.addEventListener('click', (event) => {
      if (!event.target.closest?.(PLACE)) return
      const repeated = event.detail > 0 && before && event.timeStamp - before.time < REPEAT.ms &&
        Math.hypot(event.clientX - before.x, event.clientY - before.y) < REPEAT.px
      if (placed || repeated) { event.stopImmediatePropagation(); return }
      placed = true
      release()
    }, { capture: true, signal: events.signal })
    // A held Enter from the previous screen must not fit the lens either.
    view.addEventListener('keydown', (event) => {
      if (event.repeat && event.target.closest?.(PLACE)) event.preventDefault()
    }, options)

    // Turning the phone or leaving the window ends the gesture and moves the guide.
    window.addEventListener('resize', () => { release(); guide() }, options)
    window.addEventListener('blur', release, options)
    document.addEventListener('visibilitychange', release, options)
    const resized = new ResizeObserver(guide)
    resized.observe(view)
    resized.observe(layer)
    requestAnimationFrame(guide)

    return {
      refresh: () => requestAnimationFrame(guide),
      unmount() {
        release()
        events.abort()
        resized.disconnect()
        layer.remove()
        delete view.dataset.stage
        view.querySelector('#ls-hint')?.remove()
        view.removeAttribute('data-hint')
      },
    }
  }

  signal.addEventListener('abort', () => { stage?.unmount(); stage = null }, { once: true })

  return {
    sync(phase) {
      if (phase !== 'lens') { stage?.unmount(); stage = null; return }
      stage ??= mount()
      const button = view.querySelector(PLACE)
      button?.setAttribute('aria-describedby', 'ls-hint')
      if (button && !view.querySelector('#ls-hint')) {
        const hint = el('span', 'ls-sr')
        hint.id = 'ls-hint'
        hint.textContent = view.lang === 'en'
          ? 'You have the lens. It belongs in the empty place at the top of the lighthouse.'
          : 'Máš čočku. Patří do prázdného místa nahoře na majáku.'
        view.append(hint)
      }
      stage.refresh()
    },
  }
}
