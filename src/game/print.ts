/** The night's painting, pulled as a woodblock print: a place for each night, whoever came in it, and what they were given. */
import { load, sprite, loaded, tallness, canvas, KEY, type Sprite } from './print/art'
import { Pen, W, H, PAPER, rng } from './print/pen'
import { NIGHTS, type Slot } from './print/scenes'
import { thing, DRAWN } from './print/things'

export type PrintInput = {
  night: number; /** who came, by name */ ids: string[]; /** what each was given */ given?: Record<string, string[]>
  hats: number; rooms: number
}
export type Printed = { id: string; far: boolean; sprite: Sprite; x: number; y: number }
type Given = { id: string; item: string; x: number; y: number; size: number }
export type Print = { things: Given[]; /** colour blocks alone */ colour: HTMLCanvasElement; /** with the key line, the slip and the seal */ final: HTMLCanvasElement; people: Printed[]; title: string }

const ART = ['kitsune', 'urashima', 'lanternghost', 'office', 'granny', 'child', 'clerk', 'crane', 'crane_wet', 'forgotten', 'futakuchi', 'hitotsume', 'inspector', 'kappa', 'kasa', 'noppera', 'nurse', 'singer', 'student', 'tanuki', 'taxi', 'teapot', 'yamabiko', 'you', 'zashiki', 'baker']
let fonts: Promise<unknown> | null = null
/** Fetch the drawings and the letters. Resolves to false when something is missing, and the old painter is the way out. */
export async function prepare(ids: string[]) {
  fonts ??= Promise.all([document.fonts.load('56px Brush', '夜中おでん時刻表')]).catch(() => (fonts = null))
  const [all] = await Promise.all([Promise.all(ids.filter((i) => ART.includes(i)).map(load)), fonts])
  return all.every(Boolean)
}

/** Those who do not like to be cut off at the knees. */
const NOFRONT = ['kasa', 'lanternghost', 'teapot', 'child', 'yamabiko']
const LEFT = ['baker', 'clerk', 'crane', 'granny', 'kappa', 'office', 'student', 'urashima', 'zashiki', 'hitotsume', 'you']
const BOX = 34, CELL = 8, COLS = W / CELL, ROWS = H / CELL
const masks = new WeakMap<Sprite, { w: number; h: number; d: Uint8Array }>()
function mask(s: Sprite) {
  let m = masks.get(s)
  if (!m) {
    const w = Math.ceil(s.w / CELL), h = Math.ceil(s.h / CELL), c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(s.fill, 0, 0, s.w / CELL, s.h / CELL)
    const a = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h)
    for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3]! > 100 ? 1 : 0
    masks.set(s, (m = { w, h, d }))
  }
  return m
}

/** Who stands where, and how tall each is drawn. */
function plan(ids: string[], night: number) {
  const n = NIGHTS[night - 1]!, rank = (id: string) => { const i = n.order.indexOf(id); return i < 0 ? 99 : i }
  const who = ids.filter((id) => loaded(id)).sort((a, b) => rank(a) - rank(b))
  // with one or none, the place is the picture: that one stands back in it
  const slots = who.length === 1 ? [n.slots[1]!] : n.slots
  if (who.length > 1 && NOFRONT.includes(who[0]!)) { const i = who.findIndex((id) => !NOFRONT.includes(id)); if (i > 0) who.unshift(...who.splice(i, 1)) }
  return who.slice(0, slots.length).map((id, i) => {
    const slot: Slot = slots[i]!, metres = tallness[id] ?? 1
    // nobody named is smaller than can be seen on a small screen
    const high = slot.far ? slot.h * metres : Math.max(slot.h * metres, 318)
    return { id, slot, metres, high, front: i === 0 && slots === n.slots, line: high > 700 ? 7 : high > 440 ? 5.5 : 4.5 }
  })
}

