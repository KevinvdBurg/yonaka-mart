// What a case or a shelf sells, painted on a card beside its name, for who cannot read the signs. The clerk stood the real things
// before the paper and painted them: every card is one cell of one sheet, painted once from the models, and all cards are one shape.
// None hangs in the air: over the chilled case they stand in a grooved lath, on the shelves they hang in pegs from a lath under the board, on the wall they are pinned.
import * as THREE from 'three/webgpu'
import { mx_noise_float, normalLocal, texture } from 'three/tsl'
import { frames, normalPlace, positionPlace } from '../../engine/frame'
import { inkLine } from '../../engine/ink'
import { prop, propTint, hasProp, solid } from '../props'
import { items } from '../story/items'
import { box, drawn, join, noise, paper, turned, type V3 } from './kit'

const W = 192, H = 240, COLS = 8, HAIR = 0.6 // the lower part of a card holds the name
type Card = { id: string; at: [number, number, number]; /** in degrees, 0 faces the window */ yaw: number; w: number; /** Its name hangs beside it already: the picture alone. */ bare?: true }
const row = (ids: string[], f: (i: number) => Omit<Card, 'id'>) => ids.map((id, i): Card => ({ id, ...f(i) }))
/** In shop coordinates, each over or before the thing itself. One size in a row, and one step from card to card. */
const CARDS: Card[] = [
  ...row(['bento', 'pan_melon', 'pudding', 'dango', 'cucumber', 'mikan'], (i) => ({ at: [4.128, 1.87, -0.55 + i * 0.42], yaw: -90, w: 0.22 })),
  ...row(['tea_bottle', 'ramune', 'milk_bottle', 'peach_drink', 'ice'], (i) => ({ at: [-4.121, 1.363, [-0.75, -0.35, 0.15, 0.55, 1.25][i]!], yaw: 90, w: 0.18 })),
  // along the edges of the two shelves, each under the thing it shows
  ...row(['candle', 'hat_knit', 'gloves', 'matches', 'blanket', 'batteries', 'towel', 'soap'], (i) => ({ at: [1.36 + i * 0.268, 0.942, 0.874], yaw: 180, w: 0.18 })),
  ...row(['teru_bozu', 'tape', 'fan_paper', 'bell', 'notebook', 'mask_paper', 'needle_kit', 'comb'], (i) => ({ at: [-1.36 - i * 0.268, 0.942, 0.874], yaw: 180, w: 0.18 })),
  ...row(['oden_daikon', 'oden_egg', 'oden_chikuwa', 'oden_konnyaku', 'oden_mochi'], (i) => ({ at: [-1.58 + i * 0.305, 1.5, -3.332], yaw: 0, w: 0.2, bare: true })),
  ...row(['oden_kombu', 'onigiri_salmon', 'onigiri_plum', 'onigiri_plain'], (i) => ({ at: [-1.365 + i * 0.235, 1.2, -3.332], yaw: 0, w: 0.21 })),
]
const rows = Math.ceil(CARDS.length / COLS)
/** How a thing lies best before the brush: turned and tipped, in radians. */
const POSE: Record<string, [number, number]> = { gloves: [0, 1.35], towel: [-0.5, 0.75], blanket: [-0.5, 0.6], cucumber: [0.35, 0.75], bento: [-0.45, 0.8], comb: [0, 0.35], matches: [-0.4, 0.8], tape: [-0.4, 0.8], soap: [-0.4, 0.8], notebook: [-0.3, 0.9], mask_paper: [0, 0], fan_paper: [0, 0], teru_bozu: [0, 0.05], batteries: [-0.3, 0.2], ice: [0, 0.1] }

