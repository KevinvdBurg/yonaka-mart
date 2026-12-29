import * as THREE from 'three/webgpu'
import { texture, uniform, uv, vec3 } from 'three/tsl'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { decoded } from './decode'
import { coming, small } from './progress'
import { storedCuts } from './chunks'
import type { Answer, Level, Order } from './pack.worker'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const HDR = 4 // must match tools/blender/yonaka.py

/** The two light groups. Fade or tint them to change the time, mood or power. */
export type LightMix = ReturnType<typeof lightMix>
export const lightMix = () => ({
  cool: uniform(new THREE.Color(1, 1, 1)),
  warm: uniform(new THREE.Color(1, 1, 1)),
})

/** Every baked picture that was loaded, so they can go to the graphics chip ahead of time, one by one. */
export const pictures: THREE.Texture[] = []
export async function dataTexture(url: string, half = false) {
  const t = await decoded(url, { flipY: false, half })
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = 8; pictures.push(t)
  return t
}

let packs = false, half = false
/** Finds out whether this graphics chip reads packed pictures. `small` leaves out the largest size of every one, so they take a quarter of the memory. */
export function prepareTextures(renderer: THREE.WebGPURenderer, small = false) { packs = renderer.hasFeature('texture-compression-bc'); half = small; chip = renderer }

let chip: THREE.WebGPURenderer | undefined, share: (() => number) | null = null, left = 0, fresh: Promise<void> | null = null, line: Promise<void> = Promise.resolve()
/** From now on packed pictures go to the graphics chip a few rows at a time: `bytes` says how much may go along in a millisecond, so a quick screen gets less with each frame. A whole sheet at once holds up the frame it lands in. */
export function trickle(bytes: () => number) { share = bytes }
/** Waits for the next frame, and until the chip has the last lot: a chip that is behind holds up everybody who writes to it. */
const room = async (chipReady: () => Promise<unknown>) => {
  while (left <= 0) { const from = performance.now(); await (fresh ??= chipReady().then(() => new Promise((r) => requestAnimationFrame(() => { fresh = null; left += share!() * Math.min(60, performance.now() - from); r() })))) }
}
/** Sends one packed picture, all sizes of it. Nobody may draw with it before this is done. */
async function send(t: THREE.CompressedTexture, levels: Level[]) {
  const back = chip!.backend as unknown as { device: GPUDevice; get(t: THREE.Texture): { texture: GPUTexture } }
  t.source.dataReady = false; chip!.initTexture(t); const to = back.get(t).texture // made, still empty
  for (const [mipLevel, l] of levels.entries()) {
    const wide = Math.ceil(l.width / 4), high = Math.ceil(l.height / 4), row = wide * 16
    for (let y = 0; y < high; ) {
      await room(() => back.device.queue.onSubmittedWorkDone()); const rows = Math.min(high - y, Math.max(1, Math.floor(left / row))); left -= rows * row
      back.device.queue.writeTexture({ texture: to, mipLevel, origin: [0, y * 4] }, l.data.subarray(y * row, (y + rows) * row), { bytesPerRow: row, rowsPerImage: rows }, [wide * 4, rows * 4]); y += rows
    }
    l.data = new Uint8Array(0)
  }
  t.source.dataReady = true
}

