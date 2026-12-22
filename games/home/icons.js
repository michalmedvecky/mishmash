// Small inline glyphs for content icon IDs (games/content/lighthouse.json). Information never rests on them alone:
// every icon sits next to written text. Unknown IDs fall back to a dot.
const PATHS = {
  amulet: 'M12 3l3 5-3 3-3-3zM12 11v4M8 15h8l-4 6z',
  mimo: 'M12 4a6 6 0 0 1 6 6v3a6 6 0 0 1-12 0v-3a6 6 0 0 1 6-6zM9.5 11h.01M14.5 11h.01M9 16c2 1.5 4 1.5 6 0',
  pip: 'M12 5a5 5 0 0 1 5 5v4a5 5 0 0 1-10 0v-4a5 5 0 0 1 5-5zM10 10h.01M14 10h.01M12 12l2 1-2 1M7 19l-2 2M17 19l2 2',
  dock: 'M3 16h18M6 16v4M12 16v4M18 16v4M5 12h14M8 12V8M16 12V8',
  lighthouse: 'M9 21l1-13h4l1 13zM9 8l3-4 3 4M3 11l4 1M21 11l-4 1M12 4V2M8 14h8M8.6 18h6.8',
  workshop: 'M4 20V10l8-6 8 6v10zM9 20v-6h6v6M12 7v.01',
  shelter: 'M3 12l9-8 9 8M6 11v9h12v-9M10 20v-5h4v5',
  flight: 'M2 12l8-2 8-7 2 2-5 8 5 4-2 2-8-3-2 6-3-1 1-6z',
  raft: 'M3 15h18M5 15v3h14v-3M12 3v10M12 4l6 7h-6',
  leave: 'M14 4h5v16h-5M3 12h11M10 8l4 4-4 4',
  go: 'M6 4l14 8-14 8z',
  switch: 'M4 8h14l-3-3M20 16H6l3 3',
  help: 'M12 18v.01M9 9a3 3 0 1 1 4.5 2.6C12.5 12.2 12 13 12 14',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  retry: 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.1 1 2.1h5c0-1 .4-1.6 1-2.1A6 6 0 0 0 12 3z',
  together: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 2.5-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M17 15c2.5 0 4 1.7 4 4',
}

const LENS_PATH = 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8.5 9.5a4 4 0 0 1 3-2.5'
const LENS_FILL = '#ceeff4'
const LENS_STROKE = '#153b51'

export function lensIcon(size, x = 0, y = 0) {
  return `<svg class="hm-icon lens-icon" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${LENS_FILL}" stroke="${LENS_STROKE}" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="${LENS_PATH}"/></svg>`
}

// The same artwork on 3D cargo as in the illustrated scenes and the lighthouse.
export function drawLens(ctx) {
  ctx.scale(ctx.canvas.width / 24, ctx.canvas.height / 24)
  ctx.fillStyle = LENS_FILL
  ctx.strokeStyle = LENS_STROKE
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  const path = new Path2D(LENS_PATH)
  ctx.fill(path)
  ctx.stroke(path)
}

export function icon(id, size = 22) {
  if (id === 'lens') return lensIcon(size)
  const path = PATHS[id] || 'M12 11.5a.5.5 0 1 0 0 1'
  return `<svg class="hm-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`
}
