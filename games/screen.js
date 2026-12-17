const root = document.documentElement
const toggle = document.querySelector('#fullscreen')
const active = () => document.fullscreenElement || document.webkitFullscreenElement
const enter = root.requestFullscreen || root.webkitRequestFullscreen
const leave = document.exitFullscreen || document.webkitExitFullscreen

function updateButton() {
  const title = active() ? 'Ukončit celou obrazovku' : 'Celá obrazovka'
  toggle.title = title
  toggle.setAttribute('aria-label', title)
  toggle.setAttribute('aria-pressed', String(!!active()))
  toggle.querySelector('path').setAttribute('d', active()
    ? 'M9 4V9H4M20 9H15V4M15 20V15H20M4 15H9V20'
    : 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15')
}
toggle.onclick = async () => {
  try {
    if (active()) await leave.call(document)
    else if (enter && leave) await enter.call(root)
    else throw new Error('unsupported')
  } catch {
    const note = document.createElement('dialog')
    note.innerHTML = '<p>Prohlížeč nepovolil celou obrazovku. Pokud nabízí „Přidat na plochu“, otevři hru z ikony na ploše.</p><form method="dialog"><button>Zavřít</button></form>'
    document.body.append(note)
    note.onclose = () => note.remove()
    note.showModal()
  }
}
document.addEventListener('fullscreenchange', updateButton)
document.addEventListener('webkitfullscreenchange', updateButton)
updateButton()

export function fitGame(game, signal) {
  const desk = game.querySelector('.desk')
  const controls = game.querySelector('#controls')
  const hint = game.querySelector('#clue')
  document.addEventListener('pointerdown', e => {
    if (!hint.contains(e.target)) hint.open = false
  }, { signal })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') hint.open = false
  }, { signal })
  for (const type of ['dragstart', 'selectstart', 'contextmenu']) {
    game.addEventListener(type, e => e.preventDefault(), { signal })
  }

  // Reserve the scene first. Only scale the instrument panel if its natural
  // height is larger than the space left by the current task and browser UI.
  const observer = new ResizeObserver(() => {
    const scale = Math.min(1, desk.clientHeight / Math.max(1, controls.offsetHeight))
    controls.style.transform = 'scale(' + scale + ')'
  })
  observer.observe(desk)
  observer.observe(controls)
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })
}
