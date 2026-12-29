// Flat pictures of people: a shadow on paper, and a name strip with a face on it. Drawn from the same painted parts as the people themselves.
import * as THREE from 'three/webgpu'
import { texture } from 'three/tsl'
import { portrait } from '../portrait'
import { propTint } from '../props'

type Card = { map: THREE.Texture; wide: number; high: number; foot: number }
const cards = new Map<string, Promise<Card | null>>()
function once(key: string, make: () => Promise<Card | null>) { let p = cards.get(key); if (!p) cards.set(key, (p = make())); return p }
const map = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }

/** Small on purpose: a shadow on paper has soft edges. */
const dark = (who: string) => once('shadow ' + who, async () => {
  const p = await portrait(who); if (!p) return null
  const k = 150 / p.image.height, c = document.createElement('canvas'), pad = 4; c.width = Math.ceil(p.image.width * k) + pad * 2; c.height = 150 + pad * 2
  const g = c.getContext('2d')!; g.drawImage(p.image, pad, pad, p.image.width * k, 150); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2b1c2e'; g.fillRect(0, 0, c.width, c.height)
  const s = (150 + pad * 2) / 150; return { map: map(c), wide: p.width * (c.width / (p.image.width * k)), high: p.height * s, foot: p.foot + (pad / (p.image.width * k)) * p.width }
})
const strip = (who: string) => once('strip ' + who, async () => {
  const p = await portrait(who), c = document.createElement('canvas'); c.width = 192; c.height = 288; const g = c.getContext('2d')!
  g.fillStyle = '#c99762'; g.fillRect(0, 0, 192, 288); g.strokeStyle = '#a97442'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(12 + i * 21, 0); g.bezierCurveTo(6 + i * 21, 90, 22 + i * 21, 190, 12 + i * 21, 288); g.stroke() }
  g.fillStyle = '#f0e2bf'; g.fillRect(14, 34, 164, 240)
  if (p) { g.save(); g.beginPath(); g.rect(14, 34, 164, 240); g.clip(); const k = Math.max(164 / p.image.width, 0.95) * 1.02, w = p.image.width * k, h = p.image.height * k; g.drawImage(p.image, 96 - w / 2, 44, w, h); g.restore() }
  g.strokeStyle = '#2b1c2e'; g.lineWidth = 4; g.strokeRect(14, 34, 164, 240); g.fillStyle = '#2b1c2e'; g.beginPath(); g.arc(96, 17, 7, 0, 7); g.fill()
  return { map: map(c), wide: 0.15, high: 0.225, foot: 0.075 }
})
function show(into: THREE.Group, card: Promise<Card | null>, high: number, tinted: boolean, cut = 0) {
  void card.then((c) => {
    if (!c) return
    const k = Math.min(1, high / c.high), m = new THREE.MeshBasicNodeMaterial({ transparent: !tinted, alphaTest: tinted ? 0.5 : 0.02, depthWrite: tinted, side: THREE.DoubleSide }), t = texture(c.map)
    m.colorNode = tinted ? t.rgb.mul(propTint) : t.rgb; m.opacityNode = tinted ? t.a : t.a.mul(0.88)
    const full = c.high * k, o = new THREE.Mesh(new THREE.PlaneGeometry(c.wide * k, full - cut), m), uv = o.geometry.attributes.uv!
    for (let i = 0; i < uv.count; i++) uv.setY(i, (cut + uv.getY(i) * (full - cut)) / full)
    o.position.set((c.wide / 2 - c.foot) * k, (full - cut) / 2, 0); into.add(o)
    into.userData.free = () => { o.geometry.dispose(); m.dispose() }
  })
}
/** `cut`: metres left off at the feet, where the paper ends and a shadow has nothing to fall on. */
export function shadowCard(who: string, high: number, cut = 0) { const g = new THREE.Group(); show(g, dark(who), high, false, cut); return g }
const veil = new THREE.MeshBasicNodeMaterial({ color: '#2b1c2e', transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthFunc: THREE.LessDepth })
/** The shadow of a thing: the thing itself, pressed flat against the paper. */
export function shadowThing(o: THREE.Object3D) {
  const g = new THREE.Group(), body = o.children[0] as THREE.Mesh; o.scale.z *= 0.0005; g.add(o)
  body.material = veil; body.children = body.children.filter((m) => { const c = m as THREE.Mesh, line = (c.material as THREE.Material).side === THREE.BackSide; if (!line) c.material = veil; return !line })
  return g
}
export function faceCard(who: string) { const g = new THREE.Group(); show(g, strip(who), 1, true); return g }
