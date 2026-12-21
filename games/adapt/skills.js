// Mastery model for six independent skills, see docs/LEARNING_MODEL.md.
// Pure functions without DOM, storage or clock. Age never enters: createModel
// refuses any option except rules, and observations carry no profile.
// The model only recommends. It never gates the story or rewards.

export const SKILLS = Object.freeze(['planning', 'combinatorics', 'experiment', 'spatial', 'memory', 'rule-shift'])
export const OUTCOMES = Object.freeze(['success', 'failure', 'abandoned', 'control-error'])
export const HELP = Object.freeze(['none', 'hint', 'together'])
export const MODES = Object.freeze(['story', 'free'])

// Tunable hypotheses (LEARNING_MODEL rule v0.5).
export const RULES = Object.freeze({
  minLevel: 1,
  maxLevel: 5,
  window: 5, // last distinct tasks at the offered level
  promote: 4, // independent successes in the window to offer a step up
  demote: 2, // consecutive independent failures on distinct tasks to offer a step down
  minTasks: 5, // below this many distinct tasks show "few observations"
  remember: 500, // applied runIds kept to refuse double delivery
})

const OBS_KEYS = ['runId', 'skill', 'task', 'level', 'context', 'rules', 'outcome', 'help', 'mode']
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i
const isId = (v) => typeof v === 'string' && ID.test(v)
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

const emptyCounts = () => ({ success: 0, failure: 0, hint: 0, together: 0, free: 0, abandoned: 0, controlError: 0, repeat: 0 })

function skillState(rules) {
  return {
    offered: rules.minLevel, // what we propose now
    demonstrated: 0, // highest level solved alone on a first attempt; never goes down
    window: [], // [{task, ok}] first independent results at the offered level since the last change
    tasks: {}, // key task|level|rules -> {first, fails}
    distinct: 0, // distinct tasks with a first independent result
    counts: emptyCounts(),
    contexts: {}, // context -> {success, failure}
    last: null, // last recommendation with its reason
  }
}

/** Creates an empty model. Only rule overrides are allowed, so no age or name can enter. */
export function createModel(options = {}) {
  if (!isObject(options)) throw new TypeError('options')
  for (const k of Object.keys(options)) if (k !== 'rules') throw new TypeError(`unknown-option:${k}`)
  const rules = Object.freeze({ ...RULES, ...(options.rules ?? {}) })
  for (const [k, v] of Object.entries(rules)) if (!Number.isSafeInteger(v) || v < 0) throw new TypeError(`rule:${k}`)
  if (rules.minLevel < 1 || rules.maxLevel < rules.minLevel || rules.promote > rules.window || rules.demote < 1) throw new TypeError('rules')
  const skills = {}
  for (const s of SKILLS) skills[s] = skillState(rules)
  return { version: 1, rules, applied: [], skills }
}

/** Checks one observation. Returns {ok, value} or {ok:false, errors}. */
export function validateObservation(o) {
  if (!isObject(o)) return { ok: false, errors: ['not-object'] }
  const errors = []
  for (const k of Object.keys(o)) if (!OBS_KEYS.includes(k)) errors.push(`unknown-key:${k}`)
  if (!isId(o.runId)) errors.push('runId')
  // One main skill per variant: a combined task does not raise every skill.
  if (!SKILLS.includes(o.skill)) errors.push('skill')
  if (!isId(o.task)) errors.push('task')
  if (!isId(o.context)) errors.push('context')
  if (!Number.isSafeInteger(o.level) || o.level < 1) errors.push('level')
  if (!Number.isSafeInteger(o.rules) || o.rules < 1) errors.push('rules')
  if (!OUTCOMES.includes(o.outcome)) errors.push('outcome')
  if (!HELP.includes(o.help)) errors.push('help')
  if (!MODES.includes(o.mode)) errors.push('mode')
  return errors.length ? { ok: false, errors } : { ok: true, value: o }
}

/**
 * Maps a story activity result (contract v1) to an observation.
 * Only solved on the first attempt without help is an independent success.
 * Solved after a failed attempt counts its first attempt, a failure.
 * Any help makes it assisted, recorded apart. unavailable yields null.
 */
