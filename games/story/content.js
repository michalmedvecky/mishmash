// Validates chapter content from games/content/. Content is plain JSON: text, character IDs,
// choices and references. This module only checks it; the story state decides what happens.

export const PHASES = ['sleeping', 'signal', 'route', 'lens', 'home']
export const ACTIVITIES = { flight: ['lens-1'], raft: ['lens-1'] }
export const INTENTS = ['accept', 'postpone', 'choose-route', 'start-activity', 'switch-route', 'ask-help', 'place-lens', 'view-map', 'leave']
export const RESULTS = ['solved', 'retry', 'cancelled', 'unavailable']
// Each phase must offer these intents, leading to these phases, so the chapter can be finished.
export const REQUIRED = {
  sleeping: { accept: 'signal', postpone: 'sleeping' },
  signal: { 'choose-route': 'route' },
  route: { 'start-activity': 'route', 'switch-route': 'signal', 'ask-help': 'route' },
  lens: { 'place-lens': 'home' },
  home: {},
}
export const LIMITS = { goal: 70, line: 90, label: 32 }

// Characters talk about the world, never about tests or skills (docs/WORLD_BIBLE.md).
const TEST_WORDS = /(?<!\p{L})(test\p{L}*|skóre|bod[yůu]?|úrov[eň]\p{L}*|level\p{L}*|dovednost\p{L}*|score|points?|skills?)(?!\p{L})/iu
const ICON = /^[a-z][a-z0-9-]*$/

