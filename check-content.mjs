import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { PHASES, validateChapter } from './games/story/content.js'

const dir = new URL('./games/content/', import.meta.url)
const files = await readdir(dir)
assert.deepEqual(files.filter((file) => !file.endsWith('.json')), [], 'games/content/ obsahuje jen data, žádný kód')

const source = JSON.parse(await readFile(new URL('lighthouse.json', dir), 'utf8'))
const copy = () => structuredClone(source)
const rejects = (name, change, pattern) => {
  const chapter = copy()
  change(chapter)
  const { ok, errors } = validateChapter(chapter)
  assert.equal(ok, false, `${name}: validátor měl obsah odmítnout`)
  assert.ok(errors.some((error) => pattern.test(error)), `${name}: chybí očekávaná chyba ${pattern}, dostal ${errors.join(' | ')}`)
  console.log(`✓ odmítne: ${name}`)
}

assert.ok(files.includes('expedition.json'), 'chybí katalog první expedice')
for (const file of files) {
  if (file === 'expedition.json') {
    // Expedition legs and cargo have their own schema, separate from the lighthouse phases.
    await import('./check-expedition.mjs')
    continue
  }
  if (file === 'tik.json') {
    // Tik's workshop has its own schema, tied to the expedition cargo.
    await import('./check-tik.mjs')
    continue
  }
  const { ok, errors } = validateChapter(JSON.parse(await readFile(new URL(file, dir), 'utf8')))
  assert.ok(ok, `${file}: ${errors.join('\n')}`)
  console.log(`✓ ${file} je platná kapitola`)
}

// Issue #2: five phases, two routes, help, postponing and returning.
assert.deepEqual(source.phases.map((phase) => phase.id), PHASES)
assert.deepEqual(source.routes.map((route) => route.activity).sort(), ['flight', 'raft'])
const intents = source.phases.flatMap((phase) => phase.choices.map((choice) => choice.intent))
for (const intent of ['postpone', 'choose-route', 'switch-route', 'ask-help', 'place-lens', 'leave']) assert.ok(intents.includes(intent), intent)
assert.ok(source.phases.every((phase) => phase.return), 'každá fáze má text pro návrat')
assert.ok(source.phases.find((phase) => phase.id === 'route').interrupted, 'přerušená aktivita nabídne nový pokus')
assert.ok(source.help.hint && source.help.together && source.help.decline, 'pomoc nabízí radu, společné dokončení i odmítnutí')
console.log('✓ pět fází, dvě trasy, pomoc, odklad a návrat')

// The goal is understandable without sound: every phase and route has an icon and a short written goal.
assert.ok(!/"(audio|sound|voice)\w*"\s*:/i.test(JSON.stringify(source)), 'obsah nespoléhá na zvukové stopy')
for (const item of [...source.phases, ...source.routes]) {
  assert.ok(item.icon && item.goal.cs && item.goal.en, `${item.id} má ikonu a psaný cíl`)
}
console.log('✓ cíl každé fáze je čitelný bez zvuku')

rejects('neznámá aktivita', (c) => { c.routes[1].activity = 'marble' }, /neznámá aktivita marble/)
rejects('neznámá varianta', (c) => { c.routes[0].variant = 'lens-9' }, /nezná variantu lens-9/)
rejects('aktivita z prototypu objektu', (c) => { c.routes[0].activity = 'toString' }, /neznámá aktivita toString/)
rejects('chybějící překlad', (c) => { delete c.phases[2].goal.en }, /phases\[2\]\.goal: chybí překlad en/)
rejects('prázdný překlad', (c) => { c.routes[1].hint.cs = '  ' }, /routes\[1\]\.hint: chybí překlad cs/)
rejects('chybějící překlad volby', (c) => { delete c.phases[1].choices[0].label.cs }, /choices\[0\]\.label: chybí překlad cs/)
rejects('nový jazyk bez překladů', (c) => { c.locales.push('de') }, /chybí překlad de/)
rejects('text v jazyce mimo seznam', (c) => { c.title.de = 'Drei Blitze' }, /neznámý jazyk de/)
rejects('chybějící fáze', (c) => { c.phases.splice(3, 1) }, /fáze musí být/)
rejects('jen jedna trasa', (c) => { c.routes.pop() }, /dvě trasy/)
rejects('odkaz na neznámou fázi', (c) => { c.phases[0].choices[0].next = 'dream' }, /neznámou fázi dream/)
rejects('neznámá trasa ve volbě', (c) => { c.phases[1].choices[1].route = 'tunnel' }, /neznámá trasa tunnel/)
rejects('neznámá postava', (c) => { c.phases[0].lines[0].speaker = 'lumi' }, /neznámá postava lumi/)
rejects('fáze bez odchodu', (c) => { c.phases[3].choices = c.phases[3].choices.filter((x) => x.intent !== 'leave') }, /odejít nebo odložit/)
rejects('chybí odklad signálu', (c) => { c.phases[0].choices[1].intent = 'leave' }, /chybí volba postpone/)
rejects('kapitola bez přijetí signálu', (c) => { c.phases[0].choices.shift() }, /phases\.sleeping: chybí volba accept/)
rejects('přijetí signálu přeskočí do domova', (c) => { c.phases[0].choices[0].next = 'home' }, /accept musí vést do signal, vede do home/)
rejects('volba trasy nevede do dílny', (c) => { c.phases[1].choices[1].next = 'signal' }, /choose-route musí vést do route/)
rejects('chybí změna trasy', (c) => { c.phases[2].choices.splice(1, 1) }, /phases\.route: chybí volba switch-route/)
rejects('chybí pomoc v dílně', (c) => { c.phases[2].choices.splice(2, 1) }, /phases\.route: chybí volba ask-help/)
rejects('čočku nelze zasadit', (c) => { c.phases[3].choices.shift() }, /phases\.lens: chybí volba place-lens/)
rejects('zasazení čočky nevede domů', (c) => { c.phases[3].choices[0].next = 'lens' }, /place-lens musí vést do home/)
rejects('nedosažitelná fáze', (c) => { for (const p of c.phases) for (const x of p.choices) if (x.next === 'home') x.next = p.id }, /phases\.home: fáze je nedosažitelná/)
rejects('chybí společné dokončení', (c) => { delete c.help.together }, /help\.together/)
rejects('cíl bez ikony', (c) => { delete c.phases[1].icon }, /phases\[1\]\.icon/)
rejects('fáze bez psaného cíle', (c) => { delete c.phases[4].goal }, /phases\[4\]\.goal: chybí text/)
rejects('příliš dlouhý cíl', (c) => { c.phases[0].goal.cs = 'Mimo '.repeat(20) }, /nejvýš 70/)
rejects('jazyk testů', (c) => { c.phases[2].lines[0].text.cs = 'Splň další úroveň.' }, /jazyk testů/)
rejects('chybějící výsledek aktivity', (c) => { delete c.results.unavailable }, /results\.unavailable/)
rejects('nepodporovaná verze', (c) => { c.version = 2 }, /nepodporovaná verze 2/)
