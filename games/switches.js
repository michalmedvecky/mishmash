import { lensIcon } from './home/icons.js'

const sail = (height, width) =>
  `<path d="M8 24V${24 - height}" stroke="#c8e9df"/><path d="M9 ${24 - height}Q${width} 9 ${width} 21H9Z" fill="#ffc65e"/><path d="M4 24h24" stroke="#62c8bc"/>`

const bag = '<path d="M6 4h8l-2 5c4 2 6 6 6 11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3c0-5 2-9 6-11z" fill="#dca560" stroke="#ffe0a2"/><path d="M7 10h6" stroke="#7f562f"/>'

const illustrations = {
  sail: [sail(12, 17), sail(17, 22), sail(21, 28)],
  load: [
    '<path d="M5 18h22v5H5z" fill="#62c8bc"/><path d="M9 10h14" stroke="#bce2da"/>',
    `<g transform="translate(6 0)">${bag}</g>`,
    `<g transform="translate(1 5) scale(.8)">${bag}</g><g transform="translate(15 5) scale(.8)">${bag}</g>`,
  ],
  wheels: [
    '<circle cx="16" cy="14" r="10" fill="#36586a" stroke="#bce2da" stroke-dasharray="2 3" stroke-width="4"/><circle cx="16" cy="14" r="3" fill="#ffc65e"/>',
    '<circle cx="16" cy="14" r="10" fill="#36586a" stroke="#bce2da" stroke-width="3"/><circle cx="16" cy="14" r="4" fill="#ffc65e"/>',
  ],
  goal: [
    '<path d="M3 19q3-4 6 0t6 0t6 0t6 0M3 24q3-4 6 0t6 0t6 0t6 0" fill="none" stroke="#62c8bc"/><path d="M7 12q9-10 18 0v3H7z" fill="#ffc65e"/>',
    '<path d="M12 9h8l3 15H9z" fill="#daeae3"/><path d="M10 19h12M16 4v5M5 8h3m16 0h3" stroke="#ffc65e"/><path d="M12 14h8" stroke="#ec9264"/>',
    '<path d="M8 24h16M16 23V5" stroke="#ffc65e"/><path d="M16 4 8 14h4l-6 6h20l-6-6h4z" fill="#62c8bc"/>',
  ],
  body: [
    '<rect x="3" y="12" width="26" height="9" rx="3" fill="#da9e64"/><path d="M7 16h18" stroke="#ffe0a2"/>',
    '<path d="M3 11h26l-5 10H8z" fill="#62c8bc"/><path d="M8 14h16" stroke="#d7ece3"/>',
    '<rect x="3" y="10" width="26" height="9" rx="2" fill="#8cafbd"/><circle cx="9" cy="21" r="4" fill="#ffc65e"/><circle cx="23" cy="21" r="4" fill="#ffc65e"/>',
  ],
  top: [
    sail(19, 26),
    '<path d="M2 7h9l5 4 5-4h9L19 20h-6z" fill="#ffc65e"/><path d="M16 12v8" stroke="#9c6534"/>',
    '<ellipse cx="16" cy="10" rx="10" ry="8" fill="#62c8bc"/><path d="m10 17 4 7h4l4-7" fill="none" stroke="#ffc65e"/>',
  ],
  drive: [
    '<path d="M14 13Q5 10 5 5q0-4 5-1l8 9q9 3 9 8 0 4-5 1z" fill="#62c8bc"/><circle cx="16" cy="14" r="3" fill="#ffc65e"/>',
    '<path d="m6 5 14 14m6-14L12 19" stroke="#ffc65e"/><path d="m19 17 7 3-4 5-5-6m-4-2-7 3 4 5 5-6" fill="#da9e64"/>',
    '<rect x="5" y="8" width="22" height="14" rx="4" fill="#8cafbd"/><path d="M11 12v6m5-6v6m5-6v6" stroke="#132b3b"/><path d="M11 8V5h9" fill="none" stroke="#ffc65e"/>',
  ],
}

