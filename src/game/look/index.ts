import {
  RenderPipeline,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  Vector3,
  NoToneMapping,
  type WebGPURenderer,
  type Scene,
  type PerspectiveCamera,
} from 'three/webgpu'
import {
  pass,
  Fn,
  If,
  vec2,
  uniform,
  screenUV,
  vec3,
  vec4,
  float,
  mx_noise_float,
  screenSize,
  smoothstep,
  step,
  mix,
  luminance,
} from 'three/tsl'
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js'
import type { Look, LookFx, Settings } from '../contracts'
import { frames, openAir, worldToStreet } from '../../engine/frame'
import { airPass } from '../wonder/light'
import { amount } from '../wonder/types'
import { silhouettes } from './edges'
import { createTwo } from './two'

type RGB = [number, number, number]
/** How a place takes the light: painted shade, painted lamplight, then the same two over the finished picture, and exposure. */
type Air = { cool: RGB; warm: RGB; shade: RGB; lamp: RGB; exposure: number }
type Grade = { in: Air; out: Air; colour: number; deep: number; far: RGB; bloom: number; vignette: number; rim: number; moon: number; sunrise: number }
const same = (shade: RGB, lamp: RGB, exposure: number): Air => ({ cool: shade, warm: lamp, shade, lamp, exposure })
const shop: Air = { shade: [0.99, 1.01, 0.99], cool: [0.98, 1.02, 0.99], lamp: [1.04, 1.01, 0.93], warm: [1.08, 1.02, 0.88], exposure: 1.2 }
const night: Air = { shade: [0.9, 1.02, 1.08], cool: [0.95, 1.1, 1.24], lamp: [1.06, 1, 0.9], warm: [1.16, 1.01, 0.78], exposure: 1.36 }
const dusk = same([0.88, 1, 1.05], [1.17, 0.95, 0.81], 1.05), dawn = same([1.02, 1.05, 1], [1.2, 1.01, 0.8], 1.16)
// Indoors stays cream and honey, outdoors blue with green in it. `colour` is how strong colours are, `deep` how much distance turns to `far`.
const grades: Record<string, Grade> = {
  dusk: { in: dusk, out: dusk, colour: 1, deep: 0, far: night.shade, bloom: 0.2, vignette: 0.29, rim: 0.39, moon: 0, sunrise: 0.45 },
  evening: { in: shop, out: night, colour: 1.07, deep: 0.24, far: [0.045, 0.13, 0.27], bloom: 0.19, vignette: 0.22, rim: 0.61, moon: 0.42, sunrise: 0 },
  two: {
    in: { shade: [0.74, 1.05, 1.05], cool: [0.72, 1.05, 1.08], lamp: [1.12, 1.01, 0.8], warm: [1.2, 1, 0.7], exposure: 1.14 },
    out: { shade: [0.72, 1.05, 1.1], cool: [0.74, 1.12, 1.2], lamp: [1.12, 1, 0.8], warm: [1.24, 1, 0.68], exposure: 1.36 },
    colour: 1.12, deep: 0.24, far: [0.02, 0.15, 0.23], bloom: 0.25, vignette: 0.27, rim: 1, moon: 1, sunrise: 0,
  },
  break: { in: { ...shop, cool: [0.92, 0.98, 1.04], exposure: 1.16 }, out: { ...night, cool: [0.92, 1.08, 1.32] }, colour: 1.08, deep: 0.24, far: [0.045, 0.13, 0.27], bloom: 0.2, vignette: 0.24, rim: 0.79, moon: 0.83, sunrise: 0 },
  dawn: { in: dawn, out: dawn, colour: 1, deep: 0, far: night.shade, bloom: 0.25, vignette: 0.23, rim: 0.55, moon: 0, sunrise: 1 },
}
// One row of numbers, so a grade can fade into the next. Two airs of 13, then the rest.
const flat = (g: Grade) => [...[g.in, g.out].flatMap((a) => [...a.shade, ...a.lamp, ...a.cool, ...a.warm, a.exposure]), g.colour, g.deep, ...g.far, g.bloom, g.vignette, g.rim, g.moon, g.sunrise]
const duration: Record<LookFx, number> = {
  two: 5.6,
  fog: 2,
  clear: 1,
  blackout: 3,
  candle: 1.4,
  showa: 1.6,
  stool: 1,
  train: 3.6,
  paint: 1.5,
  parade: 2,
}
const ease = (x: number) => {
  const u = Math.max(0, Math.min(x, 1))
  return u * u * (3 - 2 * u)
}

