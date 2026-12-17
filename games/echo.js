const targets = [
  [4, 2],
  [2, 6],
  [6, 3],
]

export function mount({ stage, controls, level, change, finish, signal }) {
  const target = targets[level]
  const initial = [1, 1]
  let audio
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="echo-title">
    <title id="echo-title">Dvě struny</title>
    <defs>
      <pattern id="echo-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#90b4cc" stroke-opacity=".22"/></pattern>
      <linearGradient id="echo-panel" x2="0%" y2="100%"><stop stop-color="#21445e"/><stop offset="1" stop-color="#11283b"/></linearGradient>
    </defs>
    <rect width="720" height="330" rx="26" fill="#142b40"/>
    <rect x="34" y="34" width="652" height="119" rx="20" fill="url(#echo-panel)" stroke="#52758f"/>
    <rect x="34" y="177" width="652" height="119" rx="20" fill="url(#echo-panel)" stroke="#52758f"/>
    <path d="M45 79H674V142H45ZM45 222H674V285H45Z" fill="url(#echo-grid)"/>
    <g fill="#fff" font-size="29" font-weight="700" font-family="system-ui"><text x="58" y="68">Vzor</text><text x="58" y="211">Tvoje dvojice</text></g>
    <path d="M75 110H645M75 253H645M360 80V141M360 223V284" stroke="#ffffff40" stroke-width="2" stroke-dasharray="6 8"/>
    <g fill="none" stroke-width="5" stroke-linecap="round"><path data-wave="sample" stroke="#f7bd4c"/><path data-wave="mine" stroke="#46e0ca"/></g>
  </svg>`
  controls.innerHTML = `<p style="flex-basis:100%;margin:0;text-align:center">Slož dva tóny ve stejném pořadí jako vzor. Poslechni si je nebo porovnej počet vln odleva.</p>
    <button type="button" data-tone="sample">Přehrát vzor</button>
    <label>První tón <input id="echo-pitch" type="range" min="1" max="7" value="${initial[0]}"></label>
    <label>Druhý tón <input id="echo-second" type="range" min="1" max="7" value="${initial[1]}"></label>
    <button type="button" data-tone="mine">Přehrát moje tóny</button>
    <button type="button" class="primary">Porovnat</button><span data-audio-status role="status"></span>`
  const pitches = ['#echo-pitch', '#echo-second'].map((selector) => controls.querySelector(selector))
  const names = ['první tón', 'druhý tón']
  const current = () => pitches.map((pitch) => Number(pitch.value))
  const hz = (step) => Math.round(220 * 2 ** ((step - 1) / 6))
  function wave(which, values, y) {
    const paths = values.map((value, index) => {
      const points = Array.from(
        { length: 145 },
        (_, i) =>
          `${75 + 300 * index + (270 * i) / 144},${y + 22 * Math.sin((i / 144) * value * 2 * Math.PI)}`,
      )
      return 'M' + points.join('L')
    })
    stage.querySelector(`[data-wave="${which}"]`).setAttribute('d', paths.join(' '))
    if (which === 'mine') {
      pitches.forEach((pitch, i) => pitch.setAttribute('aria-valuetext', `Stupeň ${values[i]} ze 7`))
      stage.querySelector('title').textContent =
        `Počet vln zleva. Vzor ${target.join(' a ')}, tvoje dvojice ${values.join(' a ')}.`
    }
  }
  async function play(steps) {
    try {
      const Context = window.AudioContext || window.webkitAudioContext
      audio ||= new Context()
      await audio.resume()
      if (signal.aborted) return
      steps.forEach((step, index) => {
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        const start = audio.currentTime + 0.62 * index
        tone.type = 'triangle'
        tone.frequency.value = hz(step)
        gain.gain.setValueAtTime(0, start)
        gain.gain.linearRampToValueAtTime(0.16, start + 0.025)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.49)
        tone.connect(gain).connect(audio.destination)
        tone.start(start)
        tone.stop(start + 0.52)
      })
    } catch {
      controls.querySelector('[data-audio-status]').textContent =
        'Zvuk není dostupný. Porovnej počet vln.'
    }
  }
  wave('sample', target, 110)
  wave('mine', current(), 253)
  pitches.forEach((pitch, index) =>
    pitch.addEventListener('input', () => {
      wave('mine', current(), 253)
      change(names[index], Number(pitch.value))
    }),
  )
  controls.querySelector('[data-tone="sample"]').onclick = () => play(target)
  controls.querySelector('[data-tone="mine"]').onclick = () => play(current())
  controls.querySelector('.primary').onclick = () => {
    const values = current()
    const matches = values.filter((value, index) => value === target[index]).length
    finish(
      matches === 2,
      [
        'Zkus upravit oba tóny a poslechni si pořadí.',
        'Jeden tón sedí. Najdi, který potřebuje změnit.',
        'Oba tóny sedí i pořadím!',
      ][matches],
      { 'první tón': values[0], 'druhý tón': values[1] },
      { 'správně umístěné tóny': matches },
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