const cargoIcons = {
  crate: '<rect x="7" y="5" width="18" height="18" rx="2" fill="#dca560"/><path d="m9 7 14 14m0-14L9 21M7 8h18M7 20h18" stroke="#ffe0a2"/>',
  stone: '<path d="m4 18 5-11 13-3 6 13-5 6H8z" fill="#8cafbd"/><path d="m9 7 7 9 6-12m-6 12 7 7" fill="none" stroke="#d7ece3"/>',
  basket: '<path d="M11 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="#ffc65e"/><path d="M5 12h22l-4 11H9z" fill="#62c8bc"/><path d="M13 16v4m6-4v4" stroke="#d7ece3"/>',
}

function icon(shape) {
  return `<svg viewBox="0 0 32 28" aria-hidden="true" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`
}

export function upgradeSwitches(controls, signal) {
  for (const select of controls.querySelectorAll('label > select')) {
    const key = select.name || select.id
    const cargo = cargoIcons[key]
    const material = key === 'marble-surface'
    const icons = illustrations[key]
    if (!cargo && !material && !icons) continue

    const doc = select.ownerDocument
    const label = select.parentElement
    const group = doc.createElement('div')
    const title = doc.createElement('span')
    const choices = doc.createElement('div')
    title.id = `switch-title-${key}`
    title.className = 'switch-title'
    title.textContent = label.firstChild.textContent.trim()
    if (cargo) title.insertAdjacentHTML('afterbegin', select.dataset.cargoIcon === 'lens' ? lensIcon(20) : icon(cargo))
    group.className = 'illustrated-switch'
    if (cargo) group.classList.add('cargo-switch')
    if (material) group.classList.add('material-switch')
    group.setAttribute('role', 'radiogroup')
    group.setAttribute('aria-labelledby', title.id)
    choices.className = 'switch-choices'
    choices.style.setProperty('--choices', select.options.length)

    const buttons = Array.from(select.options, (option, index) => {
      const button = doc.createElement('button')
      button.type = 'button'
      button.setAttribute('role', 'radio')
      const caption = doc.createElement('span')
      const [name, ...details] = option.textContent.split(' · ')
      caption.textContent = cargo ? details[0] : name
      if (cargo) {
        button.setAttribute('aria-label', option.textContent.replace(' · ', ' '))
      } else if (material) {
        const swatch = doc.createElement('span')
        swatch.className = `switch-swatch switch-swatch-${option.value}`
        swatch.setAttribute('aria-hidden', 'true')
        button.append(swatch)
      } else {
        button.innerHTML = icon(icons[index])
      }
      button.append(caption)
      if (!cargo && details.length) {
        const info = doc.createElement('small')
        info.textContent = details.join(' · ')
        button.append(info)
      }
      button.addEventListener('click', () => {
        if (select.disabled || select.selectedIndex === index) return
        select.selectedIndex = index
        select.dispatchEvent(new Event('input', { bubbles: true }))
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }, { signal })
      choices.append(button)
      return button
    })

    const sync = () => buttons.forEach((button, index) => {
      const active = select.selectedIndex === index
      button.setAttribute('aria-checked', String(active))
      button.tabIndex = active ? 0 : -1
    })
    select.addEventListener('change', sync, { signal })
    choices.addEventListener('keydown', (event) => {
      const directions = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }
      const step = directions[event.key]
      if (!step || select.disabled) return
      event.preventDefault()
      const index = (buttons.indexOf(event.target) + step + buttons.length) % buttons.length
      buttons[index].focus()
      buttons[index].click()
    }, { signal })
    if (cargo) {
      const sides = doc.createElement('div')
      sides.className = 'switch-sides'
      sides.setAttribute('aria-hidden', 'true')
      sides.innerHTML = '<span>Vlevo</span><span>Vpravo</span>'
      group.append(title, sides, choices)
    } else {
      group.append(title, choices)
    }
    label.replaceWith(group)
    select.hidden = true
    group.append(select)
    sync()
  }
}
