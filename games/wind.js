export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const values = { sail: 1, wind: 2, load: 2 }
  const targets = [
    [4, 6],
    [7, 9],
    [10, 12],
  ]
  const [min, max] = targets[level]
  const options = [
    ['sail', 'Plachta', ['Malá', 'Střední', 'Velká']],
    ['wind', 'Vítr', ['Vánek', 'Vítr', 'Poryv']],
    ['load', 'Náklad', ['Bez nákladu', 'Jeden pytel', 'Dva pytle']],
  ]
  const draw = (distance = 0) => {
    const x = 56 + distance * 48
    const sailHeight = 42 + values.sail * 19
    const sailWidth = 34 + values.sail * 13
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Větrný vozík na dráze s cílovým pásmem">
      <rect width="720" height="330" fill="#e2ecff"/>
      <circle cx="602" cy="69" r="44" fill="#ffda79"/>
      <path d="M0 208Q84 82 189 205Q311 64 428 209Q557 105 720 197V330H0Z" fill="#c6d9fc"/>
      <path d="M0 223Q126 164 280 218T720 215V330H0Z" fill="#a5d6b3"/>
      <path d="M0 248H720V330H0Z" fill="#e9c899"/>
      <rect x="${56 + min * 48 - 19}" y="245" width="${(max - min) * 48 + 38}" height="75" rx="8" fill="#83d89d"/>
      <path d="M56 274H632" stroke="#846449" stroke-width="3" stroke-dasharray="3 45"/>
      ${Array.from({ length: 13 }, (_, i) => `<text x="${56 + i * 48}" y="302" text-anchor="middle" fill="#463648" font-size="16" font-weight="700">${i}</text>`).join('')}
      ${Array.from({ length: values.wind }, (_, i) => `<path d="M${157 + i * 65} ${70 + i * 30}h47l-11-8m11 8-11 8" stroke="#5888d0" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}
      <g transform="translate(${x} 0)"><path d="M0 226V${219 - sailHeight}" stroke="#3b325e" stroke-width="6" stroke-linecap="round"/>
      <path d="M2 ${223 - sailHeight}Q${sailWidth} ${223 - sailHeight * 0.65} ${sailWidth} 214H2Z" fill="#ff8f7b" stroke="#703a63" stroke-width="3"/>
      ${Array.from({ length: values.load - 1 }, (_, i) => `<rect x="${10 + i * 17}" y="207" width="17" height="22" rx="7" fill="#ffd675" stroke="#6b3b58" stroke-width="2"/>`).join('')}
      <rect x="-32" y="226" width="89" height="18" rx="7" fill="#8563d6" stroke="#3b325e" stroke-width="3"/>
      <circle cx="-16" cy="247" r="12" fill="#3b325e"/><circle cx="40" cy="247" r="12" fill="#3b325e"/>
      </g></svg>`
  }
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">Zastav vozík v zeleném pásmu ${min}–${max} m.</p>` +
    options
      .map(
        ([key, label, labels]) =>
          `<label>${label} <select name="${key}">${labels
            .map(
              (name, i) =>
                `<option value="${i + 1}" ${i + 1 === values[key] ? 'selected' : ''}>${name}</option>`,
            )
            .join('')}</select></label>`,
      )
      .join('') +
    '<button type="button" class="primary">Rozjeď vozík</button>'
  for (const [key] of options) {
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
      const distance = Math.min(12, Math.max(0, (state.sail + 1) * state.wind - (state.load - 1) * 2))
      const success = distance >= min && distance <= max
      busy(true)
      let first
      const animate = (now) => {
        if (signal.aborted) return
        first ??= now
        const progress = Math.min(1, (now - first) / 650)
        draw(distance * (1 - (1 - progress) ** 2))
        if (progress < 1) requestAnimationFrame(animate)
        else
          finish(
            success,
            success
              ? `Přesně v cíli! Vozík ujel ${distance} m.`
              : distance < min
                ? `Vozík ujel ${distance} m a zastavil před pásmem.`
                : `Vozík ujel ${distance} m a pásmo přejel.`,
            state,
            { dojezd: distance },
          )
      }
      requestAnimationFrame(animate)
    },
    { signal },
  )
  draw()
}
