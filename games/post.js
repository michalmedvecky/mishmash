import { sound } from './sound.js'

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
  {
    start: [0, 3],
    goal: [7, 0],
    key: [3, 0],
    rocks: [[1, 1], [5, 3], [4, 1], [2, 0], [5, 1], [1, 3], [5, 0], [3, 2], [7, 2]],
  },
  {
    start: [0, 1],
    goal: [6, 2],
    keys: [[4, 3], [3, 3]],
    rocks: [[4, 2], [2, 1], [7, 2], [4, 1], [3, 1], [7, 1], [5, 3], [2, 3], [1, 3]],
  },
  {
    start: [6, 2],
    goal: [7, 0],
    keys: [[3, 3], [0, 0], [1, 2]],
    rocks: [[7, 2], [7, 1], [5, 3], [4, 0], [5, 1], [1, 0], [3, 0], [2, 0], [4, 1]],
  },
]
const directions = [
  ['up', '↑', 'Nahoru', 0, -1],
  ['down', '↓', 'Dolů', 0, 1],
  ['left', '←', 'Doleva', -1, 0],
  ['right', '→', 'Doprava', 1, 0],
]
const routes = [
  [['.#...#.#', '###S#..G', '##...#D#', '.#....KA'], 13],
  [['.S....K.', '#K#DA##.', '..#.####', '#.#.G#.#'], 16],
  [['S.####..', 'A.D.B#.K', '####..EK', '#.#.G.##'], 17],
  [['.S.P....', '#...#..#', '#.K.##PG', '...###..'], 10],
  [['#.#.##.#', '##..##..', 'K..##.G.', 'SP..KP.#'], 12],
  [['#.#.PP.G', '#.K##K#Q', '#.SQ##.#', '.#.#....'], 16],
  [['#.....>.', '.>..#.#.', 'SK##...G', '#.###...'], 13],
  [['SK..K#..', '##.<####', '#....>.#', '#.##.#Gv'], 15],
  [['A.K#.#KP', '...##.G.', '^D##.##>', '..PS..##'], 19],
]
const routeHints = [
  'Seber klíč. Stoupni na tlačítko A a otevřeš závoru A.',
  'Otevři závoru A, seber oba klíče a doruč dopis.',
  'Tlačítka A a B otevřou stejně označené závory. Seber oba klíče.',
  'Seber klíč. Když vstoupíš do portálu 1, vyskočíš z druhého portálu 1.',
  'Portál 1 přenáší oběma směry. Seber oba klíče a dojdi ke schránce.',
  'Najdi cestu s oběma klíči. Portály spojují jen stejná čísla.',
  'Z políčka se šipkou můžeš pokračovat jen směrem šipky. Seber klíč.',
  'Seber oba klíče. Šipka na dlaždici určuje, kam se pošťák vydá dál.',
  'Seber oba klíče. Tlačítko otevře závoru, portál tě přenese a šipka určí další krok.',
]
const exitDirection = { '^': 'up', 'v': 'down', '<': 'left', '>': 'right' }
const switchName = { A: 'A', B: 'B', D: 'A', E: 'B' }
const portalName = { P: 1, Q: 2 }
const features = { A: 'tlačítko A', B: 'tlačítko B', D: 'závora A', E: 'závora B',
  P: 'portál 1', Q: 'portál 2', '^': 'šipka nahoru', v: 'šipka dolů', '<': 'šipka doleva', '>': 'šipka doprava' }
const featureColor = { A: '#99ed8e', B: '#f5ae94', P: '#d8b8ff', Q: '#8de8f8' }
const equal = (pair, x, y) => pair[0] === x && pair[1] === y

function routeMap([rows, steps]) {
  const cells = rows.flatMap((row, y) => [...row].map((tile, x) => ({ tile, x, y })))
  const at = (tile) => cells.filter((cell) => cell.tile === tile).map(({ x, y }) => [x, y])
  return {
    start: at('S')[0], goal: at('G')[0], keys: at('K'), rocks: at('#'), steps,
    tiles: cells.filter(({ tile }) => Object.hasOwn(features, tile)),
  }
}

