import assert from 'node:assert/strict'
import {
  SKILLS, createModel, observe, replay, summary, explain, fromActivity, pickSkill, mulberry, validateObservation,
} from './games/adapt/skills.js'

// Synthetic players only. Each observation has one main skill.
let n = 0
const obs = (skill, task, outcome = 'success', over = {}) => ({
  runId: `r${++n}`, skill, task, level: 1, context: 'raft', rules: 1, outcome, attempts: 1, help: 'none', mode: 'story', final: true, ...over,
})
const last = (recs) => recs[recs.length - 1]
const report = []

// Player simulator: ability per skill in 0..1, success if ability beats level noise.
function simulate(ability, { tasks = 40, seed = 1, contexts = ['raft', 'flight'], priorities } = {}) {
  let model = createModel()
  const history = []
  for (let i = 0; i < tasks; i++) {
    const skill = pickSkill(priorities, seed * 1000 + i)
    const s = model.skills[skill]
    const level = s.offered
    const p = Math.max(0, Math.min(1, ability[skill] - (level - 1) * 0.2))
    const o = obs(skill, `${skill}-${level}-${i}`, mulberry(seed * 7919 + i) < p ? 'success' : 'failure',
      { level, context: contexts[i % contexts.length] })
    history.push(o)
    model = observe(model, o).model
  }
  return { model, history }
}

// 1. Different ages, same history: identical model and recommendations. Age cannot enter.
{
  const { history } = simulate({ planning: 0.95, memory: 0.4, spatial: 0.7, combinatorics: 0.6, experiment: 0.8, 'rule-shift': 0.5 }, { tasks: 80 })
  const children = [{ age: 5 }, { age: 8 }, { age: 11 }]
  const runs = children.map(() => replay(history))
  for (const r of runs.slice(1)) assert.deepEqual(r, runs[0])
  assert.throws(() => createModel({ age: 5 }), /unknown-option:age/)
  assert.ok(!validateObservation({ ...history[0], age: 7 }).ok)
  report.push(`věk 5/8/11 se stejnou historií (${history.length} pozorování): shodné výstupy`)
}

// 2. Strongly uneven profile: skills move independently.
{
  const ability = { planning: 1.8, memory: 0.15, spatial: 0.75, combinatorics: 0.75, experiment: 0.75, 'rule-shift': 0.75 }
  const { model } = simulate(ability, { tasks: 180, seed: 3 })
  const s = summary(model)
  assert.equal(s.planning.offered, 5, `planning ${s.planning.offered}`)
  assert.equal(s.memory.offered, 1)
  assert.equal(s.memory.demonstrated <= 1, true)
  assert.equal(s.planning.demonstrated, 5)
  report.push(`nerovnoměrný profil: plánování nabídka ${s.planning.offered}, paměť ${s.memory.offered}`)
  // A combined task only feeds its main skill.
  const one = observe(createModel(), obs('planning', 'combo'))
  for (const k of SKILLS) if (k !== 'planning') assert.deepEqual(one.model.skills[k], createModel().skills[k])
}

// 3. Fast mastery and the reason going up.
{
  const { recommendations, model } = replay(['a', 'b', 'c', 'd'].map((t) => obs('memory', t)))
  const up = last(recommendations)
  assert.equal(up.action, 'up'); assert.equal(up.from, 1); assert.equal(up.to, 2)
  assert.equal(up.reason.code, 'window-mastered'); assert.deepEqual(up.reason.evidence, ['a', 'b', 'c', 'd'])
  assert.equal(up.lowEvidence, true) // only four distinct tasks
  assert.equal(up.scope, 'context:raft')
  assert.match(explain(up), /stupeň 2.*Málo pozorování.*jen pro hru raft/)
  assert.equal(model.skills.memory.demonstrated, 1)
  report.push(`důvod nahoru: ${explain(up)}`)
}

