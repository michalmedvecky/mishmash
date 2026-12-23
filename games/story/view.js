import { homeView } from '../home/home.js'
import { upgradeDials } from '../dials.js'
import { upgradeSwitches } from '../switches.js'
import { markAction } from '../actions.js'
import { validateChapter } from './content.js'
import * as store from './store.js'
import { pipLines } from './voice-lines.js'
import { pipVoice as voice } from './voice.js'
import { historyData } from '../metrics.js'
import { voiceBar } from './voice-bar.js'

let chapterRequest
function loadChapter() {
  return chapterRequest ??= fetch(new URL('../content/lighthouse.json', import.meta.url)).then(async response => {
    if (!response.ok) throw new Error('lighthouse.json')
    const chapter = await response.json()
    if (!validateChapter(chapter).ok) throw new Error('lighthouse.json')
    return chapter
  }).catch(error => {
    chapterRequest = undefined
    throw error
  })
}

export function mountBeacon(root, { batch, signal, returnLabel, onLeave }) {
  root.innerHTML = '<div class="beacon-loading" role="status"><span>Načítáme Tři záblesky…</span></div>'
  let beacon, chapter, lines, home, run, pendingHelp
  let adapt // difficulty suggestions; the story runs with the original tasks when they cannot load
  let chosen = null // {route, step} picked by the player for this visit
  const content = document.createElement('div')
  const notice = document.createElement('div')
  notice.className = 'beacon-notice'
  notice.setAttribute('role', 'status')
  const bar = voiceBar(content, voice, signal)

  function stopActivity() {
    const previous = run
    run = null
    previous?.abort()
  }

  function storageNotice() {
    const status = beacon.status
    const messages = {
      memory: 'Postup příběhu je v této kartě. Úložiště teď není dostupné.',
      corrupt: 'Uložený příběh nejde přečíst. Nový postup zůstane v této kartě.',
      newer: 'Uložený příběh je z novější verze. Nový postup zůstane v této kartě.',
      protected: 'Postup příběhu zůstane v této kartě. Původní záznam je chráněný.',
      conflict: 'Postup se změnil v jiné kartě. Tyto změny zůstávají v této kartě.',
    }
    notice.textContent = messages[status] ?? ''
    if (status === 'conflict') {
      const restore = document.createElement('button')
      restore.type = 'button'
      restore.textContent = 'Načíst uložený postup'
      restore.onclick = () => {
        stopActivity()
        pendingHelp = null
        beacon.restore()
        showHome()
      }
      notice.append(restore)
    }
    notice.hidden = !notice.textContent
  }

  function showHome(result, focus = false) {
    stopActivity()
    const context = { result, interrupted: beacon.interrupted }
    if (home) home.update(beacon.state, context)
    else {
      home = homeView(content, { chapter, state: beacon.state, onIntent, context,
        onLines: ids => { if (ids.length) voice.speak(ids); else bar.sync() } })
      bar.attach(content.querySelector('.hm'))
    }
    storageNotice()
    if (focus) content.querySelector('.hm-choice')?.focus()
  }

  function switchRoute() {
    pendingHelp = null
    beacon.switchRoute()
    showHome(undefined, true)
  }

  function onIntent({ intent, route, help }) {
    switch (intent) {
      case 'accept': beacon.accept(); break
      case 'choose-route': beacon.chooseRoute(route); break
      case 'switch-route': switchRoute(); return
      case 'start-activity': startActivity(); return
      case 'ask-help':
        pendingHelp = help
        if (help === 'together') startActivity()
        return
      case 'place-lens': beacon.insertLens(); break
      case 'postpone':
      case 'leave': onLeave(); return
      default: return
    }
    showHome(undefined, true)
  }

  // Suggested step for the chosen route, or the player's own pick. null = original task.
  function difficulty() {
    const route = chapter.routes.find(({ id }) => id === beacon.state.route)
    if (!adapt || !route) return null
    try {
      const suggested = adapt.recommend({ game: route.activity, batch, events: historyData().events, mission: adapt.store.records() })
      if (!suggested) return null
      const step = chosen?.route === route.id ? chosen.step : suggested.step
      return { route: route.id, step, max: suggested.max, level: adapt.levelAt(route.activity, step) }
    } catch {
      return null
    }
  }

  // Measuring must never break the mission.
  function measure(request, result) {
    try {
      const observation = adapt?.missionObservation(request, result)
      if (observation) adapt.store.add({ batch, after: historyData().events.length, observation })
    } catch {}
  }

  async function startActivity(changed = '') {
    const task = difficulty()
    const request = beacon.start(task ? { level: task.level } : {})
    if (!request) return
    const current = new AbortController()
    const options = { signal: current.signal }
    run = current
    const route = chapter.routes.find(({ id }) => id === beacon.state.route)
    const help = pendingHelp
    pendingHelp = null
    home?.destroy()
    home = null
    voice.stop()
    content.innerHTML = `<article class="game beacon-activity" data-game="${request.game}">
      <div class="line"><h1></h1></div>
      <div id="brief"><p></p><div class="beacon-feedback" role="status"><p class="beacon-reaction">Připravujeme cestu…</p><p class="beacon-detail"></p></div></div>
      <div class="scene"><div id="stage"></div></div>
      <div class="desk"><div id="controls"></div></div>
      <div class="beacon-options">
        <button type="button" data-action="easier" hidden>Lehčí krok</button>
        <button type="button" data-action="harder" hidden>Těžší výzva</button>
        <button type="button" data-action="switch">Zkusit jinou cestu</button>
        <button type="button" data-action="leave">Odejít</button>
      </div>
    </article>`
    const get = selector => content.querySelector(selector)
    const stage = get('#stage'), controls = get('#controls'), feedback = get('.beacon-feedback')
    const reaction = get('.beacon-reaction'), detail = get('.beacon-detail')
    const pip = chapter.characters.pip.name.cs
    bar.attach(get('.line'))
    // Pip's line is written and spoken under the same ID. Technical details are only written.
    const say = (id, technical = '') => {
      reaction.classList.remove('voiced')
      delete reaction.dataset.line
      reaction.textContent = id ? `${pip}: ${lines.get(id).cs}` : ''
      detail.textContent = technical
      if (!id) return
      reaction.dataset.line = id
      voice.speak([id])
    }
    const leave = get('[data-action=leave]'), actions = get('.beacon-options')
    const title = get('h1')
    title.textContent = request.game === 'flight' ? 'Létající dílna' : 'Vor'
    title.tabIndex = -1
    title.focus()
    get('#brief p').textContent = route.goal.cs
    get('[data-action=switch]').addEventListener('click', switchRoute, options)
    for (const [action, move, note] of [['easier', -1, 'Teď zkoušíš lehčí úkol.'], ['harder', 1, 'Teď zkoušíš těžší úkol.']]) {
      const button = get(`[data-action=${action}]`)
      button.hidden = !task || task.step + move < 1 || task.step + move > task.max
      button.addEventListener('click', () => {
        chosen = { route: task.route, step: task.step + move }
        pendingHelp = null
        stopActivity()
        beacon.cancel()
        startActivity(note)
      }, options)
    }
    let activity
    const exitActivity = () => {
      if (activity) {
        if (request.game === 'flight') activity.leave()
        else activity.cancel()
        return
      }
      beacon.cancel()
      showHome('cancelled', true)
    }
    leave.addEventListener('click', exitActivity, options)
    content.addEventListener('keydown', event => { if (event.key === 'Escape') exitActivity() }, options)
    storageNotice()

    let attemptFeedback = ''
    function onResult(result) {
      if (run !== current || signal.aborted) return
      const accepted = beacon.receive(result)
      if (!accepted) return
      measure(request, accepted)
      if (accepted.status === 'retry') {
        say(`${route.id}.retry`, attemptFeedback)
      } else showHome(accepted.status, true)
    }

    const unavailable = () => onResult({ version: request.version, runId: request.runId,
      game: request.game, status: 'unavailable', attempts: 0, help: 'none' })
    const args = { stage, controls, request, onResult, signal: current.signal }
    try {
      if (request.game === 'flight') {
        const { startFlight } = await import('./activities/flight.js')
        if (current.signal.aborted) return
        const hint = document.createElement('button'), together = document.createElement('button')
        hint.type = together.type = 'button'
        hint.textContent = 'Nápověda'
        together.textContent = 'Udělejme to spolu'
        actions.prepend(hint, together)
        let locked = []
        function busy(on) {
          if (on) {
            locked = [hint, together, ...actions.querySelectorAll('[data-action=easier],[data-action=harder]'), ...controls.querySelectorAll('button:enabled,input:enabled,select:enabled')]
            for (const control of locked) control.disabled = true
          } else {
            for (const control of locked) control.disabled = false
            locked = []
          }
        }
        activity = startFlight({ ...args, applied: beacon.state.lastApplied, busy,
          feedback: message => { attemptFeedback = message },
          // A changed setting outdates the message, but Pip may finish the sentence.
          change: () => { if (!voice.speaking) say() },
        })
        if (!activity.ok) { unavailable(); return }
        hint.addEventListener('click', giveHint, options)
        together.addEventListener('click', prepareTogether, options)
      } else {
        const { mountRaftLens } = await import('./activities/raft.js')
        if (current.signal.aborted) return
        activity = await mountRaftLens({ ...args, feedback: (message, attempt, cue) => {
          if (attempt) attemptFeedback = message
          else if (cue === 'hint') say('raft.hint', message)
          else if (cue === 'together') say('raft.ready')
          else say('', message)
        } })
        if (current.signal.aborted) return
        leave.hidden = true
      }
    } catch {
      unavailable()
      return
    }
    if (current.signal.aborted) return
    say(null, changed)
    const instructions = controls.querySelector(':scope > p')
    if (instructions) feedback.before(instructions)
    upgradeDials(controls, current.signal)
    upgradeSwitches(controls, current.signal)
    markAction(controls.querySelector('.primary'), request.game)
    if (help === 'hint') {
      if (request.game === 'flight') giveHint()
      else activity.hint()
    } else if (help === 'together') prepareTogether()

    function giveHint() {
      say('flight.hint', activity.hint())
    }

    function prepareTogether() {
      if (activity.together() && request.game === 'flight') {
        say('flight.ready')
      }
    }
  }

  const ready = async () => {
    try {
      // A blocked story module must not prevent the map and cards from starting.
      const [chapterData, { createBeacon }] = await Promise.all([loadChapter(), import('./lighthouse.js')])
      chapter = chapterData
      lines = pipLines(chapter)
      await voice.open(lines)
      adapt = await Promise.all([import('../adapt/mission.js'), import('../adapt/catalog.js'), import('../adapt/store.js')])
        .then(([mission, catalog, records]) => ({ ...mission, levelAt: catalog.levelAt, store: records.adaptStore }))
        .catch(() => undefined)
      if (signal.aborted) return
      beacon = createBeacon({ chapter, batch, store })
    } catch {
      if (!signal.aborted) root.innerHTML = `<p class="notice" role="status">Tři záblesky se nepodařilo načíst. <a href="#home">${returnLabel}</a></p>`
      return
    }
    root.replaceChildren(notice, content)
    showHome(undefined, true)
    voice.preload()
    const unwatch = store.watch(change => {
      if (change.batch !== batch && change.type !== 'cleared') return
      stopActivity()
      pendingHelp = null
      beacon.reload()
      showHome()
    })
    signal.addEventListener('abort', unwatch, { once: true })
  }
  ready()
  signal.addEventListener('abort', () => { stopActivity(); home?.destroy() }, { once: true })
  // Hash navigation cancels a run. External series changes and erasure only detach it.
  return () => beacon?.cancel()
}