export function fromActivity(request, result, { skill, task, context = request.game, level, rules = 1 }) {
  if (result.status === 'unavailable') return null
  let outcome
  if (result.status === 'cancelled' || result.attempts === 0) outcome = 'abandoned'
  else if (result.status === 'solved') outcome = result.attempts === 1 ? 'success' : 'failure'
  else outcome = 'failure'
  return { runId: result.runId, skill, task, level, context, rules, outcome, help: result.help, mode: request.mode }
}

const rec = (skill, action, from, to, code, evidence = [], extra = {}) => ({ skill, action, from, to, reason: { code, evidence, ...extra } })

/**
 * Applies one observation. Returns {model, recommendation}.
 * A duplicate runId or an invalid observation returns the same model object.
 */
export function observe(model, observation) {
  const checked = validateObservation(observation)
  if (!checked.ok) return { model, recommendation: null, errors: checked.errors }
  const o = checked.value
  if (model.applied.includes(o.runId)) return { model, recommendation: null, errors: ['duplicate'] }

  const { rules } = model
  const prev = model.skills[o.skill]
  const s = {
    ...prev,
    window: [...prev.window],
    tasks: { ...prev.tasks },
    counts: { ...prev.counts },
    contexts: { ...prev.contexts },
  }
  const applied = [...model.applied, o.runId].slice(-rules.remember)
  const key = `${o.task}|${o.level}|${o.rules}`
  const seen = s.tasks[key]
  let r = null

  if (o.mode === 'free') {
    s.counts.free++
  } else if (o.outcome === 'control-error') {
    s.counts.controlError++
  } else if (o.outcome === 'abandoned') {
    s.counts.abandoned++
  } else if (o.help !== 'none') {
    // Help is neither a failure nor evidence of independent mastery.
    s.counts[o.help]++
    if (!seen) s.tasks[key] = { first: o.help, fails: 0 }
    r = rec(o.skill, 'stay', s.offered, s.offered, `assisted-${o.help}`, [o.task])
  } else if (seen) {
    // Only the first result of a task counts; repeats are tracked apart.
    s.counts.repeat++
    const fails = seen.fails + (o.outcome === 'failure' ? 1 : 0)
    s.tasks[key] = { ...seen, fails }
    r = o.outcome === 'failure' && fails >= 2
      ? rec(o.skill, 'help', s.offered, s.offered, 'repeat-failure', [o.task])
      : rec(o.skill, 'stay', s.offered, s.offered, 'repeat', [o.task])
  } else {
    const ok = o.outcome === 'success'
    s.tasks[key] = { first: o.outcome, fails: ok ? 0 : 1 }
    s.distinct++
    s.counts[o.outcome]++
    const c = s.contexts[o.context] ?? { success: 0, failure: 0 }
    s.contexts[o.context] = { ...c, [o.outcome]: c[o.outcome] + 1 }
    if (ok) s.demonstrated = Math.max(s.demonstrated, o.level)
    r = decide(s, o, ok, rules)
  }

  const recommendation = r && { ...r, ...evidenceScope(s, rules) }
  if (recommendation) s.last = recommendation
  return { model: { ...model, applied, skills: { ...model.skills, [o.skill]: s } }, recommendation }
}

function decide(s, o, ok, rules) {
  const from = s.offered
  if (o.level !== from) {
    // Chosen harder variant solved alone: offer that level and start a new window.
    if (ok && o.level > from) {
      s.offered = Math.min(o.level, rules.maxLevel)
      s.window = []
      return rec(o.skill, 'up', from, s.offered, 'solved-harder', [o.task])
    }
    return rec(o.skill, 'stay', from, from, 'other-level', [o.task])
  }
  s.window.push({ task: o.task, ok })
  if (s.window.length > rules.window) s.window.shift()
  const tail = s.window.slice(-rules.demote)
  // Step down has priority over step up.
  if (tail.length === rules.demote && tail.every((w) => !w.ok)) {
    const evidence = tail.map((w) => w.task)
    s.window = []
    if (from <= rules.minLevel) return rec(o.skill, 'together', from, from, 'bottom-failures', evidence)
    s.offered = from - 1
    return rec(o.skill, 'down', from, s.offered, 'consecutive-failures', evidence)
  }
  const wins = s.window.filter((w) => w.ok)
  if (wins.length >= rules.promote) {
    const evidence = s.window.map((w) => w.task)
    const extra = { successes: wins.length, tasks: s.window.length }
    s.window = []
    if (from >= rules.maxLevel) return rec(o.skill, 'other-context', from, from, 'top-mastered', evidence, extra)
    s.offered = from + 1
    return rec(o.skill, 'up', from, s.offered, 'window-mastered', evidence, extra)
  }
  return rec(o.skill, 'stay', from, from, ok ? 'collecting' : 'single-failure', [o.task])
}

