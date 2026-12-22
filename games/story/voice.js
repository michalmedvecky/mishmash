// Plays Pip's recorded lines (issue #46). Clips are prepared in advance (scripts/voice.mjs); the game only
// downloads its own files and never calls a speech service. One turn speaks at a time. A line needs its text
// on screen unless its clip is starting, playing or was heard to the end.
import { speechOutput } from '../sound.js'

const KEY = 'mishmash:voice'
const SLOW = 1500
const BASE = new URL('../voice/', import.meta.url)

// AbortSignal.timeout() is missing in Safari before 16.
function within(ms) {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), ms)
  return controller.signal
}

async function fetchFile(path, signal) {
  const response = await fetch(new URL(path, BASE), { signal })
  if (!response.ok) throw new Error(path)
  return response
}

const files = {
  manifest: async () => (await fetchFile('manifest.json', within(3000))).json(),
  clip: async path => (await fetchFile(path)).arrayBuffer(),
}

export function createVoice({ output = speechOutput, source = files, storage = () => localStorage,
  locale = 'cs', slow = SLOW } = {}) {
  const prefs = { on: true, captions: false }
  try {
    const saved = JSON.parse(storage().getItem(KEY))
    for (const name of Object.keys(prefs)) if (typeof saved?.[name] === 'boolean') prefs[name] = saved[name]
  } catch { /* Preferences are optional. */ }

  const listeners = new Set()
  const downloads = new Map()
  const pending = new Set()
  const heard = new Set()
  let lines = new Map()
  let clips = {}
  let last = []
  let turn = 0
  let current = null
  let speaking = false
  let stopClip

  const notify = () => { for (const listener of listeners) listener() }

  // A clip recorded for an older wording counts as missing, so the current text is shown instead.
  function clip(id) {
    const entry = Object.hasOwn(clips, id) ? clips[id] : null
    return entry && entry.text === lines.get(id)?.[locale] ? entry : null
  }

  function load(id) {
    const { file } = clip(id)
    if (!downloads.has(file)) {
      const request = source.clip(file)
      downloads.set(file, request)
      request.catch(() => downloads.delete(file))
    }
    return downloads.get(file)
  }

  // A slow download shows the text now; the finished file still serves the next replay.
  function loadSoon(id) {
    let timer
    const late = new Promise((_, reject) => { timer = setTimeout(reject, slow, new Error('slow')) })
    // Decoding consumes the bytes, so the stored download keeps its own copy.
    return Promise.race([load(id).then(bytes => output.decode(bytes.slice(0))), late]).finally(() => clearTimeout(timer))
  }

  function stop() {
    turn++
    if (current) heard.delete(current)
    current = null
    speaking = false
    pending.clear()
    const end = stopClip
    stopClip = undefined
    end?.()
    notify()
  }

  /** Replaces whatever is being said. Resolves to true once every recorded line was heard to the end. */
  async function speak(ids) {
    stop()
    const mine = turn
    last = [...ids]
    for (const id of last) heard.delete(id)
    const queue = prefs.on && output.allowed ? last.filter(clip) : []
    for (const id of queue) pending.add(id)
    speaking = queue.length > 0
    notify()
    if (!speaking) return false
    const ready = await output.ready()
    if (mine !== turn) return false
    if (!ready) { stop(); return false }
    let complete = true
    for (const id of queue) {
      let buffer
      try { buffer = await loadSoon(id) } catch { /* The caption takes over. */ }
      if (mine !== turn) return false
      pending.delete(id)
      if (!buffer) {
        complete = false
        notify()
        continue
      }
      heard.add(id)
      current = id
      notify()
      await new Promise(done => { stopClip = output.play(buffer, done) })
      if (mine !== turn) return false
      current = null
      stopClip = undefined
    }
    speaking = false
    notify()
    return complete
  }

  function setPreference(name, value) {
    prefs[name] = value
    try { storage().setItem(KEY, JSON.stringify(prefs)) } catch { /* Kept until the page closes. */ }
  }

  output.watch(() => { if (output.allowed) notify(); else stop() })

  return {
    /** Loads the manifest for these lines. Never rejects: without it every line stays written. */
    async open(chapterLines) {
      lines = chapterLines
      try { clips = (await source.manifest()).clips[locale] ?? {} } catch { clips = {} }
    },
    /** Downloads the clips ahead, so a later loss of connection does not matter. */
    async preload() {
      for (const id of lines.keys()) {
        if (!prefs.on || output.muted) return
        if (clip(id)) await load(id).catch(() => {})
      }
    },
    speak,
    stop,
    replay: () => speak(last),
    needsText: id => prefs.captions || !prefs.on || !output.allowed || !(pending.has(id) || heard.has(id)),
    setOn(on) {
      setPreference('on', on)
      if (on) speak(last)
      else stop()
    },
    setCaptions(on) {
      setPreference('captions', on)
      notify()
    },
    watch(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    get on() { return prefs.on },
    get captions() { return prefs.captions },
    get speaking() { return speaking },
    get available() { return [...lines.keys()].some(clip) },
    get canReplay() { return prefs.on && !output.muted && last.some(clip) },
  }
}

/** Shared by every place where Pip talks, so two screens can never talk over each other. */
export const pipVoice = createVoice()
