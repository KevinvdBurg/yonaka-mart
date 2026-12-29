// The note key, development only: P keeps the picture, the spot and a few words (captures/notes/).
// On the picture one draws arrows (at what is meant) or a free line.
// The other half is tools/play/notes-plugin.mjs. Reads the game through window.__game.
import * as THREE from 'three/webgpu'
import { saves } from './save'

type Point = [number, number] // 0..1 across and down the picture
type Mark = { kind: 'arrow'; from: Point; to: Point } | { kind: 'line'; points: Point[] }
type Slip = { note: Record<string, unknown>; picture: HTMLCanvasElement; marks: Mark[]; camera: THREE.Camera }
const RED = '#d8261c', WIDE = 1920
/** An arrow, as parts of the picture's width: thickness of the shaft, length and half width of the head, and the shortest drag that is one. */
const SHAFT = 0.012, HEAD = 0.038, WING = 0.019, LEAST = 0.01
const CSS = `
.ym.notes { z-index: 40 }
.ym.notes section.paper { width: min(92vw, 44em); padding: 0.8em 1.2em 1em }
.ym.notes .pic { position: relative; width: fit-content; margin: 0 auto 0.6em; touch-action: none; cursor: crosshair; line-height: 0 }
.ym.notes .pic img { display: block; max-width: 100%; max-height: min(58vh, 100vh - 14em) }
.ym.notes .pic canvas { position: absolute; inset: 0; width: 100%; height: 100% }
.ym.notes input { width: 100%; font: inherit; color: inherit; background: #fffdf4; border: 1px solid #a87a51; padding: 0.35em 0.6em; user-select: text }
.ym.notes .row { display: flex; gap: 0.6em; margin-top: 0.6em }
.ym.notes .row button { text-align: center; font-family: Sign }
.ym.notes .fail { color: var(--red); margin: 0.4em 0 0 }
.ym.notes li { display: grid; grid-template-columns: 10em 1fr auto; gap: 0.8em; align-items: center; padding: 0.4em 0; border-bottom: 1px solid #caae79 }
.ym.notes ul { list-style: none; margin: 0 0 0.6em; padding: 0 }
.ym.notes li img { width: 100%; display: block }
.ym.notes li button { width: auto; border: none }
.ym.notes .tools { display: flex; justify-content: center; gap: 0.5em; margin: 0 0 0.5em }
.ym.notes .tools button { width: auto; min-width: 6em; text-align: center; font-family: Sign; font-size: 0.85em; padding: 0.15em 0.8em }
`

const el = <K extends keyof HTMLElementTagNameMap>(parent: Node, tag: K, text = '', cls = '') => {
  const e = document.createElement(tag); e.className = cls; e.textContent = text; parent.appendChild(e); return e
}
const api = async (path: string, send?: unknown) => {
  const r = await fetch('/__note' + path, send ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(send) } : undefined)
  const data = await r.json().catch(() => null)
  if (!r.ok || data === null) throw new Error(data?.error ?? 'the server answered ' + r.status)
  return data
}