const DEEP = 0.004
/** What the cards stand in or hang from: laths, pegs and pins. */
function holders() {
  const WOOD = '#8a5a38', DARK = '#6b4128', g: THREE.BufferGeometry[] = []
  // on the chilled case: a lath with a groove, two lips and the slot between them
  for (const x of [4.114, 4.142]) g.push(box(WOOD, [0.02, 0.018, 2.42], [x, 1.864, 0.5])); g.push(box(DARK, [0.03, 0.016, 2.4], [4.128, 1.862, 0.5]))
  for (const z of [-0.6, 0.5, 1.6]) g.push(box(DARK, [0.066, 0.012, 0.05], [4.132, 1.858, z]))
  const peg = (at: V3, across: 'x' | 'z') => { const [x, y, z] = at; g.push(box('#d3a468', across === 'x' ? [0.016, 0.046, 0.02] : [0.02, 0.046, 0.016], [x, y, z])) }
  for (const s of [1, -1]) { g.push(box(WOOD, [2.1, 0.02, 0.012], [s * 2.3, 1.178, 0.88])) }
  for (const [z0, z1] of [[-0.985, -0.125], [-0.085, 0.775], [0.835, 1.675]] as const) g.push(box(WOOD, [0.012, 0.02, z1 - z0], [-4.127, 1.597, (z0 + z1) / 2]))
  for (const c of CARDS) {
    const h = c.w * (c.bare ? (H * HAIR) / W + 0.12 : H / W), [x, y, z] = c.at, top = y + h
    if (c.yaw === 0) g.push(turned('#b3261c', [[0, 0.011], [0.006, 0.009], [0.0075, 0.005], [0.004, 0.001], [0, 0]], [x, top - 0.014, z + 0.001], [Math.PI / 2, 0, 0], 10))
    else if (c.yaw !== -90) for (const k of [-0.3, 0.3]) if (c.yaw === 180) peg([x + k * c.w, top + 0.002, z - 0.002], 'x'); else peg([x + 0.003, top + 0.002, z + k * c.w], 'z')
  }
  return solid(join(g), 0.0014)
}

