export const width = 9, height = 15
// Every bag contains a mix of small fillers and larger constellations.
export const shapes = [
  ['111', '010'], ['11', '10'], ['111'], ['110','011'], ['11','11'],
  ['100','111'], ['010','111','010'], ['11'], ['101','111'], ['111','001']
]
function piece(id) {
  const cells = []
  shapes[id].forEach((row, y) => [...row].forEach((v, x) => {
    if (v === '1') cells.push([x, y])
  }))
  return { id, cells, w: shapes[id][0].length, h: shapes[id].length }
}
const blank = () => Array(width).fill(null)

export class Game {
  constructor() {
    this.rows = Array.from({length: height}, blank)
    // A straight first shot demonstrates an immediate clear.
    this.rows[0] = [1,1,1,null,null,null,2,2,2]
    this.rows[1] = [4,4,null,null,null,null,null,3,3]
    this.rows[2] = [4,null,null,null,null,null,null,null,3]
    this.score = this.lines = this.combo = 0
    this.bag = []
    this.next = piece(0)
    this.spawn()
  }
  spawn() {
    this.active = this.next
    const a = this.active
    a.x = Math.floor((width - a.w) / 2)
    a.y = height - a.h
    if (!this.bag.length) this.bag = shapes.map((_, i) => i)
    this.next = piece(this.bag.splice(Math.floor(Math.random() * this.bag.length), 1)[0])
    this.over = !this.fits(a)
    this.elapsed = this.contact = this.resets = 0
  }
  get level() { return 1 + Math.floor(this.lines / 5) }
  get interval() { return Math.max(165, 590 * .88 ** (this.level - 1)) }
  fits(a, x = a.x, y = a.y) {
    return a.cells.every(([dx, dy]) => this.rows[y + dy]?.[x + dx] === null)
  }
  get target() {
    let y = this.active.y
    while (this.fits(this.active, this.active.x, y - 1)) y--
    return y
  }
  adjust(a) {
    if (this.over || !this.fits(a)) return false
    this.active = a
    if (this.contact && this.resets++ < 6) this.contact = 0
    return true
  }
  move(dx) {
    return this.adjust({...this.active, x: this.active.x + dx})
  }
  rotate() {
    const a = this.active
    const cells = a.cells.map(([x,y]) => [a.h - 1 - y, x])
    const x = a.x + Math.floor(a.w / 2) - Math.floor(a.h / 2)
    const y = a.y + Math.ceil(a.h / 2) - Math.ceil(a.w / 2)
    for (const [dx,dy] of [[0,0],[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,1],[1,1],[-1,-1]]) {
      if (this.adjust({id:a.id, cells, w:a.h, h:a.w, x:x+dx, y:y+dy})) return true
    }
    return false
  }
  tick(ms) {
    if (this.over) return
    const a = this.active
    if (this.fits(a, a.x, a.y - 1)) {
      this.contact = 0
      this.elapsed += ms
      if (this.elapsed >= this.interval) {
        this.elapsed -= this.interval
        a.y--
      }
    } else {
      this.contact += ms
      if (this.contact >= 410) return this.lock()
    }
  }
  lock() {
    if (this.over) return
    const a = this.active
    const y = this.target
    for (const [dx,dy] of a.cells) this.rows[y + dy][a.x + dx] = a.id
    const cleared = []
    this.rows.forEach((row, i) => { if (!row.includes(null)) cleared.push(i) })
    const count = cleared.length
    this.combo = count ? this.combo + 1 : 0
    const points = 10 + 2 * (a.y - y) + 100 * count * count * this.combo * this.level
    const previousLevel = this.level
    this.score += points
    this.lines += count
    // A supernova removes the lowest occupied row, even if it is incomplete.
    const nova = previousLevel !== this.level
    if (nova) {
      const lowest = this.rows.findLastIndex((row, i) => !cleared.includes(i) && row.some(v => v !== null))
      if (lowest >= 0) cleared.push(lowest)
    }
    if (cleared.length) {
      this.rows = this.rows.filter((_, i) => !cleared.includes(i))
      while (this.rows.length < height) this.rows.push(blank())
    }
    this.spawn()
    return {piece:a, y, cleared, count, nova, points}
  }
}
