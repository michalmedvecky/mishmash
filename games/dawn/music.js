// A soft surf bed and a shared pentatonic palette for the objects on the pier.
function makeSound(ctx) {
  const out = ctx.createGain()
  out.gain.value = .38
  out.connect(ctx.destination)
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2 - 1
  const sea = ctx.createBufferSource(), low = ctx.createBiquadFilter(), tide = ctx.createOscillator()
  sea.buffer = buffer
  sea.loop = true
  low.frequency.value = 590
  const swell = ctx.createGain()
  swell.gain.value = 320
  tide.frequency.value = .148
  tide.connect(swell).connect(low.frequency)
  const surf = ctx.createGain()
  surf.gain.value = .26
  sea.connect(low).connect(surf).connect(out)
  sea.start()
  tide.start()

  function tone(note, delay, strength=.17, duration=1.6) {
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator(), envelope = ctx.createGain()
    osc.frequency.value = 220 * 2 ** (note/12)
    envelope.gain.setValueAtTime(0,t)
    envelope.gain.linearRampToValueAtTime(strength,t+.024)
    envelope.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(envelope).connect(out)
    osc.start(t)
    osc.stop(t+duration+.01)
  }
  const phrases = {
    arrive:[12,7,0,-5,7], up:[0,7,12,16,19,24,28,31], answer:[31,28,24,19,16,12,7,0,14],
    wake:[0,7,12,16], shell:[12,19], gem:[16,19,24], fit:[0,7,16,19,24],
    boat:[19,19], crab:[19,16,19], tap:[7],
    home:[0,7,12,16,19,16,14,12,7,12], map:[12,14,16,24]
  }
  return name => {
    if(name==='whale') {
      // A rising and falling call, recognizable even on a small speaker.
      const t=ctx.currentTime
      for(const harmonic of [1,2]) {
        const osc=ctx.createOscillator(), gain=ctx.createGain()
        osc.frequency.setValueAtTime(240*harmonic,t)
        osc.frequency.exponentialRampToValueAtTime(520*harmonic,t+.48)
        osc.frequency.exponentialRampToValueAtTime(312*harmonic,t+1.35)
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(.32/(harmonic**2),t+.17)
        gain.gain.exponentialRampToValueAtTime(.0001,t+1.58)
        osc.connect(gain).connect(out)
        osc.start(t); osc.stop(t+1.6)
      }
      return
    }
    const phrase = phrases[name]
    phrase.forEach((note,i) => {
      const t = i*(name === 'home' ? .19 : .115)
      tone(note,t)
      tone(note+12,t,.028,.62)
      if (i%3===0) tone(note-12,t,.10,2.4)
    })
  }
}
