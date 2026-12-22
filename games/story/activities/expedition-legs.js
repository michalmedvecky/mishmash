// Simple interactive activities for expedition legs: fog-beam, detour-wind, detour-patch.
// Each activity fills stage+controls, fires onResult when done, and returns { ok, hint, cancel }.

function result(request, status, attempts, help = 'none') {
  return { version: request.version, runId: request.runId, game: request.game, status, attempts, help }
}

function beamActivity({ stage, controls, request, onResult, signal }) {
  const positions = [
    { label: 'Zleva', desc: 'Svíticí ze strany', correct: 0 },
    { label: 'Zepředu', desc: 'Čelně na kámen', correct: 1 },
    { label: 'Zleva nahoru', desc: 'Pod úhlem', correct: 2 },
  ]
  const correct = request.seed % 3
  let attempts = 0
  let done = false

  stage.innerHTML = `<div class="exped-lamp-stage" aria-live="polite">
    <svg viewBox="0 0 200 120" width="200" height="120" aria-hidden="true" style="display:block;margin:auto;overflow:visible">
      <rect x="60" y="30" width="80" height="60" rx="8" fill="#1a3a4a" stroke="#4a9cb0" stroke-width="2"/>
      <circle cx="100" cy="60" r="20" fill="#2c5a6a"/>
      <circle cx="100" cy="60" r="12" fill="#ffd36b" class="exped-lamp-bulb" id="bulb"/>
      <text x="100" y="105" text-anchor="middle" fill="#a0d4e0" font-size="12" font-family="sans-serif">Lampa</text>
    </svg>
    <div class="exped-notches" aria-label="Zárezy">
      <span class="exped-notch" id="n0">●</span>
      <span class="exped-notch" id="n1">●</span>
      <span class="exped-notch" id="n2">●</span>
    </div>
    <p class="exped-stage-hint" id="stage-msg"></p>
  </div>`

  controls.innerHTML = `<p>Vyzkoušej polohy lampy. Správná poloha odkryje všechny tři zárezy.</p>
    <div class="exped-actions" role="group" aria-label="Poloha lampy">
      ${positions.map((p, i) => `<button type="button" class="exped-btn primary" data-pos="${i}" aria-pressed="false">${p.label}</button>`).join('')}
    </div>`

  function reveal(show) {
    for (let i = 0; i < 3; i++) {
      stage.querySelector(`#n${i}`).style.color = show ? '#ffd36b' : '#1a3a4a'
    }
  }

  function pick(i) {
    if (done || signal.aborted) return
    attempts++
    controls.querySelectorAll('[data-pos]').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)))
    const msg = stage.querySelector('#stage-msg')
    if (i === correct) {
      done = true
      reveal(true)
      msg.textContent = 'Všechny tři zárezy jsou vidět!'
      controls.querySelectorAll('button').forEach(b => b.disabled = true)
      onResult(result(request, 'solved', attempts))
    } else {
      reveal(false)
      msg.textContent = 'Zárezy se neobjevily. Zkus jinou polohu.'
      onResult(result(request, 'retry', attempts))
    }
  }

  controls.addEventListener('click', e => {
    const btn = e.target.closest('[data-pos]')
    if (btn) pick(Number(btn.dataset.pos))
  }, { signal })

  return {
    ok: true,
    hint: () => positions[correct].desc + ' – stíny se víc protáhnou.',
    cancel: () => { done = true },
  }
}

function windActivity({ stage, controls, request, onResult, signal }) {
  const labels = ['Sever', 'Východ', 'Jih', 'Západ']
  const arrows = ['↑', '→', '↓', '←']
  const correct = request.seed % 4
  let angle = 0
  let attempts = 0
  let done = false

  function render() {
    const sailSvg = stage.querySelector('.exped-sail-arrow')
    if (sailSvg) sailSvg.style.transform = `rotate(${angle * 90}deg)`
    const lbl = stage.querySelector('#wind-dir')
    if (lbl) lbl.textContent = `Poloha: ${labels[angle]}`
  }

  stage.innerHTML = `<div class="exped-wind-stage" aria-live="polite">
    <svg viewBox="0 0 200 160" width="200" height="160" aria-hidden="true" style="display:block;margin:auto">
      <line x1="100" y1="20" x2="100" y2="140" stroke="#4a9cb0" stroke-width="4"/>
      <text x="30" y="45" fill="#81e7cd" font-size="12" font-family="sans-serif">~~ stuhy ~~</text>
      <text x="30" y="65" fill="#81e7cd" font-size="11" font-family="sans-serif" id="ribbon-hint">→ Vítr fouká na ${arrows[(correct + 2) % 4]}</text>
      <text class="exped-sail-arrow" x="100" y="110" text-anchor="middle" fill="#ffd36b"
        font-size="40" style="display:block;transform-origin:100px 100px;transition:transform .3s">⬆</text>
    </svg>
    <p id="wind-dir" style="text-align:center;color:#a0d4e0">Poloha: Sever</p>
    <p class="exped-stage-hint" id="stage-msg"></p>
  </div>`

  controls.innerHTML = `<p>Natač plachtu tak, aby tě vítr protáhl mezi útesy.</p>
    <div class="exped-actions">
      <button type="button" class="exped-btn" id="rotate-left">↶ Doleva</button>
      <button type="button" class="exped-btn" id="rotate-right">Doprava ↷</button>
    </div>
    <button type="button" class="exped-btn primary" id="confirm-wind" style="margin-top:8px">Potvrdit polohu</button>`

  controls.querySelector('#rotate-left').addEventListener('click', () => {
    if (done) return
    angle = (angle + 3) % 4
    render()
    stage.querySelector('#stage-msg').textContent = ''
  }, { signal })

  controls.querySelector('#rotate-right').addEventListener('click', () => {
    if (done) return
    angle = (angle + 1) % 4
    render()
    stage.querySelector('#stage-msg').textContent = ''
  }, { signal })

  controls.querySelector('#confirm-wind').addEventListener('click', () => {
    if (done || signal.aborted) return
    attempts++
    const msg = stage.querySelector('#stage-msg')
    if (angle === correct) {
      done = true
      msg.textContent = 'Plachta se napnula! Vítr tě táhne vpřed.'
      controls.querySelectorAll('button').forEach(b => b.disabled = true)
      onResult(result(request, 'solved', attempts))
    } else {
      msg.textContent = 'Plachta tě nezanáší správně. Zkus jiný úhel.'
      onResult(result(request, 'retry', attempts))
    }
  }, { signal })

  render()

  return {
    ok: true,
    hint: () => `Stuhy ukazují, odkud fouká vítr. Nastav plachtu do polohy ${labels[correct]}.`,
    cancel: () => { done = true },
  }
}