function evidenceScope(s, rules) {
  const contexts = Object.keys(s.contexts)
  return {
    lowEvidence: s.distinct < rules.minTasks,
    // With one game the conclusion holds for that game only.
    scope: contexts.length === 1 ? `context:${contexts[0]}` : contexts.length ? 'skill' : 'none',
    canTryHarder: s.offered < rules.maxLevel,
  }
}

/** Applies observations in order. */
export function replay(history, options) {
  let model = createModel(options)
  const recommendations = []
  for (const o of history) {
    const r = observe(model, o)
    model = r.model
    if (r.recommendation) recommendations.push(r.recommendation)
  }
  return { model, recommendations }
}

/** Summary for the parent portal: per skill, contexts apart, no overall score. */
export function summary(model) {
  const out = {}
  for (const k of SKILLS) {
    const s = model.skills[k]
    out[k] = {
      offered: s.offered,
      demonstrated: s.demonstrated,
      distinct: s.distinct,
      lowEvidence: s.distinct < model.rules.minTasks,
      counts: { ...s.counts },
      contexts: structuredClone(s.contexts),
      reason: s.last?.reason ?? null,
    }
  }
  return out
}

const TEXT = {
  'window-mastered': (r) => `Nabídnout stupeň ${r.to}: na stupni ${r.from} hráč sám a napoprvé zvládl ${r.reason.successes} z ${r.reason.tasks} posledních různých zadání (${r.reason.evidence.join(', ')}).`,
  'solved-harder': (r) => `Nabídnout stupeň ${r.to}: hráč sám zvolil těžší zadání a napoprvé ho zvládl.`,
  'top-mastered': () => 'Nejvyšší stupeň je zvládnutý. Nabídnout jiný kontext.',
  'consecutive-failures': (r) => `Nabídnout lehčí stupeň ${r.to}: dva samostatné nezdary po sobě na různých zadáních (${r.reason.evidence.join(', ')}). Doložené maximum zůstává.`,
  'bottom-failures': () => 'Na nejlehčím stupni dva nezdary po sobě. Nabídnout společné řešení nebo jiný kontext.',
  'repeat-failure': (r) => `Opakovaná chyba v zadání ${r.reason.evidence[0]}. Hned nabídnout pomoc nebo jednodušší krok.`,
  'assisted-hint': () => 'Vyřešeno s radou. Eviduje se zvlášť, obtížnost se nemění.',
  'assisted-together': () => 'Vyřešeno společně. Eviduje se zvlášť, obtížnost se nemění.',
  repeat: () => 'Opakování známého zadání. Eviduje se zvlášť.',
  'other-level': () => 'Výsledek na jiném než nabízeném stupni. Okno se nemění.',
  collecting: () => 'Sbírají se další pozorování.',
  'single-failure': () => 'Jeden nezdar. Obtížnost se zatím nemění.',
}

/** Czech explanation of a recommendation, with the evidence caveats. */
export function explain(r) {
  const parts = [TEXT[r.reason.code](r)]
  if (r.lowEvidence) parts.push('Málo pozorování.')
  if (r.scope?.startsWith('context:')) parts.push(`Platí jen pro hru ${r.scope.slice(8)}.`)
  return parts.join(' ')
}

const MIN_WEIGHT = 0.1

/**
 * Picks the next skill to offer. Parent priorities change only how often
 * a skill is offered, never the evaluation or access to the story.
 */
export function pickSkill(priorities = {}, seed = 0) {
  // A floor keeps every skill on offer, even with priority 0.
  const w = SKILLS.map((k) => Math.max(MIN_WEIGHT, Number.isFinite(priorities[k]) ? priorities[k] : 1))
  let x = mulberry(seed) * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < SKILLS.length; i++) {
    x -= w[i]
    if (x < 0) return SKILLS[i]
  }
  return SKILLS[SKILLS.length - 1]
}

/** Small deterministic PRNG in [0, 1), for picking and simulation. */
export function mulberry(seed) {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