export function validateChapter(chapter, { activities = ACTIVITIES } = {}) {
  const errors = []
  const fail = (path, message) => errors.push(`${path}: ${message}`)
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

  if (!isObject(chapter)) return { ok: false, errors: ['chapter: není objekt'] }
  if (chapter.version !== 1) fail('version', `nepodporovaná verze ${chapter.version}`)
  if (typeof chapter.id !== 'string' || !ICON.test(chapter.id)) fail('id', 'chybí platné ID kapitoly')

  const locales = Array.isArray(chapter.locales) ? chapter.locales : []
  if (!locales.length || locales.some((locale) => typeof locale !== 'string' || !locale)) fail('locales', 'chybí seznam jazyků')

  const text = (path, value, limit) => {
    if (!isObject(value)) return fail(path, 'chybí text')
    for (const locale of locales) {
      const string = value[locale]
      if (typeof string !== 'string' || !string.trim()) { fail(path, `chybí překlad ${locale}`); continue }
      if (limit && string.length > limit) fail(path, `${locale} má ${string.length} znaků, nejvýš ${limit}`)
      if (TEST_WORDS.test(string)) fail(path, `${locale} používá jazyk testů: „${string}“`)
    }
    for (const locale of Object.keys(value)) if (!locales.includes(locale)) fail(path, `neznámý jazyk ${locale}`)
  }
  const icon = (path, value) => { if (typeof value !== 'string' || !ICON.test(value)) fail(path, 'chybí ikona') }
  const named = (path, map) => {
    if (!isObject(map) || !Object.keys(map).length) return fail(path, 'chybí seznam')
    for (const [id, item] of Object.entries(map)) {
      icon(`${path}.${id}.icon`, item?.icon)
      text(`${path}.${id}.name`, item?.name, LIMITS.label)
    }
  }

  text('title', chapter.title, LIMITS.label)
  named('characters', chapter.characters)
  named('places', chapter.places)
  const characters = isObject(chapter.characters) ? chapter.characters : {}
  const places = isObject(chapter.places) ? chapter.places : {}

  const routes = Array.isArray(chapter.routes) ? chapter.routes : []
  if (routes.length !== 2) fail('routes', `kapitola potřebuje dvě trasy, má ${routes.length}`)
  const routeIds = new Set()
  routes.forEach((route, index) => {
    const path = `routes[${index}]`
    if (typeof route?.id !== 'string' || !ICON.test(route.id)) return fail(`${path}.id`, 'chybí ID trasy')
    if (routeIds.has(route.id)) fail(`${path}.id`, `duplicitní trasa ${route.id}`)
    routeIds.add(route.id)
    const variants = Object.hasOwn(activities, route.activity) ? activities[route.activity] : null
    if (!variants) fail(`${path}.activity`, `neznámá aktivita ${route.activity}`)
    else if (!variants.includes(route.variant)) fail(`${path}.variant`, `aktivita ${route.activity} nezná variantu ${route.variant}`)
    icon(`${path}.icon`, route.icon)
    icon(`${path}.decoration`, route.decoration)
    text(`${path}.goal`, route.goal, LIMITS.goal)
    text(`${path}.retry`, route.retry, LIMITS.line)
    text(`${path}.hint`, route.hint, LIMITS.line)
    text(`${path}.ready`, route.ready, LIMITS.line)
    text(`${path}.keepsake`, route.keepsake, LIMITS.line)
  })
  if (new Set(routes.map((route) => route?.activity)).size !== routes.length) fail('routes', 'obě trasy musí vést přes jinou aktivitu')

  const phases = Array.isArray(chapter.phases) ? chapter.phases : []
  const phaseIds = phases.map((phase) => phase?.id)
  if (phaseIds.join() !== PHASES.join()) fail('phases', `fáze musí být ${PHASES.join(', ')}, jsou ${phaseIds.join(', ')}`)
  const chosenRoutes = new Set()

  phases.forEach((phase, index) => {
    const path = `phases[${index}]`
    if (!Object.hasOwn(places, phase?.place)) fail(`${path}.place`, `neznámé místo ${phase?.place}`)
    // The goal must be readable on its own: an icon plus a short sentence, never sound only.
    icon(`${path}.icon`, phase?.icon)
    text(`${path}.goal`, phase?.goal, LIMITS.goal)
    text(`${path}.return`, phase?.return, LIMITS.line)
    if (phase?.interrupted !== undefined) text(`${path}.interrupted`, phase.interrupted, LIMITS.line)

    const lines = Array.isArray(phase?.lines) ? phase.lines : []
    if (!lines.length) fail(`${path}.lines`, 'fáze nemá repliku')
    // Recordings are stored under this ID, so it must stay unique and stable.
    const lineIds = new Set()
    lines.forEach((line, n) => {
      if (typeof line?.id !== 'string' || !ICON.test(line.id) || lineIds.has(line.id)) fail(`${path}.lines[${n}].id`, 'chybí nebo se opakuje ID repliky')
      lineIds.add(line?.id)
      if (!Object.hasOwn(characters, line?.speaker)) fail(`${path}.lines[${n}].speaker`, `neznámá postava ${line?.speaker}`)
      text(`${path}.lines[${n}].text`, line?.text, LIMITS.line)
    })

    const choices = Array.isArray(phase?.choices) ? phase.choices : []
    if (!choices.length) fail(`${path}.choices`, 'fáze nemá volbu')
    if (!choices.some((choice) => ['leave', 'postpone'].includes(choice?.intent))) fail(`${path}.choices`, 'chybí možnost odejít nebo odložit')
    const choiceIds = new Set()
    choices.forEach((choice, n) => {
      const at = `${path}.choices[${n}]`
      if (typeof choice?.id !== 'string' || choiceIds.has(choice.id)) fail(`${at}.id`, 'chybí nebo se opakuje ID volby')
      choiceIds.add(choice?.id)
      if (!INTENTS.includes(choice?.intent)) fail(`${at}.intent`, `neznámý záměr ${choice?.intent}`)
      if (!PHASES.includes(choice?.next)) fail(`${at}.next`, `odkaz na neznámou fázi ${choice?.next}`)
      if (choice?.intent === 'choose-route') {
        if (!routeIds.has(choice.route)) fail(`${at}.route`, `neznámá trasa ${choice.route}`)
        chosenRoutes.add(choice.route)
      } else if (choice?.route !== undefined) fail(`${at}.route`, 'trasu nese jen volba choose-route')
      icon(`${at}.icon`, choice?.icon)
      text(`${at}.label`, choice?.label, LIMITS.label)
      if (choice?.reaction !== undefined) text(`${at}.reaction`, choice.reaction, LIMITS.line)
    })
  })

  for (const id of routeIds) if (!chosenRoutes.has(id)) fail('phases', `trasu ${id} nelze vybrat`)
  for (const [id, required] of Object.entries(REQUIRED)) {
    const phase = phases.find((item) => item?.id === id)
    const choices = Array.isArray(phase?.choices) ? phase.choices : []
    for (const [intent, next] of Object.entries(required)) {
      const matching = choices.filter((choice) => choice?.intent === intent)
      if (!matching.length) fail(`phases.${id}`, `chybí volba ${intent}`)
      for (const choice of matching) if (choice.next !== next) fail(`phases.${id}.${choice.id}`, `${intent} musí vést do ${next}, vede do ${choice.next}`)
    }
  }
  // Every phase must be reachable from the first one through the choices.
  // Only a solved activity moves route on to lens; that step comes from the result, not a choice.
  const reached = new Set(phases.length ? [phases[0]?.id] : [])
  for (const id of reached) {
    if (id === 'route') reached.add('lens')
    const phase = phases.find((item) => item?.id === id)
    for (const choice of Array.isArray(phase?.choices) ? phase.choices : []) if (PHASES.includes(choice?.next)) reached.add(choice.next)
  }
  for (const id of PHASES) if (!reached.has(id)) fail(`phases.${id}`, 'fáze je nedosažitelná')

  const help = chapter.help
  if (!isObject(help)) fail('help', 'chybí pomoc')
  else {
    text('help.offer', help.offer, LIMITS.line)
    for (const kind of ['hint', 'together', 'decline']) {
      icon(`help.${kind}.icon`, help[kind]?.icon)
      text(`help.${kind}.label`, help[kind]?.label, LIMITS.label)
    }
    text('help.together.line', help.together?.line, LIMITS.line)
    text('help.together.done', help.together?.done, LIMITS.line)
  }

  const results = isObject(chapter.results) ? chapter.results : {}
  for (const status of RESULTS) {
    icon(`results.${status}.icon`, results[status]?.icon)
    text(`results.${status}.text`, results[status]?.text, LIMITS.line)
  }
  for (const status of Object.keys(results)) if (!RESULTS.includes(status)) fail(`results.${status}`, 'neznámý výsledek')

  return { ok: errors.length === 0, errors }
}