function patchActivity({ stage, controls, request, onResult, signal }) {
  const correct = request.seed % 4
  let rotation = 0
  let attempts = 0
  let done = false

  // Simple star shape - 5 arms, one narrower
  function patchPath(rot) {
    const r = rot * 90
    return `rotate(${r},100,100)`
  }

  function render() {
    const patch = stage.querySelector('#patch-shape')
    if (patch) patch.setAttribute('transform', patchPath(rotation))
    const lbl = stage.querySelector('#patch-rot')
    if (lbl) lbl.textContent = `Otočení: ${rotation * 90}°`
    stage.querySelector('#stage-msg').textContent = ''
  }

  stage.innerHTML = `<div class="exped-patch-stage" aria-live="polite">
    <svg viewBox="0 0 200 200" width="180" height="180" aria-hidden="true" style="display:block;margin:auto">
      <!-- Trhlina (hvězdicová) -->
      <polygon points="100,30 112,70 150,70 118,95 130,135 100,110 70,135 82,95 50,70 88,70"
        fill="none" stroke="#c0392b" stroke-width="3" stroke-dasharray="4,3"/>
      <text x="100" y="175" text-anchor="middle" fill="#c0392b" font-size="11" font-family="sans-serif">Trhlina</text>
      <!-- Záplata (mírně jiný tvar hvězdice) -->
      <g id="patch-shape" transform="rotate(0,100,100)" style="transition:transform .3s">
        <polygon points="100,35 110,72 148,68 118,93 128,130 100,112 72,130 82,93 52,68 90,72"
          fill="#ffd36b88" stroke="#ffd36b" stroke-width="2"/>
      </g>
    </svg>
    <p id="patch-rot" style="text-align:center;color:#a0d4e0">Otočení: 0°</p>
    <p class="exped-stage-hint" id="stage-msg"></p>
  </div>`

  controls.innerHTML = `<p>Přilož záplatu tak, aby zakryla celou trhlinu.</p>
    <div class="exped-actions">
      <button type="button" class="exped-btn" id="patch-left">↶ Otočit doleva</button>
      <button type="button" class="exped-btn" id="patch-right">Otočit doprava ↷</button>
    </div>
    <button type="button" class="exped-btn primary" id="confirm-patch" style="margin-top:8px">Přiložit záplatu</button>`

  controls.querySelector('#patch-left').addEventListener('click', () => {
    if (done) return; rotation = (rotation + 3) % 4; render()
  }, { signal })
  controls.querySelector('#patch-right').addEventListener('click', () => {
    if (done) return; rotation = (rotation + 1) % 4; render()
  }, { signal })

  controls.querySelector('#confirm-patch').addEventListener('click', () => {
    if (done || signal.aborted) return
    attempts++
    const msg = stage.querySelector('#stage-msg')
    if (rotation === correct) {
      done = true
      msg.textContent = 'Záplata sedí! Trhlina je zakrytá.'
      controls.querySelectorAll('button').forEach(b => b.disabled = true)
      onResult(result(request, 'solved', attempts))
    } else {
      msg.textContent = 'Úzký cíp trhliny není zakrytý. Zkus otočit záplatu.'
      onResult(result(request, 'retry', attempts))
    }
  }, { signal })

  render()

  return {
    ok: true,
    hint: () => 'Zkus otočit záplatu o čtvrt otáčky, aby zakryla i ten úzký cíp trhliny.',
    cancel: () => { done = true },
  }
}

export function mountExpeditionLeg({ variant, stage, controls, request, onResult, signal }) {
  const args = { stage, controls, request, onResult, signal }
  if (variant === 'fog-beam') return beamActivity(args)
  if (variant === 'detour-wind') return windActivity(args)
  if (variant === 'detour-patch') return patchActivity(args)
  return { ok: false }
}
