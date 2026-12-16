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
  [
    'flight',
    'Létající dílna',
    'Chyť jablko',
    'Vyber až tři díly. Dokáže Mimo chytit jablko?',
    '#a6ebf7',
  ],
  ['echo', 'Ozvěna', 'Najdi stejný tón', 'Nalaď strunu podle vzoru. Poslouchej nebo porovnej vlny.'],
  ['marble', 'Kuličková dráha', 'Zastav v cíli', 'Změň výšku startu tak, aby kulička zastavila v cíli.'],
  ['colors', 'Míchačka barev', 'Namíchej odstín', 'Přidávej kapky a zkus trefit barvu vzoru.'],
  ['bridge', 'Most pro brouka', 'Podepři most', 'Přesuň obě podpěry pod zlaté spoje a pusť brouka.'],
  [
    'water',
    'Zahrada kanálů',
    'Zalij záhony',
    'Otevři stavidla tak, aby voda tekla jen ke zlatě označeným záhonům.',
  ],
  ['post', 'Pošťák', 'Doruč dopis', 'Slož ze šipek cestu ke schránce. Vyhni se kamenům.'],
  ['raft', 'Vor', 'Vyvaž náklad', 'Číslo na nákladu udává jeho váhu. Co udělá s vorem?'],
  ['wind', 'Větrný vozík', 'Zkroť vítr', 'Nastav plachtu, vítr a náklad. Zastav v zeleném pásmu.'],
  ['island', 'Ostrov vynálezců', 'Sestav stroj', 'Vyber cíl a sestav stroj, který ho zvládne.'],
]
const $ = (s) => document.querySelector(s)
const app = $('#app')
let controller
const modules = Object.fromEntries(
  await Promise.all(games.map(async ([id]) => [id, (await import('./' + id + '.js')).mount])),
)
function home() {
  app.innerHTML =
    '<div class="intro"><h1>Co dneska vyzkoušíš?</h1><p>Deset her, v každé tři úlohy. Začni, kde chceš.</p></div><div class="grid"></div>'
  for (const [id, title, sub, , sky] of games) {
    const card = document.createElement('a')
    card.className = 'card'
    card.href = '#' + id
    card.style.setProperty('--sky', sky || '#dceee7')
    card.innerHTML =
      '<div class="preview" aria-hidden="true"></div><div class="label"><strong>' +
      title +
      '</strong><small>' +
      sub +
      ' →</small></div>'
    const stage = document.createElement('div')
    const temp = new AbortController()
    modules[id]({
      stage,
      controls: document.createElement('div'),
      level: 0,
      change() {},
      finish() {},
      busy() {},
      signal: temp.signal,
    })
    temp.abort()
    const shadow = card.firstChild.attachShadow({ mode: 'open' })
    shadow.innerHTML = '<style>svg{display:block;width:100%;height:auto;background:var(--sky)}</style>'
    shadow.append(stage.firstElementChild)
    $('.grid').append(card)
  }
  app.insertAdjacentHTML(
    'beforeend',
    '<p class="fine">Pokusy se ukládají jen v tomto prohlížeči. V přehledu je můžeš smazat.</p>',
  )
}
function play(game, level, signal, entered) {
  const [id, title, , instruction, sky] = game
  app.innerHTML = `<article class="game" style="--sky:${sky || '#dceee7'}">
 <div class="line"><h1>${title}</h1>
 <div class="levels" aria-label="Úlohy">${[0, 1, 2].map((n) => `<a href="#${id}/${n + 1}" aria-label="Úloha ${n + 1}" ${n === level ? 'aria-current="step"' : ''}>${n + 1}</a>`).join('')}</div></div>
 <p>${instruction}</p>
 <div id="stage"></div>
 <div id="controls"></div>
 <div id="feedback" aria-live="polite"></div>
 <div class="opts">Povede se to? <button aria-pressed="false">Tipuju ano</button><button aria-pressed="false">Tipuju ne</button></div>
 </article>`
  const stage = $('#stage'),
    controls = $('#controls'),
    feedback = $('#feedback')
  const tips = [...document.querySelectorAll('.opts button')]
  const base = { game: id, level: level + 1 }
  record({ ...base, type: entered ? 'open' : 'task' })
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
      locked = [...app.querySelectorAll('button:enabled,input:enabled,select:enabled')]
      locked.forEach((b) => (b.disabled = true))
    } else {
      locked.forEach((b) => (b.disabled = false))
      locked = []
    }
  }
  function change(key, value) {
    if (signal.aborted) return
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
      success,
      tip,
      state: { ...state },
      result: { ...result },
      changed,
      changes,
      afterWin: previous?.success === true,
    }
    record(attempt)
    previous = attempt
    changes = []
    feedback.textContent =
      text +
      (tip === null ? '' : tip === success ? ' Odhad vyšel.' : ' Dopadlo to jinak, než jsi čekal/a.')
    feedback.classList.toggle('hit', success)
    guess(null)
  }
  modules[id]({ stage, controls, level, signal, change, finish, busy })
}
function stats() {
  const data = historyData()
  app.innerHTML = `<div class="intro"><h1>Přehled pokusů</h1>
 <p>Jen v tomto prohlížeči. Série oddělí zkoušení na jednom zařízení bez zadávání jmen.</p></div>
 <div class="tools"><label>Zobrazit <select id="filter"></select></label>
 <button id="new">Začít novou sérii</button><button id="export">Stáhnout JSON</button>
 <button id="erase">Smazat všechny série</button></div>
 <div class="table"><table><thead><tr>${['Hra', 'Otevření', 'Pokusy', 'Úspěchy', 'Vyřešeno', 'Jedna změna', 'Po úspěchu', 'Z toho jinak', 'Správné tipy'].map((x) => '<th>' + x + '</th>').join('')}</tr></thead><tbody></tbody></table></div>
 <details open><summary>Jak číst výsledky</summary>
 <p>Jedna změna počítá dvojice po sobě jdoucích pokusů se změnou jediného nastavení ze všech dvojic ve stejné úloze. Po úspěchu ukazuje, po kolika úspěších následoval další pokus ve stejné úloze. Z toho jinak počítá změněné sestavy v těchto pokusech.</p>
 <p>Tipy jsou dobrovolné a platí do změny nastavení. Správné tipy zahrnují i správně očekávaný neúspěch. Otevření zahrnuje i obnovení stránky. Tyto údaje samy neprokazují motivaci ani zvládnutí dovednosti.</p></details>
 <details><summary>Postup po jednotlivých úlohách</summary>
 <p>První úspěch uvádí pořadí vítězného pokusu v dané sérii. Různá řešení počítají odlišná úspěšná nastavení.</p>
 <div class="table"><table><thead><tr><th>Hra</th><th>Série</th><th>Úloha</th><th>Pokusy</th><th>První úspěch</th><th>Různá řešení</th></tr></thead><tbody id="tasks"></tbody></table></div></details>
 <details><summary>Posledních 50 pokusů</summary><div class="table"><table><thead><tr><th>Hra</th><th>Série</th><th>Úloha</th><th>Nastavení</th><th>Tip</th><th>Výsledek</th></tr></thead><tbody id="attempts"></tbody></table></div></details>
 <p class="fine">Export obsahuje všechny série včetně pořadí pokusů, nastavení a výsledků. Smazání se týká jen tohoto hřiště.</p>`
  const select = $('#filter')
  for (const n of new Set([data.batch, ...data.events.map((e) => e.batch).reverse()]))
    select.add(new Option('Série ' + n + (n === data.batch ? ' (aktivní)' : ''), n))
  select.add(new Option('Všechny série', 'all'))
  function row(body, fields) {
    const tr = body.insertRow()
    for (const field of fields) tr.insertCell().textContent = field
  }
  select.onchange = () => {
    const events = data.events.filter((e) => select.value === 'all' || e.batch === +select.value)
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
      row($('tbody'), [title, ...summary(events.filter((e) => e.game === id))])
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
      stats()
    }
  }
  $('#export').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, ...data }, null, 2)], { type: 'application/json' }),
    )
    a.download = 'mishmash-pokusy.json'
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
function route() {
  controller?.abort()
  controller = new AbortController()
  const [id, n] = location.hash.slice(1).split('/')
  const game = games.find((g) => g[0] === id)
  $('#nav').href = game || id === 'stats' ? '#home' : '#stats'
  $('#nav').textContent = game || id === 'stats' ? '← Všechny hry' : 'Přehled pokusů'
  document.title = 'MishMash · ' + (game?.[1] || (id === 'stats' ? 'Přehled pokusů' : 'Hřiště'))
  if (game) play(game, ['2', '3'].includes(n) ? Number(n) - 1 : 0, controller.signal, lastGame !== id)
  else if (id === 'stats') stats()
  else home()
  lastGame = game?.[0]
  window.scrollTo(0, 0)
}
addEventListener('hashchange', route)
route()
