import { echoScene } from './echo-scene.js'

const targets = [
  [4, 2],
  [2, 6],
  [6, 3],
  [3, 6, 2],
  [6, 7, 5],
  [5, 6, 4, 5],
]

export function mount({ stage, controls, level, change, finish, signal }) {
  if (level >= targets.length) return mountWorkshop({ stage, controls, level, change, finish, signal })
  const target = targets[level]
  const names = ['první tón', 'druhý tón', 'třetí tón', 'čtvrtý tón'].slice(0, target.length)
  const ids = ['echo-pitch', 'echo-second', 'echo-third', 'echo-fourth'].slice(0, target.length)
  const width = 600 / target.length
  const dividers = target.slice(1).map((_, i) => {
    const x = 60 + (i + 1) * width
    return `M${x} 80V141M${x} 223V284`
  }).join('')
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
  const studio = echoScene(stage, signal, target.length)
  const play = player(controls, signal, studio)
  function wave(which, values, y) {
    studio?.draw(which, values)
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
  wave('sample', target, 110)
  wave('mine', current(), 253)
  pitches.forEach((pitch, index) =>
    pitch.addEventListener('input', () => {
      wave('mine', current(), 253)
      change(names[index], Number(pitch.value))
    }),
  )
  controls.querySelector('[data-tone="sample"]').onclick = () => play(target, undefined, 'sample')
  controls.querySelector('[data-tone="mine"]').onclick = () => play(current(), undefined, 'mine')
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
}

function player(controls, signal, studio) {
  let audio
  let playing = []
  signal.addEventListener('abort', () => audio?.close().catch(() => {}), { once: true })
  return async (pitches, lengths, channel) => {
    try {
      const Context = window.AudioContext || window.webkitAudioContext
      audio ||= new Context()
      await audio.resume()
      if (signal.aborted) return
      playing.forEach((tone) => tone.stop())
      let start = audio.currentTime + 0.015
      const durations = pitches.map((_, i) => lengths ? 0.38 * lengths[i] : 0.52)
      playing = pitches.map((step, index) => {
        const duration = durations[index]
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        tone.type = 'triangle'
        tone.frequency.value = Math.round(220 * 2 ** ((step - 1) / 6))
        gain.gain.setValueAtTime(0, start)
        gain.gain.linearRampToValueAtTime(0.16, start + 0.025)
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration - (lengths ? 0.06 : 0.03))
        tone.connect(gain).connect(audio.destination)
        tone.start(start)
        tone.stop(start + duration)
        start += duration + 0.10
        return tone
      })
      studio?.play(channel, durations)
    } catch {
      controls.querySelector('[data-audio-status]').textContent =
        'Zvuk není dostupný. Porovnej vlny.'
    }
  }
}

const scores = [
  { base: [3, 5, 4], step: 2 },
  { base: [6, 4, 5], step: -2 },
  { base: [6, 4, 5, 4], step: -3 },
  { base: [2, 4, 6], start: 1 },
  { base: [3, 7, 5, 2], start: 3 },
  { base: [4, 2, 6, 4], step: 1, start: 2 },
  { base: [2, 5, 3], start: 1, rhythms: [[1, 1, 1], [1, 2, 1], [2, 1, 2]], rhythm: 1 },
  { base: [6, 3, 2, 5], step: -1, rhythms: [[2, 1, 1, 1], [1, 2, 1, 2], [1, 1, 2, 1]], rhythm: 2 },
  { base: [6, 4, 5, 4], step: -2, start: 2, rhythms: [[1, 2, 1, 1], [2, 1, 1, 2], [1, 1, 2, 1]], rhythm: 1 },
]

function sequence(base, step = 0, start = 0) {
  return base.map((_, i) => base[(i + start) % base.length] + step)
}

