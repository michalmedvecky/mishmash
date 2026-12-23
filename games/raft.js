import { raftScene } from './raft-scene.js'
import { lensIcon } from './home/icons.js'

const cargo = [
  { key: 'crate', label: 'Bedna', mass: 3, color: '#f7bd4c', icon: '▦' },
  { key: 'stone', label: 'Kámen', mass: 2, color: '#95b8c5', icon: '◆' },
  { key: 'basket', label: 'Košík', mass: 1, color: '#12a595', icon: '✿' },
]
const river = [
  { tank: 1, lock: [0, -3] },
  { tank: -1, lock: [1, -2] },
  { tank: 2, lock: [2, -1] },
  { current: [-2, 1] },
  { current: [1, -3] },
  { current: [-1, 3] },
  { current: [1], shallow: 1, limit: 2 },
  { current: [-3], shallow: -1, limit: 2 },
  { tank: -2, current: [-3, -2], shallow: 1, limit: 3 },
]
const side = (value) => value < 0 ? 'vlevo' : 'vpravo'
const position = (value) => `${side(value)} na místo ${Math.abs(value)}`
const push = (value) => `${side(value)} +${Math.abs(value)}`
const reach = ['Zátoka', 'Peřej']

export function mount({ stage, controls, level, change, finish, busy, signal, storyLens = false }) {
  const section = river[level - 6]
  const values = { crate: -2, stone: -1, basket: 1 }
  const slots = [-3, -2, -1, 1, 2, 3]
  const { current = [0], tank, shallow, limit, lock } = section ?? {}
  const twoReaches = current.length === 2
  let ballast = 0
  let nextBasket = 1
  let preview = 0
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
  // In the story the basket is the lens, so the task text has to name it that way.
  const named = (text) => storyLens ? text.replace('Košík patří', 'Čočka patří').replace('a košík', 'a čočka').replace('Přesuň košík', 'Přesuň čočku') : text
  const render = raftScene(stage, signal, { cargo, slots, anchor, tank, shallow, limit, storyLens })
  let timer
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  const draw = (tilt = 0, travelled = false, phase = preview) => {
    const boxes = cargo
      .map(({ key, mass, color, icon }, i) => {
        const slot = phase && key === 'basket' ? nextBasket : values[key]
        const x = 338 + slot * 68 + (i - 1) * 8
        const mark = storyLens && key === 'basket'
          ? lensIcon(25, 6, 0)
          : `<text x="18.5" y="20" text-anchor="middle" font-size="21">${icon}</text>`
        return `<g transform="translate(${x} 135)"><rect width="37" height="48" rx="8" fill="${color}" stroke="#142b40" stroke-width="3"/>${mark}<text x="18.5" y="43" text-anchor="middle" font-size="21" font-weight="800">${mass}</text></g>`
      })
      .join('')
    const force = current[phase]
    render?.({
      positions: cargo.map(({ key }) => phase && key === 'basket' ? nextBasket : values[key]),
      ballast, tilt, travelled,
      current: section && force ? `${reach[phase]} · ${force < 0 ? '←' : '→'} +${Math.abs(force)}` : '',
    })
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Vor se třemi kusy nákladu${storyLens ? ' včetně čočky' : ''}${section ? `. ${reach[phase]}${force ? ', proud přidává body ' + push(force) : ''}${tank ? ', voda v nádrži ' + ballast : ''}${shallow ? ', mělčina ' + side(shallow) : ''}` : ''}">
      <defs><pattern id="raft-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#87cace" stroke-opacity=".16"/></pattern><linearGradient id="raft-sky" x2="0%" y2="100%"><stop stop-color="#132c46"/><stop offset="1" stop-color="#507a83"/></linearGradient><linearGradient id="raft-water" x2="0%" y2="100%"><stop stop-color="#1c7585"/><stop offset="1" stop-color="#142b40"/></linearGradient></defs>
      <rect width="720" height="330" fill="url(#raft-sky)"/><circle cx="602" cy="68" r="37" fill="#f7bd4c"/>
      <circle cx="602" cy="68" r="52" fill="none" stroke="#f7bd4c" stroke-opacity=".34"/><path d="M89 71q9-9 18 0q9-9 18 0m18 18q7-7 14 0q7-7 14 0" fill="none" stroke="#bce0d4" stroke-width="2" stroke-linecap="round"/><path d="M0 166Q95 91 193 166Q276 98 390 176Q530 103 720 165V210H0Z" fill="#23495a"/>
      <path d="M0 204Q110 186 222 208T448 202T720 195V330H0Z" fill="url(#raft-water)"/>
      <path d="M25 263h119m52 29h145m68-50h106m48 41h110" stroke="#52b2b7" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <rect width="720" height="330" fill="url(#raft-grid)"/><path d="M37 99h35m-17-17v34m597 12h35m-17-17v34" stroke="#6babb6" opacity=".7"/>
      ${section && force ? `<g transform="translate(360 56)"><rect x="-155" y="-24" width="310" height="46" rx="22" fill="#122b40" stroke="#8bebf2"/>
        <text y="8" text-anchor="middle" fill="#d5faff" font-size="24" font-weight="800">${reach[phase]} · ${force < 0 ? '←' : '→'} +${Math.abs(force)}</text></g>` : ''}
      ${shallow ? `<g transform="translate(${shallow < 0 ? 121 : 599} 236)">
        <path d="m-78 27 14-29 25 7 11 22m9 0 21-40 29 9 10 31m4 0 14-24 19 2 14 22" fill="#a88a6d" stroke="#564d56" stroke-width="3"/>
        <rect x="-91" y="34" width="182" height="38" rx="18" fill="#302b3e" stroke="#f1c291"/>
        <text y="61" text-anchor="middle" fill="#fff1d2" font-size="22" font-weight="800">Mělčina · max. ${limit}</text></g>` : ''}
      <g transform="translate(${travelled ? 32 : 0} 0) rotate(${tilt} 360 202)">
      <rect x="121" y="178" width="478" height="34" rx="16" fill="#a15139" stroke="#142b40" stroke-width="4"/>
      <path d="M154 185H564M177 196H548" stroke="#f6ad64" stroke-width="6" stroke-linecap="round"/>
      <path d="M125 180v29m470-29v29" stroke="#f5d69c" stroke-width="7"/>
      ${slots.map((slot) => `<g transform="translate(${360 + slot * 68} 0)"><circle cy="194" r="13" fill="#142b40"/><text y="201" text-anchor="middle" fill="#f7bd4c" font-size="21" font-weight="800">${Math.abs(slot)}</text></g>`).join('')}
      <path d="M360 178v34" stroke="#f7bd4c" stroke-width="4"/>
      ${anchor ? `<g transform="translate(${anchor < 0 ? 99 : 618} 0)" stroke="#f7bd4c" stroke-width="5" fill="none"><path d="M0 170v60m-13-15q13 20 26 0m-21-26h16"/><text y="156" text-anchor="middle" fill="#f7bd4c" stroke="none" font-size="22" font-weight="800">+${Math.abs(anchor)}</text></g>` : ''}
      ${tank ? `<g transform="translate(${360 + tank * 68} 224)">
        <path d="M0-15v16" stroke="#bce6ed" stroke-width="4"/><rect x="-28" width="56" height="53" rx="9" fill="#163a57" stroke="#8debfa" stroke-width="3"/>
        <rect x="-24" y="${48 - ballast * 14}" width="48" height="${ballast * 14}" rx="4" fill="#3789b2"/>
        <path d="M-21 7h8m-8 14h8m-8 14h8" stroke="#a8ecff" stroke-width="2"/>
        <text x="5" y="35" text-anchor="middle" fill="white" font-size="25" font-weight="800">${ballast}</text></g>` : ''}
      ${boxes}
      </g></svg>`
  }
  const loading = (amount) => amount < 0 ? `← ${-amount}` : `${amount} →`
  const switchRow = (title, items, key) => `<div class="illustrated-switch travel-switch" role="group" aria-label="${title}">
    <span class="switch-title">${title}</span><div class="switch-choices" style="--choices:${items.length}">
    ${items.map(([value, name]) => `<button type="button" data-${key}="${value}" aria-pressed="${value === (key === 'ballast' ? ballast : nextBasket)}">${name}</button>`).join('')}
    </div></div>`
  const setup = section && [
    'Vyvaž vor přesně. Každý kus dej jinam.',
    lock && `${cargo[lock[0]].label} patří ${position(lock[1])}.`,
    tank && `Voda v nádrži ${side(tank)} přidá ${Math.abs(tank)} ${Math.abs(tank) === 1 ? 'bod' : 'body'} za dílek.`,
    twoReaches && `Proud v zátoce ${push(current[0])}, v peřeji ${push(current[1])}. Před peřejí přesuň košík.`,
    !twoReaches && current[0] && `Proud přidá ${push(current[0])}.`,
    shallow && `Na mělčině ${side(shallow)} smí mít kusy dohromady váhu nejvýš ${limit}.`,
  ].filter(Boolean).join(' ')
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">${setup || `${named(objective)} ${level >= 3 ? 'Každý kus patří na jiné místo. ' : ''}Vynásob hmotnost číslem místa. Sečti každou stranu zvlášť.`}</p>` +
    cargo
      .map(({ key, label, mass }) => {
        const lens = storyLens && key === 'basket'
        return `<label>${lens ? 'Čočka' : label} (${mass}) <select name="${key}"${lens ? ' data-cargo-icon="lens"' : ''}>${places
          .map(
            ([value, name]) =>
              `<option value="${value}" ${value === values[key] ? 'selected' : ''}>${name}</option>`,
          )
          .join('')}</select></label>`
      })
      .join('') +
    (tank ? switchRow('Voda v nádrži', [0, 1, 2, 3].map((n) => [n, n]), 'ballast') : '') +
    (twoReaches ? switchRow('Košík v peřeji', slots.map((n) => [n, loading(n)]), 'next-basket') : '') +
    '<button type="button" class="primary">Pusť vor</button>'
  for (const { key } of cargo) {
    controls.querySelector(`[name="${key}"]`).addEventListener(
      'change',
      (event) => {
        values[key] = Number(event.target.value)
        change(key, values[key])
        preview = 0
        draw()
      },
      { signal },
    )
  }
  for (const [key, title] of [['ballast', 'Voda v nádrži'], ['next-basket', 'Košík v peřeji']]) {
    const buttons = controls.querySelectorAll(`[data-${key}]`)
    for (const button of buttons) button.addEventListener('click', () => {
      const value = Number(button.getAttribute(`data-${key}`))
      const previous = key === 'ballast' ? ballast : nextBasket
      if (value !== previous) change(title, value)
      preview = key === 'ballast' ? 0 : 1
      if (preview) nextBasket = value
      else ballast = value
      for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button))
      draw()
    }, { signal })
  }
  if (section) {
    controls.querySelector('.primary').addEventListener('click', () => {
      const state = {
        ...values,
        ...(tank ? { 'Voda v nádrži': ballast } : {}),
        ...(twoReaches ? { 'Košík v peřeji': nextBasket } : {}),
      }
      const results = current.map((force, phase) => {
        const load = cargo.map(({ key, mass }) => [phase && key === 'basket' ? nextBasket : values[key], mass])
        const [left, right] = [-1, 1].map((s) => load.reduce(
          (points, [slot, mass]) => points + Math.max(0, s * slot) * mass,
          Math.max(0, s * force) + Math.max(0, s * (tank ?? 0)) * ballast,
        ))
        const sideWeight = load.reduce((mass, [slot, weight]) => mass + (Math.sign(slot) === shallow ? weight : 0), 0)
        const moment = right - left
        let error
        if (new Set(load.map(([slot]) => slot)).size !== cargo.length)
          error = 'Dva kusy jsou na stejném místě.'
        else if (lock && values[cargo[lock[0]].key] !== lock[1])
          error = `${cargo[lock[0]].label} patří ${position(lock[1])}.`
        else if (shallow && sideWeight > limit)
          error = `Na mělčině ${side(shallow)} drhne vor o kameny. Váha ${sideWeight}, povoleno ${limit}.`
        else if (moment)
          error = `Vlevo ${left} bodů, vpravo ${right}. Vor se naklonil ${side(moment)}.`
        return { left, right, moment, sideWeight, error }
      })
      busy(true)
      const testReach = (phase) => {
        const { left, right, moment, sideWeight, error } = results[phase]
        preview = phase
        draw(Math.max(-19, Math.min(19, moment * 3)), !error)
        timer = setTimeout(() => {
          if (!error && phase + 1 < results.length) testReach(phase + 1)
          else finish(!error, error
            ? `${twoReaches ? reach[phase] + ' · ' : ''}${error}`
            : `Vor ${twoReaches ? 'proplul zátokou i peřejí' : 'proplul rovně'}. Vlevo i vpravo ${left} bodů!`,
          state, {
            vlevo: left, vpravo: right, rozdíl: Math.abs(moment), úsek: reach[phase],
            ...(shallow ? { 'Váha u mělčiny': sideWeight } : {}),
          })
        }, 400)
      }
      testReach(0)
    }, { signal })
    draw()
    return
  }
  controls.querySelector('.primary').addEventListener(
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
                  ? named(assignmentError)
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
