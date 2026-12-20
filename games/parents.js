import { challenge } from './challenges.js'
import { levels, solutionKey } from './progress.js'
import { engagement } from './engagement.js'

const activities = {
  flight: ['Ověřování příčin', 'Porovnejte dva lety se stejným sklonem a jiným výkonem motoru.'],
  echo: ['Rozlišování tónů a pořadí', 'Rozdělte zvukový kód na dvojice. Který tón v každé dvojici je vyšší?'],
  marble: ['Odhad dojezdu', 'Před výměnou povrchu zkuste odhadnout, kde se kulička zastaví.'],
  colors: ['Poměry a práce s celkem', 'Nechte dítě rozdělit celkový počet kapek na dvě části a dopočítat třetí.'],
  bridge: ['Rozdělování zátěže', 'Nejprve sečtěte váhu beden v nejtěžším úseku. Co změní posun jedné podpěry?'],
  water: ['Rozdělování množství', 'Sledujte vždy jednu nádrž a potom sečtěte přítoky do stejného záhonu.'],
  post: ['Plánování trasy', 'Zkuste naplánovat cestu po úsecích a před startem sečtěte kroky.'],
  raft: ['Rovnováha a páka', 'Porovnejte lehký náklad dál od středu a těžší blíž ke středu.'],
  wind: ['Výpočet s více vlivy', 'Spočítejte nejdřív dojezd bez nákladu. Co udělá jeden pytel navíc?'],
  island: ['Volba řešení v rozpočtu', 'Vyberte nejtěžší požadavek cesty. Který díl ho splní nejlevněji?'],
}

function describe([id, name, goal], events) {
  const [skill, practice] = activities[id]
  const tasks = levels.map((level) => {
    const log = events.filter((e) => e.game === id && e.level === level)
    const attempts = log.filter((e) => e.type === 'attempt')
    const win = attempts.find((e) => e.success)
    const first = win ? attempts.indexOf(win) + 1 : null
    const before = win ? log.slice(0, log.indexOf(win) + 1) : log
    return {
      level, mechanic: challenge(id, level)?.name ?? goal,
      attempts: attempts.length, firstSuccess: first,
      hintBeforeSuccess: before.some((e) => e.type === 'hint' || e.hinted),
      predictions: attempts.filter((e) => typeof e.tip === 'boolean').length,
      correctPredictions: attempts.filter((e) => e.tip === e.success).length,
      singleChanges: attempts.filter((e) => e.changed?.length === 1).length,
      furtherAttempts: win ? attempts.length - first : 0,
      solutions: new Set(attempts.filter((e) => e.success).map(solutionKey)).size,
    }
  })
  const tried = tasks.filter((t) => t.attempts)
  const solved = tried.filter((t) => t.firstSuccess)
  const independent = solved.filter((t) => !t.hintBeforeSuccess)
  const fluent = independent.filter((t) => t.firstSuccess <= 2)
  const next = tasks.find((t) => !t.firstSuccess)?.level
  let observation = 'Zatím bez pokusu'
  if (tried.length) {
    if (tried.length < 3) observation = 'První pokusy · zatím málo dat'
    else if (fluent.length >= tried.length * 2 / 3) observation = 'Řešení často najde rychle bez nápovědy'
    else if (independent.length >= tried.length * 2 / 3) observation = 'K řešení se propracuje bez nápovědy'
    else if (solved.length && solved.length - independent.length > solved.length / 2)
      observation = 'Většina řešení přišla po otevření nápovědy'
    else observation = 'Postup zatím hledá'
  }
  return {
    id, name, goal, skill, observation, practice, tasks,
    engagement: engagement(events.filter(e => e.game === id)),
    tried: tried.length, solved: solved.length, withoutHint: independent.length,
    withinTwoWithoutHint: fluent.length, nextLevel: next ?? null,
  }
}

export function report(games, events) {
  return games.map((game) => describe(game, events))
}

export function aiData(results) {
  return {
    schema: 'mishmash.skills.v2',
    request: 'Česky navrhni rodiči krátké cvičení pro každou hranou dovednost, další vhodnou úroveň a co sledovat při opakování. Uveď konkrétní pozorování i nejistotu. Při nedostatku dat navrhni jen další pozorování. Nevyvozuj motivaci, vrozené schopnosti nebo diagnózy. Zohledni počet pozorování.',
    context: 'Jedna série her určených pro věk 9–10 let. Hráče ani pomoc okolí hra neověřuje. Každá hra má 15 úrovní. Úrovně rostou v obtížnosti a odemykají se postupně. Starší série mohly obsahovat přeskočené úrovně.',
    definitions: {
      engagement: {
        scope: 'Jen návštěvy zachycené od zavedení měření. Návštěva je jedno otevření úlohy. Bez pozorování nevyvozuj nízký zájem.',
        counts: 'count udává počet případů z eligible příležitostí, unknown jsou chybějící údaje. playedVisits jsou návštěvy s dokončeným pokusem.',
        firstAttempt: 'medianMs je medián viditelného času od vstupu do spuštění prvního dokončeného pokusu, v milisekundách. Zahrnuje i přemýšlení a pauzy u otevřené hry.',
        homeReturn: 'Další otevření hry z rozcestníku po dřívějším pokusu, při kterém následoval pokus.',
        nextAfterWin: 'Po vyřešení nové úlohy mimo poslední následoval přímo pokus v další nové úloze.',
        exitAfterLoss: 'Odchod bez dalšího pokusu z návštěv s chybou a známým koncem. Zahrnuje i přechod do přehledu nebo jiné úlohy.',
        afterLoss: 'Bezprostřední opakování po chybě ve stejné úloze se změnou nastavení (changed) nebo bez ní (same).',
        replaySolved: 'Návštěvy dříve vyřešené úlohy, ve kterých proběhl další pokus.',
      },
      mechanic: 'Téma úlohy. Při změně pravidel může být potřeba více pokusů.',
      firstSuccess: 'Pořadí prvního úspěchu v úrovni, null pokud ještě nenastal.',
      hintBeforeSuccess: 'Otevření rady do prvního úspěchu nebo dosud, včetně dřívější návštěvy.',
      withinTwoWithoutHint: 'Počet úrovní vyřešených nejvýše na druhý pokus bez otevření rady.',
      predictions: 'Dobrovolné odhady včetně očekávaného neúspěchu.',
      singleChanges: 'Změna jediného nastavení proti minulému pokusu ve stejné otevřené úloze.',
      furtherAttempts: 'Pokusy po prvním úspěchu včetně opakovaných návštěv.',
      solutions: 'Počet různých úspěšných nastavení.',
    },
    games: results,
  }
}