export function startNotes(hold: (on: boolean) => void) {
  const game = () => (window as unknown as { __game?: any }).__game
  el(document.head, 'style', CSS)
  let root: HTMLElement | null = null, sheet: HTMLElement
  /** What has all the keys and the mouse now. */
  let mode: 'slip' | 'list' | null = null
  let slip: Slip | null = null, relock = false, sending = false, back: Element | null = null
  /** What dragging does: kept from one note to the next. */
  let tool: Mark['kind'] = 'arrow'

  function open(title: string, label: string) {
    root?.remove()
    root = el(document.body, 'div', '', 'ym notes'); root.style.fontSize = 18 * saves.loadSettings().textSize + 'px'
    sheet = el(el(root, 'div', '', 'shade'), 'section', '', 'paper')
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', label)
    if (title) el(sheet, 'h2', title)
  }
  function close() {
    root?.remove(); root = null
    if (mode === 'slip') {
      slip = null; hold(false)
      if (relock) game().renderer.domElement.requestPointerLock?.()?.catch?.(() => {})
    } else (back as HTMLElement | null)?.focus?.()
    mode = null
  }

  // ---- the picture -----------------------------------------------------------------------------------------
  /** The canvas as it is on screen. WebGPU empties it after the frame, so it is read in the frame that draws it: our turn comes after the game's. */
  async function grab(canvas: HTMLCanvasElement) {
    for (let tries = 1; ; tries++) {
      await new Promise((r) => requestAnimationFrame(r))
      const t = performance.now(), k = Math.min(1, WIDE / canvas.width), picture = document.createElement('canvas')
      picture.width = Math.round(canvas.width * k); picture.height = Math.round(canvas.height * k)
      picture.getContext('2d')!.drawImage(canvas, 0, 0, picture.width, picture.height)
      const small = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!; small.canvas.width = small.canvas.height = 16
      small.drawImage(picture, 0, 0, 16, 16)
      // black: the game was too busy to draw that frame
      if (tries < 30 && !small.getImageData(0, 0, 16, 16).data.some((v, i) => i % 4 < 3 && v > 8)) continue
      return { picture, ms: Math.round(performance.now() - t) }
    }
  }
  /** Everything known about this moment. */
  function moment() {
    const g = game(), [x, z, yaw, pitch] = g.pose as number[], s = g.state, w = g.wait, set = saves.loadSettings(), c = g.renderer.domElement, deg = 180 / Math.PI
    const talking = w && ['say', 'ask', 'talk', 'want'].includes(w.k)
    return {
      place: g.place, x: +x!.toFixed(2), z: +z!.toFixed(2), eye: +g.camera.position.y.toFixed(2), yaw: Math.round(yaw! * deg), pitch: Math.round(pitch! * deg),
      night: s.night, phase: s.phase, weather: s.weather, hand: g.hand ?? null, speaking: talking ? w.who : null, said: w?.k === 'say' || w?.k === 'ask' ? w.text : null,
      request: w?.k === 'want' ? { who: w.who, text: w.text } : null, held: [...s.bag], focus: g.focus, busy: g.busy,
      screen: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio, canvas: [c.width, c.height] }, backend: g.info().backend, quality: set.quality,
    }
  }

  // ---- the slip --------------------------------------------------------------------------------------------
  async function take() {
    const g = game(), canvas = g.renderer.domElement as HTMLCanvasElement
    mode = 'slip'; hold(true)
    relock = document.pointerLockElement === canvas; if (relock) document.exitPointerLock()
    try {
      const note = moment(), { picture, ms } = await grab(canvas)
      slip = { note: { ...note, grabMs: ms }, picture, marks: [], camera: g.camera.clone(false) } // where the eyes were: the rays start there
      build()
    } catch (e) { console.error(e); close() } // never leave the game standing still with nothing to press
  }
  /** How far a drag went, as a part of the picture's width. */
  const length = (from: Point, to: Point, wide: number, high: number) => Math.hypot(to[0] - from[0], ((to[1] - from[1]) * high) / wide)
  const long = (m: Mark, c: { width: number; height: number }) => m.kind === 'line' || length(m.from, m.to, c.width, c.height) >= LEAST
  /** The red marks, on a picture this many times as wide as the one drawn on. An arrow is measured by the picture itself. */
  function paint(c: CanvasRenderingContext2D, marks: Mark[], scale: number) {
    const { width, height } = c.canvas
    c.strokeStyle = c.fillStyle = RED; c.lineCap = c.lineJoin = 'round'
    for (const m of marks) {
      if (m.kind === 'line') {
        const [first, ...rest] = m.points
        c.lineWidth = 3 * scale; c.beginPath(); c.moveTo(first![0] * width, first![1] * height)
        for (const [x, y] of [first!, ...rest]) c.lineTo(x * width, y * height)
        c.stroke(); continue
      }
      if (!long(m, c.canvas)) continue
      const x = m.from[0] * width, y = m.from[1] * height, tx = m.to[0] * width, ty = m.to[1] * height
      const all = Math.hypot(tx - x, ty - y), ux = (tx - x) / all, uy = (ty - y) / all
      const small = Math.min(1, all / (HEAD * width * 1.4)), head = HEAD * width * small, wing = WING * width * small // a short arrow keeps a shaft
      const bx = tx - ux * head, by = ty - uy * head // the foot of the head
      c.lineWidth = SHAFT * width * small; c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.stroke()
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(bx - uy * wing, by + ux * wing); c.lineTo(bx + uy * wing, by - ux * wing); c.closePath(); c.fill()
    }
  }
  /** The thing in the scene behind a point of the picture: what was meant. Null when there is nothing or it cannot be told. */
  function pointedAt(camera: THREE.Camera, [x, y]: Point) {
    try {
      const scene = game().camera.parent as THREE.Object3D, ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera as THREE.PerspectiveCamera); ray.layers.mask = camera.layers.mask
      const seen: THREE.Object3D[] = []
      scene.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) seen.push(o) })
      const hits: THREE.Intersection[] = []
      for (const o of seen) try { ray.intersectObject(o, false, hits) } catch { /* a mesh without points on this side */ }
      hits.sort((a, b) => a.distance - b.distance)
      // mist, glow and shadow lie in front of things: the first solid one, if there is one
      const solid = (h: THREE.Intersection) => { const m = [(h.object as THREE.Mesh).material].flat()[0]!; return !m.transparent || m.depthWrite }
      const hit = hits.find(solid) ?? hits[0]; if (!hit) return null
      let frame: { id: string; inv: THREE.Matrix4 } | undefined, name = ''
      for (let o: THREE.Object3D | null = hit.object; o && !frame; o = o.parent) { name ||= o.name; frame = o.userData.frame }
      const p = frame ? hit.point.clone().applyMatrix4(frame.inv) : hit.point // in the coordinates of its place, as x and z of the note are
      return { place: frame?.id ?? null, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), name }
    } catch (e) { console.warn('no thing under the arrow', e); return null }
  }
  let redraw = () => {}, undo = () => {}
  function build() {
    const { picture, marks } = slip!
    open('', 'A note')
    const tools = el(sheet, 'div', '', 'tools')
    const button = (name: string) => { const b = el(tools, 'button', name); b.type = 'button'; return b }
    const arrow = button('Arrow'), draw = button('Draw'), back = button('Undo')
    const pic = el(sheet, 'div', '', 'pic'), img = el(pic, 'img'), over = el(pic, 'canvas')
    img.alt = 'The picture you took'
    redraw = () => {
      const r = over.getBoundingClientRect(), k = devicePixelRatio
      over.width = Math.round(r.width * k); over.height = Math.round(r.height * k)
      paint(over.getContext('2d')!, marks, k)
      arrow.setAttribute('aria-pressed', String(tool === 'arrow')); draw.setAttribute('aria-pressed', String(tool === 'line'))
      back.disabled = !marks.length
    }
    let drag: Mark | null = null
    /** A drag too short to be an arrow leaves nothing behind. */
    const drop = () => { const i = drag ? marks.indexOf(drag) : -1; if (i >= 0 && !long(drag!, over)) marks.splice(i, 1); drag = null }
    undo = () => { drag = null; marks.pop(); redraw() }
    const choose = (t: Mark['kind']) => { if (!sending) { tool = t; redraw() } sheet.querySelector('input')!.focus() }
    arrow.onclick = () => choose('arrow'); draw.onclick = () => choose('line')
    back.onclick = () => { if (!sending) undo(); sheet.querySelector('input')!.focus() }
    img.onload = () => redraw()
    img.src = picture.toDataURL('image/jpeg', 0.8)
    const at = (e: PointerEvent): Point => { const r = over.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))] }
    over.onpointerdown = (e) => {
      if (e.button !== 0 || sending) return
      over.setPointerCapture(e.pointerId); const p = at(e)
      marks.push((drag = tool === 'arrow' ? { kind: 'arrow', from: p, to: p } : { kind: 'line', points: [p] })); redraw()
    }
    over.onpointermove = (e) => { if (!drag) return; if (drag.kind === 'arrow') drag.to = at(e); else drag.points.push(at(e)); redraw() }
    over.onpointerup = over.onpointercancel = () => { drop(); redraw() }
    const words = el(sheet, 'input'); words.type = 'text'; words.maxLength = 500; words.placeholder = 'A few words, or nothing'; words.setAttribute('aria-label', 'Note')
    const row = el(sheet, 'div', '', 'row')
    const yes = el(row, 'button', 'Keep  ·  Enter'), no = el(row, 'button', 'Throw away  ·  Esc'); yes.type = no.type = 'button'
    yes.onclick = () => void keep(); no.onclick = () => { if (!sending) close() }
    words.focus(); redraw()
  }
  async function keep() {
    const s = slip; if (!s || sending) return
    sending = true
    sheet.querySelector('.fail')?.remove()
    try {
      let drawn: string | null = null
      const over = sheet.querySelector<HTMLCanvasElement>('.pic canvas')!, made = s.marks.filter((m) => long(m, over))
      const marks = made.map((m) => (m.kind === 'arrow' ? { ...m, at: pointedAt(s.camera, m.to) } : m))
      if (made.length) {
        const c = document.createElement('canvas'); c.width = s.picture.width; c.height = s.picture.height
        const ctx = c.getContext('2d')!; ctx.drawImage(s.picture, 0, 0)
        paint(ctx, made, c.width / sheet.querySelector('.pic')!.getBoundingClientRect().width) // as thick as it looked
        drawn = c.toDataURL('image/jpeg', 0.9)
      }
      await api('', { note: { text: sheet.querySelector('input')!.value.trim(), ...s.note, marks }, picture: s.picture.toDataURL('image/jpeg', 0.9), drawn })
      sending = false; close()
    } catch (e) {
      sending = false
      el(sheet, 'p', 'This note was not saved (' + (e as Error).message + '). Your words are still here.', 'fail').setAttribute('role', 'alert')
      sheet.querySelector('input')!.focus()
    }
  }

  // ---- the list, from the pause menu -----------------------------------------------------------------------
  async function list() {
    back = document.activeElement; mode = 'list'
    open('Notes', 'Notes')
    const items = el(sheet, 'ul'), shut = el(sheet, 'button', 'Back'); shut.type = 'button'; shut.onclick = close; shut.focus()
    async function fill() {
      try {
        const notes = (await api('')) as { id: string; text: string; night: number; drawn: boolean }[]
        items.replaceChildren()
        if (!notes.length) el(items, 'p', 'No notes yet.')
        for (const n of notes) {
          const li = el(items, 'li'), img = el(li, 'img'), words = el(li, 'div', n.text || '(no words)')
          img.src = `/__note/${n.id}/${n.drawn ? 'drawn' : 'picture'}.jpg`; img.alt = ''
          el(words, 'small', 'Night ' + n.night)
          const cross = el(li, 'button', '×'); cross.type = 'button'; cross.setAttribute('aria-label', 'Remove this note')
          cross.onclick = async () => { cross.disabled = true; try { await api('/remove', { id: n.id }) } catch (e) { el(words, 'small', 'Not removed: ' + (e as Error).message, 'fail'); return } await fill(); count(); shut.focus() }
        }
      } catch (e) { items.replaceChildren(); el(items, 'p', 'The notes could not be read (' + (e as Error).message + ').', 'fail') }
    }
    await fill()
  }
  let line: HTMLButtonElement | null = null
  async function count() {
    const b = line; if (!b) return
    try { const n = (await api('')).length; b.textContent = `Notes (${n})`; b.hidden = b.disabled = !n } catch { b.hidden = true }
  }
  addEventListener('ym:pause', (e) => {
    line = el((e as CustomEvent<HTMLElement>).detail, 'button', 'Notes'); line.type = 'button'; line.hidden = line.disabled = true /* until there are any */; line.onclick = () => void list(); void count()
  })

  // ---- keys and mouse ----------------------------------------------------------------------------------------
  // Registered before the game's and the boxes' own listeners, so while a note is open nothing reaches them.
  // A key or button that went down before may still come up in the game: a hand job must not stay pressed.
  const mine = new Set<string>()
  const stop = (e: Event) => e.stopImmediatePropagation()
  addEventListener('keydown', (e) => {
    if (!mode) {
      const g = game()
      if (e.code !== 'KeyP' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !g?.playing || g.modal) return
      if (Object.values(saves.loadSettings().keys).includes('KeyP')) return // somebody gave P another job
      stop(e); e.preventDefault(); mine.add(e.code); void take()
      return
    }
    stop(e); mine.add(e.code)
    if (e.isComposing) return
    if (!root || (mode === 'slip' && !slip)) { e.preventDefault(); return } // the picture is still being taken
    if (e.code === 'Escape') { e.preventDefault(); if (!sending) close(); return }
    if (mode !== 'slip') return
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ' && slip!.marks.length) { e.preventDefault(); if (!sending) undo() }
    else if ((e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) void keep() }
  }, true)
  addEventListener('keyup', (e) => { if (mine.delete(e.code) || mode) stop(e) }, true)
  let pressed = false // a mouse button went down on a note
  addEventListener('mousedown', (e) => { if (!mode) return; pressed = true; stop(e); if (!(e.target instanceof HTMLInputElement)) e.preventDefault() }, true)
  addEventListener('mouseup', (e) => { if (pressed) { pressed = false; stop(e) } }, true)
  addEventListener('mousemove', (e) => { if (mode) stop(e) }, true)
  addEventListener('wheel', (e) => { if (mode) stop(e) }, true)
  addEventListener('resize', () => { if (mode === 'slip' && slip && root) redraw() })
}
