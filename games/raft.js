const cargo = [
  { key: 'crate', label: 'Bedna', mass: 3, color: '#f7bd4c', icon: '▦' },
  { key: 'stone', label: 'Kámen', mass: 2, color: '#95b8c5', icon: '◆' },
  { key: 'basket', label: 'Košík', mass: 1, color: '#12a595', icon: '✿' },
]

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const values = { crate: -2, stone: -1, basket: 1 }
  const slots = [-3, -2, -1, 1, 2, 3]
  const places = slots.map((slot) => [slot, `${slot < 0 ? 'Vlevo' : 'Vpravo'} · ${Math.abs(slot)}`])
  const anchor = [0, 0, 4, -4, 3, -5][level]
  const objective = [
    'Bedna musí napravo. Rozlož každý kus na jiné místo a vyvaž vor s rozdílem nejvýš 1 bod.',
    'Kámen musí nalevo. Rozlož každý kus na jiné místo a vyvaž vor přesně.',
    'Kotva vpravo přidává 4 body. Rozlož každý kus na jiné místo a vyvaž vor přesně.',
    'Kotva vlevo přidává 4 body. Košík patří na pravé místo 3. Vyvaž vor přesně.',
    'Kotva vpravo přidává 3 body. Bedna patří vlevo, kámen vpravo. Vyvaž vor přesně.',
    'Kotva vlevo přidává 5 bodů. Kámen patří na levé místo 2 a košík vpravo. Vyvaž vor přesně.',
  ][level]
  let timer
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  const draw = (tilt = 0, travelled = false) => {
    const boxes = cargo
      .map(({ key, mass, color, icon }, i) => {
        const x = 338 + values[key] * 68 + (i - 1) * 8
        return `<g transform="translate(${x} 135)"><rect width="37" height="48" rx="8" fill="${color}" stroke="#142b40" stroke-width="3"/><text x="18.5" y="20" text-anchor="middle" font-size="21">${icon}</text><text x="18.5" y="43" text-anchor="middle" font-size="21" font-weight="800">${mass}</text></g>`
      })
      .join('')
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Vor se třemi kusy nákladu">
      <defs><pattern id="raft-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#87cace" stroke-opacity=".16"/></pattern><linearGradient id="raft-sky" x2="0%" y2="100%"><stop stop-color="#132c46"/><stop offset="1" stop-color="#507a83"/></linearGradient><linearGradient id="raft-water" x2="0%" y2="100%"><stop stop-color="#1c7585"/><stop offset="1" stop-color="#142b40"/></linearGradient></defs>
      <rect width="720" height="330" fill="url(#raft-sky)"/><circle cx="602" cy="68" r="37" fill="#f7bd4c"/>
      <circle cx="602" cy="68" r="52" fill="none" stroke="#f7bd4c" stroke-opacity=".34"/><path d="M89 71q9-9 18 0q9-9 18 0m18 18q7-7 14 0q7-7 14 0" fill="none" stroke="#bce0d4" stroke-width="2" stroke-linecap="round"/><path d="M0 166Q95 91 193 166Q276 98 390 176Q530 103 720 165V210H0Z" fill="#23495a"/>
      <path d="M0 204Q110 186 222 208T448 202T720 195V330H0Z" fill="url(#raft-water)"/>
      <path d="M25 263h119m52 29h145m68-50h106m48 41h110" stroke="#52b2b7" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <rect width="720" height="330" fill="url(#raft-grid)"/><path d="M37 99h35m-17-17v34m597 12h35m-17-17v34" stroke="#6babb6" opacity=".7"/><g transform="translate(${travelled ? 32 : 0} 0) rotate(${tilt} 360 202)">
      <rect x="121" y="178" width="478" height="34" rx="16" fill="#a15139" stroke="#142b40" stroke-width="4"/>
      <path d="M154 185H564M177 196H548" stroke="#f6ad64" stroke-width="6" stroke-linecap="round"/>
      <path d="M125 180v29m470-29v29" stroke="#f5d69c" stroke-width="7"/>
      ${slots.map((slot) => `<g transform="translate(${360 + slot * 68} 0)"><circle cy="194" r="13" fill="#142b40"/><text y="201" text-anchor="middle" fill="#f7bd4c" font-size="21" font-weight="800">${Math.abs(slot)}</text></g>`).join('')}
      <path d="M360 178v34" stroke="#f7bd4c" stroke-width="4"/>
      ${anchor ? `<g transform="translate(${anchor < 0 ? 99 : 618} 0)" stroke="#f7bd4c" stroke-width="5" fill="none"><path d="M0 170v60m-13-15q13 20 26 0m-21-26h16"/><text y="156" text-anchor="middle" fill="#f7bd4c" stroke="none" font-size="22" font-weight="800">+${Math.abs(anchor)}</text></g>` : ''}
      ${boxes}
      </g></svg>`
  }
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">${objective} ${level >= 3 ? 'Každý kus patří na jiné místo. ' : ''}Vynásob hmotnost číslem místa. Sečti každou stranu zvlášť.</p>` +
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
      const left = Math.max(0, -anchor) + cargo.reduce((sum, { key, mass }) => sum + Math.max(0, -state[key]) * mass, 0)
      const right = Math.max(0, anchor) + cargo.reduce((sum, { key, mass }) => sum + Math.max(0, state[key]) * mass, 0)
      const moment = right - left
      const distinct = new Set(Object.values(state)).size === cargo.length
      const assignmentError = [
        state.crate <= 0 && 'Přesuň bednu doprava.',
        state.stone >= 0 && 'Přesuň kámen doleva.',
        false,
        state.basket !== 3 && 'Přesuň košík na pravé místo 3.',
        (state.crate >= 0 || state.stone <= 0) && 'Dej bednu vlevo a kámen vpravo.',
        (state.stone !== -2 || state.basket <= 0) && 'Dej kámen na levé místo 2 a košík vpravo.',
      ][level]
      const success = distinct && !assignmentError && Math.abs(moment) <= (level === 0 ? 1 : 0)
      const measured = `Vlevo ${left} bodů, vpravo ${right}. `
      const direction = moment < 0 ? 'vlevo' : 'vpravo'
      busy(true)
      draw(Math.max(-22, Math.min(22, moment * 3)), success)
      timer = setTimeout(() => {
        finish(
          success,
          measured +
            (success
              ? 'Vor vyplul.'
              : !distinct
                ? 'Dva kusy jsou na stejném místě. Přesuň jeden z nich.'
                : assignmentError
                  ? assignmentError
                  : `Vor se sklání ${direction}. Na té straně zkus posunout náklad blíž ke středu.`),
          state,
          { vlevo: left, vpravo: right, rozdíl: Math.abs(moment), náklon: moment ? direction : 'rovně' },
        )
      }, 420)
    },
    { signal },
  )
  draw()
}