function mountWorkshop({ stage, controls, level, change, finish, signal }) {
  const { base, step, start, rhythms, rhythm } = scores[level - targets.length]
  const target = sequence(base, step, start)
  const targetLength = rhythms?.[rhythm] ?? base.map(() => 1)
  let direction = 1
  let amount = 1
  let beginning = 0
  let beat = 0
  const studio = echoScene(stage, signal, base.length, { rhythm: Boolean(rhythms) })
  const play = player(controls, signal, studio)
  const instruction = [
    step && 'Posuň všechny tóny výš nebo níž.',
    start && 'Tóny jsou v kruhu. Vyber, kterým začneš.',
    rhythms && 'Vyber rytmus. Dlouhá vlna znamená dlouhý tón.',
  ].filter(Boolean).join(' ')
  controls.classList.add('echo-workshop')
  controls.innerHTML = `<p class="mix-instruction">${instruction}</p>
    ${step ? `<label>Posun <input id="echo-shift" type="range" min="1" max="3" value="1"></label>
      <div class="mix-switch" role="group" aria-label="Směr posunu">
        <button type="button" data-echo-direction="1">↑ Výš</button>
        <button type="button" data-echo-direction="-1">↓ Níž</button>
      </div>` : ''}
    ${start ? `<div class="mix-switch" role="group" aria-label="První tón"><strong>Začni tónem</strong>${base.map((_, i) => `<button type="button" data-echo-start="${i}" aria-label="Začni tónem ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}
    ${rhythms ? `<div class="mix-switch" role="group" aria-label="Rytmus"><strong>Rytmus</strong>${rhythms.map((pattern, i) => `<button type="button" data-echo-beat="${i}" aria-label="${pattern.map((duration) => duration === 1 ? 'krátký' : 'dlouhý').join(', ')}"><svg width="48" height="14" viewBox="0 0 56 14" aria-hidden="true">${pattern.map((duration, j) => `<rect x="${j * 14 + 1}" y="4" width="${duration * 5 + 1}" height="6" rx="3" fill="currentColor"/>`).join('')}</svg></button>`).join('')}</div>` : ''}
    <button type="button" data-tone="sample">Přehrát vzor</button>
    <button type="button" data-tone="mine">Přehrát moje</button>
    <button type="button" class="primary">Porovnat</button><span data-audio-status role="status"></span>`
  const current = () => sequence(base, step ? direction * amount : 0, beginning)
  const lengths = () => rhythms?.[beat] ?? targetLength
  const bind = (key, label, apply) => {
    controls.querySelectorAll(`[data-echo-${key}]`).forEach((el) => {
      el.onclick = () => {
        if (el.getAttribute('aria-pressed') === 'true') return
        apply(Number(el.getAttribute('data-echo-' + key)))
        change(label, el.getAttribute('aria-label') ?? el.textContent)
        draw()
      }
    })
  }
  bind('direction', 'Směr změny', (value) => { direction = value })
  bind('start', 'Začátek', (value) => { beginning = value })
  bind('beat', 'Rytmus', (value) => { beat = value })
  const dial = controls.querySelector('#echo-shift')
  if (dial) dial.oninput = () => {
    amount = dial.valueAsNumber
    change('Počet stupňů', amount)
    draw()
  }
  controls.querySelector('[data-tone="sample"]').onclick = () => play(target, targetLength, 'sample')
  controls.querySelector('[data-tone="mine"]').onclick = () => play(current(), lengths(), 'mine')
  controls.querySelector('.primary').onclick = () => {
    const pitches = current()
    const durations = lengths()
    const samePitch = target.filter((value, i) => value === pitches[i]).length
    const sameTime = targetLength.filter((value, i) => value === durations[i]).length
    const success = samePitch === base.length && sameTime === base.length
    const wrongPitch = target.findIndex((value, i) => value !== pitches[i])
    const mismatch = wrongPitch < 0 ? targetLength.findIndex((value, i) => value !== durations[i]) : wrongPitch
    draw(mismatch)
    const feedback = success
      ? 'Ozvěna sedí tón po tónu!'
      : wrongPitch < 0
        ? `Výšky tónů sedí. Porovnej délku tónu ${mismatch + 1}.`
        : `Tón ${mismatch + 1} se liší. Porovnej počet vln v obou řadách.`
    finish(success, feedback, {
      ...(step && { 'Posun výšky': direction * amount }),
      ...(start && { 'První tón': beginning + 1 }),
      ...(rhythms && { 'Rytmus': durations.join('–') }),
    }, { 'Stejné výšky': samePitch, 'Stejné délky': sameTime })
  }

  function draw(mismatch = -1) {
    studio?.draw('sample', target, targetLength, mismatch)
    const circle = start ? `Kruh tónů ↻ ${base.map((n) => n + (step ? direction * amount : 0)).join(' · ')}` : undefined
    studio?.draw('mine', current(), lengths(), mismatch, circle)
    const width = 620 / base.length
    const keys = (pitches, durations, y, colour) => pitches.map((pitch, i) => {
      const x = 50 + width * i
      const length = (width - 30) * (durations[i] === 2 || !rhythms ? 1 : 0.58)
      const points = Array.from({ length: 121 }, (_, j) =>
        `${(x + 14 + length * j / 120).toFixed(2)},${(y + 61 + Math.sin(j * pitch * Math.PI / 60) * 13).toFixed(2)}`)
      return `<rect x="${x}" y="${y + 8}" width="${width - 5}" height="89" rx="12" fill="#132d43"
        stroke="${i === mismatch ? '#ff8b76' : '#507589'}" stroke-width="${i === mismatch ? 4 : 2}"/>
        <text x="${x + 14}" y="${y + 33}" fill="${colour}" font-size="21" font-weight="800">${pitch}</text>
        <path d="M${points.join('L')}" stroke="${colour}" fill="none" stroke-width="4" stroke-linecap="round"/>
        ${rhythms ? `<path d="M${x + 14} ${y + 85}h${length}" stroke="${colour}" stroke-opacity=".65" stroke-width="5" stroke-linecap="round"/>` : ''}`
    }).join('')
    const description = (pitches, durations) => pitches.map((pitch, i) => rhythms
      ? `${pitch} (${durations[i] === 2 ? 'dlouhý' : 'krátký'})`
      : pitch).join(', ')
    stage.innerHTML = `<svg viewBox="0 0 720 330" role="img" aria-label="Vzor ${description(target, targetLength)}. Tvoje tóny ${description(current(), lengths())}.">
      <defs><pattern id="echo-wood" width="130" height="17" patternUnits="userSpaceOnUse"><path d="M0 5Q32 0 65 5t65 0" fill="none" stroke="#e1a56f" stroke-opacity=".29"/></pattern></defs>
      <rect width="720" height="330" rx="26" fill="#543b36"/>
      <rect x="7" y="7" width="706" height="316" rx="24" fill="url(#echo-wood)" stroke="#bb8b66"/>
      <rect x="28" y="20" width="664" height="290" rx="21" fill="#203f53" stroke="#8099a4" stroke-width="3"/>
      <path d="M38 166H682" stroke="#638491" stroke-width="2"/>
      <g fill="#e1b080">${[20, 700].flatMap((x) => [23, 307].map((y) => `<circle cx="${x}" cy="${y}" r="5"/>`)).join('')}</g>
      <g fill="#fff" font-size="25" font-weight="750"><text x="50" y="51">Vzor</text><text x="50" y="197">Tvoje tóny</text></g>
      ${start ? `<text x="666" y="196" text-anchor="end" fill="#bee1ea" font-size="20">Kruh tónů ↻ ${base.map((n) => n + (step ? direction * amount : 0)).join(' · ')}</text>` : ''}
      ${keys(target, targetLength, 56, '#f7bd4c')}${keys(current(), lengths(), 202, '#58e3cf')}
    </svg>`
    for (const [key, active] of Object.entries({ direction, start: beginning, beat })) {
      controls.querySelectorAll(`[data-echo-${key}]`).forEach((button) => {
        button.setAttribute('aria-pressed', Number(button.getAttribute('data-echo-' + key)) === active)
      })
    }
  }
  draw()
}
