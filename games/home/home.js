// Home detail at the pier (issue #6): lighthouse, workshop and Pip's shelter for the current story state.
// The view only reads state and content and reports intents through onIntent. It rewards nothing, stores nothing
// and does not touch the pilot. The integrator maps intents to reducer events (docs/GAME_DESIGN.md).
import { icon } from './icons.js'
import { sceneSVG } from './scene.js'
import { routeStage } from './route-stage.js'
import { lensStage } from './lens-stage.js'
import { returnStage } from './return-stage.js'
import { ornament } from '../story/state.js'

const CSS = new URL('./home.css', import.meta.url).href
const MIMO = new URL('../mimo.webp', import.meta.url).href
let styled = false

function ensureStyle() {
  if (styled || typeof document === 'undefined') return
  styled = true
  if (document.querySelector(`link[href="${CSS}"]`)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = CSS
  document.head.append(link)
}

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

/**
 * homeView(root, { chapter, state, locale, onIntent })
 *   onIntent({ intent, choice, route?, help? })  intent comes from lighthouse.json (accept, choose-route, ..., leave)
 *   onLines(ids)  after every render: IDs of Pip's lines that are new on screen (docs/ARCHITECTURE.md), often none.
 *                 Written lines carry the same ID in data-line.
 * view.update(state, { result, interrupted })    result: one of solved|retry|cancelled|unavailable from the last activity
 * view.destroy()
 */
export function homeView(root, { chapter, state, locale = 'cs', onIntent = () => {}, onLines = () => {}, context = {} }) {
  ensureStyle()
  const t = (value) => (value && (value[locale] ?? value.cs ?? value.en)) || ''
  const phases = new Map(chapter.phases.map((phase) => [phase.id, phase]))
  const routes = new Map(chapter.routes.map((route) => [route.id, route]))

  const events = new AbortController()
  let current = state
  let extra = context
  let reaction = ''
  let helpOpen = false
  let helpText = ''
  let hintLine = ''
  let lastPhase = null
  let phaseClick
  let spoken = {}

  const view = el('section', 'hm')
  view.setAttribute('aria-label', t(chapter.title))
  view.lang = locale
  view.innerHTML = sceneSVG(t(chapter.title))
  view.querySelector('.hm-mimo-img').setAttribute('href', MIMO)
  // Keep the original SVG as the later, stateful home view. The arrival uses a separate
  // painted stage; its interactive objects report the very same chapter intents.
  const arrival = el('div', 'hm-arrival')
  arrival.setAttribute('aria-hidden', 'true')
  const art = el('img', 'hm-arrival-art')
  art.alt = ''
  art.addEventListener('load', () => view.setAttribute('data-painted', ''), { signal: events.signal })
  art.src = new URL('./pier-twilight.webp', import.meta.url).href
  const vehicles = el('img')
  vehicles.addEventListener('load', () => view.setAttribute('data-transports', ''), { signal: events.signal })
  vehicles.src = new URL('./transport-sprites.webp', import.meta.url).href
  const mist = el('div', 'hm-arrival-mist')
  const mimo = el('img', 'hm-arrival-mimo')
  mimo.src = MIMO
  mimo.alt = ''
  const pip = el('div', 'hm-arrival-pip')
  const bird = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  bird.setAttribute('viewBox', '-30 -30 60 60')
  bird.append(view.querySelector('.hm-pip-body').cloneNode(true))
  pip.append(bird)
  arrival.append(art, mist, mimo, pip)
  view.append(arrival)
  const places = view.querySelector('.hm-places') || el('ul', 'hm-places')
  places.setAttribute('aria-label', Object.values(chapter.places).map((place) => t(place.name)).join(', '))
  for (const id of ['lighthouse', 'workshop', 'shelter']) {
    const item = el('li', 'hm-place')
    item.dataset.place = id
    item.innerHTML = icon(chapter.places[id].icon, 18)
    item.append(el('span', '', t(chapter.places[id].name)))
    places.append(item)
  }
  const panel = el('div', 'hm-panel')
  const status = el('p', 'hm-status')
  status.setAttribute('role', 'status')
  view.append(places, panel)
  view.append(status)
  root.replaceChildren(view)
  const routeScene = routeStage(view, { arrival, pipIcon: bird, signal: events.signal })
  const lensScene = lensStage(view, events.signal)

  const say = (text) => { status.textContent = text }
  const mapChoice = phases.get('home').choices.find((choice) => choice.intent === 'view-map')
  const returnScene = returnStage(view, { locale, onLines, say, solved: t(mapChoice.reaction), signal: events.signal })
  const emit = (choice, extraFields = {}) => {
    reaction = choice.reaction ? t(choice.reaction) : ''
    onIntent({ intent: choice.intent, choice: choice.id, ...(choice.route ? { route: choice.route } : {}), ...extraFields })
    // The reaction stays visible until the next choice, also when the phase does not change.
    if (reaction) {
      if (choice.intent === 'view-map') {
        render()
        panel.querySelector('button')?.focus()
        returnScene.openMap()
      }
      say(reaction)
    }
  }

  function button(className, iconId, label, onClick) {
    const node = el('button', className)
    node.type = 'button'
    node.innerHTML = icon(iconId, 22)
    node.append(el('span', '', label))
    node.addEventListener('click', (event) => {
      const pointer = event.detail > 0 || event.pointerType === 'touch'
      const { clientX, clientY, timeStamp } = event
      // A repeated tap can land on a different choice when the phase changes under it.
      if (pointer && phaseClick && timeStamp - phaseClick.timeStamp < 350 &&
          Math.hypot(clientX - phaseClick.clientX, clientY - phaseClick.clientY) < 18) return
      const phase = current.phase
      onClick()
      phaseClick = pointer && current.phase !== phase ? { clientX, clientY, timeStamp } : undefined
    }, { signal: events.signal })
    return node
  }

  // What Pip should say now: the most recent change on screen, nothing when it was only redrawn.
  function newLines(phase, lineIds, resultIds) {
    const before = spoken
    spoken = { phase, extra, help: helpOpen ? 'help.offer' : hintLine }
    if (spoken.help && spoken.help !== before.help) return [spoken.help]
    const entered = phase !== before.phase
    const ended = extra !== before.extra ? resultIds : []
    // After an unfinished trip the outcome is enough; the phase lines stay written.
    if (ended.length && extra.result !== 'solved') return ended
    return entered ? [...ended, ...lineIds] : ended
  }

  function render() {
    const phase = phases.get(current.phase) || phases.get('sleeping')
    const route = routes.get(current.route)
    const intro = phase.id === 'sleeping' || phase.id === 'signal'
    const home = phase.id === 'home'
    // The return home happens in the same painted harbour as the intro (#59).
    view.toggleAttribute('data-intro', intro || home)
    arrival.hidden = !intro && !home
    view.dataset.phase = phase.id
    view.dataset.route = route ? route.id : 'none'
    view.dataset.ornament = ornament(current) || 'none'
    view.dataset.place = phase.place
    view.querySelector('.hm-scene').setAttribute('aria-label', `${t(chapter.title)}: ${t(chapter.places[phase.place].name)}`)
    for (const item of places.children) item.toggleAttribute('data-active', item.dataset.place === phase.place)

    if (lastPhase !== phase.id) { helpOpen = false; helpText = hintLine = ''; if (lastPhase !== null && !reaction) say('') }
    const before = lastPhase
    const returning = lastPhase === null
    lastPhase = phase.id

    const head = el('div', 'hm-goal')
    head.innerHTML = icon(phase.icon, 28)
    const goal = el('p', '', route && phase.id === 'route' ? t(route.goal) : t(phase.goal))
    head.append(goal)

    const talk = el('div', 'hm-lines')
    // On return the phase's short reminder replaces the whole scene dialogue; the player can still read the lines.
    if (returning) talk.append(el('p', 'hm-return', t(phase.return)))
    const lineIds = []
    for (const line of phase.lines) {
      const who = chapter.characters[line.speaker]
      const row = el('p', 'hm-line')
      if (line.speaker === 'pip') lineIds.push(row.dataset.line = `${phase.id}.${line.id}`)
      row.innerHTML = icon(who.icon, 20)
      const words = el('span')
      words.append(el('b', '', t(who.name) + ': '), document.createTextNode(t(line.text)))
      row.append(words)
      talk.append(row)
    }
    if (phase.id === 'home' && route) talk.append(el('p', '', t(route.keepsake)))
    if (reaction) talk.append(el('p', 'hm-note', reaction))
    if (phase.id === 'route' && extra.interrupted) talk.append(el('p', 'hm-note', t(phase.interrupted)))
    const result = extra.result && chapter.results[extra.result]
    const resultIds = result ? [`result.${extra.result}`] : []
    if (result) {
      const row = el('p', 'hm-result')
      row.dataset.result = extra.result
      row.dataset.line = resultIds[0]
      row.innerHTML = icon(result.icon, 20)
      const speaker = t(chapter.characters.pip.name) + ': '
      const words = el('span')
      words.append(el('b', '', speaker), document.createTextNode(t(result.text)))
      row.append(words)
      talk.append(row)
      say(speaker + t(result.text))
      if (extra.result === 'retry' && route) talk.append(el('p', 'hm-note', t(route.retry)))
      if (extra.result === 'solved' && current.assisted) {
        const done = el('p', '', t(chapter.help.together.done))
        resultIds.push(done.dataset.line = 'help.done')
        talk.append(done)
      }
    }
    if (helpText) {
      const note = el('p', 'hm-note', helpText)
      if (hintLine) note.dataset.line = hintLine
      talk.append(note)
    }

    const choices = el('div', 'hm-choices')
    if (helpOpen && route) {
      const offer = el('p', 'hm-offer', t(chapter.help.offer))
      offer.dataset.line = 'help.offer'
      choices.append(offer)
      for (const kind of ['hint', 'together', 'decline']) {
        const spec = chapter.help[kind]
        choices.append(button(`hm-choice hm-help-${kind}`, spec.icon, t(spec.label), () => {
          helpOpen = false
          hintLine = kind === 'hint' ? `${route.id}.hint` : ''
          if (kind === 'hint') helpText = t(route.hint)
          if (kind === 'together') helpText = t(chapter.help.together.line)
          if (kind === 'decline') helpText = ''
          const choice = phase.choices.find((item) => item.intent === 'ask-help')
          if (kind !== 'decline') onIntent({ intent: 'ask-help', choice: choice.id, help: kind })
          render()
          say(helpText)
        }))
      }
    } else {
      for (const choice of phase.choices) {
        const leaving = choice.intent === 'leave' || choice.intent === 'postpone'
        const action = button(`hm-choice${leaving ? ' hm-leave' : ''}`, choice.icon, t(choice.label), () => {
          if (choice.intent === 'ask-help') { helpOpen = true; render(); return }
          emit(choice)
        })
        action.dataset.intent = choice.intent
        if (choice.route) action.dataset.route = choice.route
        action.title = t(choice.label)
        if (intro && choice.intent === 'accept') {
          const jewel = el('span', 'hm-jewel')
          jewel.setAttribute('aria-hidden', 'true')
          jewel.append(bird.cloneNode(true))
          action.prepend(jewel)
        }
        if (intro && choice.intent === 'choose-route') {
          const vehicle = el('span', 'hm-vehicle')
          vehicle.setAttribute('aria-hidden', 'true')
          action.prepend(vehicle)
        }
        choices.append(action)
        if (intro && choice.intent === 'accept') {
          // A child who follows the signal toward the lighthouse can answer there too.
          // Both discoveries are the same reducer event, not an extra persistent phase.
          const label = locale === 'en' ? 'Look at the lighthouse' : 'Prohlédnout maják'
          const tower = button('hm-tower-target', 'lighthouse', label, () => emit(choice))
          tower.title = label
          choices.append(tower)
        }
      }
    }
    panel.replaceChildren(head, talk, choices)
    routeScene.sync({ phase: phase.id, route: route?.id, result: extra.result, helpOpen })
    lensScene.sync(phase.id)
    if (helpOpen) choices.querySelector('button')?.focus()
    const ids = newLines(phase.id, lineIds, resultIds)
    // At home the stage decides when each line comes.
    if (home) returnScene.show(panel, before)
    else { returnScene.stop(); onLines(ids) }
  }

  // Escape is a shortcut for the phase's own leave choice, never a hidden extra action.
  const onKey = (event) => {
    if (event.key !== 'Escape') return
    const phase = phases.get(current.phase)
    const leave = phase && phase.choices.find((choice) => choice.intent === 'leave' || choice.intent === 'postpone')
    if (leave) emit(leave)
  }
  view.addEventListener('keydown', onKey, { signal: events.signal })

  render()
  return {
    update(next, options = {}) {
      current = next
      extra = options
      render()
    },
    destroy() { events.abort(); returnScene.stop(); root.replaceChildren() },
  }
}
