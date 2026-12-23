// Short synthesized cues. The first audio context is created by a user gesture.
let ctx
export function unlock() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  } catch { /* Play silently when audio is unavailable. */ }
}
function note(from, to, length, volume, delay = 0, type = 'sine') {
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  const t = ctx.currentTime + delay
  osc.type = type
  osc.frequency.setValueAtTime(from,t)
  osc.frequency.exponentialRampToValueAtTime(to,t+length)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+.008)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t+length+.01)
}
const melodies = {
  start:[392,523,659,784], clear:[659,784,1047,1319], nova:[523,659,784,1047,1319,1568],
  over:[392,330,262,196], on:[659,988]
}
export function play(sound) {
  if (!ctx) return
  if (sound === 'move') note(440,320,.055,.05)
  if (sound === 'turn') note(660,1140,.11,.095)
  if (sound === 'shoot') note(220,1580,.17,.13,0,'triangle')
  if (sound === 'lock' || sound === 'shoot') note(180,51,.23,.22,sound==='shoot'?.08:0)
  melodies[sound]?.forEach((hz,i) => {
    const time = i*(sound === 'over' ? .15 : .065)
    note(hz,hz,.32,.11,time,'triangle')
    note(hz*2,hz*2,.18,.035,time+.015)
  })
}
