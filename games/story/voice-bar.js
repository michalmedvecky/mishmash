// Three small buttons by the scene: replay or skip, voice on/off, captions on/off. It also hides written lines
// that are being heard. Hidden lines stay in the document for screen readers.
const svg = path => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`
const ICONS = {
  replay: svg('<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/><path d="M10.5 9.5v5l4-2.5z"/>'),
  skip: svg('<path d="M5 5l9 7-9 7zM18 5v14"/>'),
  voice: svg('<path d="M4 5h16v11h-9l-4 4v-4H4z"/><path d="M9 9v3M12 8v5M15 9v3"/>'),
  captions: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 12h5M13 12h5M6 15.5h8"/>'),
}

export function voiceBar(root, voice, signal) {
  const bar = document.createElement('div')
  bar.className = 'voice-bar'
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', 'Pipův hlas')
  const button = (html, onClick) => {
    const node = document.createElement('button')
    node.type = 'button'
    node.innerHTML = html
    node.addEventListener('click', onClick, { signal })
    bar.append(node)
    return node
  }
  const replay = button('', () => { if (voice.speaking) voice.stop(); else voice.replay() })
  const toggle = button(ICONS.voice, () => voice.setOn(!voice.on))
  const captions = button(ICONS.captions, () => voice.setCaptions(!voice.captions))
  const label = (node, text) => {
    node.setAttribute('aria-label', text)
    node.title = text
  }
  label(toggle, 'Pip mluví')
  label(captions, 'Titulky')

  let shown
  function sync() {
    bar.hidden = !voice.available
    root.querySelector('.hm')?.toggleAttribute('data-speaking', voice.speaking)
    if (shown !== voice.speaking) {
      shown = voice.speaking
      replay.innerHTML = shown ? ICONS.skip : ICONS.replay
      label(replay, shown ? 'Přeskočit Pipovu řeč' : 'Poslechnout Pipa znovu')
    }
    replay.disabled = !voice.speaking && !voice.canReplay
    toggle.setAttribute('aria-pressed', String(voice.on))
    captions.setAttribute('aria-pressed', String(voice.captions))
    for (const node of root.querySelectorAll('[data-line]')) {
      node.classList.toggle('voiced', !voice.needsText(node.dataset.line))
    }
  }
  const unwatch = voice.watch(sync)
  signal.addEventListener('abort', () => { unwatch(); voice.stop() }, { once: true })
  return { sync, attach(parent) { parent.append(bar); sync() } }
}