/** Put everybody where their place is, stepping aside as far as needed so that no face is over a face. */
function arrange(ids: string[], night: number): Printed[] {
  const n = NIGHTS[night - 1]!
  const taken = new Uint8Array(COLS * ROWS)
  // the title slip and the seal
  const slip = n.plate === 'right' ? [1040, 40, 1550, 160] : [50, 40, 570, 160]
  const out: Printed[] = []
  plan(ids, night).forEach(({ id, slot, metres, high, front, line }) => {
    const s = sprite(id, high, !!slot.flip, line)!
    // small ones keep their feet where a grown person's would be
    const top = front ? slot.top + slot.h * (1 - metres) * 0.25 : slot.top + slot.h - high
    const m = mask(s), f = s.face
    let best: { x: number; y: number; cost: number } | null = null
    for (let step = 0; step <= 30 && !(best && best.cost < Math.abs(step) * 36); step++) for (const dir of step ? [1, -1] : [1]) for (const dy of [0, -44, 44, -130, -240]) {
      const x = Math.round(slot.x + dir * step * 36 - s.w / 2), y = Math.round(top + dy - 8)
      const fx0 = x + f[0], fx1 = x + f[2], fy0 = y + f[1], fy1 = y + f[3]
      const off = fx0 < BOX || fx1 > W - BOX || fy0 < BOX || fy1 > H - BOX
      const onSlip = fx0 < slip[2]! && fx1 > slip[0]! && fy0 < slip[3]! && fy1 > slip[1]!
      let face = 0, faces = 0
      for (let cy = Math.max(0, (fy0 / CELL) | 0); cy < Math.min(ROWS, fy1 / CELL); cy++) for (let cx = Math.max(0, (fx0 / CELL) | 0); cx < Math.min(COLS, fx1 / CELL); cx++) { faces++; face += taken[cy * COLS + cx]! }
      let body = 0, all = 0, out = 0
      const ox = Math.round(x / CELL), oy = Math.round(y / CELL)
      for (let my = 0; my < m.h; my += 2) for (let mx = 0; mx < m.w; mx += 2) if (m.d[my * m.w + mx]) { const cx = ox + mx, cy = oy + my; if (cy >= ROWS) continue; all++; if (cx < 4 || cx >= COLS - 4 || cy < 4) out++; else body += taken[cy * COLS + cx]! }
      const covered = faces ? face / faces : 0, hid = all ? body / all : 0
      const cost = step * 36 + Math.abs(dy) * (Math.abs(dy) > 44 ? 3 : 1) + (off ? 6000 : 0) + (onSlip ? 3000 : 0) + (covered > 0.06 ? 5000 + covered * 3000 : covered * 800) + Math.max(0, hid - 0.22) * 2600 + (all ? (out / all) * 900 : 0)
      if (!best || cost < best.cost) best = { x, y, cost }
    }
    const { x, y } = best!
    const ox = Math.round(x / CELL), oy = Math.round(y / CELL)
    for (let my = 0; my < m.h; my++) for (let mx = 0; mx < m.w; mx++) if (m.d[my * m.w + mx]) { const cx = ox + mx, cy = oy + my; if (cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS) taken[cy * COLS + cx] = 1 }
    out.push({ id, far: !!slot.far, sprite: s, x, y })
  })
  return out
}

let over: HTMLCanvasElement | null = null
/** The grain of the plank and the fibres of the paper, the same on every sheet. */
function grain() {
  if (over) return over
  const c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true })!, R = rng(77)
  g.fillStyle = '#f7ead0'; g.fillRect(0, 0, W, H)
  g.strokeStyle = '#a5835c'; g.globalAlpha = 0.15
  for (let y = 4; y < H; y += 7 + 9 * R()) { g.lineWidth = 1 + 2.4 * R(); g.beginPath(); const ph = R() * 9, a = 2 + 7 * R(); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + a * Math.sin(x * 0.006 + ph)); g.stroke() }
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? '#fdf2d8' : '#8a6a48'; g.globalAlpha = 0.22; g.fillRect(R() * W, R() * H, 2 + 5 * R(), 1.5) }
  return (over = c)
}
function finish(g: CanvasRenderingContext2D) {
  g.globalCompositeOperation = 'multiply'; g.drawImage(grain(), 0, 0); g.globalCompositeOperation = 'source-over'
  // the clean margin of the sheet, and the line round the picture
  g.fillStyle = PAPER; const m = 34; g.fillRect(0, 0, W, m); g.fillRect(0, H - m, W, m); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H)
  g.strokeStyle = KEY; g.lineWidth = 6; g.strokeRect(m, m, W - 2 * m, H - 2 * m)
}
function slip(g: CanvasRenderingContext2D, title: string, side: 'left' | 'right') {
  const x = side === 'right' ? 1052 : 62, y = 56, w = 380
  g.fillStyle = '#f6e7c2'; g.fillRect(x, y, w, 86); g.strokeStyle = KEY; g.lineWidth = 6; g.strokeRect(x, y, w, 86); g.strokeStyle = '#b8361f'; g.lineWidth = 3; g.strokeRect(x + 9, y + 9, w - 18, 68)
  g.fillStyle = KEY; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '56px Brush, serif'; g.font = `${Math.min(56, (56 * 336) / g.measureText(title).width)}px Brush, serif`; g.fillText(title, x + w / 2, y + 45)
  const s = 74, sx = x + w + 20
  g.save(); g.translate(sx, y + 6); g.rotate(-0.04); g.fillStyle = '#b8361f'; g.beginPath(); g.roundRect(0, 0, s, s, 7); g.fill(); g.fillStyle = '#f7ead0'; g.font = `${s * 0.45}px Brush, serif`; g.fillText('夜', s / 2, s * 0.28); g.fillText('中', s / 2, s * 0.73); g.restore()
}