function drawTile({ tile, x, y }, px, py, enabled) {
  const label = switchName[tile]
  const color = featureColor[label || tile] || '#ffe588'
  const text = (value, fill = '#172d40') => `<text y="8" text-anchor="middle" fill="${fill}" font-size="24" font-weight="800">${value}</text>`
  let shape
  if (tile === 'A' || tile === 'B') {
    shape = `<ellipse cy="7" rx="24" ry="17" fill="#16293a"/>
      <circle r="19" fill="${enabled.has(label) ? '#edf9e1' : color}" stroke="${color}" stroke-width="3"/>${text(label)}`
  } else if (label) {
    shape = `<path d="M-25 23v-46m50 46v-46" stroke="${color}" stroke-width="5"/>
      ${enabled.has(label)
        ? `<path d="M-24-17h19m11 0h19" stroke="${color}" stroke-width="6"/>`
        : `<rect x="-25" y="-17" width="50" height="34" rx="5" fill="${color}"/>${text(label)}`}`
  } else if (portalName[tile]) {
    shape = `<ellipse rx="23" ry="27" fill="#202644" stroke="${color}" stroke-width="5"/>
      <ellipse rx="29" ry="31" fill="none" stroke="${color}" stroke-dasharray="3 7"/>${text(portalName[tile], color)}`
  } else {
    const angle = { '^': 0, '>': 90, v: 180, '<': 270 }[tile]
    shape = `<rect x="-25" y="-25" width="50" height="50" rx="10" fill="#61503e" stroke="${color}"/>
      <path d="M0 16v-29m-12 11 12-12 12 12" transform="rotate(${angle})" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  return `<g transform="translate(${px(x)} ${py(y)})">${shape}</g>`
}

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const advanced = level >= maps.length
  const { start, goal, key, keys = [key], rocks, tiles = [], steps } = advanced
    ? routeMap(routes[level - maps.length])
    : maps[level]
  const maxSteps = steps ?? [16, 16, 18, 18, 19, 21][level]
  const route = []
  let [x, y] = start
  let visited = []
  let trails = []
  let jump
  let scene
  const enabled = new Set()
  const collected = new Set()
  const hint = document.createElement('p')
  hint.textContent = advanced ? routeHints[level - maps.length]
    : `Sestav trasu ke schránce. Cestou seber ${keys.length === 1 ? 'zlatý klíč' : 'všechny zlaté klíče'} a vyhni se zátarasům.`
  controls.append(hint)

  const pad = document.createElement('div')
  pad.className = 'post-pad'
  pad.setAttribute('role', 'group')
  pad.setAttribute('aria-label', 'Směry trasy')
  const panel = document.createElement('div')
  panel.className = 'post-panel'
  panel.innerHTML = `
    <div class="post-route">
      <div class="post-route-head"><strong>Trasa</strong><span class="post-count"></span></div>
      <div class="post-sequence"></div>
    </div>
    <div class="post-actions"></div>`
  const sequence = panel.querySelector('.post-sequence')
  const count = panel.querySelector('.post-count')
  const actions = panel.querySelector('.post-actions')
  sequence.setAttribute('aria-live', 'polite')
  sequence.setAttribute('aria-atomic', 'true')
  controls.append(pad, panel)

  function updateRoute() {
    count.textContent = `${route.length} / ${maxSteps} kroků`
    sequence.innerHTML = route.length
      ? route.map((direction) => `<span class="post-step">${direction[1]}</span>`).join(' ')
      : 'Vyber šipky pro trasu'
    undo.disabled = clear.disabled = route.length === 0
  }

  function update() {
    change('Trasa', route.map((direction) => direction[1]).join(' '))
    ;[x, y] = start
    visited = []
    trails = []
    jump = undefined
    enabled.clear()
    collected.clear()
    updateRoute()
    draw()
  }
  directions.forEach((direction) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.direction = direction[0]
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>'
    button.setAttribute('aria-label', direction[2])
    button.onclick = () => {
      if (route.length < maxSteps) {
        route.push(direction)
        update()
      }
    }
    pad.append(button)
  })
  const undo = document.createElement('button')
  undo.type = 'button'
  undo.textContent = 'Zpět o krok'
  undo.onclick = () => {
    if (route.length) {
      route.pop()
      update()
    }
  }
  const clear = document.createElement('button')
  clear.type = 'button'
  clear.textContent = 'Smazat trasu'
  clear.onclick = () => {
    if (route.length) {
      route.length = 0
      update()
    }
  }
  const go = document.createElement('button')
  go.type = 'button'
  go.className = 'primary'
  go.textContent = 'Doruč dopis'
  actions.append(undo, clear, go)

  function draw() {
    const px = (i) => 90 + i * 77
    const py = (i) => 55 + i * 73
    const description = `Mapa 8 sloupců a 4 řad. Pošťák je na políčku ${x + 1}, ${y + 1}. Schránka je na políčku ${goal[0] + 1}, ${goal[1] + 1}. Klíče jsou na políčkách ${keys.map(([a, b]) => a + 1 + ", " + (b + 1)).join("; ")}. Překážky: ${rocks.map(([a, b]) => a + 1 + ', ' + (b + 1)).join('; ')}. ${tiles.map(({ tile, x, y }) => `${features[tile]} na políčku ${x + 1}, ${y + 1}`).join('. ')}`
    if (scene) {
      scene.draw({ x, y, visited, trails, jump, enabled, collected, description })
      return
    }
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${description}">
      <defs><linearGradient id="post-paving" x2="0%" y2="100%"><stop stop-color="#294b5c"/><stop offset="1" stop-color="#1b374a"/></linearGradient><pattern id="post-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" stroke="#1b374e" fill="none"/></pattern>
      <pattern id="post-stripe" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><path d="M0 0v15" stroke="#f7bd4c" stroke-width="7" opacity=".8"/></pattern></defs>
      <rect width="720" height="330" rx="22" fill="#142b40"/><rect width="720" height="330" rx="22" fill="url(#post-grid)"/>
      ${Array.from({ length: 32 }, (_, i) => {
        const a = i % 8,
          b = Math.floor(i / 8)
        return `<rect x="${px(a) - 36}" y="${py(b) - 34}" width="72" height="68" rx="8" fill="${visited.some((pair) => equal(pair, a, b)) ? '#17675f' : equal(start, a, b) ? '#1f4f55' : 'url(#post-paving)'}" stroke="#416274"/>
        <path d="M${px(a) - 27} ${py(b) + 19}h14m-14 5h8" stroke="#81a5ad" stroke-opacity=".22" stroke-linecap="round"/><circle cx="${px(a) + 27}" cy="${py(b) + 24}" r="2" fill="#698ea0"/>`
      }).join('')}
      ${trails.map((trail) => `<polyline points="${trail.map(([a, b]) => px(a) + ',' + py(b)).join(' ')}" fill="none" stroke="#51e1ce" stroke-width="3" stroke-dasharray="4 7" stroke-linecap="round"/>`).join('')}
      ${rocks.map(([a, b]) => `<g transform="translate(${px(a)} ${py(b)})"><path d="M-23 23v-35m46 35v-35" stroke="#7695a6" stroke-width="4"/><rect x="-28" y="-16" width="56" height="27" rx="3" fill="#283540" stroke="#7993a1"/><rect x="-26" y="-14" width="52" height="23" rx="2" fill="url(#post-stripe)"/><circle cx="-24" cy="-19" r="4" fill="#f7bd4c"/><circle cx="24" cy="-19" r="4" fill="#f7bd4c"/></g>`).join('')}
      ${tiles.map((feature) => drawTile(feature, px, py, enabled)).join('')}
      ${jump ? [jump.from, jump.to].filter(Boolean).map(({ x, y, tile }) =>
        `<circle cx="${px(x)}" cy="${py(y)}" r="32" fill="none" stroke="${featureColor[tile]}" stroke-width="5"/>`
      ).join('') : ''}
      ${keys.filter((key) => !collected.has(key)).map(([a, b]) => `<g transform="translate(${px(a)} ${py(b)})" stroke="#f7bd4c" stroke-width="6" fill="none" stroke-linecap="round"><circle cx="-12" cy="0" r="9"/><path d="M-2 0H22m-4 0v9m-8-9v7"/></g>`).join('')}
      <g transform="translate(${px(goal[0])} ${py(goal[1])})"><ellipse cy="28" rx="26" ry="5" fill="#112d3b" opacity=".8"/><path d="M0 5v22" stroke="#9abecc" stroke-width="7"/><rect x="-25" y="-21" width="50" height="34" rx="8" fill="#12a595" stroke="#64ddce" stroke-width="2"/><path d="M-15-9H15" stroke="#0e3542" stroke-width="5" stroke-linecap="round"/><circle cy="3" r="3" fill="#f7bd4c"/></g>
      <g transform="translate(${px(x)} ${py(y)})"><circle r="20" fill="#247a70" stroke="#104c53" stroke-width="3"/><rect x="-12" y="-8" width="24" height="16" rx="3" fill="#fff5c3"/><path d="m-11-6 11 8 11-8" fill="none" stroke="#ad794e" stroke-width="2"/></g>
    </svg>`
  }

  go.onclick = () => {
    updateRoute()
    busy(true)
    ;[x, y] = start
    visited = [[x, y]]
    trails = [[[x, y]]]
    jump = undefined
    enabled.clear()
    collected.clear()
    draw()
    let index = 0
    const state = { Trasa: route.map((direction) => direction[1]).join(' ') || 'Prázdná' }
    let timer
    function done(success, feedback) {
      signal.removeEventListener('abort', stop)
      finish(success, feedback, state, {
        'Ušlé kroky': visited.length - 1,
        ...(keys.length === 1
          ? { Klíč: collected.size ? 'sebraný' : 'na mapě' }
          : { Klíče: `${collected.size}/${keys.length}` }),
      })
    }
    function stop() {
      clearTimeout(timer)
    }
    function step() {
      if (!route[index]) {
        const hasKey = collected.size === keys.length
        done(
          equal(goal, x, y) && hasKey,
          !equal(goal, x, y)
            ? 'Pošťák nedošel ke schránce.'
            : hasKey
              ? 'Odemčeno. Dopis je ve schránce!'
              : 'Schránka je zamčená. Zkontroluj, jestli máš všechny klíče.',
        )
        return
      }
      sequence.children[index - 1]?.removeAttribute('aria-current')
      const current = sequence.children[index]
      current.setAttribute('aria-current', 'step')
      const [direction, , , dx, dy] = route[index++]
      const a = x + dx,
        b = y + dy
      const exit = exitDirection[tiles.find((cell) => cell.x === x && cell.y === y)?.tile]
      const entered = tiles.find((cell) => cell.x === a && cell.y === b)
      const tile = entered?.tile
      const label = switchName[tile]
      let blocked
      if (exit && exit !== direction) blocked = 'Dlaždice pustí pošťáka jen směrem své šipky.'
      else if ((tile === 'D' || tile === 'E') && !enabled.has(label))
        blocked = `Závora ${label} je zavřená. Nejdřív stoupni na tlačítko ${label}.`
      else if (a < 0 || a > 7 || b < 0 || b > 3 || rocks.some((pair) => equal(pair, a, b)))
        blocked = 'Bum! Pošťáka zastavila překážka nebo okraj mapy.'
      if (blocked) {
        current.classList.add('blocked')
        done(false, advanced ? `Krok ${index}. ${blocked}` : `Bum! V kroku ${index} pošťáka zastavila překážka nebo okraj mapy.`)
        return
      }
      ;[x, y] = [a, b]
      trails.at(-1).push([x, y])
      jump = undefined
      if (tile === 'A' || tile === 'B') enabled.add(label)
      if (portalName[tile]) {
        const other = tiles.find((cell) => cell !== entered && cell.tile === tile)
        jump = { from: entered, to: other }
        ;[x, y] = [other.x, other.y]
        trails.push([[x, y]])
      }
      visited.push([x, y])
      const before = collected.size
      for (const key of keys) if (equal(key, x, y)) collected.add(key)
      if (jump) sound('portal')
      if (collected.size > before) sound('key')
      else if (!jump) sound('step')
      draw()
      timer = setTimeout(step, 185)
    }
    signal.addEventListener('abort', stop, { once: true })
    timer = setTimeout(step, 185)
  }
  updateRoute()
  draw()
  import('./post-scene.js').then(({ mountPostScene }) => {
    if (signal.aborted) return
    scene = mountPostScene(stage, { start, goal, keys, rocks, tiles }, signal, () => {
      scene = undefined
      if (!signal.aborted) draw()
    })
    draw()
  }).catch(() => {
    if (!signal.aborted) {
      scene?.dispose()
      scene = undefined
      draw()
    }
  })
}