// 4. Overshoot: after the step up two failures on different tasks step down; demonstrated stays.
{
  const h = [...['a', 'b', 'c', 'd'].map((t) => obs('spatial', t)),
    obs('spatial', 'e', 'success', { level: 2 }), obs('spatial', 'f', 'failure', { level: 2 }), obs('spatial', 'g', 'failure', { level: 2 })]
  const { recommendations, model } = replay(h)
  const down = last(recommendations)
  assert.equal(down.action, 'down'); assert.equal(down.from, 2); assert.equal(down.to, 1)
  assert.equal(down.reason.code, 'consecutive-failures'); assert.deepEqual(down.reason.evidence, ['f', 'g'])
  assert.equal(model.skills.spatial.demonstrated, 2)
  assert.deepEqual(model.skills.spatial.window, []) // new window after the change
  assert.match(explain(down), /lehčí stupeň 1.*\(f, g\).*maximum zůstává/)
  report.push(`důvod dolů: ${explain(down)}`)
  // At the bottom two failures offer solving together instead of a lower step.
  const bottom = replay(['a', 'b', 'c'].map((t) => obs('memory', t)).concat([obs('memory', 'd', 'failure'), obs('memory', 'e', 'failure')]))
  assert.equal(last(bottom.recommendations).action, 'together')
  assert.equal(bottom.model.skills.memory.offered, 1)
}

// 5. Double delivery: the same runId changes nothing.
{
  const o = obs('experiment', 'a')
  const first = observe(createModel(), o)
  const again = observe(first.model, o)
  assert.equal(again.model, first.model); assert.deepEqual(again.errors, ['duplicate'])
  // Delivered four times does not promote.
  let m = createModel()
  for (let i = 0; i < 4; i++) m = observe(m, o).model
  assert.equal(m.skills.experiment.offered, 1); assert.equal(m.skills.experiment.counts.success, 1)
  report.push('dvojí doručení: stejný runId nic nezmění')
}

// 6. First attempt only: repeats are apart, repeated failure offers help at once.
{
  const { model, recommendations } = replay([obs('combinatorics', 'a'), obs('combinatorics', 'a'), obs('combinatorics', 'a'), obs('combinatorics', 'a')])
  assert.equal(model.skills.combinatorics.distinct, 1); assert.equal(model.skills.combinatorics.counts.repeat, 3)
  assert.equal(model.skills.combinatorics.offered, 1)
  const fail = replay([obs('combinatorics', 'x', 'failure'), obs('combinatorics', 'x', 'failure')])
  const help = last(fail.recommendations)
  assert.equal(help.action, 'help'); assert.equal(help.reason.code, 'repeat-failure')
  assert.equal(fail.model.skills.combinatorics.offered, 1)
  assert.equal(recommendations[1].reason.code, 'repeat')
  // A new rules version makes the same task new.
  const v2 = replay([obs('combinatorics', 'a'), obs('combinatorics', 'a', 'success', { rules: 2 })])
  assert.equal(v2.model.skills.combinatorics.distinct, 2)
}

// 7. Help, together, free play, abandonment and control errors are not failures.
{
  const h = [obs('rule-shift', 'a', 'failure', { help: 'hint' }), obs('rule-shift', 'b', 'failure', { help: 'together' }),
    obs('rule-shift', 'c', 'failure', { mode: 'free' }), obs('rule-shift', 'd', 'abandoned'), obs('rule-shift', 'e', 'control-error'),
    obs('rule-shift', 'f', 'success', { help: 'hint' })]
  const { model, recommendations } = replay(h)
  const s = model.skills['rule-shift']
  assert.deepEqual(s.window, []); assert.equal(s.offered, 1); assert.equal(s.distinct, 0); assert.equal(s.demonstrated, 0)
  assert.deepEqual(s.counts, { success: 0, failure: 0, hint: 2, together: 1, free: 1, abandoned: 1, controlError: 1, repeat: 0 })
  assert.ok(recommendations.every((r) => r.action === 'stay'))
  // A task first solved with help does not count alone later.
  const later = replay([obs('rule-shift', 'a', 'success', { help: 'hint' }), obs('rule-shift', 'a')])
  assert.equal(later.model.skills['rule-shift'].distinct, 0)
}