const nightOf = (v: number) => Math.min(14, Math.max(1, Math.round(v) || 1))
/** Fetch and cut everything this print needs, one figure at a time with a breath between, and then pull it. Null if a drawing is not there. */
export async function make(input: PrintInput): Promise<Print | null> {
  if (!(await prepare(input.ids))) return null
  for (const f of plan(input.ids, nightOf(input.night))) { await new Promise((r) => setTimeout(r)); sprite(f.id, f.high, !!f.slot.flip, f.line) }
  await new Promise((r) => setTimeout(r))
  return print(input)
}

/** Draw it. Everybody named must have been sent for with prepare(); null if a drawing is not there. */
export function print(input: PrintInput): Print | null {
  const night = nightOf(input.night), n = NIGHTS[night - 1]!
  if (input.ids.some((id) => ART.includes(id) && !loaded(id))) return null
  const p = new Pen(3100 + night), ctx = { hats: input.hats, floors: 3 + input.rooms }
  n.back(p, ctx)
  const people = arrange(input.ids, night)
  // far ones first. What stands in front of the place stands before all but the nearest.
  const fore = () => n.fore?.(p, ctx)
  for (let i = people.length - 1; i >= 0; i--) {
    if (i === 0 && people.length > 1) fore()
    const { sprite: s, x, y, id } = people[i]!
    const floats = id === 'lanternghost'
    if (i && !floats) p.ell(x + s.foot[0] + 14, y + s.foot[1], s.w * 0.3, s.w * 0.05, 'rgba(31,34,56,0.35)', 0)
    if (floats) p.glow(x + s.w / 2, y + s.h * 0.45, s.h * 0.62, '#ffc257', 0.16)
    p.stamp(s, x, y)
  }
  // what they were given, in or by the hand, and never over a face
  const faces = people.map(({ sprite: s, x, y }) => [x + s.face[0], y + s.face[1], x + s.face[2], y + s.face[3]] as const)
  const laid: Given[] = []
  const give = (i: number) => {
    const { sprite: s, x, y, id } = people[i]!, things = (input.given?.[id] ?? []).slice(-2), size = Math.max(52, Math.min(124, s.h * 0.12))
    const lefty = LEFT.includes(id) ? 1 : 0
    things.forEach((it, k) => {
      let best: { x: number; y: number; cost: number } | null = null
      for (let h = 0; h < s.hand.length; h++) for (let down = 0; down < 6; down++) {
        const hand = s.hand[(lefty + k + h) % s.hand.length]!
        const tx = Math.max(90, Math.min(W - 90, x + hand[0])), ty = Math.max(100, Math.min(H - 44 - size * 0.55, y + hand[1] - size * 0.28 + down * size * 0.5))
        let over = 0
        for (const f of faces) over += Math.max(0, Math.min(f[2], tx + size * 0.5) - Math.max(f[0], tx - size * 0.5)) * Math.max(0, Math.min(f[3], ty + size * 0.5) - Math.max(f[1], ty - size * 0.6))
        const cost = over + h * 300 + down * 200
        if (!best || cost < best.cost) best = { x: tx, y: ty, cost }
      }
      const kind = DRAWN.includes(it) ? it : 'parcel'
      laid.push({ id, item: kind, x: best!.x, y: best!.y, size })
      thing(p, kind, best!.x, best!.y, size)
    })
  }
  for (let i = people.length - 1; i >= 0; i--) give(i)
  if (people.length <= 1) fore()
  n.air?.(p, ctx)
  const colour = p.colour, cg = p.g
  const final = canvas(W, H), g = final.getContext('2d', { willReadFrequently: true })!
  g.drawImage(colour, 0, 0); g.drawImage(p.line, 0, 0)
  finish(g); finish(cg)
  slip(g, n.title, n.plate)
  return { colour, final, people, things: laid, title: n.title }
}
