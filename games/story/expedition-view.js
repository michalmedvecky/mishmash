// Hratelná expedice (issue #14): balení voru, plavba, odměny.
// Vzor: view.js (mountBeacon). Nečte pilot, neukládá mimo expedition-store.
import { createExpedition, queryOwnership } from './expedition.js'
import * as expeditionStore from './expedition-store.js'
import { tikPanel } from './tik.js'
import { harbor } from './harbor.js'

const CLAIM_KEY = 'mishmash.expedition.v1.run'

const CSS = new URL('./expedition.css', import.meta.url).href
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

const loadJson = name => fetch(new URL(`../content/${name}`, import.meta.url))
  .then(r => { if (!r.ok) throw new Error(name); return r.json() })

let chapterRequest
function loadChapter() {
  return chapterRequest ??= Promise.all([loadJson('expedition.json'), loadJson('tik.json')])
    .catch(e => { chapterRequest = undefined; throw e })
}

export function mountExpedition(root, { batch, signal, returnLabel, onLeave }) {
  ensureStyle()
  root.innerHTML = '<p class="notice" role="status">Načítáme expedici…</p>'
  let expedition, chapter, tikText, run, sailingKey
  let openDrawing = null  // rozbalený nákres, jen v této obrazovce
  let forceNextStart = false

  const content = document.createElement('div')
  content.className = 'exped'
  const notice = document.createElement('div')
  notice.className = 'beacon-notice'
  notice.setAttribute('role', 'status')

  function stopActivity() {
    const prev = run
    run = null
    prev?.abort()
  }

  function storageNotice() {
    const status = expedition.status
    const messages = {
      memory: 'Postup expedice je v této kartě. Úložiště teď není dostupné.',
      corrupt: 'Uložená expedice nejde přečíst. Nový postup zůstane v této kartě.',
      newer: 'Uložená expedice je z novější verze. Nový postup zůstane v této kartě.',
      protected: 'Postup expedice zůstane v této kartě. Původní záznam je chráněný.',
      conflict: 'Postup expedice se změnil v jiné kartě.',
    }
    notice.textContent = messages[status] ?? ''
    if (status === 'conflict') {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = 'Načíst uložený postup'
      btn.onclick = () => { stopActivity(); expedition.restore(); showPacking() }
      notice.append(btn)
    }
    notice.hidden = !notice.textContent
  }

  // ── Fáze balení ────────────────────────────────────────────────────────────

  function showPacking(result) {
    sailingKey = null
    stopActivity()
    const state = expedition.state
    const { cargo, rewards, tik } = state
    const available = expedition.availableRoutes()
    const allRoutes = chapter.routes

    // Výsledková zpráva po plavbě
    let resultMsg = ''
    if (result === 'solved') {
      const lastReward = rewards.at(-1)
      const reward = allRoutes.flatMap(r => r.reward ? [r.reward] : []).find(r => r.id === lastReward)
      resultMsg = reward ? `✓ Odměna: ${reward.name.cs}. ${reward.next?.cs ?? ''}` : '✓ Trasa dokončena!'
    } else if (result === 'retry' || result === 'cancelled') {
      resultMsg = 'Expedice se nepovedla. Zkus to znovu.'
    }

    // Obě odměny
    const allDone = allRoutes.every(r => rewards.includes(r.reward?.id))

    if (new URLSearchParams(location.search).get('pristav') === '1') {
      harbor(content, { expedition, chapter, tikText, showPacking, showSailing, onLeave,
        message: [resultMsg, allDone && chapter.ending.cs].filter(Boolean).join(' ') })
      storageNotice()
      return
    }

    content.innerHTML = `<section class="exped-packing">
      ${allDone ? `<div class="exped-ending"><p>${chapter.ending.cs}</p></div>` : ''}
      ${resultMsg ? `<div class="exped-result" role="status">${resultMsg}</div>` : ''}
      <h2 class="exped-title">${chapter.title.cs}</h2>
      <p class="exped-goal">${chapter.goal.cs}</p>

      <div class="exped-cargo-area">
        <h3>Náklad voru <span class="exped-cap">(${cargo.length} / ${chapter.capacity})</span></h3>
        <ul class="exped-items">
          ${Object.entries(chapter.items).map(([id, item]) => {
            const loaded = cargo.includes(id)
            const lent = tik.job === id
            return `<li>
              <button type="button" class="exped-item ${loaded ? 'loaded' : ''} ${lent ? 'lent' : ''}" ${lent ? 'disabled' : ''} data-item="${id}"
                aria-pressed="${loaded}" title="${item.alone.cs}">
                <span class="exped-item-name">${item.name.cs}</span>
                <span class="exped-item-status">${loaded ? '✓ Na voru' : lent ? tikText.lent.cs : '+ Přidat'}</span>
              </button>
            </li>`
          }).join('')}
        </ul>
      </div>

      ${tikPanel({ tik, cargo, items: chapter.items, text: tikText, open: openDrawing })}

      <div class="exped-routes">
        <h3>Trasy</h3>
        ${allRoutes.map(route => {
          const done = rewards.includes(route.reward?.id)
          const canDepart = available.some(r => r.id === route.id)
          const reward = route.reward
          const missing = route.requires.includes(tik.job)
          return `<div class="exped-route ${done ? 'done' : canDepart ? 'ready' : ''}">
            <div class="exped-route-head">
              <strong>${route.name.cs}</strong>
              ${done ? `<span class="exped-badge">✓ ${reward?.name?.cs ?? 'Splněno'}</span>` : ''}
            </div>
            <p class="exped-forecast">${route.forecast.cs}</p>
            ${canDepart && !done ? `
              <p class="exped-trial">${route.trial.cs}</p>
              <button type="button" class="exped-btn primary exped-depart" data-route="${route.id}">
                ${chapter.actions.depart.cs} →
              </button>` : ''}
            ${!canDepart && !done && !missing ? `<p class="exped-hint">${route.hint.cs}</p>` : ''}
            ${missing && !done ? `<p class="exped-missing">${chapter.items[tik.job].name.cs}: ${tikText.missing.cs}</p>
              <button type="button" class="exped-btn" data-tik-take>${tikText.take.cs}</button>` : ''}
            ${done && reward?.home ? `<p class="exped-reward-note">${reward.home.cs}</p>` : ''}
          </div>`
        }).join('')}
      </div>

      <div class="exped-footer">
        <button type="button" class="exped-btn exped-leave">${returnLabel}</button>
      </div>
    </section>`

    content.querySelector('.exped-leave').addEventListener('click', onLeave)

    content.querySelectorAll('[data-item]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.item
        const loaded = expedition.state.cargo.includes(id)
        if (loaded) expedition.unloadItem(id)
        else expedition.loadItem(id)
        showPacking()
      })
    })

    // Překreslení zahodí prvek s fokusem, klávesnice i čtečka proto pokračují na Tikově odpovědi.
    const tikAction = act => {
      act()
      showPacking()
      content.querySelector('.tik-say').focus({ preventScroll: true })
    }
    content.querySelectorAll('[data-tik-give]').forEach(btn => btn.addEventListener('click', () => tikAction(() => {
      openDrawing = null
      expedition.delegate(btn.dataset.tikGive)
    })))
    content.querySelectorAll('[data-tik-take]').forEach(btn =>
      btn.addEventListener('click', () => tikAction(() => expedition.recall())))
    content.querySelectorAll('[data-tik-drawing]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.dataset.tikDrawing
      openDrawing = openDrawing === id ? null : id
      showPacking()
      content.querySelector(`.tik-line [data-tik-drawing="${id}"]`).focus({ preventScroll: true })
    }))

    content.querySelectorAll('[data-route]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (expedition.depart(btn.dataset.route)) showSailing()
      })
    })

    storageNotice()
  }

  // ── Observer: expedice probíhá v jiné záložce ──────────────────────────────

  function showObserver() {
    stopActivity()
    const state = expedition.state
    const route = chapter.routes.find(r => r.id === state.route)
    sailingKey = `${state.route}:${state.leg}`
    content.innerHTML = `<section class="exped-packing">
      <h2 class="exped-title">${chapter.title.cs}</h2>
      <p class="exped-other-tab">Expedice probíhá v jiné záložce${route ? `: ${route.name.cs}` : ''}.</p>
      <div class="exped-footer">
        <button type="button" class="exped-btn exped-leave">${returnLabel}</button>
        <button type="button" class="exped-btn" id="btn-return-home">Vrátit se do přístavu</button>
        <button type="button" class="exped-btn primary" id="btn-take-over-sail">Převzít plavbu</button>
      </div>
    </section>`
    content.querySelector('.exped-leave').addEventListener('click', onLeave)
    content.querySelector('#btn-return-home').addEventListener('click', () => {
      expedition.returnHome()
      showPacking()
    })
    content.querySelector('#btn-take-over-sail').addEventListener('click', () => {
      // Nastavíme claim; forceNextStart zajistí funkci i bez sessionStorage
      try { sessionStorage.setItem(CLAIM_KEY, expedition.state.activeRun) } catch {}
      forceNextStart = true
      showSailing()
    })
    storageNotice()
  }

  // ── Volba pokračování: vlastnictví plavby nelze spolehlivě ověřit ─────────
  // Zobrazí se při reloadu i duplikátu záložky (BroadcastChannel nelze rozlišit).
  // Uživatel explicitně rozhodne – timeout ani nedostupný kanál neopravňují auto-start.

  function showChoice() {
    stopActivity()
    const state = expedition.state
    const route = chapter.routes.find(r => r.id === state.route)
    sailingKey = `${state.route}:${state.leg}`
    content.innerHTML = `<section class="exped-packing">
      <h2 class="exped-title">${chapter.title.cs}</h2>
      <p class="exped-other-tab">Plavba${route ? ` (${route.name.cs})` : ''} čeká na pokračování.</p>
      <div class="exped-footer">
        <button type="button" class="exped-btn exped-leave">${returnLabel}</button>
        <button type="button" class="exped-btn" id="btn-return-home-choice">Vrátit se do přístavu</button>
        <button type="button" class="exped-btn primary" id="btn-continue-sail">Pokračovat v plavbě</button>
      </div>
    </section>`
    content.querySelector('.exped-leave').addEventListener('click', onLeave)
    content.querySelector('#btn-return-home-choice').addEventListener('click', () => {
      expedition.returnHome()
      showPacking()
    })
    content.querySelector('#btn-continue-sail').addEventListener('click', () => {
      forceNextStart = true
      showSailing()
    })
    storageNotice()
  }

  // ── Fáze plavby ────────────────────────────────────────────────────────────

  function showSailing() {
    stopActivity()
    if (expedition.state.phase !== 'sailing') { showPacking(); return }
    const state = expedition.state
    sailingKey = `${state.route}:${state.leg}`
    const route = chapter.routes.find(r => r.id === state.route)
    const leg = route?.legs[state.leg]
    if (!route || !leg) { showPacking(); return }

    content.innerHTML = `<section class="exped-sailing">
      <div class="exped-sailing-head">
        <h2>${route.name.cs}</h2>
        <p class="exped-leg-goal">${leg.goal.cs}</p>
        ${route.legs.length > 1 ? `<p class="exped-leg-num">Úsek ${state.leg + 1} z ${route.legs.length}</p>` : ''}
      </div>
      <div class="beacon-feedback" role="status">
        <p class="beacon-reaction" id="sailing-msg">Připravujeme cestu…</p>
      </div>
      <article class="game beacon-activity" data-game="expedition">
        <div class="scene"><div id="stage"></div></div>
        <div class="desk"><div id="controls"></div></div>
      </article>
      <div class="exped-sailing-foot">
        <button type="button" class="exped-btn" id="btn-hint">Nápověda</button>
        <button type="button" class="exped-btn exped-return" id="btn-return">${chapter.actions.return.cs}</button>
      </div>
    </section>`

    const get = id => content.querySelector(id)
    const stage = get('#stage'), controls = get('#controls')
    const msgEl = get('#sailing-msg')

    function say(text) { msgEl.textContent = text }

    const ctrl = new AbortController()
    run = ctrl
    const opts = { signal: ctrl.signal }

    get('#btn-return').addEventListener('click', () => {
      expedition.returnHome()
      showPacking()
    }, opts)

    let activity = null

    function showUnavailable() {
      const stageEl = get('#stage'), controlsEl = get('#controls')
      if (stageEl) stageEl.innerHTML = ''
      if (controlsEl) {
        controlsEl.innerHTML = ''
        const p = document.createElement('p')
        p.className = 'exped-unavail'
        p.textContent = 'Aktivitu se nepodařilo načíst. Zkus ji zopakovat nebo se vrať k molu.'
        const actions = document.createElement('div')
        actions.className = 'exped-actions'
        const retryBtn = document.createElement('button')
        retryBtn.type = 'button'
        retryBtn.className = 'exped-btn primary'
        retryBtn.id = 'btn-retry-unavail'
        retryBtn.textContent = 'Zkusit znovu'
        retryBtn.addEventListener('click', () => { if (run === ctrl) showSailing() })
        actions.append(retryBtn)
        controlsEl.append(p, actions)
      }
      say('')
    }

    function onResult(res) {
      if (run !== ctrl || signal.aborted) return
      const accepted = expedition.receive(res)
      if (!accepted) return
      if (accepted.status === 'retry') {
        say('Zkus to znovu.')
      } else if (accepted.status === 'solved') {
        if (expedition.state.phase === 'sailing') {
          // Další úsek
          showSailing()
        } else {
          // Trasa dokončena, zpět na balení
          showPacking('solved')
        }
      } else if (accepted.status === 'unavailable') {
        // Fáze zůstává sailing – zobrazit možnost opakovat nebo odplout zpět
        showUnavailable()
      } else {
        showPacking(accepted.status)
      }
    }

    const force = forceNextStart
    forceNextStart = false
    const request = expedition.start(force)
    if (!request) {
      showPacking()
      return
    }

    say('')

    import('./activities/expedition-legs.js').then(({ mountExpeditionLeg }) => {
      if (ctrl.signal.aborted) return
      activity = mountExpeditionLeg({
        variant: request.variant,
        stage, controls, request, onResult,
        signal: ctrl.signal,
      })
      if (!activity.ok) {
        onResult({ version: request.version, runId: request.runId, game: 'expedition',
          status: 'unavailable', attempts: 0, help: 'none' })
        return
      }
      get('#btn-hint').addEventListener('click', () => {
        const hint = activity.hint?.()
        if (hint) say(hint)
      }, opts)
    }).catch(() => {
      if (!ctrl.signal.aborted) {
        onResult({ version: request.version, runId: request.runId, game: 'expedition',
          status: 'unavailable', attempts: 0, help: 'none' })
      }
    })
  }

  // ── Inicializace ───────────────────────────────────────────────────────────

  const ready = async () => {
    try {
      ;[chapter, tikText] = await loadChapter()
      if (signal.aborted) return
      expedition = createExpedition({ chapter, batch, store: expeditionStore })
    } catch {
      if (!signal.aborted)
        root.innerHTML = `<p class="notice" role="status">Expedice se nepodařila načíst. <a href="#home">${returnLabel}</a></p>`
      return
    }

    root.replaceChildren(notice, content)

    // Určení počátečního stavu: vlastní přerušený run vs. run jiné záložky.
    // ownClaim === activeRun může nastat při reloadu i při duplikátu záložky –
    // tyto dva případy nelze spolehlivě odlišit jen z claimu nebo navigation type.
    // BroadcastChannel ověří aktivního vlastníka; timeout/nedostupnost → showChoice.
    // Timeout ani absence odpovědi neopravňují automatické převzetí plavby.
    let ownClaim = null
    try { ownClaim = sessionStorage.getItem(CLAIM_KEY) } catch {}
    const initState = expedition.state
    if (initState.phase === 'sailing') {
      if (initState.activeRun !== null && ownClaim !== initState.activeRun) {
        showObserver()  // claim se neshoduje – run patří jiné záložce
      } else if (initState.activeRun !== null) {
        // ownClaim === activeRun: dotaz na BroadcastChannel ověří, zda jiná záložka pluje
        const { responded } = await queryOwnership(initState.activeRun)
        if (signal.aborted) return  // navigace pryč během čekání
        // Ověřit, zda se stav nezměnil během 80ms awaitu
        expedition.reload()
        if (signal.aborted) return
        const freshState = expedition.state
        if (freshState.phase !== 'sailing' || freshState.activeRun !== initState.activeRun) {
          freshState.phase === 'sailing' ? showObserver() : showPacking()
        } else if (responded) {
          showObserver()   // potvrzeno: jiná záložka aktivně pluje
        } else {
          showChoice()     // nelze bezpečně ověřit – nechá uživatele rozhodnout
        }
      } else {
        showSailing()  // activeRun === null: po přerušení SPA navigací
      }
    } else {
      showPacking()
    }

    const unwatch = expeditionStore.watch(change => {
      if (change.batch !== batch && change.type !== 'cleared') return
      const prevActiveRunId = expedition.activeRunId  // zachytit před reload
      expedition.reload()  // zachová active pokud stav stále odkazuje na náš run
      const newState = expedition.state
      if (newState.phase === 'sailing') {
        const newKey = `${newState.route}:${newState.leg}`
        if (newState.activeRun !== null) {
          const myRunId = expedition.activeRunId
          if (newState.activeRun === myRunId) {
            // Náš run — same leg: ignore; different leg: shouldn't happen, update key
            if (newKey === sailingKey) return
            sailingKey = newKey
            return
          }
          // Run patří jiné záložce; také reagovat když jsme právě ztratili vlastní run
          const justLostOurRun = prevActiveRunId !== null && myRunId === null
          const changed = newKey !== sailingKey || justLostOurRun
          sailingKey = newKey
          if (changed) { stopActivity(); showObserver() }
          return
        }
        // activeRun === null + sailing (nemělo by nastat s atomickým depart; fallback)
        if (newKey === sailingKey) return
        sailingKey = newKey
        stopActivity()
        showSailing()
        return
      }
      stopActivity()
      showPacking()
    })
    signal.addEventListener('abort', unwatch, { once: true })
  }

  ready()
  signal.addEventListener('abort', () => stopActivity(), { once: true })
  return () => expedition?.cancel()
}
