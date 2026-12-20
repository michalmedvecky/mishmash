const standard = [1, 2, 3, 4, 5, 6]
const bridge = Array.from({length: 15}, (_, i) => i + 1)
export const levelsFor = id => id === 'bridge' ? bridge : standard

// Swapping two identical supports changes their colours, not the load distribution.
export function solutionKey(event) {
  const state = { ...event.state }
  if (event.game === 'bridge') {
    const a = 'Tyrkysová podpěra', b = 'Zlatá podpěra'
    if (state[a] > state[b]) [state[a], state[b]] = [state[b], state[a]]
  }
  return JSON.stringify(state)
}
