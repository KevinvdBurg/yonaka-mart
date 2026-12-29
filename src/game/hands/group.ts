/** Where everybody stands in the night's painting. No canvas here: sizes come in, places go out. */
export type Person = { /** metres, of the painted ink itself, sticks and tails included */ width: number; height: number; /** metres from the left of the ink to between the feet */ foot: number }
export type Area = { left: number; right: number; /** where the front row's feet are */ floor: number; /** no head goes above this */ top: number }
export type Place = { x: number; /** of the feet */ y: number; /** paper pixels per metre */ size: number; /** 0 is the front */ row: number }

/** Nobody is painted bigger than this, however few came. */
const MOST = 165, TALL = 250
/** Two rows stand like a zigzag: the back one a step up, in the gaps of the front one. */
const LIFT = 58, TUCK = 0.1
/** With three rows: how far up the one before a row stands, as a part of its tallest. */
const STEP = 0.79
const SCALE = [[1], [1, 0.82], [1, 0.91, 0.82]]

export function layout(people: Person[], area: Area): Place[] {
  const n = people.length
  if (!n) return []
  const rows = n <= 3 ? 1 : n <= 7 ? 2 : 3, span = area.right - area.left, middle = (area.left + area.right) / 2
  const front = Math.ceil(n / rows), back = rows > 1 ? Math.ceil((n - front) / (rows - 1)) : 0, counts = [front, rows === 3 ? n - front - back : back, back].slice(0, rows)
  // the small ones in front, the tall ones behind; within a row in the order they came
  const short = people.map((p, i) => i).sort((a, b) => people[a]!.height - people[b]!.height || a - b)
  const who = counts.map((c, r) => short.slice(counts.slice(0, r).reduce((s, v) => s + v, 0)).slice(0, c).sort((a, b) => a - b))
  const scale = SCALE[rows - 1]!, tallest = Math.max(1.2, ...people.map((p) => p.height))
  const wide = (i: number, r: number) => people[i]!.width * scale[r]!
  const out: Place[] = []
  const put = (i: number, r: number, left: number, y: number, size: number) => { out[i] = { x: left + people[i]!.foot * size * scale[r]!, y, size: size * scale[r]!, row: r } }
  let size = Math.min(MOST, TALL / tallest)
  if (rows < 3) {
    // one line from left to right; with two rows it goes back, front, back, front
    const line: { i: number; r: number }[] = []
    for (let k = 0; k < front; k++) { if (rows === 2) { if (front > back) { line.push({ i: who[0]![k]!, r: 0 }); if (k < back) line.push({ i: who[1]![k]!, r: 1 }) } else line.push({ i: who[1]![k]!, r: 1 }, { i: who[0]![k]!, r: 0 }) } else line.push({ i: who[0]![k]!, r: 0 }) }
    const gap = rows === 1 ? 0.12 : 0 // metres of air between neighbours
    const under = line.slice(1).map((b, k) => (rows === 1 ? -gap : TUCK * Math.min(wide(line[k]!.i, line[k]!.r), wide(b.i, b.r))))
    const long = line.reduce((s, p) => s + wide(p.i, p.r), 0) - under.reduce((s, v) => s + v, 0)
    size = Math.min(size, span / long)
    let x = middle - (long * size) / 2
    line.forEach((p, k) => { put(p.i, p.r, x, area.floor - p.r * LIFT, size); x += (wide(p.i, p.r) - (under[k] ?? 0)) * size })
    return out
  }
  // three rows, as for a group photograph: each row stands higher than most of the one before it
  const air = 6, high = who.map((row, r) => Math.max(...row.map((i) => people[i]!.height)) * scale[r]!)
  const lifts = [0, STEP * high[0]!, STEP * (high[0]! + high[1]!)]
  who.forEach((row, r) => (size = Math.min(size, (span - air * (row.length - 1)) / row.reduce((s, i) => s + wide(i, r), 0))))
  size = Math.min(size, (area.floor - area.top) / (lifts[2]! + high[2]!))
  who.forEach((row, r) => {
    const used = row.reduce((s, i) => s + wide(i, r), 0) * size
    // the row with fewer people stands in the gaps of the others
    const fewer = row.length < front, gap = Math.min(70, (span - used) / Math.max(1, fewer ? row.length + 1 : row.length - 1))
    let x = middle - (used + gap * (row.length - 1)) / 2
    for (const i of row) { put(i, r, x, area.floor - lifts[r]! * size, size); x += wide(i, r) * size + gap }
  })
  return out
}
