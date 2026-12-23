// Picks the difficulty of a mission activity from local measurements (issue #17). Pure functions.
// The result is only a suggestion: any step stays open to the player and the story never depends on it.
import { createModel, observe, fromActivity } from './skills.js'
import { START, STEPS, levelAt, skillOf, stepOf, steps } from './catalog.js'

/** Pilot attempts of one series as observations, each with its position in the event log. */
function pilotObservations(events, batch) {
  const attempts = new Map()
  const out = []
  events.forEach((e, position) => {
    if (e?.type !== 'attempt' || e.batch !== batch || e.edition !== 2) return
    const skill = skillOf(e.game)
    if (!skill) return
    const task = `${e.game}-${e.level}`
    const count = (attempts.get(task) ?? 0) + 1
    attempts.set(task, count)
    out.push({ position, observation: {
      runId: `pilot-${batch}-${task}`, skill, task, level: stepOf(e.game, e.level), context: e.game,
      rules: 1, outcome: e.success ? 'success' : 'failure', attempts: count,
      help: e.hinted ? 'hint' : 'none', mode: 'pilot', final: !!e.success,
    } })
  })
  return out
}

/** Observation of an accepted mission result, or null (unmeasured game, unavailable activity). */
export function missionObservation(request, result) {
  const skill = skillOf(request.game)
  const level = request.difficulty?.level
  if (!skill || !Number.isSafeInteger(level)) return null
  return fromActivity(request, result, {
    skill, task: `${request.game}-${level}`, level: stepOf(request.game, level),
  })
}

/**
 * Suggested step for a mission game. events: pilot event log, mission: stored mission records
 * [{batch, after, observation}], after = length of the pilot log when the result arrived.
 * Returns {step, max, level, measured}.
 */
export function recommend({ game, batch, events = [], mission = [] }) {
  const skill = skillOf(game)
  if (!skill) return null
  const all = [
    ...pilotObservations(events, batch),
    ...mission.filter((m) => m?.batch === batch).map((m) => ({ position: m.after - 0.5, observation: m.observation })),
  ].sort((a, b) => a.position - b.position) // stable: mission records keep their own order
  let model = createModel({ rules: { startLevel: START, maxLevel: STEPS } })
  for (const { observation } of all) if (observation) model = observe(model, observation).model
  const max = steps(game)
  const step = Math.min(max, model.skills[skill].offered)
  return { step, max, level: levelAt(game, step), measured: model.skills[skill].distinct > 0 }
}
