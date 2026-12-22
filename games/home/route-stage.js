// Route phase at the pier (issue #57). The chosen vehicle stands ready and a tap on it starts the trip.
// It only dresses the buttons homeView builds, so their intents, names and Pip's lines stay the same.
// Nothing here starts a trip by itself.
import { icon } from './icons.js'

const CSS = new URL('./route-stage.css', import.meta.url).href
// A child's double tap on a vehicle must not carry on into the trip: pointer taps count only after this long
// a pause since the controls appeared and since the last tap.
export const ARM_MS = 800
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

const vehicle = route => el(`rs-vehicle rs-${route}`, `<span class="rs-picture"></span>${icon(route, 72)}`)

/**
 * routeStage(view, { arrival, pipIcon, signal }).sync({ phase, route, result, helpOpen })
 * sync runs after every render of homeView; outside the route phase it only clears its own traces.
 */
export function routeStage(view, { arrival, pipIcon, signal }) {
  ensureStyle()
  const parked = el('rs-parked')
  arrival.append(parked)
  let armed = false
  let pressedArmed = false
  let timer
  let shown

  const gated = () => view.querySelectorAll('.hm-choice:not(.hm-leave)')
  function mark() {
    view.toggleAttribute('data-armed', armed)
    for (const node of gated()) {
      if (armed) node.removeAttribute('aria-disabled')
      else node.setAttribute('aria-disabled', 'true')
    }
  }
  function wait() {
    armed = false
    clearTimeout(timer)
    timer = setTimeout(() => { armed = true; mark() }, ARM_MS)
  }

  const listen = (type, handler) => view.addEventListener(type, handler, { capture: true, signal })
  listen('pointerdown', () => {
    pressedArmed = armed
    if (shown && !armed) wait()
  })
  listen('click', event => {
    const pointer = event.detail > 0 || event.pointerType === 'touch'
    if (!shown || !pointer || (armed && pressedArmed)) return
    if (!event.target.closest?.('.hm-choice:not(.hm-leave)')) return
    event.preventDefault()
    event.stopPropagation()
  })
  // A held Enter would otherwise run through the choice of vehicle into the trip.
  listen('keydown', event => {
    if (shown && event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
  })
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })

  function dress(route, other) {
    const choices = view.querySelector('.hm-choices')
    const start = choices.querySelector('[data-intent=start-activity]')
    if (start) {
      start.classList.add('rs-start')
      start.prepend(vehicle(route), el('rs-go', icon('go', 34)))
    }
    const change = choices.querySelector('[data-intent=switch-route]')
    if (change) {
      change.classList.add('rs-switch')
      change.dataset.other = other
      change.prepend(vehicle(other), el('rs-badge', icon('switch', 22)))
    }
    const help = choices.querySelector('[data-intent=ask-help]')
    if (help) {
      help.classList.add('rs-help')
      const bird = el('rs-bird')
      bird.append(pipIcon.cloneNode(true))
      help.prepend(bird, el('rs-badge', icon('help', 22)))
      // First in order, so that it gets the focus after a choice: a second Enter only opens help.
      choices.prepend(help)
    }
    choices.querySelector('.hm-help-decline path')?.setAttribute('d', SOLO)
  }

  return {
    sync({ phase, route, result, helpOpen }) {
      const active = phase === 'route' && Boolean(route)
      view.toggleAttribute('data-stage', active)
      view.toggleAttribute('data-help', active && helpOpen)
      if (!active) {
        shown = undefined
        armed = false
        clearTimeout(timer)
        view.removeAttribute('data-armed')
        view.removeAttribute('data-result')
        return
      }
      arrival.hidden = false
      if (result) view.dataset.result = result
      else view.removeAttribute('data-result')
      parked.replaceChildren(vehicle(route))
      dress(route, route === 'flight' ? 'raft' : 'flight')
      const key = `${route}/${helpOpen}`
      if (key !== shown) { shown = key; wait() }
      mark()
    },
  }
}
