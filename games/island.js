const parts = {
  body: [
    ['Prkno', 1, 0, 1],
    ['Člun', 3, 0, 0],
    ['Podvozek', 0, 0, 3],
  ],
  top: [
    ['Plachta', 2, 1, 0],
    ['Křídla', 0, 3, 1],
    ['Balón', 1, 2, 0],
  ],
  drive: [
    ['Vrtule', 1, 2, 1],
    ['Pádla', 3, 0, 0],
    ['Motor', 1, 1, 3],
  ],
}
const destinations = [
  { name: 'Zátoka', skill: 'Plavba', x: 220, y: 233, color: '#55bbbd' },
  { name: 'Maják', skill: 'Vzlet', x: 388, y: 75, color: '#cc84da' },
  { name: 'Zahrada', skill: 'Jízda', x: 568, y: 177, color: '#90c969' },
]

export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const values = { body: 0, top: 0, drive: 0, goal: 2 }
  const required = 3 + level
  const draw = (progress = 0) => {
    const goal = destinations[values.goal]
    const x = 120 + (goal.x - 120) * progress
    const y = 266 + (goal.y - 266) * progress - Math.sin(Math.PI * progress) * 30
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa ostrova se zátokou, majákem a zahradou">
      <rect width="720" height="330" fill="#9de4ec"/>
      <path d="M258 297Q311 232 255 193Q222 161 274 137Q314 123 310 96Q303 25 391 26Q457 22 482 90Q485 113 563 103Q622 104 656 162Q700 231 602 262Q558 277 445 265Q391 255 359 295Q307 323 258 297Z" fill="#e9c47e" stroke="#fff0b6" stroke-width="9"/>
      <path d="M291 276Q331 228 284 191Q256 168 292 152Q341 131 334 94Q327 47 388 45Q438 40 458 98Q475 138 549 124Q595 119 632 168Q664 223 593 239Q547 250 457 239Q389 230 340 276Z" fill="#a2ce79"/>
      <path d="M483 153q18 36 42 23q28-14 53 24" fill="none" stroke="#eacb87" stroke-width="13" stroke-linecap="round"/>
      <path d="M15 248q63-28 122 9l21 73H0Z" fill="#e6bc76"/>
      <path d="M81 264H136M81 273H136" stroke="#84594e" stroke-width="7" stroke-linecap="round"/>
      <path d="M197 233q11-10 22 0t22 0m-36 11q12-8 23 0" fill="none" stroke="#e4ffff" stroke-width="4" stroke-linecap="round"/>
      <path d="M375 103l6-48h18l6 48z" fill="#fff0c2" stroke="#523454" stroke-width="3"/><path d="M376 86h26l2 11h-29m3-35h23l2 12h-26" fill="#f2738b"/>
      <path d="M376 56l14-17l14 17z" fill="#674aa3"/>
      <path d="M544 173l11-19l12 19h-5v12h-14v-12zm28-8l13-23l15 23h-9v17h-10v-17z" fill="#357e6f"/>
      ${destinations
        .map(
          (
            { name, x: targetX, y: targetY, color },
            i,
          ) => `<g transform="translate(${targetX} ${targetY})">
        ${i === values.goal ? '<circle r="23" fill="none" stroke="#6b3db5" stroke-width="4" stroke-dasharray="4 4"/>' : ''}
        <rect x="-47" y="24" width="94" height="27" rx="13" fill="${color}" stroke="#43516b" stroke-width="2"/>
        <text y="43" text-anchor="middle" fill="#212f48" font-size="16" font-weight="800">${name}</text>
      </g>`,
        )
        .join('')}
      <g transform="translate(${x} ${y})" stroke="#47345e" stroke-width="3" stroke-linejoin="round">
        ${['<path d="M-25 1H25L19 9H-19Z" fill="#f0a35f"/>', '<path d="M-27 0H27Q20 16 15 16H-15Q-22 16-27 0Z" fill="#fa8a9e"/>', '<rect x="-24" y="-2" width="48" height="12" rx="4" fill="#9587df"/><circle cx="-16" cy="12" r="6"/><circle cx="16" cy="12" r="6"/>'][values.body]}
        ${['<path d="M-5-3V-38L19-5Z" fill="#ffc76d"/>', '<path d="M-6-4l-21-19h24l10 8l23-8L13-4Z" fill="#a58bf0"/>', '<path d="M-5-3l-7-19h23L6-3" fill="none"/><ellipse cy="-31" rx="17" ry="15" fill="#ff91b5"/>'][values.top]}
        ${['<path d="M25 0h8m0-10v20" fill="none"/>', '<path d="M-17 1l17 15m-4-1l6 5" stroke="#7d513e" stroke-width="5"/>', '<rect x="14" y="-12" width="13" height="11" rx="3" fill="#9775d6"/>'][values.drive]}
      </g></svg>`
  }
  const labels = [
    ['goal', 'Cíl'],
    ['body', 'Základ'],
    ['top', 'Nástavba'],
    ['drive', 'Pohon'],
  ]
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">Vyber si cíl. Stroj na cestu potřebuje ${required} ${required === 5 ? 'bodů' : 'body'}.</p>` +
    labels
      .map(([key, label]) => {
        const names =
          key === 'goal'
            ? destinations.map(({ name, skill }) => `${name} · ${skill}`)
            : parts[key].map(([name]) => name)
        return `<label>${label} <select name="${key}">${names.map((name, i) => `<option value="${i}" ${values[key] === i ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`
      })
      .join('') +
    '<button type="button" class="primary">Vyraz</button>'
  for (const [key] of labels) {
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
      const totals = destinations.map(
        (_, i) =>
          parts.body[state.body][i + 1] + parts.top[state.top][i + 1] + parts.drive[state.drive][i + 1],
      )
      const goal = destinations[state.goal]
      const score = totals[state.goal]
      const success = score >= required
      busy(true)
      let first
      const animate = (now) => {
        if (signal.aborted) return
        first ??= now
        const progress = Math.min(1, (now - first) / 610)
        draw(progress * (success ? 1 : Math.max(0.16, (score / required) * 0.85)))
        if (progress < 1) requestAnimationFrame(animate)
        else
          finish(
            success,
            success
              ? `Cíl dosažen! ${goal.skill} · ${score} bodů. Stačilo ${required}.`
              : `Stroj se zastavil cestou. ${goal.skill} · ${score} / ${required}.`,
            state,
            { plavba: totals[0], vzlet: totals[1], jízda: totals[2], cíl: goal.name },
          )
      }
      requestAnimationFrame(animate)
    },
    { signal },
  )
  draw()
}