// 8. Other context is kept apart and widens the scope.
{
  const { model, recommendations } = replay([obs('planning', 'a', 'success', { context: 'post' }), obs('planning', 'b', 'success', { context: 'raft' })])
  assert.equal(recommendations[0].scope, 'context:post'); assert.equal(recommendations[1].scope, 'skill')
  assert.deepEqual(model.skills.planning.contexts, { post: { success: 1, failure: 0 }, raft: { success: 1, failure: 0 } })
  // Top level mastered offers another context.
  const top = replay(['a', 'b', 'c', 'd', 'e'].map((t) => obs('planning', t, 'success', { level: 2 })), { rules: { maxLevel: 2 } })
  assert.equal(top.model.skills.planning.offered, 2) // solved-harder moved it up first
  assert.equal(last(top.recommendations).action, 'other-context')
}

// 9. Random attempts: a guessing player is not pushed up.
{
  const guess = Object.fromEntries(SKILLS.map((k) => [k, 0.33]))
  for (const seed of [1, 2, 3, 4, 5]) {
    const { model } = simulate(guess, { tasks: 120, seed })
    for (const k of SKILLS) assert.ok(model.skills[k].offered <= 2, `${seed} ${k} ${model.skills[k].offered}`)
  }
  report.push('náhodné pokusy (p=0,33, 5×120 úloh): nabídka nikde nad stupněm 2')
}

// 10. Parent priorities change only how often a skill is offered.
{
  const pri = { memory: 5 }
  const count = (p) => { const c = {}; for (let i = 0; i < 600; i++) { const k = pickSkill(p, i); c[k] = (c[k] ?? 0) + 1 } return c }
  const base = count(); const prio = count(pri)
  assert.ok(prio.memory > 2 * base.memory)
  for (const k of SKILLS) assert.ok(prio[k] > 0, k) // nothing is blocked
  assert.ok(count({ memory: 0 }).memory > 0) // priority 0 still offers
  const { history } = simulate(Object.fromEntries(SKILLS.map((k) => [k, 0.7])), { tasks: 60, priorities: pri })
  assert.deepEqual(replay(history), replay(history)) // evaluation is not told the priority
  assert.equal(pickSkill({}, 9), pickSkill({}, 9))
  report.push(`priorita paměti 5: nabídka paměti ${base.memory} → ${prio.memory} z 600`)
}

// 11. Mapping from the story activity contract v1.
const req = { version: 1, runId: 'r17', questId: 'beacon', stepId: 'route', game: 'flight', variant: 'lens-1', mode: 'story', difficulty: {}, seed: 1 }
const res = (over) => ({ version: 1, runId: 'r17', game: 'flight', status: 'solved', attempts: 1, help: 'none', ...over })
const map = (over, runId = 'r17') => fromActivity({ ...req, runId }, res({ runId, ...over }), { skill: 'experiment', task: 'lens-1', level: 1 })
{
  assert.deepEqual([map({}).outcome, map({}).final], ['success', true])
  assert.deepEqual([map({ status: 'retry' }).outcome, map({ status: 'retry' }).final], ['failure', false])
  assert.equal(map({ status: 'cancelled' }).outcome, 'abandoned')
  assert.equal(map({ attempts: 3 }).attempts, 3)
  assert.equal(map({ help: 'together' }).help, 'together')
  assert.equal(map({ status: 'unavailable' }), null)
  assert.ok(validateObservation(map({})).ok)
}

