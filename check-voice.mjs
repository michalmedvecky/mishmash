// Issue #46: manifest nahrávek a přehrávač bez prohlížeče. S --uplne vyžaduje nahrávku každé repliky.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'

globalThis.document = { hidden: false, addEventListener() {} }
const { pipLines } = await import('./games/story/voice-lines.js')
const { createVoice } = await import('./games/story/voice.js')
const at = path => new URL(path, import.meta.url)
const json = path => JSON.parse(readFileSync(at(path), 'utf8'))
const lines = pipLines(json('games/content/lighthouse.json'))
const manifest = json('games/voice/manifest.json')

assert.equal(manifest.version, 1)
const files = []
for (const [locale, clips] of Object.entries(manifest.clips)) {
  for (const [id, clip] of Object.entries(clips)) {
    assert.ok(lines.has(id), `nahrávka neznámé repliky ${id}`)
    assert.equal(clip.text, lines.get(id)[locale], `${id}: nahrávka neodpovídá textu`)
    assert.match(clip.file, new RegExp(`^${locale}/[a-z0-9.-]+\\.mp3$`))
    assert.ok(existsSync(at(`games/voice/${clip.file}`)), `chybí ${clip.file}`)
    assert.ok(statSync(at(`games/voice/${clip.file}`)).size < 150_000, `${clip.file} je příliš velký`)
    files.push(clip.file)
  }
  const folder = at(`games/voice/${locale}/`)
  const stored = existsSync(folder) ? readdirSync(folder).map(name => `${locale}/${name}`) : []
  assert.deepEqual(stored.sort(), files.filter(file => file.startsWith(`${locale}/`)).sort(), 'soubory mimo manifest')
}
const missing = [...lines.keys()].filter(id => !manifest.clips.cs?.[id])
if (process.argv.includes('--uplne')) assert.deepEqual(missing, [], 'chybí nahrávky')
console.log(`✓ manifest: ${files.length} nahrávek, bez nahrávky ${missing.length} z ${lines.size} replik`)

// No key and no speech service may reach the browser.
const shipped = readdirSync(at('games/'), { recursive: true }).filter(name => /\.(js|json|html|css)$/.test(name))
for (const name of [...shipped.map(name => `games/${name}`), 'index.html']) {
  assert.doesNotMatch(readFileSync(at(name), 'utf8'), /elevenlabs|xi-api-key|speechSynthesis|\bsk_[a-z0-9]{8}/i, name)
}
console.log('✓ v klientu není klíč ani volání řečové služby')

// Fake audio: clips end only when the test says so.
const tick = () => new Promise(done => setTimeout(done, 5))
function setup({ clips = ['a', 'b'], blocked = false, broken = [], hang = [], saved = {} } = {}) {
  const store = new Map(Object.entries(saved))
  const log = []
  let watcher, playing = 0
  const output = {
    muted: false, unlocked: true,
    get allowed() { return this.unlocked && !this.muted },
    ready: async () => !blocked,
    decode: async bytes => new TextDecoder().decode(bytes),
    play(name, done) {
      assert.equal(playing, 0, 'dvě repliky najednou')
      playing++
      log.push(name)
      output.end = () => { if (output.end) { output.end = null; playing--; done() } }
      return output.end
    },
    watch(fn) { watcher = fn },
    mute(on) { output.muted = on; watcher() },
  }
  const text = id => ({ cs: `text ${id}` })
  const chapter = new Map(['a', 'b', 'c'].map(id => [id, text(id)]))
  const source = {
    manifest: async () => ({ clips: { cs: Object.fromEntries(clips.map(id => [id, { file: id, text: `text ${id}` }])) } }),
    clip: file => broken.includes(file) ? Promise.reject(new Error(file))
      : hang.includes(file) ? new Promise(() => {}) : Promise.resolve(new TextEncoder().encode(file).buffer),
  }
  const storage = () => ({ getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) })
  const voice = createVoice({ output, source, storage, slow: 20 })
  return { voice, output, log, store, chapter, source, shown: () => ['a', 'b', 'c'].filter(voice.needsText) }
}
async function opened(options) {
  const t = setup(options)
  await t.voice.open(t.chapter)
  return t
}
const scenario = async (name, run) => { await run(); console.log(`✓ ${name}`) }

await scenario('repliky jdou po sobě a text s nahrávkou se neukazuje', async () => {
  const t = await opened()
  const result = t.voice.speak(['a', 'b'])
  assert.deepEqual(t.shown(), ['c'])
  await tick(); t.output.end(); await tick()
  assert.deepEqual(t.log, ['a', 'b'])
  t.output.end()
  assert.equal(await result, true)
  assert.deepEqual([t.shown(), t.voice.speaking], [['c'], false])
  t.voice.replay(); await tick()
  assert.deepEqual(t.log, ['a', 'b', 'a'], 'zopakování, i když se soubor už jednou dekódoval')
})
await scenario('nová scéna přeruší starou repliku, i při rychlém přepínání', async () => {
  const t = await opened()
  t.voice.speak(['a', 'b']); await tick()
  t.voice.speak(['a']); t.voice.speak(['b']); await tick()
  assert.deepEqual(t.log, ['a', 'b'])
  t.voice.stop(); await tick()
  assert.deepEqual([t.voice.speaking, t.shown()], [false, ['a', 'b', 'c']], 'přeskočená replika se ukáže')
})
await scenario('chybějící, zastaralá, vadná i pomalá nahrávka ukáže text a ostatní pokračují', async () => {
  for (const options of [{ clips: ['b'] }, { broken: ['a'] }, { hang: ['a'] }]) {
    const t = await opened(options)
    t.voice.speak(['a', 'b'])
    await new Promise(done => setTimeout(done, 40))
    assert.deepEqual([t.log, t.shown()], [['b'], ['a', 'c']])
  }
  const t = setup()
  t.chapter.set('a', { cs: 'nové znění' })
  await t.voice.open(t.chapter)
  t.voice.speak(['a'])
  assert.deepEqual([t.voice.speaking, t.shown()], [false, ['a', 'b', 'c']])
})
await scenario('zákaz přehrávání, ztlumení, vypnutý hlas a chybějící manifest ukážou text', async () => {
  let t = await opened({ blocked: true })
  assert.equal(await t.voice.speak(['a']), false)
  assert.ok(t.voice.needsText('a'))
  t = await opened()
  t.voice.speak(['a']); await tick()
  t.output.mute(true)
  assert.deepEqual([t.voice.speaking, t.voice.needsText('a'), t.voice.canReplay], [false, true, false])
  t = await opened()
  t.voice.speak(['a']); await tick()
  t.voice.setOn(false); await tick()
  assert.deepEqual([t.voice.speaking, t.voice.needsText('a')], [false, true])
  t = setup()
  t.source.manifest = async () => { throw new Error('offline') }
  await t.voice.open(t.chapter)
  assert.deepEqual([await t.voice.speak(['a']), t.voice.available, t.shown()], [false, false, ['a', 'b', 'c']])
})
await scenario('titulky a hlas se pamatují, poškozený záznam nevadí', async () => {
  const t = await opened()
  assert.deepEqual([t.voice.on, t.voice.captions], [true, false])
  t.voice.speak(['a']); await tick()
  t.voice.setCaptions(true)
  assert.deepEqual([t.voice.speaking, t.voice.needsText('a')], [true, true])
  t.voice.setOn(false)
  const again = setup({ saved: Object.fromEntries(t.store) })
  assert.deepEqual([again.voice.on, again.voice.captions], [false, true])
  assert.equal(setup({ saved: { 'mishmash:voice': '{' } }).voice.on, true)
})