export function pictureCards() {
  const sheet = new THREE.RenderTarget(W * COLS, H * rows, { colorSpace: THREE.SRGBColorSpace, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true })
  sheet.texture.anisotropy = 16
  const pos: number[] = [], uvs: number[] = [], nor: number[] = [], index: number[] = [], up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), turn = new THREE.Quaternion(), lean = new THREE.Quaternion()
  CARDS.forEach((c, i) => {
    const h = c.w * (c.bare ? (H * HAIR) / W + 0.12 : H / W), part = c.bare ? HAIR + 0.1 : 1, u = (i % COLS) / COLS, top = 1 - Math.floor(i / COLS) / rows
    turn.setFromAxisAngle(up, (c.yaw * Math.PI) / 180).multiply(lean.setFromAxisAngle(v.set(0, 0, 1), c.yaw === 0 ? (noise(i) - 0.5) * 0.05 : 0)); const face = new THREE.Vector3(), add = (corners: V3[], n0: V3, uv: (k: number) => [number, number]) => { const n = pos.length / 3; face.set(...n0).applyQuaternion(turn); corners.forEach((p, k) => { v.set(...p).applyQuaternion(turn); pos.push(v.x + c.at[0], v.y + c.at[1], v.z + c.at[2]); nor.push(face.x, face.y, face.z); uvs.push(...uv(k)) }); index.push(n, n + 1, n + 2, n, n + 2, n + 3) }
    const X = c.w / 2, Q = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]] as const, bare = (): [number, number] => [u + 0.03 / COLS, 1 - (top - 0.02 / rows)] // the empty corner of its own cell
    add([[-X, 0, 0], [X, 0, 0], [X, h, 0], [-X, h, 0]], [0, 0, 1], (k) => [u + (Q[k]![0] + 0.5) / COLS, 1 - (top - ((1 - Q[k]![1]) * part) / rows)])
    if (c.yaw === 0) return // flat on the wall
    add([[X, 0, -DEEP], [-X, 0, -DEEP], [-X, h, -DEEP], [X, h, -DEEP]], [0, 0, -1], bare)
    for (const s of [-1, 1]) add([[s * X, 0, s * -DEEP / 2 - DEEP / 2], [s * X, 0, s * DEEP / 2 - DEEP / 2], [s * X, h, s * DEEP / 2 - DEEP / 2], [s * X, h, s * -DEEP / 2 - DEEP / 2]], [s, 0, 0], bare)
    add([[-X, h, 0], [X, h, 0], [X, h, -DEEP], [-X, h, -DEEP]], [0, 1, 0], bare)
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(index)
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = texture(sheet.texture).rgb.mul(propTint).mul(normalPlace.y.abs().mul(0.18).add(0.86)).mul(mx_noise_float(positionPlace.mul(30)).mul(0.07).add(0.98))
  const object = new THREE.Mesh(g, m); object.name = 'picture cards'; object.visible = false; object.add(holders()); let ready = false
  return {
    object,
    /** Paints the sheet, once. `warm` makes the programs for it ready first, so the title does not stand still. */
    async paint(renderer: THREE.WebGPURenderer, warm: (what: THREE.Object3D, eye: THREE.Camera, target: THREE.RenderTarget) => Promise<void>) {
      if (ready || !hasProp('pan_melon')) return
      const studio = new THREE.Group(); studio.position.y = 50 // high up, out of every shadow the paint knows
      const back = drawn(W * COLS, H * rows, (x) => CARDS.forEach((c, i) => {
        x.save(); x.translate((i % COLS) * W, Math.floor(i / COLS) * H); x.beginPath(); x.rect(0, 0, W, H); x.clip()
        paper(x, W, H, ['#f3e6c4', '#f6ead0', '#efe0b4'][i % 3])
        x.fillStyle = ['#e9b25c55', '#8fc0a855', '#e9927455'][i % 3]!; x.beginPath(); x.ellipse(W / 2, H * 0.36, W * 0.4, H * 0.27, noise(i) - 0.5, 0, 7); x.fill()
        if (!c.bare) { const name = items[c.id]!.jp!, size = Math.min(50, (W - 18) / [...name].length); x.fillStyle = '#2a1c30'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${size}px Sign`; x.fillText(name, W / 2, H * 0.845); x.strokeStyle = '#b3261c'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(22, H * 0.71); x.quadraticCurveTo(W / 2, H * 0.7 + 5 * noise(i + 2), W - 20, H * 0.712); x.stroke() }
        x.restore()
      }))
      await document.fonts.load('400 40px Sign', '夜').catch(() => {}); back.redraw(); back.colorSpace = THREE.SRGBColorSpace
      const bm = new THREE.MeshBasicNodeMaterial(); bm.colorNode = texture(back).rgb; const wall = new THREE.Mesh(new THREE.PlaneGeometry(COLS * W, rows * H), bm); wall.position.z = -400; studio.add(wall)
      const box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(), bold = inkLine(normalLocal.mul(0.0032))
      CARDS.forEach((c, i) => {
        const [yaw, tip] = POSE[c.id] ?? [-0.35, 0.42], thing = prop(items[c.id]!.model ?? c.id, true), stand = new THREE.Group(), skin = thing.children[0] as THREE.Mesh
        thing.rotation.set(0, yaw, 0); stand.rotation.x = tip; stand.add(thing); if (skin?.geometry) skin.add(new THREE.Mesh(skin.geometry, bold))
        stand.updateMatrixWorld(true); box.setFromObject(stand); box.getSize(size); box.getCenter(mid); const k = Math.min((W * 0.8) / size.x, (H * 0.58) / size.y)
        stand.scale.setScalar(k); stand.position.set((i % COLS + 0.5 - COLS / 2) * W - mid.x * k, (rows / 2 - Math.floor(i / COLS) - 0.36) * H - mid.y * k, -mid.z * k); studio.add(stand)
      })
      const eye = new THREE.OrthographicCamera((-COLS * W) / 2, (COLS * W) / 2, (rows * H) / 2, (-rows * H) / 2, 1, 2000); eye.position.z = 1000; studio.add(eye)
      frames.shop.group.add(studio); studio.updateMatrixWorld(true); studio.visible = true
      const shut = () => { studio.visible = false }; shut()
      studio.visible = true; const made = warm(studio, eye, sheet); shut(); await made.catch(() => {})
      const was = renderer.getRenderTarget(); studio.visible = true; studio.updateMatrixWorld(true)
      try { renderer.setRenderTarget(sheet); renderer.render(studio as unknown as THREE.Scene, eye); ready = object.visible = true } finally { renderer.setRenderTarget(was); studio.removeFromParent(); wall.geometry.dispose(); back.dispose(); bm.dispose() }
    },
  }
}
