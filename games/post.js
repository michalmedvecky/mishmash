const maps = [
  {
    start: [0, 2],
    goal: [4, 2],
    rocks: [
      [1, 2],
      [3, 0],
      [3, 1],
    ],
  },
  {
    start: [0, 0],
    goal: [4, 3],
    rocks: [
      [1, 0],
      [1, 1],
      [3, 1],
      [3, 2],
    ],
  },
  {
    start: [0, 3],
    goal: [4, 0],
    rocks: [
      [1, 2],
      [2, 0],
      [2, 2],
      [3, 2],
      [3, 3],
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
  const { start, goal, rocks } = maps[level]
  const route = []
  let [x, y] = start
  let visited = []
  const sequence = document.createElement('div')
  sequence.style.cssText =
    'flex-basis:100%;text-align:center;min-height:1.6em;font-weight:800;letter-spacing:.14em'
  sequence.setAttribute('aria-live', 'polite')
  controls.append(sequence)
  function update() {
    change('Trasa', route.map((direction) => direction[1]).join(' '))
    ;[x, y] = start
    visited = []
    draw()
  }
  directions.forEach((direction) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.direction = direction[0]
    button.textContent = direction[1]
    button.setAttribute('aria-label', direction[2])
    button.onclick = () => {
      if (route.length < 16) {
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
      ? route.map((direction) => direction[1]).join(' ') + '　' + route.length + '/16'
      : 'Vyber šipky pro trasu'
    const px = (i) => 216 + i * 72
    const py = (i) => 57 + i * 72
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa 5 sloupců a 4 řad. Pošťák je na políčku ${x + 1}, ${y + 1}. Schránka je na políčku ${goal[0] + 1}, ${goal[1] + 1}. Překážky: ${rocks.map(([a, b]) => a + 1 + ', ' + (b + 1)).join('; ')}.">
      <rect width="720" height="330" rx="26" fill="#d4eee0"/>
      <path d="M18 275Q87 196 161 276M565 115Q626 27 703 102" fill="none" stroke="#abd3b6" stroke-width="14" stroke-linecap="round"/>
      ${Array.from({ length: 20 }, (_, i) => {
        const a = i % 5,
          b = Math.floor(i / 5)
        return `<rect x="${px(a) - 33}" y="${py(b) - 33}" width="66" height="66" rx="14" fill="${visited.some((pair) => equal(pair, a, b)) ? '#a6d9cd' : equal(start, a, b) ? '#bce6a0' : '#fff3d4'}"/>`
      }).join('')}
      ${rocks.map(([a, b]) => `<path transform="translate(${px(a)} ${py(b)})" d="M-23 13L-18-8-4-22 14-15 24 7 15 18-12 20Z" fill="#77868e" stroke="#516370" stroke-width="3"/>`).join('')}
      <g transform="translate(${px(goal[0])} ${py(goal[1])})"><path d="M0 5v22" stroke="#8a493b" stroke-width="7"/><rect x="-21" y="-17" width="42" height="27" rx="8" fill="#da533d"/><path d="M-14-6H14" stroke="#fff0d6" stroke-width="4" stroke-linecap="round"/></g>
      <g transform="translate(${px(x)} ${py(y)})"><circle r="20" fill="#247a70" stroke="#104c53" stroke-width="3"/><rect x="-12" y="-8" width="24" height="16" rx="3" fill="#fff5c3"/><path d="m-11-6 11 8 11-8" fill="none" stroke="#ad794e" stroke-width="2"/></g>
    </svg>`
  }

  go.onclick = () => {
    busy(true)
    ;[x, y] = start
    visited = [[x, y]]
    draw()
    let index = 0
    const state = { Trasa: route.map((direction) => direction[1]).join(' ') || 'Prázdná' }
    let timer
    function done(success, feedback) {
      signal.removeEventListener('abort', stop)
      finish(success, feedback, state, { 'Ušlé kroky': visited.length - 1 })
    }
    function stop() {
      clearTimeout(timer)
    }
    function step() {
      if (!route[index]) {
        done(
          equal(goal, x, y),
          equal(goal, x, y) ? 'Dopis je ve schránce!' : 'Tady schránka není. Kam bude další šipka?',
        )
        return
      }
      const [, , , dx, dy] = route[index++]
      const a = x + dx,
        b = y + dy
      if (a < 0 || a > 4 || b < 0 || b > 3 || rocks.some((pair) => equal(pair, a, b))) {
        done(false, 'Bum! Pošťáka zastavila překážka nebo okraj mapy.')
        return
      }
      ;[x, y] = [a, b]
      visited.push([x, y])
      draw()
      timer = setTimeout(step, 185)
    }
    signal.addEventListener('abort', stop, { once: true })
    timer = setTimeout(step, 185)
  }
  draw()
}