export async function createLook(r: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, settings?: Settings): Promise<Look> {
  r.toneMapping = NoToneMapping
  const post = new RenderPipeline(r)
  const scenePass = pass(scene, camera)
  const beauty = scenePass.getTextureNode('output')
  const depth = scenePass.getTextureNode('depth')
  const query = new URLSearchParams(location.search)
  const plain = query.get('look') === 'plain'
  const parts = query.get('wonder')?.split(',')
  const air = !plain && (!parts || parts.includes('light')) ? airPass(scene, camera, scenePass.getTexture('depth')) : null
  // The ink layers discard transparent texels. Keep the surviving strokes in scene depth,
  // so light and the two o'clock wave meet the drawing instead of the wall behind it.
  if (!plain) for (const parent of [scene, ...Object.values(frames).map((f) => f.group)]) parent.addEventListener('childadded', ({ child }) => {
    child.traverse((part) => {
      if (!(part instanceof Mesh && part.geometry instanceof PlaneGeometry)) return
      const m = part.material
      if (m instanceof MeshBasicNodeMaterial && m.alphaTest > 0) m.depthWrite = true
    })
  })
  const two = createTwo()
  const glow = bloom(beauty, 0.18, plain ? 0.55 : 0.14, plain ? 0.92 : 1.04)
  const exposure = uniform(1),
    vignette = uniform(0.35),
    shadows = uniform(new Vector3()),
    lamps = uniform(new Vector3())
  const mist = uniform(0),
    dark = uniform(0),
    candle = uniform(0)
  const fog = uniform(0),
    fogOut = uniform(1),
    eye = uniform(new Vector3()),
    fogTime = uniform(0),
    fogLight = uniform(0)
  let foggy = 0
  const sepia = uniform(0),
    windowX = uniform(-1),
    wet = uniform(0),
    gold = uniform(0),
    stool = uniform(0)
  const grain = mx_noise_float(vec3(screenUV.mul(screenSize).mul(0.42), 0))
    .mul(0.6)
    .add(mx_noise_float(vec3(screenUV.mul(screenSize).mul(0.09), 4)).mul(0.4))
  const edges = silhouettes(camera, depth, beauty, grain)
  const { distance, world, edge } = edges
  const radius = screenUV.sub(0.5).length()
  const wash = mx_noise_float(vec3(screenUV.mul(9), 1))
  const x = screenUV.x.add(screenUV.y.sub(0.5).mul(0.19))
  const pool = float(1).sub(smoothstep(0.05, 0.52, radius))
  const train = float(1).sub(smoothstep(0.045, 0.17, x.sub(windowX).abs()))
  const colourful = uniform(1), deep = uniform(0), far = uniform(new Vector3())
  let c = beauty.rgb.add(glow.rgb)
  if (air) c = c.add(air.getTextureNode().rgb)
  if (!plain) c = c.add(edges.rim)
  c = c.mul(exposure)
  c = mix(c, float(1).sub(c.sub(0.55).div(-0.45).exp().mul(0.45)), step(0.55, c))
  c = c.mul(0.975).add(vec3(0.004, 0.0045, 0.009))
  c = c.mul(mix(shadows, lamps, smoothstep(0.05, 0.6, luminance(c))))
  c = mix(vec3(luminance(c)), c, colourful).max(0)
  c = mix(
    c,
    luminance(c)
      .mul(vec3(1.05, 0.94, 0.76))
      .add(vec3(0.06, 0.046, 0.026)),
    sepia.mul(0.76),
  )
  // Only what lies in the open air between the eye and the thing is foggy, so a door or a window needs no special case.
  const open = openAir(eye, world), airy = open.add(wash.mul(0.8).mul(smoothstep(0, 2, open)))
  const haze = smoothstep(2.1, 9, airy).mul(0.46).add(smoothstep(7, 22, airy).mul(0.48))
  c = mix(c, mix(vec3(0.055, 0.12, 0.18), vec3(0.105, 0.21, 0.31), smoothstep(6, 25, distance)), mist.mul(haze))
  // Things further off in the open turn toward the colour of the night, so rows of trees come apart. The sky keeps its own colour.
  c = mix(c, vec3(far), smoothstep(5, 42, open).mul(smoothstep(60, 95, distance).oneMinus()).mul(deep))
  // Fog as weather: it lies outside. Seen from indoors it begins at the glass. In the fog walk it closes in until a lamp is only a smear.
  const drift = mx_noise_float(vec3(world.x.mul(0.22), world.y.mul(0.5), world.z.mul(0.22).add(fogTime))).mul(1.6),
    lies = mix(smoothstep(0, 9, open.add(drift)).mul(0.93).mul(smoothstep(0, 0.6, open)), smoothstep(2.5, 13, airy.add(drift)).mul(0.55).add(smoothstep(8, 24, airy).mul(0.4)), fogOut),
    thick = smoothstep(1.4, 6.5, airy.add(drift.mul(0.6))).mul(0.66).add(smoothstep(4, 12, airy).mul(0.31)).mul(smoothstep(0, 0.6, open)),
    fogTint = mix(vec3(0.1, 0.19, 0.26), vec3(0.24, 0.35, 0.4), smoothstep(-1, 7, world.y).mul(0.55).add(fogLight.mul(0.45)))
  c = mix(c, fogTint.mul(grain.mul(0.05).add(1)).add(glow.rgb.mul(0.55)), lies.mul(fog).max(thick.mul(mist)).clamp(0, 1))
  c = c.mul(dark.oneMinus()).add(vec3(1, 0.54, 0.18).mul(pool).mul(stool))
  const torch = smoothstep(0.06, 0.38, c.r.sub(c.b))
  c = mix(c, c.mul(vec3(0.47, 0.56, 0.84)), gold.mul(torch.oneMinus()).min(1))
  c = c.add(vec3(1, 0.79, 0.43).mul(train).mul(0.32)).add(c.mul(vec3(0.16, 0, -0.16)).mul(gold))
  const graded = c
  c = Fn(() => {
    const colour = graded.toVar()
    If(wet.greaterThan(0), () => {
      const value = luminance(graded)
      const px = screenSize.y.div(720).max(1).div(screenSize)
      const tone = (x: number, y: number) => luminance(beauty.sample(screenUV.add(px.mul(vec2(x, y)))).rgb).add(0.026).log()
      const line = vec2(tone(1, 0).sub(tone(-1, 0)), tone(0, 1).sub(tone(0, -1))).length()
      const ink = smoothstep(0.2, 0.94, line).max(edge).mul(grain.mul(0.35).add(0.91)).min(1)
      const paper = vec3(0.94, 0.8, 0.58).mul(wash.mul(0.09).add(1))
      const stain = mix(vec3(0.019, 0.047, 0.064), paper, smoothstep(0, 0.57, value.sqrt().add(wash.mul(0.07))))
      const drawing = mix(stain.mul(graded.mul(0.58).add(0.51)), vec3(0.009, 0.021, 0.035), ink.mul(0.94))
      colour.assign(mix(colour, drawing, wet))
    })
    return colour
  })()
  c = two.apply({ colour: c, distance, world, edge, near: (offset) => beauty.sample(screenUV.add(offset)).rgb })
  c = c.mul(float(1).add(grain.mul(0.045).add(grain.mul(wet).mul(0.12))))
  c = c.mul(float(1).sub(smoothstep(0.45, 0.95, radius).mul(vignette)))
  post.outputNode = vec4(c, 1)

  // While programs are made ready nothing is drawn yet, so there is no picture to copy for the wet glass. Its texture is made all the same, in the format
  // of the picture it will be drawn in; otherwise three.js makes it in the format of the screen and every later copy fails.
  { const inner = r as unknown as { _precompilationState: unknown; _currentRenderContext: { renderTarget: object | null } | null; _textures: { updateTexture(t: unknown, o: object): void } }, copy = r.copyFramebufferToTexture.bind(r)
    r.copyFramebufferToTexture = (t, area) => { if (inner._precompilationState) inner._textures.updateTexture(t, { renderTarget: inner._currentRenderContext?.renderTarget ?? null }); else copy(t, area) } }
  const lights: Look['lights'] = { warm: [1, 1, 1], cool: [1, 1, 1] }
  let current = flat(grades.evening),
    from = current.slice(),
    target = current.slice(),
    progress = 1,
    seconds = 1
  let lasting: LookFx = 'clear', held = 1
  let name: LookFx = 'clear',
    elapsed = 1,
    reduced = false,
    finish: (() => void) | undefined
  let outdoors = 0, warmth = 1.03
  const controls = [mist, dark, candle, sepia, wet, gold]
  let previous = controls.map(() => 0)
  function update(dt: number, t: number) {
    progress = seconds <= 0 ? 1 : Math.min(1, progress + dt / seconds)
    for (let i = 0; i < current.length; i++) current[i] = from[i] + (target[i] - from[i]) * ease(progress)
    elapsed += dt
    held += dt
    fog.value += (foggy - fog.value) * (seconds <= 0.2 ? 1 : 1 - Math.exp(-dt * 1.2))
    if (!settings?.reducedMotion) fogTime.value += dt * 0.12
    const u = Math.min(1, elapsed / duration[name])
    const still = reduced || !!settings?.reducedMotion
    const fade = ease(held / (still ? Math.min(duration[lasting], 1.4) : lasting === 'blackout' ? 0.38 : lasting === 'clear' && previous[4] > 0.2 ? 2.8 : 0.75))
    const pulse = Math.sin(Math.PI * u)
    const wave = name === 'two' ? pulse ** 2 : 0
    const flicker = still ? 1 : 1 + 0.052 * Math.sin(t * 9) + 0.032 * Math.sin(t * 5)
    const values = [
      lasting === 'fog' ? ease(held / duration.fog) : 0,
      lasting === 'blackout' ? 0.71 - 0.12 * ease(held / 1.5) : lasting === 'candle' ? 0.45 : 0,
      lasting === 'candle' ? 0.06 * flicker : 0,
      lasting === 'showa' ? ease(held / duration.showa) : 0,
      lasting === 'paint' ? 0.94 : 0,
      lasting === 'parade' ? flicker : 0,
    ]
    controls.forEach((v, i) => {
      v.value = previous[i] * (1 - fade) + values[i] * fade
    })
    stool.value = name === 'stool' ? 0.084 * pulse : name === 'train' && still ? 0.14 * pulse : 0
    two.update(name === 'two' ? u : 1, still)
    windowX.value = name === 'train' && !still ? u * 1.7 - 0.35 : -1
    const returnGlow = still || name !== 'two' ? 0 : Math.sin(Math.PI * ease((u - 0.55) / 0.45))
    const jade = name === 'two' ? ease(u) : 0
    const quality = settings ? amount(settings) : 1
    const air13 = (i: number) => current[i] + (current[i + 13] - current[i]) * outdoors
    edges.strength.value = current[33] * (0.65 + 0.35 * quality)
    edges.moon.value = outdoors * current[34]
    edges.tint.value.set(1 + current[35] * 0.45, 1, 1 - current[35] * 0.48)
    colourful.value = current[26]
    deep.value = current[27] * outdoors
    far.value.set(current[28], current[29], current[30])
    air?.setResolutionScale(0.2 + 0.3 * quality)
    if (!plain) glow.setResolutionScale(0.25 + quality * 0.25)
    eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(worldToStreet)
    exposure.value = air13(12) * (1 + 0.17 * returnGlow - 0.12 * wave)
    glow.strength.value = current[31] + 0.34 * returnGlow + 0.08 * gold.value
    vignette.value = current[32] + 0.2 * wave
    shadows.value.set(air13(0) * warmth * (1 - 0.17 * jade), air13(1) * (1 + 0.07 * jade), air13(2) * (2 - warmth))
    lamps.value.set(air13(3) * (1 + 0.06 * jade), air13(4), air13(5) * (2 - warmth) * (1 - 0.08 * jade))
    const cast = [[warmth * (1 - 0.17 * jade), 1 + 0.07 * jade, 2 - warmth], [1 + 0.06 * jade, 1, (2 - warmth) * (1 - 0.08 * jade)]]
    const power = (1 - dark.value) ** 3 * (1 + 0.18 * returnGlow) + candle.value + 0.22 * gold.value
      + stool.value + (name === 'train' ? 0.25 * pulse : 0)
    for (let i = 0; i < 3; i++) {
      lights.cool[i] = air13(6 + i) * cast[0][i] * (1 - 0.55 * dark.value + 0.12 * mist.value)
      lights.warm[i] = air13(9 + i) * cast[1][i] * power
    }
    if (u >= 1) {
      finish?.()
      finish = undefined
    }
  }
  update(0, 0)
  return {
    lights,
    update,
    render() {
      post.render()
    },
    resize() {
      /* The scene pass follows the renderer's drawing buffer. */
    },
    standing(at) {
      outdoors = at.open
      fogOut.value = at.open
      warmth = at.warmth
    },
    async warm(what, eye = camera, target = scenePass.renderTarget) {
      if (!what) { await scenePass.compileAsync(r); return }
      const was = r.getRenderTarget(); let done: Promise<void>
      r.setRenderTarget(target); try { done = r.compileAsync(what, eye, scene) as Promise<void> } finally { r.setRenderTarget(was) }
      await done
    },
    grade(phase, weather, s = 1.6) {
      from = current.slice()
      target = flat(grades[phase] ?? grades.evening)
      foggy = weather === 'fog' ? 1 : 0
      fogLight.value = phase === 'dusk' || phase === 'evening' ? 1 : 0
      for (const i of [12, 25]) target[i] *= weather === 'rain' ? 0.97 : weather === 'snow' ? 1.04 : 1
      seconds = s
      progress = 0
    },
    fx(effect, still) {
      finish?.()
      if (effect !== 'two' && effect !== 'stool' && effect !== 'train') {
        previous = controls.map((v) => v.value)
        lasting = effect
        held = 0
      }
      name = effect
      elapsed = 0
      reduced = still
      return new Promise<void>((resolve) => {
        finish = resolve
      })
    },
  }
}
