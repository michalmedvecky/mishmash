// Route phase at the pier (issue #57). The chosen vehicle stands ready and a tap on it starts the trip.
// It only dresses the buttons homeView builds, so their intents, names and Pip's lines stay the same.
// Nothing here starts a trip by itself.
import { icon } from './icons.js'

const CSS = new URL('./route-stage.css', import.meta.url).href
// A child's double tap on a vehicle must not carry on into the trip: touch and mouse reach the controls only
// this long after they appear. Further taps do not extend it. The keyboard is never locked.
export const LOCK_MS = 800
// One figure: "I'll try on my own", next to the two figures of "together".
const SOLO = 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500'

function ensureStyle() {
  if (document.querySelector(`link[href="${CSS}"]`)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = CSS
  document.head.append(link)
}

function el(className, html = '') {
  const node = document.createElement('span')
  node.className = className
  node.setAttribute('aria-hidden', 'true')
  node.innerHTML = html
  return node
}

const vehicle = route => el(`rt-vehicle rt-${route}`, `<span class="rt-picture"></span>${icon(route, 72)}`)

/**
 * routeStage(view, { arrival, pipIcon, signal }).sync({ phase, route, result, helpOpen })
 * sync runs after every render of homeView; outside the route phase it only clears its own traces.
 */
export function routeStage(view, { arrival, pipIcon, signal }) {
  ensureStyle()
  const parked = el('rt-parked')
  arrival.append(parked)
  let locked = false
  let timer
  let shown

  // data-pointer-locked only takes the pointer away (route-stage.css); the buttons stay enabled.
  function mark() {
    for (const node of view.querySelectorAll('.hm-choice:not(.hm-leave)')) node.toggleAttribute('data-pointer-locked', locked)
  }
  function unlock() {
    clearTimeout(timer)
    locked = false
    mark()
  }
  function lock() {
    clearTimeout(timer)
    locked = true
    timer = setTimeout(unlock, LOCK_MS)
  }

  // A held Enter would otherwise run through the choice of vehicle into the trip.
  view.addEventListener('keydown', event => {
    if (shown && event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
  }, { capture: true, signal })
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })

  function dress(route, other) {
    const choices = view.querySelector('.hm-choices')
    const start = choices.querySelector('[data-intent=start-activity]')
    if (start) {
      start.classList.add('rt-start')
      start.prepend(vehicle(route), el('rt-go', icon('go', 34)))
    }
    const change = choices.querySelector('[data-intent=switch-route]')
    if (change) {
      change.classList.add('rt-switch')
      change.dataset.other = other
      change.prepend(vehicle(other), el('rt-badge', icon('switch', 22)))
    }
    const help = choices.querySelector('[data-intent=ask-help]')
    if (help) {
      help.classList.add('rt-help')
      const bird = el('rt-bird')
      bird.append(pipIcon.cloneNode(true))
      help.prepend(bird, el('rt-badge', icon('help', 22)))
      // First in order, so that it gets the focus after a choice: a second Enter only opens help.
      choices.prepend(help)
    }
    choices.querySelector('.hm-help-decline path')?.setAttribute('d', SOLO)
  }

  return {
    sync({ phase, route, result, helpOpen }) {
      const active = phase === 'route' && Boolean(route)
      view.toggleAttribute('data-route-stage', active)
      view.toggleAttribute('data-help', active && helpOpen)
      if (!active) {
        shown = undefined
        clearTimeout(timer)
        locked = false
        view.removeAttribute('data-result')
        return
      }
      arrival.hidden = false
      if (result) view.dataset.result = result
      else view.removeAttribute('data-result')
      parked.replaceChildren(vehicle(route))
      dress(route, route === 'flight' ? 'raft' : 'flight')
      const key = `${route}/${helpOpen}`
      if (key !== shown) { shown = key; lock() }
      mark()
    },
  }
}
