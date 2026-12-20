export const levels = Array.from({ length: 15 }, (_, i) => i + 1)

// Swapping two identical supports changes their colours, not the load distribution.
export function solutionKey(event) {
  const state = { ...event.state }
  if (event.game === 'bridge') {
    const a = 'Tyrkysová podpěra', b = 'Zlatá podpěra'
    if (state[a] > state[b]) [state[a], state[b]] = [state[b], state[a]]
  }
  return JSON.stringify(state)
}