const crew: Worker[] = [], waiting = new Map<number, { done: (l: Level[]) => void; fail: (e: Error) => void }>()
let orders = 0
function pack(url: string) {
  if (!crew.length) for (let i = Math.max(2, Math.min(8, navigator.hardwareConcurrency - 1)); i--; ) {
    const w = new Worker(new URL('./pack.worker.ts', import.meta.url), { type: 'module' }); crew.push(w)
    w.onmessage = ({ data }: MessageEvent<Answer>) => { const o = waiting.get(data.id); waiting.delete(data.id); if (data.levels) o?.done(data.levels); else o?.fail(Error(data.error)) }
    w.onerror = () => { packs = false; for (const o of waiting.values()) o.fail(Error('The packing stopped')); waiting.clear() }
  }
  return new Promise<Level[]>((done, fail) => { const id = orders++; waiting.set(id, { done, fail }); crew[id % crew.length]!.postMessage({ id, url, half } satisfies Order) })
}
/** A baked picture, packed to a quarter of its size in the graphics memory where that is possible. */
async function bakedTexture(file: string) {
  const url = `/models/${file}`, arrived = () => coming(file)({ loaded: Infinity })
  if (packs) try {
    const levels = await pack(url), t = new THREE.CompressedTexture(levels as never, levels[0]!.width, levels[0]!.height, THREE.RGBA_BPTC_Format)
    t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true
    if (share && (chip!.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend) await (line = line.catch(() => {}).then(() => send(t, levels)))
    else t.onUpdate = () => { for (const l of levels) l.data = new Uint8Array(0) } // the graphics chip has it now
    pictures.push(t); arrived(); return t
  } catch (e) { packs = false; console.info('Pictures stay unpacked:', e) }
  const t = await dataTexture(url, half); arrived(); return t
}

type Sheet = { value: THREE.Texture }
const users = new Map<THREE.Texture, Sheet[]>(), soft: { file: string; at: THREE.Texture }[] = []
/** The small version of a picture where there is one; `sharpen` brings the real one later. */
async function firstTexture(file: string) {
  const less = small(file); if (!less) return bakedTexture(file)
  try { const at = await bakedTexture(less); soft.push({ file, at }); return at } catch { return bakedTexture(file) }
}
/** Puts the real pictures in the place of the small ones, the house and the shop first. `show` hands one to the graphics chip before it is seen. */
export async function sharpen(show: (t: THREE.Texture) => void) {
  const rank = (f: string) => ['game_shop', 'exterior', 'game_room_', 'game_stairs', 'game_lanes'].findIndex((n) => f.startsWith(n)) + 1 || 9
  const todo = soft.splice(0).sort((a, b) => rank(a.file) - rank(b.file))
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => {
    for (let o; (o = todo.shift()); ) { const { file, at } = o
      const t = await bakedTexture(file).catch((e) => { console.warn('stays small:', file, e); return null }); if (!t) continue
      show(t); for (const u of users.get(at) ?? []) u.value = t
      users.delete(at); pictures.splice(pictures.indexOf(at), 1); at.dispose()
    }
  }))
}

/** Baked colour and light as a TSL colour node, so scenes can add wetness, reflections and so on. */
export function bakedColor(cool: THREE.Texture, warm: THREE.Texture, mix: LightMix) {
  const one = texture(cool, uv()), two = texture(warm, uv()), c = one.rgb, w = two.rgb
  users.set(cool, [...(users.get(cool) ?? []), one]); users.set(warm, [...(users.get(warm) ?? []), two])
  return vec3(c.mul(c).mul(mix.cool).add(w.mul(w).mul(mix.warm))).mul(HDR)
}

/**
 * Load <name>.glb from the Blender kit. Meshes tagged as baked get their painted textures.
 * Meshes tagged live come back untouched in `live`, keyed by name, for the scene to give materials.
 */
export async function loadPainted(name: string, mix: LightMix) {
  const cuts = storedCuts(name)
  const { scene: root } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/models/${name}.glb`, coming(`${name}.glb`)).catch((e) => { throw new Error(`The model file public/models/${name}.glb is missing or broken`, { cause: e }) })
  const live: Record<string, THREE.Mesh> = {}
  const baked: Record<string, { mesh: THREE.Mesh; color: ReturnType<typeof bakedColor> }> = {}
  const jobs: Promise<void>[] = []
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const group = o.userData.bake as string | undefined
    if (!group) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); live[o.name] = o; return }
    jobs.push((async () => {
      const [cool, warm] = await Promise.all(['cool', 'warm'].map((l) => firstTexture(`${name}_${group}_${l}.webp`)))
      const color = bakedColor(cool!, warm!, mix)
      const m = new THREE.MeshBasicNodeMaterial()
      m.colorNode = color
      o.material = m
      baked[group] = { mesh: o, color }
    })())
  })
  const stored = await cuts; if (stored) root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.userData.cut = () => stored(o.name) })
  await Promise.all(jobs)
  return { root, live, baked }
}
