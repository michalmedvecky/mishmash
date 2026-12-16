const goals = [
  [0, 3],
  [1, 2, 4],
  [0, 2, 4],
]
const letters = ['A', 'B', 'C', 'D', 'E']
const stems = ['#6b4db3', '#d96347', '#d48b22', '#b94981', '#176a81']
export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const goal = goals[level]
  const gates = letters.map(() => false)
  let watered = []
  const buttons = letters.map((letter, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.gate = letter
    button.onclick = () => {
      gates[i] = !gates[i]
      watered = []
      change('Stavidlo ' + letter, gates[i] ? 'otevřené' : 'zavřené')
      draw()
    }
    controls.append(button)
    return button
  })
  const go = document.createElement('button')
  go.className = 'primary'
  go.textContent = 'Pusť vodu'
  controls.append(go)
  function draw() {
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Zlatě orámované záhony ${goal.map((i) => letters[i]).join(', ')} potřebují vodu.">
      <rect width="720" height="330" rx="26" fill="#e1edb8"/>
      <path d="M75 85H645" stroke="#99846b" stroke-width="37" stroke-linecap="round"/>
      <path d="M75 85H645" stroke="#5abcdf" stroke-width="23" stroke-linecap="round"/>
      <ellipse cx="67" cy="85" rx="38" ry="33" fill="#3697c6"/><path d="M48 80q14-10 30 0m-26 13q10-6 20 0" fill="none" stroke="#d4f4ff" stroke-width="4" stroke-linecap="round"/>
      ${letters
        .map((letter, i) => {
          const x = 172 + i * 106
          const on = watered.includes(i)
          return `<path d="M${x} 94V220" stroke="#ac9678" stroke-width="22"/>
          <path data-stream="${i}" d="M${x} 94V220" stroke="${on ? '#5abcdf' : 'transparent'}" stroke-width="12"/>
          <rect x="${x - 24}" y="119" width="48" height="12" rx="5" fill="${gates[i] ? '#237e64' : '#7b4536'}" transform="rotate(${gates[i] ? -38 : 0} ${x} 125)"/>
          <rect x="${x - 41}" y="207" width="82" height="89" rx="16" fill="${on ? '#836358' : '#ac7858'}" stroke="${goal.includes(i) ? '#f5bc39' : '#8ca677'}" stroke-width="7"/>
          <path d="M${x} 263v-31m0 22q-9-13-17-10m17 6q12-14 17-11" stroke="#a9df76" stroke-width="5" fill="none" stroke-linecap="round"/>
          ${on ? `<circle cx="${x}" cy="227" r="13" fill="${stems[i]}"/><circle cx="${x}" cy="227" r="5" fill="#ffe38b"/>` : `<circle cx="${x}" cy="231" r="5" fill="${stems[i]}"/>`}
          <text x="${x}" y="282" text-anchor="middle" fill="white" font-size="18" font-weight="800">${letter}</text>`
        })
        .join('')}
    </svg>`
    buttons.forEach((button, i) => {
      button.textContent = letters[i] + (gates[i] ? ' · otevřeno' : ' · zavřeno')
      button.setAttribute('aria-pressed', gates[i])
    })
  }
  go.onclick = () => {
    busy(true)
    watered = gates.flatMap((open, i) => (open ? [i] : []))
    draw()
    watered.forEach((i) =>
      stage
        .querySelector(`[data-stream="${i}"]`)
        .animate([{ strokeDasharray: '0 130' }, { strokeDasharray: '130 0' }], 620),
    )
    const enough = goal.filter((i) => watered.includes(i)).length
    const extra = watered.length - enough
    const success = enough === goal.length && extra === 0
    const stop = () => clearTimeout(timeout)
    const timeout = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      finish(
        success,
        success
          ? 'Všechny zlaté záhony rozkvetly!'
          : extra
            ? 'Voda zabloudila i do záhonu bez zlatého okraje.'
            : 'Některé zlaté záhony pořád čekají na vodu.',
        Object.fromEntries(
          letters.map((letter, i) => ['Stavidlo ' + letter, gates[i] ? 'otevřené' : 'zavřené']),
        ),
        { 'Zalité zlaté záhony': enough, 'Zalité ostatní záhony': extra },
      )
    }, 650)
    signal.addEventListener('abort', stop, { once: true })
  }
  draw()
}
