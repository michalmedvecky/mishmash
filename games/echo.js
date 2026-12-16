const targets = [4, 6, 2]

export function mount({ stage, controls, level, change, finish, signal }) {
  const target = targets[level]
  const initial = target === 4 ? 1 : 4
  let audio
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="echo-title">
    <title id="echo-title">Dvě struny</title>
    <rect width="720" height="330" rx="26" fill="#26234c"/>
    <rect x="34" y="34" width="652" height="119" rx="20" fill="#3a3366"/>
    <rect x="34" y="177" width="652" height="119" rx="20" fill="#3a3366"/>
    <g fill="#fff" font-size="23" font-weight="700" font-family="system-ui"><text x="58" y="68">Vzor</text><text x="58" y="211">Tvoje struna</text></g>
    <path d="M75 110H645M75 253H645" stroke="#ffffff40" stroke-width="2" stroke-dasharray="6 8"/>
    <g fill="none" stroke-width="5" stroke-linecap="round"><path data-wave="sample" stroke="#fbbf71"/><path data-wave="mine" stroke="#7ee9cc"/></g>
  </svg>`
  controls.innerHTML = `<button type="button" data-tone="sample">Přehrát vzor</button>
    <label>Výška tónu <input id="echo-pitch" type="range" min="1" max="7" value="${initial}"></label>
    <button type="button" data-tone="mine">Přehrát můj tón</button>
    <button type="button" class="primary">Porovnat</button><span data-audio-status role="status"></span>`
  const pitch = controls.querySelector('#echo-pitch')
  const current = () => Number(pitch.value)
  const hz = (step) => Math.round(220 * 2 ** ((step - 1) / 6))
  function wave(which, value, y) {
    const cycles = 2 + value
    const points = Array.from(
      { length: 145 },
      (_, i) => `${75 + (570 * i) / 144},${y + 22 * Math.sin((i / 144) * cycles * 2 * Math.PI)}`,
    )
    stage.querySelector(`[data-wave="${which}"]`).setAttribute('d', 'M' + points.join('L'))
    if (which === 'mine') {
      pitch.setAttribute('aria-valuetext', `Stupeň ${value} ze 7`)
      stage.querySelector('title').textContent = `Vzor má ${2 + target} vln, tvoje struna ${cycles}.`
    }
  }
  async function play(step) {
    try {
      const Context = window.AudioContext || window.webkitAudioContext
      audio ||= new Context()
      await audio.resume()
      if (signal.aborted) return
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      const start = audio.currentTime
      tone.type = 'triangle'
      tone.frequency.value = hz(step)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65)
      tone.connect(gain).connect(audio.destination)
      tone.start(start)
      tone.stop(start + 0.68)
    } catch {
      controls.querySelector('[data-audio-status]').textContent =
        'Zvuk není dostupný. Porovnej počet vln.'
    }
  }
  wave('sample', target, 110)
  wave('mine', current(), 253)
  pitch.addEventListener('input', () => {
    wave('mine', current(), 253)
    change('výška tónu', current())
  })
  controls.querySelector('[data-tone="sample"]').onclick = () => play(target)
  controls.querySelector('[data-tone="mine"]').onclick = () => play(current())
  controls.querySelector('.primary').onclick = () => {
    const value = current()
    const success = value === target
    finish(
      success,
      success
        ? 'Obě struny znějí stejně!'
        : value < target
          ? 'Tvoje struna hraje níž. Dokážeš tón zvednout?'
          : 'Tvoje struna hraje výš. Dokážeš tón snížit?',
      { 'výška tónu': value },
      { 'tvoje frekvence (Hz)': hz(value), 'vzor (Hz)': hz(target) },
    )
  }
  signal.addEventListener(
    'abort',
    () => {
      if (audio) audio.close().catch(() => {})
    },
    { once: true },
  )
}