function engagementSummary(m) {
  if (!m.playedVisits) return '<p class="fine">K měření zájmu zatím chybí nové pokusy.</p>'
  const ratio = ({count, eligible}) => eligible ? count + ' z ' + eligible : '–'
  const seconds = m.firstAttempt.medianMs
  const rows = [
    ['Návraty z nabídky s dalším pokusem', ratio(m.homeReturn)],
    ['Pokračování po výhře', ratio(m.nextAfterWin)],
    ['Odchod po chybě', ratio(m.exitAfterLoss)],
    ['První pokus · medián', seconds == null ? '–' : (seconds / 1000).toLocaleString('cs-CZ', {maximumFractionDigits: 1}) + ' s'],
    ['Změna nastavení po chybě', ratio({...m.afterLoss, count: m.afterLoss.changed})],
    ['Nový pokus ve splněné úloze', ratio(m.replaySolved)],
  ]
  return `<details class="engagement" open>
    <summary>Zájem o hru · návštěvy s pokusem ${m.playedVisits} z ${m.visits}</summary>
    <dl>${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    ${m.exitAfterLoss.unknown ? `<p>Počet návštěv s neznámým koncem po chybě: ${m.exitAfterLoss.unknown}</p>` : ''}
  </details>`
}

export function renderReport(root, results) {
  if (!results) {
    root.textContent = 'Pro hodnocení a podklady pro AI vyberte jednu sérii nových her. Podrobné záznamy najdete níže.'
    return
  }
  const total = results.reduce((sum, item) => sum + item.solved, 0)
  root.innerHTML = `<h2>Postup ve hrách <span>${total} / ${results.reduce((n, g) => n + g.tasks.length, 0)}</span></h2>
  <p>Každý dílek je jedna úroveň. Hodnotíme cestu k prvnímu řešení. Další pokusy už výsledek nemění.</p>
  <details class="guide"><summary>Jak číst údaje o zájmu</summary>
  <p>Návštěva začíná otevřením úlohy. Poměry uvádějí počet případů z počtu příležitostí. Pomlčka znamená, že příležitost zatím nenastala. Starší pokusy z doby před zavedením měření do těchto údajů nevstupují.</p>
  <p>U návratů počítáme další výběry již hrané hry z rozcestníku a kolik z nich vedlo k pokusu. Podobně sledujeme nové pokusy při otevření splněných úloh. Pokračování znamená přímý přechod po první výhře do další nové úlohy s pokusem. Poslední úlohu vynecháváme.</p>
  <p>U návštěv s chybou sledujeme odchod do jiné úlohy, nabídky nebo přehledu bez dalšího pokusu. Neznámé konce vynecháváme. U opakovaných pokusů po chybě porovnáváme nastavení. Změna nastavení sama o sobě nedokládá změnu strategie.</p>
  <p>Medián ukazuje typický čas od otevření do spuštění prvního dokončeného pokusu. Čas se zastaví při skrytí stránky. Zahrnuje přemýšlení i pauzy před obrazovkou. Z čísel nelze určit, proč dítě odešlo nebo zda ho hra bavila.</p></details>
  <div class="reports">${results.map((g, i) => `<section>
    <div class="reportHead"><div class="preview" style="--x:${i % 2 * 100}%;--y:${Math.floor(i / 2) * 25}%"></div>
    <div><small>${g.skill}</small><h3>${g.name}</h3></div><b>${g.solved}/${g.tasks.length}</b></div>
    <div class="bars" data-size="${g.tasks.length}">${g.tasks.map((t) => `<span class="${t.firstSuccess ? 'won' : t.attempts ? 'trying' : ''}">${t.level}${t.firstSuccess ? ' ✓' : t.attempts ? ' …' : ''}</span>`).join('')}</div>
    <strong>${g.observation}</strong>
    <p>${g.tried ? `Vyzkoušeno ${g.tried} · Bez nápovědy vyřešeno ${g.withoutHint}, z toho do dvou pokusů ${g.withinTwoWithoutHint}.` : 'Po prvních pokusech tu uvidíte, jak se daří.'}</p>
    <p><b>${g.nextLevel ? 'Zkuste úroveň ' + g.nextLevel : 'Zkuste jiný postup'}.</b> ${challenge(g.id, g.nextLevel)?.hint ?? g.practice}</p>
    ${engagementSummary(g.engagement)}
  </section>`).join('')}</div>`
}
