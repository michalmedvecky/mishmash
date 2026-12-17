export function mount({ stage, controls, level, change, finish, busy, signal }) {
  const [wind, min, max, minimumLoad, hill = 0, oneBagOnly = false] = [
    [2, 5, 6, 2],
    [3, 6, 7, 3],
    [2, 8, 8, 2],
    [3, 4, 5, 3, 1],
    [4, 11, 11, 3, 3],
    [4, 8, 8, 2, 2, true],
  ][level]
  const trackEnd = wind === 4 ? 16 : 12
  const meter = 576 / trackEnd
  const values = { sail: 1, wind, load: 1, wheels: 1 }
  const options = [
    ['sail', 'Plachta', ['Malá ×2', 'Střední ×3', 'Velká ×4']],
    ['load', 'Náklad', ['Bez nákladu', '1 pytel', '2 pytle']],
    ['wheels', 'Kola', ['Drsná', 'Hladká (+2 m)']],
  ]
  const draw = (distance = 0) => {
    const x = 56 + distance * meter
    const sailHeight = 42 + values.sail * 19
    const sailWidth = 34 + values.sail * 13
    stage.innerHTML = `<svg viewBox="0 0 720 330" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Větrný vozík na dráze s cílovým pásmem">
      <defs><linearGradient id="wind-sky" x2="0%" y2="100%"><stop stop-color="#142b40"/><stop offset="1" stop-color="#406b7d"/></linearGradient><pattern id="wind-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#719da7" stroke-opacity=".24"/></pattern>
      <pattern id="wind-track" width="27" height="11" patternUnits="userSpaceOnUse"><path d="M4 3l8 3m9 2l4-2" stroke="#7798a5" stroke-opacity=".28"/></pattern></defs>
      <rect width="720" height="330" fill="url(#wind-sky)"/><rect width="720" height="330" fill="url(#wind-grid)"/>
      <text x="23" y="46" fill="#f7bd4c" font-size="24" font-weight="800">VÍTR ×${wind}</text>
      <circle cx="602" cy="69" r="44" fill="#f7bd4c"/>
      <path d="M433 110q23-13 48 0h38m-99 11h58m-381 22q18-11 38 0h24" stroke="#bce1d7" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <path d="M0 208Q84 82 189 205Q311 64 428 209Q557 105 720 197V330H0Z" fill="#214458"/>
      <path d="M0 223Q126 164 280 218T720 215V330H0Z" fill="#18656a"/>
      <path d="M14 247l6-14l4 14m6 0l6-9m615 9l8-12m12 12l5-17l6 17m7 0l8-12" fill="none" stroke="#90c7a8" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 248H720V330H0Z" fill="#203e50"/>
      <rect x="${56 + min * meter - 19}" y="245" width="${(max - min) * meter + 38}" height="75" rx="8" fill="#12a595"/>
      <rect y="248" width="720" height="82" fill="url(#wind-track)"/><path d="M56 274H632" stroke="#8aa7b0" stroke-width="3" stroke-dasharray="3 ${meter - 3}"/>
      ${Array.from({ length: trackEnd + 1 }, (_, i) => `<text x="${56 + i * meter}" y="302" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="700">${i}</text>`).join('')}
      ${Array.from({ length: values.wind }, (_, i) => `<path d="M${157 + i * 65} ${70 + i * 30}h47l-11-8m11 8-11 8" stroke="#66d4ca" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}
      <g transform="translate(${x} 0)"><path d="M0 226V${219 - sailHeight}" stroke="#142b40" stroke-width="6" stroke-linecap="round"/>
      <path d="M2 ${223 - sailHeight}Q${sailWidth} ${223 - sailHeight * 0.65} ${sailWidth} 214H2Z" fill="#f7bd4c" stroke="#142b40" stroke-width="3"/>
      ${Array.from({ length: values.load - 1 }, (_, i) => `<rect x="${10 + i * 17}" y="207" width="17" height="22" rx="7" fill="#c58b42" stroke="#142b40" stroke-width="2"/>`).join('')}
      <rect x="-32" y="226" width="89" height="18" rx="7" fill="#12a595" stroke="#142b40" stroke-width="3"/>
      <path d="M-23 233h70m-46-15l${sailWidth - 8}-10" stroke="#dcebe1" stroke-width="2" opacity=".8"/>
      ${[-16, 40].map((wheel) => `<g transform="translate(${wheel} 247)"><circle r="13" fill="#142b40" stroke="#a3babd" stroke-width="2" ${values.wheels === 1 ? 'stroke-dasharray="4 2"' : ''}/><circle r="6" fill="#f7bd4c"/><circle r="2" fill="#142b40"/></g>`).join('')}
      </g></svg>`
  }
  controls.innerHTML =
    `<p style="flex-basis:100%;margin:0;text-align:center">Se silou větru ${wind} dovez ${oneBagOnly ? 'právě 1 pytel' : minimumLoad === 2 ? 'alespoň 1 pytel' : '2 pytle'} a zastav ${min === max ? `přesně na ${min} m` : `mezi ${min} a ${max} m`}. Každý pytel ubere 2 m.${hill ? ` Kopec zkrátí dojezd o ${hill} m.` : ''}</p>` +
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
      const distance = Math.max(
        0,
        (state.sail + 1) * wind - (state.load - 1) * 2 + (state.wheels - 1) * 2 - hill,
      )
      const rightLoad = oneBagOnly ? state.load === 2 : state.load >= minimumLoad
      const success = distance >= min && distance <= max && rightLoad
      busy(true)
      let first
      const animate = (now) => {
        if (signal.aborted) return
        first ??= now
        const progress = Math.min(1, (now - first) / 650)
        draw(Math.min(distance, trackEnd) * (1 - (1 - progress) ** 2))
        if (progress < 1) requestAnimationFrame(animate)
        else
          finish(
            success,
            `Dojezd ${distance} m. ` +
              (success
                ? 'Zásilka dorazila.'
                : state.load < minimumLoad
                  ? 'Nalož ještě jeden pytel a počítej s kratším dojezdem.'
                  : !rightLoad
                    ? 'Sundej jeden pytel. Tahle zásilka má jen jeden.'
                  : distance < min
                    ? `Do cíle chybí ${min - distance} m. Zkus větší plachtu nebo hladká kola.`
                    : `Cíl jsi přejel o ${distance - max} m. Zkus menší plachtu nebo drsná kola.`),
            state,
            { dojezd: distance, pytle: state.load - 1 },
          )
      }
      requestAnimationFrame(animate)
    },
    { signal },
  )
  draw()
}
