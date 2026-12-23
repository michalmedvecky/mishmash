import { forgetTreasures } from './sea-life.js'
import { clearAll as forgetStory, load as loadStory, watch as watchStory, validBatch } from './story/store.js'
import { mountBeacon } from './story/view.js'
import { mountExpedition } from './story/expedition-view.js'
import { load as loadExpedition, watch as watchExpedition, clearAll as forgetExpedition } from './story/expedition-store.js'
import { clearAll as forgetLinks } from './story/world-link.js'
import { expeditionLinkLabel } from './world.js'
import { fan } from './fan.js'
import { tide } from './tide.js'
import { initSound, ambience, sound } from './sound.js'
import { endTikDay } from './story/tik.js'
import { world, invite, rememberInvitation, rememberIsland, beaconLink, beaconLinkLabel } from './world.js'
import { challenge } from './challenges.js'
import { fitGame } from './screen.js'
import { markAction } from './actions.js'
import { upgradeSwitches } from './switches.js'
import { upgradeDials } from './dials.js'
import { beginVisit } from './visit.js'
import { levels } from './progress.js'
import { adaptStore } from './adapt/store.js'
import { report, renderReport, aiData } from './parents.js'
import {
  historyData,
  record,
  newBatch,
  erase,
  difference,
  summary,
  taskRows,
  persistent,
} from './metrics.js'
const games = [
  ['flight', 'Létající dílna', 'Průlet horskými sedly'],
  ['echo', 'Ozvěna', 'Rozlušti zvukový kód'],
  ['marble', 'Kuličková dráha', 'Zastav přesně mezi ryskami'],
  ['colors', 'Míchačka barev', 'Odhal poměr barev'],
  ['bridge', 'Most pro brouka', 'Rozlož zátěž na mostě'],
  ['water', 'Zahrada kanálů', 'Rozděl zásoby vody'],
  ['post', 'Pošťák', 'Najdi klíč a doruč zásilku'],
  ['raft', 'Vor', 'Vyvaž náklad na řece'],
  ['wind', 'Větrný vozík', 'Doprav náklad přes poušť'],
  ['island', 'Ostrov vynálezců', 'Postav stroj za pár mincí'],
]
const clues = {
  flight:
    'Nejdřív dolaď sklon podle prvního kruhu. Když ho trefíš, zkus pro vzdálenější kruhy měnit jen motor.',
  echo: 'Porovnávej tóny zleva, vždy jeden sloupec najednou. Vyšší tón má na stejné vzdálenosti víc vln.',
  marble: 'Nech stejnou výšku a vyměň povrch. Na gumě kulička zpomalí víc než na kovu.',
  colors:
    'Začni barvou, kterou vidíš nejvíc. Když přidáš jednu kapku, musíš jinde jednu ubrat. Tlačítkem − pod dávkovačem můžeš jednu kapku odebrat.',
  bridge: 'Začni zleva. Přičítej postupně bedny. Kam dát podpěru, než další bedna překročí limit?',
  water:
    'Když z nádrže se 6 litry otevřeš dvě cesty, každou potečou 3 litry. Prostřední záhon může dostat vodu z obou nádrží.',
  post: 'Rozděl si cestu na úseky mezi klíči a schránkou. Zkus sečíst kroky pro různá pořadí klíčů.',
  raft: 'Bedna o váze 3 na druhém místě působí stejně jako kámen o váze 2 na třetím. V obou případech je to 6 bodů.',
  wind: 'Vynásob sílu větru číslem na plachtě. Odečti 2 metry za každý pytel. Hladká kola přidají 2 metry. Nakonec odečti ztrátu ve stoupání, pokud je na trase kopec.',
  island:
    'Pro každý druh pohybu sečti stejná čísla v pořadí u všech tří dílů. Pokud překročíš rozpočet, zkus vyměnit nejdražší díl.',
}
function completed() {
  const { events, batch } = historyData()
  return new Set(
    events.filter((e) => e.batch === batch && e.success && e.edition === 2).map((e) => e.game + e.level),
  )
}
function firstUnsolved(id, solved) {
  return levels.findIndex((n) => !solved.has(id + n))
}
const lockIcon = '<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7V5a3 3 0 0 1 6 0v2"/><rect x="3.5" y="7" width="9" height="7" rx="1.5"/><path d="M8 10v1"/></svg>'
const $ = (s) => document.querySelector(s)
const app = $('#app')
initSound($('#sound'))
let controller
let refreshLevels
const modules = Object.fromEntries(
  await Promise.all(games.map(async ([id]) => [id, (await import('./' + id + '.js')).mount])),
)
let cards = false
for (const mode of ['cards', 'map']) {
  $('#' + mode).onclick = () => {
    cards = mode === 'cards'
    route()
  }
}
function home() {
  const batch = activeBatch
  const { signal } = controller
  const labelStory = () => {
    if (!validBatch(batch)) return
    const { state, status } = loadStory(batch)
    const link = app.querySelector('.beacon-link')
    link.innerHTML = beaconLinkLabel(state.phase)
    if (state.phase !== 'sleeping' || !['new', 'stored', 'memory'].includes(status)) {
      app.querySelector('.pip-call')?.remove()
    } else if (!app.querySelector('.pip-call')) invite(link.parentElement, batch, cards, signal)
  }
  const labelExpedition = () => {
    if (!validBatch(batch)) return
    const el = app.querySelector('.expedition-link')
    if (!el) return
    const { rewards, tik } = loadExpedition(batch).state
    el.innerHTML = expeditionLinkLabel(rewards, tik.job)
  }
  const unwatch = watchStory(change => {
    if (change.batch === batch || change.type === 'cleared') labelStory()
  })
  const unwatchExp = watchExpedition(change => {
    if (change.batch === batch || change.type === 'cleared') labelExpedition()
  })
  signal.addEventListener('abort', unwatch, { once: true })
  signal.addEventListener('abort', unwatchExp, { once: true })
  $('#map').setAttribute('aria-pressed', !cards)
  $('#cards').setAttribute('aria-pressed', cards)
  if (!cards) {
    world(app, games, levels, completed(), batch, signal, id => {
      navigation = { hash: '#' + id, entry: 'home' }
      location.hash = id
    })
    labelStory()
    labelExpedition()
    return
  }
  tide(controller.signal)
  const solved = completed()
  app.innerHTML = `<div class="intro"><h1>Vyber si výpravu</h1><p>${games.length} her · ${games.length * levels.length} výzev · V každé hře odemykáš úlohy postupně.</p>${beaconLink()}</div><div class="grid"></div>`
  labelStory()
  games.forEach(([id, title, sub], i) => {
    const card = document.createElement('a')
    card.className = 'card'
    card.href = '#' + id
    const completed = levels.filter((n) => solved.has(id + n)).length
    card.innerHTML = `<div class="preview" style="--x:${(i % 2) * 100}%;--y:${Math.floor(i / 2) * 25}%"></div>
  <div class="label"><strong>${title}</strong><small>${sub}</small>
  <div class="meta"><span>VÝPRAVA ${String(i + 1).padStart(2, '0')}</span><span aria-label="Splněno ${completed} z ${levels.length}">${completed} / ${levels.length}</span></div>
  <div class="dots" aria-hidden="true">${levels.map(n => '<i class="' + (solved.has(id + n) ? 'done' : '') + '"></i>').join('')}</div></div>`
    $('.grid').append(card)
  })
  app.insertAdjacentHTML(
    'beforeend',
    '<p class="fine">Značky na kartách ukazují splněné výzvy v této sérii. Pokusy se ukládají jen v tomto prohlížeči.</p>',
  )
}
let currentVisit
function play(game, level, signal, entered, entry) {
  const [id, title] = game
  const current = challenge(id, level + 1)
  const clue = current?.hint ?? clues[id]
  app.innerHTML = `<article class="game" data-game="${id}">
 <div class="line"><h1>${title}</h1>
 <div class="levels" role="group" aria-label="Úlohy">${levels.map((n) => `<a role="link" ${n === level + 1 ? 'aria-current="step"' : ''}><span>${n}</span>${lockIcon}</a>`).join('')}</div></div>
 <div class="supporter" aria-hidden="true"><div class="mascot"></div><span>✦</span></div>
 <div id="brief"></div>
 <div class="scene"><div id="stage"></div></div>
 <div class="desk"><div id="controls"></div></div>
 <div id="feedback" aria-live="polite"></div>
 <div class="opts"><span>Odhad</span> <button aria-pressed="false">Vyjde to</button><button aria-pressed="false">Nevyjde to</button>
 <details id="clue"><summary>Nápověda</summary><p>${clue}</p></details></div>
 </article>`
  const stage = $('#stage'),
    controls = $('#controls'),
    feedback = $('#feedback')
  tide(signal)
  const react = fan($('.mascot'), signal)
  const supporter = $('.supporter')
  controls.addEventListener('click', e => {
    if (e.target.closest('.primary')) react('start')
  }, {capture:true})
  const tips = [...document.querySelectorAll('.opts button')]
  const visit = beginVisit({
    game: id, level: level + 1, edition: 2, levelCount: levels.length,
    replay: completed().has(id + (level + 1)),
  }, entry, entered, controls, signal)
  currentVisit = visit
  const { base } = visit
  const links = [...document.querySelectorAll('.levels a')]
  {
    const bar = $('.levels')
    const back = document.createElement('button')
    const forward = document.createElement('button')
    back.textContent = '‹'
    forward.textContent = '›'
    back.setAttribute('aria-label', 'Předchozích pět úloh')
    forward.setAttribute('aria-label', 'Dalších pět úloh')
    bar.prepend(back)
    bar.append(forward)
    const show = start => {
      links.forEach((link, i) => { link.hidden = i < start || i >= start + 5 })
      back.disabled = start === 0
      forward.disabled = start + 5 >= levels.length
      back.onclick = () => show(start - 5)
      forward.onclick = () => show(start + 5)
    }
    show(Math.floor(level / 5) * 5)
  }
  refreshLevels = () => {
    const solved = completed()
    const first = firstUnsolved(id, solved)
    if (first >= 0 && level > first) {
      route()
      return
    }
    links.forEach((a, i) => {
      const locked = first >= 0 && i > first
      const won = solved.has(id + (i + 1))
      const rule = challenge(id, i + 1)
      const label = 'Úloha ' + (i + 1) + (rule ? ' · ' + rule.name : '')
      a.classList.toggle('solved', won && !locked)
      if (i === level) a.onclick = e => e.preventDefault()
      a.setAttribute('aria-label', label + (locked ? `, zamčeno. Nejdřív splň úlohu ${first + 1}.` : won ? ', splněno' : ''))
      if (locked) {
        a.removeAttribute('href')
        a.setAttribute('aria-disabled', 'true')
        a.title = `Nejdřív splň úlohu ${first + 1}.`
      } else {
        a.href = `#${id}/${i + 1}`
        a.removeAttribute('aria-disabled')
        a.title = label
      }
    })
    const next = feedback.querySelector('a')
    if (next) {
      next.href = first < 0 ? '#home' : `#${id}/${first + 1}`
      next.textContent = first < 0 ? 'Vše splněno · Další hry →' : `Pokračovat na úlohu ${first + 1} →`
    }
  }
  refreshLevels()
  let hinted = false
  $('#clue').ontoggle = () => {
    if ($('#clue')?.open && !signal.aborted && !hinted) {
      hinted = true
      record({ ...base, type: 'hint' })
    }
  }
  let tip = null,
    previous = null,
    changes = [],
    locked = []
  function guess(value) {
    tip = value
    tips.forEach((b, i) => b.setAttribute('aria-pressed', String(tip === (i === 0))))
  }
  tips.forEach((b, i) => (b.onclick = () => guess(tip === (i === 0) ? null : i === 0)))
  function busy(on) {
    if (on) {
      locked = [...app.querySelectorAll('button:enabled:not(.game-camera button),input:enabled,select:enabled')]
      locked.forEach((b) => (b.disabled = true))
    } else {
      locked.forEach((b) => (b.disabled = false))
      locked = []
    }
  }
  function change(key, value) {
    if (signal.aborted) return
    react('change')
    supporter.classList.remove('cheer')
    if (changes.at(-1)?.key === key) changes.pop()
    changes.push({ key, value })
    guess(null)
    feedback.textContent = ''
  }
  function finish(success, text, state, result) {
    if (signal.aborted) return
    busy(false)
    const changed = previous ? difference(previous.state, state) : null
    const attempt = {
      ...base,
      type: 'attempt',
      activeMs: visit.submissionTime(),
      hinted,
      success,
      tip,
      state: { ...state },
      result: { ...result },
      changed,
      changes,
      afterWin: previous?.success === true,
    }
    record(attempt)
    react(success ? 'win' : 'miss')
    supporter.classList.toggle('cheer', success)
    sound(success ? 'win' : 'miss')
    previous = attempt
    changes = []
    feedback.textContent =
      text +
      (tip === null ? '' : tip === success ? ' Odhad vyšel.' : ' Dopadlo to jinak, než jsi čekal/a.')
    const drawing = success && endTikDay(activeBatch)
    if (drawing) {
      const note = document.createElement('span')
      note.className = 'tik-note'
      note.textContent = drawing.saved
        ? ' Tik dokreslil nákres. Visí u mola v Expedici. '
        : ' Tikův nákres se neuložil. Zatím je jen v této kartě. '
      feedback.append(note)
    }
    if (success) feedback.append(document.createElement('a'))
    refreshLevels()
    feedback.classList.toggle('hit', success)
    guess(null)
  }
  modules[id]({ stage, controls, level, signal, change, finish, busy })
  upgradeDials(controls)
  upgradeSwitches(controls)
  markAction(controls.querySelector('.primary'), id)
  const brief = controls.querySelector('p')
  if (brief) {
    if (current) {
      const tag = document.createElement('strong')
      tag.textContent = current.name + ' · '
      brief.prepend(tag)
    }
    $('#brief').append(brief)
  }
  fitGame(app.querySelector('.game'), signal)
}
function stats() {
  const data = historyData()
  app.innerHTML = `<div class="intro"><h1>Pro rodiče</h1>
 <p>Pro každé dítě začněte vlastní sérii. Hry ukládají pokusy jen v tomto prohlížeči.</p></div>
 <div class="tools"><label>Zobrazit <select id="filter"></select></label>
 <button id="new">Začít novou sérii</button></div>
 <details class="guide"><summary>Jak odhadujeme, co jde snadno?</summary>
 <p>Po alespoň třech různých vyzkoušených úrovních sledujeme, zda se alespoň dvě třetiny podařily bez otevření nápovědy a kolik z nich do dvou pokusů. Pokud více než polovina řešení následovala po nápovědě, uvedeme to. Jinak zatím sledujeme hledání postupu.</p>
 <p>Jde o orientační pravidla pro tyto hry. Z pokusů nelze určit vrozený talent, předchozí zkušenosti ani pomoc dospělého. Otevření rady ještě neznamená její použití. Při návratu k úloze se předchozí pokusy i nápovědy počítají dál.</p></details>
 <aside class="ai"><div><b>Podklady pro doporučení od AI</b><p id="ai-info">Souhrn vybrané série obsahuje dovednosti, výsledky po úrovních a zadání pro AI. Soubor můžete zkontrolovat a přiložit do chatu. Hra sama nic neodesílá.</p></div>
 <button class="primary" id="ai">Stáhnout pro AI · JSON</button></aside>
 <div id="report"></div>
 <h2>Podrobné záznamy</h2>
 <div class="tools"><button id="export">Stáhnout všechny série · JSON</button>
 <button id="erase">Smazat všechny série</button></div>
 <div class="table"><table><thead><tr>${['Hra', 'Otevření', 'Pokusy', 'Úspěchy', 'Vyřešeno', 'Jedna změna', 'Po úspěchu', 'Z toho jinak', 'Správné tipy', 'Nápovědy'].map((x) => '<th>' + x + '</th>').join('')}</tr></thead><tbody></tbody></table></div>
 <details open><summary>Jak číst výsledky</summary>
 <p>Jedna změna počítá dvojice po sobě jdoucích pokusů se změnou jediného nastavení ze všech dvojic ve stejné úloze. Po úspěchu ukazuje, po kolika úspěších následoval další pokus ve stejné úloze. Z toho jinak počítá změněné sestavy v těchto pokusech.</p>
 <p>Tipy jsou dobrovolné a platí do změny nastavení. Správné tipy zahrnují i správně očekávaný neúspěch. Otevření zahrnuje i obnovení stránky. Nápovědu započítáme jednou při prvním rozbalení v otevřené úloze. Tyto údaje samy neprokazují motivaci ani zvládnutí dovednosti.</p></details>
 <details><summary>Postup po jednotlivých úlohách</summary>
 <p>První úspěch uvádí pořadí vítězného pokusu v dané sérii. Různá řešení počítají odlišná úspěšná nastavení.</p>
 <div class="table"><table><thead><tr><th>Hra</th><th>Série</th><th>Úloha</th><th>Pokusy</th><th>První úspěch</th><th>Různá řešení</th></tr></thead><tbody id="tasks"></tbody></table></div></details>
 <details><summary>Posledních 50 pokusů</summary><div class="table"><table><thead><tr><th>Hra</th><th>Série</th><th>Úloha</th><th>Nastavení</th><th>Tip</th><th>Výsledek</th></tr></thead><tbody id="attempts"></tbody></table></div></details>
 <p class="fine">Export obsahuje všechny série včetně pořadí pokusů, nastavení a výsledků. Smazání se týká jen tohoto hřiště.</p>`
  const select = $('#filter')
  for (const n of new Set([data.batch, ...data.events.map((e) => e.batch).reverse()]))
    select.add(
      new Option(
        'Série ' +
          n +
          (n === data.batch
            ? ' (aktivní)'
            : data.events.some((e) => e.batch === n && !e.edition)
              ? ' (původní hry)'
              : ''),
        n,
      ),
    )
  select.add(new Option('Všechny série', 'all'))
  function row(body, fields) {
    const tr = body.insertRow()
    for (const field of fields) tr.insertCell().textContent = field
  }
  select.onchange = () => {
    const events = data.events.filter((e) => select.value === 'all' || e.batch === +select.value)
    const results = select.value === 'all' || events.some((e) => e.edition !== 2)
      ? null : report(games, events)
    renderReport($('#report'), results)
    $('#ai').disabled = !results?.some((g) => g.tried)
    $('#ai').onclick = () => download(aiData(results), 'mishmash-dovednosti.json')
    $('tbody').replaceChildren()
    $('#attempts').replaceChildren()
    $('#tasks').replaceChildren()
    for (const t of taskRows(events))
      row($('#tasks'), [
        games.find((g) => g[0] === t.game)?.[1],
        t.batch,
        t.level,
        t.tries,
        t.first ?? '–',
        t.solutions.size,
      ])
    for (const [id, title] of games)
      row($('tbody'), [
        title,
        ...summary(events.filter((e) => e.game === id)),
        events.filter((e) => e.game === id && e.type === 'hint').length,
      ])
    for (const e of events
      .filter((e) => e.type === 'attempt')
      .slice(-50)
      .reverse())
      row($('#attempts'), [
        games.find((g) => g[0] === e.game)?.[1],
        e.batch,
        e.level,
        Object.entries(e.state)
          .map(([k, v]) => k + ' ' + v)
          .join(', '),
        e.tip === null ? '–' : e.tip ? 'ano' : 'ne',
        e.success ? 'úspěch' : 'minutí',
      ])
  }
  select.onchange()
  $('#new').onclick = () => {
    newBatch()
    location.hash = 'home'
  }
  $('#erase').onclick = () => {
    if (confirm('Opravdu smazat všechny série a pokusy na tomto zařízení?')) {
      erase()
      forgetTreasures()
      rememberInvitation(null)
      const links = forgetLinks()
      const story = forgetStory()
      const expedition = forgetExpedition()
      const adapted = adaptStore.clear()
      rememberIsland(null, null)
      stats()
      if (!links.cleared || !story.cleared || !expedition.cleared || !adapted)
        alert('Příběhové série se nepodařilo smazat, úložiště prohlížeče není dostupné. Zkus to znovu nebo smaž data webu v nastavení prohlížeče.')
    }
  }
  $('#export').onclick = () => download({ version: 1, ...data }, 'mishmash-pokusy.json')
  function download(payload, name) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    )
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  if (!persistent)
    app.insertAdjacentHTML(
      'afterbegin',
      '<p class="notice">Úložiště není dostupné. Před zavřením stáhni JSON.</p>',
    )
}
let lastGame
let activeBatch
let closeBeacon
// Starting from either home view is a deliberate return. Reloading or using browser history is not.
let navigation
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]')
  if (!link || link.hash === location.hash || event.defaultPrevented ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const entry = link.matches('.card, #depart') ? 'home' : link.closest('#feedback') ? 'next' : 'level'
  navigation = { hash: link.hash, entry }
})
function route(event) {
  const entry = navigation?.hash === location.hash ? navigation.entry :
    event || performance.getEntriesByType('navigation')[0]?.type === 'reload' ? 'return' : 'direct'
  navigation = undefined
  const batch = historyData().batch
  if (event?.type === 'hashchange' && batch === activeBatch) closeBeacon?.()
  closeBeacon = undefined
  controller?.abort()
  controller = new AbortController()
  refreshLevels = undefined
  const changedBatch = activeBatch !== batch
  activeBatch = batch
  const [id, n] = location.hash.slice(1).split('/')
  const game = games.find((g) => g[0] === id)
  const story = id === 'beacon'
  const expedition = id === 'expedition'
  if (story && validBatch(batch)) rememberInvitation(batch)
  const atHome = !game && !story && !expedition && id !== 'stats'
  ambience((atHome && !cards) || story || expedition || id === 'post')
  $('#view-mode').hidden = !atHome
  document.body.classList.toggle('exploring', atHome && !cards)
  document.body.classList.toggle('choosing', atHome && cards)
  if (game) rememberIsland(batch, id)
  document.body.classList.toggle('playing', !!game)
  $('#game-title').textContent = game?.[1] ?? ''
  $('#parents').hidden = !game
  $('#nav').href = atHome ? '#stats' : '#home'
  const storyReturn = cards ? 'Karty' : 'Mapa'
  $('#nav').textContent = atHome ? 'Pro rodiče' : (story || expedition) ? `← ${storyReturn}` : '← Všechny hry'
  document.title = 'MishMash · ' + (game?.[1] || (id === 'stats' ? 'Pro rodiče' : story ? 'Tři záblesky' : expedition ? 'Expedice' : 'Hřiště'))
  let level
  if (game) {
    const first = firstUnsolved(id, completed())
    const requested = levels.map(String).includes(n) ? Number(n) - 1 : Math.max(0, first)
    level = first < 0 ? requested : Math.min(requested, first)
    if (n !== undefined && String(level + 1) !== n)
      history.replaceState(history.state, '', `#${id}/${level + 1}`)
  }
  if (currentVisit && !changedBatch && event?.type === 'hashchange') {
    if (game && id === lastGame) currentVisit.exit('level', level + 1)
    else currentVisit.exit(game ? 'other' : id === 'stats' ? 'stats' : 'home')
  }
  currentVisit = undefined
  if (game) play(game, level, controller.signal, lastGame !== id || changedBatch, entry)
  else if (id === 'stats') stats()
  else if (story) closeBeacon = mountBeacon(app, { batch, signal: controller.signal,
    returnLabel: cards ? 'Vrátit se ke kartám' : 'Vrátit se na mapu',
    onLeave: () => { location.hash = 'home' },
  })
  else if (expedition) closeBeacon = mountExpedition(app, { batch, signal: controller.signal,
    returnLabel: cards ? 'Vrátit se ke kartám' : 'Vrátit se na mapu',
    onLeave: () => { location.hash = 'home' },
  })
  else home()
  lastGame = game?.[0]
  window.scrollTo(0, 0)
}
addEventListener('hashchange', route)
addEventListener('storage', (event) => {
  if (event.key !== 'mishmash.play.v1' && !event.key?.startsWith('mishmash.expedition.v1.') && event.key !== null) return
  if (historyData().batch !== activeBatch || event.newValue === null) route()
  else if (refreshLevels) refreshLevels()
  else if (!closeBeacon && location.hash !== '#stats') route()
})
route()
