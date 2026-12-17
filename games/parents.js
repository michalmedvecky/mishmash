export const levels = [1, 2, 3, 4, 5, 6]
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
      level, attempts: attempts.length, firstSuccess: first,
      hintBeforeSuccess: before.some((e) => e.type === 'hint' || e.hinted),
      predictions: attempts.filter((e) => typeof e.tip === 'boolean').length,
      correctPredictions: attempts.filter((e) => e.tip === e.success).length,
      singleChanges: attempts.filter((e) => e.changed?.length === 1).length,
      furtherAttempts: win ? attempts.length - first : 0,
      solutions: new Set(attempts.filter((e) => e.success).map((e) => JSON.stringify(e.state))).size,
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
    tried: tried.length, solved: solved.length, withoutHint: independent.length,
    withinTwoWithoutHint: fluent.length, nextLevel: next ?? null,
  }
}

export function report(games, events) {
  return games.map((game) => describe(game, events))
}

export function aiData(results) {
  return {
    schema: 'mishmash.skills.v1',
    request: 'Česky navrhni rodiči krátké cvičení pro každou hranou dovednost, další vhodnou úroveň a co sledovat při opakování. Uveď konkrétní pozorování i nejistotu. Při nedostatku dat navrhni jen další pozorování. Neurčuj vrozené schopnosti ani diagnózy.',
    context: 'Jedna série her určených pro věk 9–10 let. Hráče ani pomoc okolí hra neověřuje. Úrovně 1 až 6 rostou v obtížnosti a odemykají se postupně. Starší série mohly obsahovat přeskočené úrovně.',
    definitions: {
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

export function renderReport(root, results) {
  if (!results) {
    root.textContent = 'Pro hodnocení a podklady pro AI vyberte jednu sérii nových her. Podrobné záznamy najdete níže.'
    return
  }
  const total = results.reduce((sum, item) => sum + item.solved, 0)
  root.innerHTML = `<h2>Postup ve hrách <span>${total} / ${results.length * levels.length}</span></h2>
  <p>Každý dílek je jedna úroveň. Hodnotíme cestu k prvnímu řešení. Další pokusy už výsledek nemění.</p>
  <div class="reports">${results.map((g, i) => `<section>
    <div class="reportHead"><div class="preview" style="--x:${i % 2 * 100}%;--y:${Math.floor(i / 2) * 25}%"></div>
    <div><small>${g.skill}</small><h3>${g.name}</h3></div><b>${g.solved}/${levels.length}</b></div>
    <div class="bars">${g.tasks.map((t) => `<span class="${t.firstSuccess ? 'won' : t.attempts ? 'trying' : ''}">${t.level}${t.firstSuccess ? ' ✓' : t.attempts ? ' …' : ''}</span>`).join('')}</div>
    <strong>${g.observation}</strong>
    <p>${g.tried ? `Vyzkoušeno ${g.tried} · Bez nápovědy vyřešeno ${g.withoutHint}, z toho do dvou pokusů ${g.withinTwoWithoutHint}.` : 'Po prvních pokusech tu uvidíte, jak se daří.'}</p>
    <p><b>${g.nextLevel ? 'Zkuste úroveň ' + g.nextLevel : 'Zkuste jiný postup'}.</b> ${g.practice}</p>
  </section>`).join('')}</div>`
}
