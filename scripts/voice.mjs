// Prepares Pip's recordings (issue #46). It never calls ElevenLabs and needs no key: the clips are generated
// in ElevenLabs beforehand and this script only says which are missing and stores the finished ones.
//   node scripts/voice.mjs plan            lines without a current recording, as JSON
//   node scripts/voice.mjs import FOLDER   FOLDER/<line ID>.mp3 -> games/voice/cs/ and the manifest (needs ffmpeg)
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pipLines } from '../games/story/voice-lines.js'

const LOCALE = 'cs'
const root = fileURLToPath(new URL('..', import.meta.url))
const read = path => JSON.parse(readFileSync(join(root, path), 'utf8'))
const digest = data => createHash('sha256').update(data).digest('hex')
const voice = read('scripts/voice-pip.json')
const manifest = read('games/voice/manifest.json')
const clips = manifest.clips[LOCALE] ??= {}
const lines = pipLines(read('games/content/lighthouse.json'))

// Everything that changes how the line sounds. A different recipe means a new recording.
const spoken = id => voice.spelling[id] ?? lines.get(id)[LOCALE]
const recipe = id => digest(JSON.stringify([spoken(id), voice.voiceId, voice.model, voice.settings])).slice(0, 16)
const current = id => clips[id]?.recipe === recipe(id) && clips[id].text === lines.get(id)[LOCALE] &&
  existsSync(join(root, 'games/voice', clips[id].file))
const missing = [...lines.keys()].filter(id => !current(id))

const [command, folder] = process.argv.slice(2)
if (command === 'plan') {
  console.log(JSON.stringify(missing.map(id => ({ id, text: spoken(id) })), null, 2))
} else if (command === 'import' && folder) {
  if (!voice.voiceId || !voice.model || !voice.rights) {
    throw new Error('Nejdřív doplň voiceId, model a rights (oprávnění k užití ve hře) do scripts/voice-pip.json.')
  }
  const work = mkdtempSync(join(tmpdir(), 'pip-'))
  try {
    mkdirSync(join(root, 'games/voice', LOCALE), { recursive: true })
    for (const id of missing) {
      const input = join(folder, `${id}.mp3`)
      if (!existsSync(input)) { console.log(`chybí ${id}`); continue }
      const output = join(work, `${id}.mp3`)
      // Trim silence at both ends, use the same loudness for every line, mono 64 kb/s.
      const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05'
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input,
        '-af', `${trim},areverse,${trim},areverse,loudnorm=I=-16:TP=-1.5:LRA=11`,
        '-ac', '1', '-ar', '44100', '-b:a', '64k', '-map_metadata', '-1', output])
      const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
        '-of', 'csv=p=0', output], { encoding: 'utf8' }))
      const data = readFileSync(output)
      const file = `${LOCALE}/${id}-${digest(data).slice(0, 8)}.mp3`
      const old = clips[id]?.file
      writeFileSync(join(root, 'games/voice', file), data)
      if (old && old !== file) rmSync(join(root, 'games/voice', old), { force: true })
      clips[id] = { file, text: lines.get(id)[LOCALE], seconds: Math.round(seconds * 100) / 100, recipe: recipe(id) }
      console.log(`uloženo ${id}`)
    }
    for (const id of Object.keys(clips)) if (!lines.has(id)) {
      rmSync(join(root, 'games/voice', clips[id].file), { force: true })
      delete clips[id]
    }
    manifest.clips[LOCALE] = Object.fromEntries([...lines.keys()].filter(id => clips[id]).map(id => [id, clips[id]]))
    writeFileSync(join(root, 'games/voice/manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  } finally { rmSync(work, { recursive: true, force: true }) }
} else {
  console.error('Použití: node scripts/voice.mjs plan | import SLOŽKA')
  process.exitCode = 1
}
