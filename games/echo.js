const targets = [
  [4, 2],
  [2, 6],
  [6, 3],
  [3, 6, 2],
  [6, 7, 5],
  [5, 6, 4, 5],
]

export function mount({ stage, controls, level, change, finish, signal }) {
  const target = targets[level]
  const names = ['první tón', 'druhý tón', 'třetí tón', 'čtvrtý tón'].slice(0, target.length)
  const ids = ['echo-pitch', 'echo-second', 'echo-third', 'echo-fourth'].slice(0, target.length)
  const width = 600 / target.length
  const dividers = target.slice(1).map((_, i) => {
    const x = 60 + (i + 1) * width
    return `M${x} 80V141M${x} 223V284`
  }).join('')
  let audio
  stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="echo-title">
    <title id="echo-title">Tónová dílna</title>
    <defs>
      <linearGradient id="echo-case" x2="0%" y2="100%"><stop stop-color="#805536"/><stop offset=".49" stop-color="#523424"/><stop offset="1" stop-color="#382923"/></linearGradient>
      <pattern id="echo-grain" width="160" height="28" patternUnits="userSpaceOnUse"><path d="M0 10Q38 3 82 10T160 10M0 21Q30 27 68 21T160 21" fill="none" stroke="#f1ca94" stroke-opacity=".18"/></pattern>
      <pattern id="echo-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#90b4cc" stroke-opacity=".22"/></pattern>
      <linearGradient id="echo-panel" x2="0%" y2="100%"><stop stop-color="#21445e"/><stop offset="1" stop-color="#11283b"/></linearGradient>
    </defs>
    <rect width="720" height="330" rx="26" fill="url(#echo-case)"/>
    <rect x="7" y="7" width="706" height="316" rx="20" fill="url(#echo-grain)" stroke="#d7a671" stroke-opacity=".5"/>
    <path d="M55 157H665M55 300H665" stroke="#241c1c" stroke-width="5" stroke-linecap="round" opacity=".65"/>
    <g fill="#e0b577" stroke="#5b3e31" stroke-width="2">${[20, 700].flatMap((x) => [23, 307].map((y) => `<circle cx="${x}" cy="${y}" r="5"/><path d="M${x - 3} ${y + 2}l6 -4"/>`)).join('')}</g>
    <rect x="34" y="34" width="652" height="119" rx="20" fill="url(#echo-panel)" stroke="#52758f"/>
    <rect x="34" y="177" width="652" height="119" rx="20" fill="url(#echo-panel)" stroke="#52758f"/>
    <path d="M45 79H674V142H45ZM45 222H674V285H45Z" fill="url(#echo-grid)"/>
    <g fill="#fff" font-size="29" font-weight="700" font-family="system-ui"><text x="58" y="68">Vzor</text><text x="58" y="211">Tvoje tóny</text></g>
    <path d="M60 110H660M60 253H660${dividers}" stroke="#ffffff40" stroke-width="2" stroke-dasharray="6 8"/>
    <g fill="none" stroke-width="5" stroke-linecap="round"><path data-wave="sample" stroke="#f7bd4c"/><path data-wave="mine" stroke="#46e0ca"/></g>
  </svg>`
  controls.innerHTML = `<p style="flex-basis:100%;margin:0;text-align:center">Slož ${['dva', 'tři', 'čtyři'][target.length - 2]} tóny ve stejném pořadí jako vzor. Poslechni si je nebo porovnej počet vln odleva.</p>
    <button type="button" data-tone="sample">Přehrát vzor</button>
    ${ids.map((id, i) => `<label style="text-transform:capitalize">${names[i]} <input id="${id}" type="range" min="1" max="7" value="1"></label>`).join('')}
    <button type="button" data-tone="mine">Přehrát moje tóny</button>
    <button type="button" class="primary">Porovnat</button><span data-audio-status role="status"></span>`
  const pitches = ids.map((id) => controls.querySelector(`#${id}`))
  const current = () => pitches.map((pitch) => Number(pitch.value))
  const hz = (step) => Math.round(220 * 2 ** ((step - 1) / 6))
  function wave(which, values, y) {
    const paths = values.map((value, index) => {
      const points = Array.from(
        { length: 145 },
        (_, i) =>
          `${72 + width * index + ((width - 24) * i) / 144},${y + 22 * Math.sin((i / 144) * value * 2 * Math.PI)}`,
      )
      return 'M' + points.join('L')
    })
    stage.querySelector(`[data-wave="${which}"]`).setAttribute('d', paths.join(' '))
    if (which === 'mine') {
      pitches.forEach((pitch, i) => pitch.setAttribute('aria-valuetext', `Stupeň ${values[i]} ze 7`))
      stage.querySelector('title').textContent =
        `Počet vln zleva. Vzor ${target.join(', ')}, tvoje tóny ${values.join(', ')}.`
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
    const success = matches === target.length
    finish(
      success,
      success
        ? 'Všechny tóny sedí i pořadím!'
        : matches === 0
          ? 'Poslechni si vzor a zkus změnit jeden tón.'
          : `Správně umístěné tóny ${matches} z ${target.length}. Který ještě potřebuje změnit?`,
      Object.fromEntries(names.map((name, i) => [name, values[i]])),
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
