const muteKey = 'mishmash:muted'
let muted = false
try {
  muted = localStorage.getItem(muteKey) === 'true'
} catch {
  // Zvuk funguje i v prohlížeči bez přístupu k úložišti.
}

let audio
let output
let noiseBuffer
let sea
let seaRequested = false
let unlocked = false
let button

const melodies = {
  step: [[225, 0, .075, 'sine', .045]],
  key: [[659, 0, .16], [880, .075, .19], [1319, .145, .24]],
  portal: [[330, 0, .24, 'sine'], [495, .08, .27], [740, .15, .31], [988, .23, .30]],
  arrive: [[523, 0, .19], [659, .09, .18], [784, .17, .27]],
  win: [[523, 0, .2], [659, .09, .2], [784, .18, .2], [1047, .27, .32]],
  miss: [[330, 0, .16, 'sine'], [262, .11, .23, 'sine']],
  tap: [[520, 0, .065, 'sine', .055]],
}

function startAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) return
  try {
    if (!audio) {
      audio = new AudioContext()
      output = audio.createGain()
      output.gain.value = muted ? 0 : .65
      output.connect(audio.destination)
    }
    if (audio.state !== 'running') audio.resume().then(refreshSea, () => {})
  } catch {
    // Zvuk je volitelný.
  }
}

function createNoise() {
  if (!noiseBuffer) {
    noiseBuffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate)
    const samples = noiseBuffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  const source = audio.createBufferSource()
  source.buffer = noiseBuffer
  return source
}

function refreshSea() {
  if (!audio || !output) return
  const now = audio.currentTime
  const audible = unlocked && !muted && !document.hidden
  output.gain.setTargetAtTime(audible ? .65 : 0, now, .025)
  if (audible && seaRequested && !sea) {
    const source = createNoise()
    const filter = audio.createBiquadFilter()
    const level = audio.createGain()
    const wave = audio.createOscillator()
    const depth = audio.createGain()
    filter.type = 'lowpass'
    filter.frequency.value = 610
    level.gain.value = .74
    wave.frequency.value = .19
    depth.gain.value = .24
    const mix = audio.createGain()
    mix.gain.value = 0
    source.loop = true
    source.connect(filter).connect(level).connect(mix).connect(output)
    wave.connect(depth).connect(level.gain)
    source.start()
    wave.start()
    sea = mix
  }
  sea?.gain.setTargetAtTime(audible && seaRequested ? .105 : 0, now, .14)
}

function splash(at) {
  const source = createNoise()
  const filter = audio.createBiquadFilter()
  const level = audio.createGain()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(1900, at)
  filter.frequency.exponentialRampToValueAtTime(350, at + .50)
  level.gain.setValueAtTime(.001, at)
  level.gain.linearRampToValueAtTime(.28, at + .026)
  level.gain.exponentialRampToValueAtTime(.001, at + .55)
  source.connect(filter).connect(level).connect(output)
  source.start(at)
  source.stop(at + .56)
}

export function sound(name) {
  if (muted || !unlocked || document.hidden || audio?.state !== 'running') return
  const now = audio.currentTime
  if (name === 'sail') {
    splash(now)
    return
  }
  if (!Object.hasOwn(melodies, name)) return
  for (const [frequency, offset, duration, type = 'triangle', volume = .1] of melodies[name]) {
    const at = now + offset
    const oscillator = audio.createOscillator()
    const envelope = audio.createGain()
    oscillator.type = type
    oscillator.frequency.value = frequency
    envelope.gain.setValueAtTime(.001, at)
    envelope.gain.linearRampToValueAtTime(volume, at + .014)
    envelope.gain.exponentialRampToValueAtTime(.001, at + duration)
    oscillator.connect(envelope).connect(output)
    oscillator.start(at)
    oscillator.stop(at + duration + .01)
  }
}

export function ambience(on) {
  seaRequested = Boolean(on)
  refreshSea()
}

function updateButton() {
  const label = muted ? 'Zapnout zvukové efekty' : 'Vypnout zvukové efekty'
  button.setAttribute('aria-pressed', String(!muted))
  button.setAttribute('aria-label', label)
  button.title = label
}

function unlock() {
  if (unlocked && audio?.state === 'running') return
  unlocked = true
  if (!muted) startAudio()
  refreshSea()
}

export function initSound(control) {
  if (!control || button) return
  button = control
  updateButton()
  document.addEventListener('pointerdown', unlock, { capture: true, passive: true })
  document.addEventListener('pointerup', unlock, { capture: true, passive: true })
  document.addEventListener('keydown', unlock, { capture: true })
  document.addEventListener('visibilitychange', refreshSea)
  button.addEventListener('click', () => {
    muted = !muted
    try {
      localStorage.setItem(muteKey, String(muted))
    } catch {
      // Změna se zachová přinejmenším do zavření stránky.
    }
    if (!muted) {
      unlocked = true
      startAudio()
    }
    updateButton()
    refreshSea()
    sound('tap')
  })
}
