const maps = [
  {
    start: [0, 3],
    goal: [7, 3],
    key: [2, 0],
    rocks: [
      [1, 2],
      [3, 0],
      [3, 2],
      [4, 2],
      [4, 3],
      [6, 1],
    ],
  },
  {
    start: [0, 0],
    goal: [7, 2],
    key: [4, 3],
    rocks: [
      [1, 0],
      [1, 1],
      [3, 1],
      [3, 3],
      [5, 2],
      [6, 0],
      [6, 3],
    ],
  },
  {
    start: [0, 3],
    goal: [7, 0],
    key: [5, 3],
    rocks: [
      [1, 2],
      [2, 0],
      [2, 2],
      [3, 3],
      [4, 1],
      [5, 1],
      [6, 2],
      [7, 2],
    ],
  },
]
const directions = [
  ['up', '↑', 'Nahoru', 0, -1],
  ['down', '↓', 'Dolů', 0, 1],
  ['left', '←', 'Doleva', -1, 0],
  ['right', '→', 'Doprava', 1, 0],
]
const equal = (pair, x, y) => pair[0] === x && pair[1] === y
export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const { start, goal, key, rocks } = maps[level]
  const maxSteps = level === 2 ? 18 : 16
  const route = []
  let [x, y] = start
  let visited = []
  let hasKey = false
  const hint = document.createElement('p')
  hint.style.cssText = 'flex-basis:100%;margin:0;text-align:center'
  hint.textContent = `Sestav trasu ke schránce. Cestou seber zlatý klíč a vyhni se zátarasům. Máš nejvýš ${maxSteps} kroků.`
  controls.append(hint)
  const sequence = document.createElement('div')
  sequence.style.cssText =
    'flex-basis:100%;text-align:center;min-height:1.6em;font-weight:800;letter-spacing:.14em'
  sequence.setAttribute('aria-live', 'polite')
  controls.append(sequence)
  function update() {
    change('Trasa', route.map((direction) => direction[1]).join(' '))
    ;[x, y] = start
    visited = []
    hasKey = false
    draw()
  }
  directions.forEach((direction) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.direction = direction[0]
    button.textContent = direction[1]
    button.setAttribute('aria-label', direction[2])
    button.onclick = () => {
      if (route.length < maxSteps) {
        route.push(direction)
        update()
      }
    }
    controls.append(button)
  })
  const undo = document.createElement('button')
  undo.type = 'button'
  undo.textContent = 'Zpět'
  undo.onclick = () => {
    if (route.length) {
      route.pop()
      update()
    }
  }
  controls.append(undo)
  const clear = document.createElement('button')
  clear.type = 'button'
  clear.textContent = 'Smazat trasu'
  clear.onclick = () => {
    if (route.length) {
      route.length = 0
      update()
    }
  }
  controls.append(clear)
  const go = document.createElement('button')
  go.type = 'button'
  go.className = 'primary'
  go.textContent = 'Doruč dopis'
  controls.append(go)

  function draw() {
    sequence.textContent = route.length
      ? route.map((direction) => direction[1]).join(' ') + '　' + route.length + '/' + maxSteps
      : 'Vyber šipky pro trasu'
    const px = (i) => 90 + i * 77
    const py = (i) => 55 + i * 73
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa 8 sloupců a 4 řad. Pošťák je na políčku ${x + 1}, ${y + 1}. Schránka je na políčku ${goal[0] + 1}, ${goal[1] + 1}. Klíč je na políčku ${key[0] + 1}, ${key[1] + 1}. Překážky: ${rocks.map(([a, b]) => a + 1 + ', ' + (b + 1)).join('; ')}.">
      <defs><pattern id="post-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" stroke="#1b374e" fill="none"/></pattern>
      <pattern id="post-stripe" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><path d="M0 0v15" stroke="#f7bd4c" stroke-width="7" opacity=".8"/></pattern></defs>
      <rect width="720" height="330" rx="22" fill="#142b40"/><rect width="720" height="330" rx="22" fill="url(#post-grid)"/>
      ${Array.from({ length: 32 }, (_, i) => {
        const a = i % 8,
          b = Math.floor(i / 8)
        return `<rect x="${px(a) - 36}" y="${py(b) - 34}" width="72" height="68" rx="8" fill="${visited.some((pair) => equal(pair, a, b)) ? '#17675f' : equal(start, a, b) ? '#1f4f55' : '#203e52'}" stroke="#416274"/>
        <circle cx="${px(a) + 27}" cy="${py(b) + 24}" r="2" fill="#698ea0"/>`
      }).join('')}
      ${visited.length > 1 ? `<polyline points="${visited.map(([a, b]) => px(a) + ',' + py(b)).join(' ')}" fill="none" stroke="#51e1ce" stroke-width="3" stroke-dasharray="4 7" stroke-linecap="round"/>` : ''}
      ${rocks.map(([a, b]) => `<g transform="translate(${px(a)} ${py(b)})"><path d="M-23 23v-35m46 35v-35" stroke="#7695a6" stroke-width="4"/><rect x="-28" y="-16" width="56" height="27" rx="3" fill="#283540" stroke="#7993a1"/><rect x="-26" y="-14" width="52" height="23" rx="2" fill="url(#post-stripe)"/><circle cx="-24" cy="-19" r="4" fill="#f7bd4c"/><circle cx="24" cy="-19" r="4" fill="#f7bd4c"/></g>`).join('')}
      ${hasKey ? '' : `<g transform="translate(${px(key[0])} ${py(key[1])})" stroke="#f7bd4c" stroke-width="6" fill="none" stroke-linecap="round"><circle cx="-12" cy="0" r="9"/><path d="M-2 0H22m-4 0v9m-8-9v7"/></g>`}
      <g transform="translate(${px(goal[0])} ${py(goal[1])})"><path d="M0 5v22" stroke="#9abecc" stroke-width="7"/><rect x="-25" y="-21" width="50" height="34" rx="8" fill="#12a595" stroke="#64ddce" stroke-width="2"/><path d="M-15-9H15" stroke="#0e3542" stroke-width="5" stroke-linecap="round"/><circle cy="3" r="3" fill="#f7bd4c"/></g>
      <g transform="translate(${px(x)} ${py(y)})"><circle r="20" fill="#247a70" stroke="#104c53" stroke-width="3"/><rect x="-12" y="-8" width="24" height="16" rx="3" fill="#fff5c3"/><path d="m-11-6 11 8 11-8" fill="none" stroke="#ad794e" stroke-width="2"/></g>
    </svg>`
  }

  go.onclick = () => {
    busy(true)
    ;[x, y] = start
    visited = [[x, y]]
    hasKey = false
    draw()
    let index = 0
    const state = { Trasa: route.map((direction) => direction[1]).join(' ') || 'Prázdná' }
    let timer
    function done(success, feedback) {
      signal.removeEventListener('abort', stop)
      finish(success, feedback, state, {
        'Ušlé kroky': visited.length - 1,
        Klíč: hasKey ? 'sebraný' : 'na mapě',
      })
    }
    function stop() {
      clearTimeout(timer)
    }
    function step() {
      if (!route[index]) {
        done(
          equal(goal, x, y) && hasKey,
          !equal(goal, x, y)
            ? 'Pošťák nedošel ke schránce.'
            : hasKey
              ? 'Odemčeno. Dopis je ve schránce!'
              : 'Schránka je zamčená. Zastav se cestou pro klíč.',
        )
        return
      }
      const [, , , dx, dy] = route[index++]
      const a = x + dx,
        b = y + dy
      if (a < 0 || a > 7 || b < 0 || b > 3 || rocks.some((pair) => equal(pair, a, b))) {
        done(false, 'Bum! Pošťáka zastavila překážka nebo okraj mapy.')
        return
      }
      ;[x, y] = [a, b]
      visited.push([x, y])
      hasKey ||= equal(key, x, y)
      draw()
      timer = setTimeout(step, 185)
    }
    signal.addEventListener('abort', stop, { once: true })
    timer = setTimeout(step, 185)
  }
  draw()
}
