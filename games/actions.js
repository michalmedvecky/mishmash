const symbols = {
  flight: 'M2 14L21 3L14 22L10 15Z M10 15L21 3',
  echo: 'M2 10V14 M6 6V18 M10 3V21 M14 8V16 M18 5V19 M22 11V13',
  marble: 'M2 10Q7 21 20 21 M8 8a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M11 7l1-1',
  colors: 'M8 3H16 M10 3V9L4 19Q3 21 6 21H18Q21 21 20 19L14 9V3 M8 14H16',
  bridge: 'M2 9H22 M4 10V20 M20 10V20 M5 17C6 9 18 9 19 17 M2 6H22 M6 6V9 M18 6V9',
  water: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0C19 11 14 6 12 2Z M9 15Q9 18 12 18',
  post: 'M2 5H22V19H2Z M2 6L12 14L22 6',
  raft: 'M2 14H22L18 18H6Z M12 14V2L20 11H12 M3 21Q5 19 8 21T14 21T21 21',
  wind: 'M2 8H15a3 3 0 1 0-3-3 M4 12H20 M2 16H13a3 3 0 1 1-3 3',
  island: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M17 7L14 14L7 17L10 10Z',
}
export function markAction(button, game) {
  button.insertAdjacentHTML('afterbegin', `<svg width="22" height="22" viewBox="0 0 24 24"
    aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linejoin="round" stroke-linecap="round"><path d="${symbols[game]}"/></svg>`)
}
