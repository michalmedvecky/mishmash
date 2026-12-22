// Everything Pip says in a chapter, as stable line ID -> localized text. The player, the check and the
// preparation script share this list, so a clip can never belong to a different wording than the caption.

export function pipLines(chapter) {
  const lines = new Map()
  for (const phase of chapter.phases) {
    for (const line of phase.lines) if (line.speaker === 'pip') lines.set(`${phase.id}.${line.id}`, line.text)
  }
  for (const route of chapter.routes) {
    for (const kind of ['hint', 'ready', 'retry']) lines.set(`${route.id}.${kind}`, route[kind])
  }
  lines.set('help.offer', chapter.help.offer)
  lines.set('help.done', chapter.help.together.done)
  for (const [status, result] of Object.entries(chapter.results)) lines.set(`result.${status}`, result.text)
  return lines
}