// 13. Attempts of one run versus its final result (adapters send retry per attempt).
const feed = (msgs, model = createModel()) => {
  const out = []
  for (const m of msgs) { const r = observe(model, m); model = r.model; out.push(r) }
  return { model, out }
}
{
  // retry -> retry -> solved: one independent failure, help offered at the second failure.
  const { model, out } = feed([map({ status: 'retry', attempts: 1 }, 'a1'), map({ status: 'retry', attempts: 2 }, 'a1'), map({ attempts: 3 }, 'a1')])
  const s = model.skills.experiment
  assert.equal(s.distinct, 1); assert.equal(s.counts.failure, 1); assert.equal(s.counts.success, 0); assert.equal(s.demonstrated, 0)
  assert.deepEqual(s.window, [{ task: 'lens-1', ok: false }])
  assert.deepEqual(out.map((r) => r.recommendation.reason.code), ['single-failure', 'repeat-failure', 'solved-after-retry'])
  assert.equal(out[1].recommendation.action, 'help')
  assert.match(explain(out[2].recommendation), /samostatně na 3\. pokus\. Hodnotí se první pokus/)
  // The final result delivered twice changes nothing; neither does a re-sent attempt.
  const again = observe(model, map({ attempts: 3 }, 'a1'))
  assert.equal(again.model, model); assert.deepEqual(again.errors, ['duplicate'])
  const resent = feed([map({ status: 'retry', attempts: 1 }, 'a2')])
  assert.deepEqual(observe(resent.model, map({ status: 'retry', attempts: 1 }, 'a2')).errors, ['duplicate'])
  assert.deepEqual(observe(resent.model, map({ status: 'retry', attempts: 0 }, 'a2')).errors, ['attempts-regress'])
  report.push(`retry → retry → solved: ${out.map((r) => r.recommendation.reason.code).join(' → ')}`)
}
{
  // retry with a hint -> solved together: a failure with help, then a real joint finish.
  const { model, out } = feed([map({ status: 'retry', attempts: 1, help: 'hint' }, 'b1'), map({ attempts: 2, help: 'together' }, 'b1')])
  const s = model.skills.experiment
  assert.equal(out[0].recommendation.reason.code, 'retry-hint')
  assert.doesNotMatch(explain(out[0].recommendation), /Vyřešeno/)
  assert.ok(out[1].model !== out[0].model && !out[1].errors)
  assert.equal(out[1].recommendation.reason.code, 'solved-together')
  assert.match(explain(out[1].recommendation), /Vyřešeno společně/)
  assert.deepEqual([s.counts.hint, s.counts.together, s.counts.failure, s.counts.success, s.distinct], [1, 1, 0, 0, 0])
  assert.deepEqual(s.window, [])
  assert.deepEqual(observe(model, map({ attempts: 2, help: 'together' }, 'b1')).errors, ['duplicate'])
  report.push(`retry s radou → společně: ${out.map((r) => r.recommendation.reason.code).join(' → ')}`)
}
{
  // Many retries in one run: help offered, but the skill moves at most once.
  const msgs = [1, 2, 3, 4, 5].map((a) => map({ status: 'retry', attempts: a }, 'c1'))
  const { model, out } = feed(msgs)
  assert.equal(model.skills.experiment.counts.failure, 1); assert.equal(model.skills.experiment.offered, 1)
  assert.ok(out.slice(1).every((r) => r.recommendation.action === 'help'))
  // Four runs each solved on the first attempt promote once, retries of other runs do not count.
  const four = feed(['t1', 't2', 't3', 't4'].map((t, i) => fromActivity({ ...req, runId: `d${i}` }, res({ runId: `d${i}` }), { skill: 'experiment', task: t, level: 1 })))
  assert.equal(four.model.skills.experiment.offered, 2)
  // A different skill or task under the same runId is refused.
  const one = feed([map({ status: 'retry', attempts: 1 }, 'e1')])
  assert.deepEqual(observe(one.model, { ...map({ attempts: 2 }, 'e1'), task: 'other' }).errors, ['run-mismatch'])
}

// 12. Invalid input never changes the model.
{
  const m = createModel()
  for (const bad of [null, {}, obs('memory', 'a', 'won'), obs('memory', 'a', 'success', { final: false }), obs('memory', 'a', 'success', { attempts: 0 }), obs('memory', 'a', 'success', { final: 'yes' }), obs('iq', 'a'), obs('memory', 'a', 'success', { level: 0 }), obs('memory', 'a', 'success', { name: 'X' })]) {
    assert.equal(observe(m, bad).model, m)
  }
  assert.throws(() => createModel({ rules: { promote: 9 } }), /rules/)
}

for (const line of report) console.log(`- ${line}`)
console.log('check-skills: OK')
