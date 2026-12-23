// Six skills mapped to verified pilot tasks (issue #17). Pure data, no DOM, network or storage.
// Three steps: easier, the original mission task, harder. Each entry is the first pilot level (1-based)
// of a step; the mission plays that level, pilot attempts up to the next entry count towards the step.
// The middle step holds at least RULES.promote different tasks in every game, so the model can move up
// from it without a voluntary jump. check-adapt.mjs and check-adapt.cjs verify the mapping.

const BANDS = Object.freeze([1, 4, 9]) // middle step: levels 4-8

// skill -> game -> first pilot level of each step, easiest first.
export const CATALOG = Object.freeze({
  planning: { post: BANDS },
  combinatorics: { island: BANDS },
  experiment: { flight: Object.freeze([1, 2, 6]), marble: BANDS },
  // These raft tasks have a solution with the stone on the left, so Pip's recorded tip stays true.
  spatial: { raft: Object.freeze([1, 2, 6]), bridge: BANDS },
  memory: { echo: BANDS },
  'rule-shift': { wind: BANDS },
})

export const STEPS = 3
// The original lens-1 task of both mission games: what a player without measurements gets.
export const START = 2

/** One main skill per game, or null when the game is not measured (colors). */
export const skillOf = (game) => Object.keys(CATALOG).find((skill) => Object.hasOwn(CATALOG[skill], game)) ?? null

const ladder = (game) => CATALOG[skillOf(game)]?.[game] ?? null

export const steps = (game) => ladder(game)?.length ?? 0

/** Pilot level of a step, clamped to what the game offers. */
export function levelAt(game, step) {
  const levels = ladder(game)
  return levels ? levels[Math.min(levels.length, Math.max(1, step)) - 1] : null
}

/** Highest step whose pilot level is not above the given one. */
export function stepOf(game, pilotLevel) {
  return Math.max(1, ladder(game)?.filter((level) => level <= pilotLevel).length ?? 1)
}
