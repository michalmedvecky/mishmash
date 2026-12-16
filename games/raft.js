const cargo = [
  { key: 'crate', label: 'Bedna', mass: 3, color: '#f5a94d', icon: '▦' },
  { key: 'stone', label: 'Kámen', mass: 2, color: '#a796e4', icon: '◆' },
  { key: 'basket', label: 'Košík', mass: 1, color: '#f58aa8', icon: '✿' },
]

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const values = { crate: -1, stone: -1, basket: 1 }
  const places = [
    [-1, 'Vlevo'],
    [0, 'Uprostřed'],
    [1, 'Vpravo'],
  ]
  const objective = [
    'Nakloň vor nejvýš o 1 bod.',
    'Vyvaž vor přesně a nech oba okraje volné.',
    'Vyvaž vor přesně a nech prostředek prázdný.',
  ][level]
  let timer
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  const draw = (tilt = 0, travelled = false) => {
    const boxes = cargo
      .map(({ key, mass, color, icon }, i) => {
        const x = 340 + values[key] * 123 + (i - 1) * 35
        return `<g transform="translate(${x} 135)"><rect width="37" height="48" rx="8" fill="${color}" stroke="#3b2852" stroke-width="3"/><text x="18.5" y="23" text-anchor="middle" font-size="21">${icon}</text><text x="18.5" y="40" text-anchor="middle" font-size="14" font-weight="800">${mass}</text></g>`
      })
      .join('')
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Vor se třemi kusy nákladu">
      <defs><linearGradient id="raft-water" x2="0" y2="1"><stop stop-color="#56cfe3"/><stop offset="1" stop-color="#197fae"/></linearGradient></defs>
      <rect width="720" height="330" fill="#c6f4f4"/><circle cx="602" cy="68" r="37" fill="#fff1a1"/>
      <path d="M0 166Q95 91 193 166Q276 98 390 176Q530 103 720 165V210H0Z" fill="#83d8aa"/>
      <path d="M0 204Q110 186 222 208T448 202T720 195V330H0Z" fill="url(#raft-water)"/>
      <path d="M25 263h119m52 29h145m68-50h106m48 41h110" stroke="#adf0f5" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <g transform="translate(${travelled ? 32 : 0} 0) rotate(${tilt} 360 202)">
      <rect x="145" y="178" width="430" height="34" rx="16" fill="#a15139" stroke="#502f3e" stroke-width="4"/>
      <path d="M154 185H564M177 196H548" stroke="#f6ad64" stroke-width="6" stroke-linecap="round"/>
      <path d="M276 180v29m168-29v29" stroke="#f5d69c" stroke-width="7"/>
      ${boxes}
      </g></svg>`
  }
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">${objective}</p>` +
    cargo
      .map(
        ({ key, label, mass }) =>
          `<label>${label} (${mass}) <select name="${key}">${places
            .map(
              ([value, name]) =>
                `<option value="${value}" ${value === values[key] ? 'selected' : ''}>${name}</option>`,
            )
            .join('')}</select></label>`,
      )
      .join('') +
    '<button type="button" class="primary">Pusť vor</button>'
  for (const { key } of cargo) {
    controls.querySelector(`[name="${key}"]`).addEventListener(
      'change',
      (event) => {
        values[key] = Number(event.target.value)
        change(key, values[key])
        draw()
      },
      { signal },
    )
  }
  controls.querySelector('button').addEventListener(
    'click',
    () => {
      const state = { ...values }
      const moment = cargo.reduce((sum, { key, mass }) => sum + state[key] * mass, 0)
      const both = Object.values(state).includes(-1) && Object.values(state).includes(1)
      const success =
        level === 0
          ? Math.abs(moment) <= 1
          : moment === 0 &&
            (level === 1
              ? Object.values(state).every((value) => value === 0)
              : both && !Object.values(state).includes(0))
      const direction = moment < 0 ? 'vlevo' : 'vpravo'
      busy(true)
      draw(moment * 4, success)
      timer = setTimeout(() => {
        finish(
          success,
          success
            ? `Hurá, vor pluje! Rozdíl mezi stranami je ${Math.abs(moment)}.`
            : moment
              ? `Vor se naklonil ${direction}. Rozdíl mezi stranami je ${Math.abs(moment)}.`
              : 'Vor je rovně. Zkus ještě splnit podmínku pro umístění nákladu.',
          state,
          { rozdíl: Math.abs(moment), náklon: moment ? direction : 'rovně' },
        )
      }, 420)
    },
    { signal },
  )
  draw()
}
