import * as THREE from 'three/webgpu'
import {
  Fn, If, abs, attribute, cameraProjectionMatrix, clamp, float, floor, fract, fwidth, hash, length, max, min, mix, modelViewMatrix,
  mx_noise_float, positionLocal, screenUV, select, sin, smoothstep, sqrt, texture, uniform, varying, vec2, vec3, vec4, viewportTexture,
} from 'three/tsl'
import { wipedWindow } from '../../hands/prepared'
import { CORNERS, frostSheet } from './ferns'
import { cameraPlace, positionPlace } from '../../../engine/frame'

/** Everything the glass listens to. One set for all panes; the part fades the numbers. */
export const glassState = () => ({
  /** Seconds of running water. It can stop and turn back. */ clock: uniform(0), /** Seconds for growing beads. */ slow: uniform(0),
  runners: uniform(0), beads: uniform(0), mist: uniform(0), frost: uniform(0), gold: uniform(0),
  warm: uniform(new THREE.Color(1, 1, 1)), cool: uniform(new THREE.Color(1, 1, 1)),
  /** How much of the warm room the pane gives back. 0 outdoors. */ mirror: uniform(0),
  /** 1 when the light behind the glass is the warm one (looking in from outside). */ outside: uniform(0),
  /** How far the lamp behind the pane is lit: the hut on the hill can be dark. */ lamp: uniform(1),
  /** The drawing of the frost, one for all panes. */ ice: null as THREE.Texture | null,
  /** World z of the glass that mirrors. */ plane: uniform(3.585),
})
export type GlassState = ReturnType<typeof glassState>
/** x, y, z, radius, half height, warmth (0 paper, 1 red) of the lamps that show in the glass. */
export type Lamp = [number, number, number, number, number, number]

const TAU = Math.PI * 2
type N = any // three's node types do not follow swizzles and assigns this long

/** The picture behind, copied once per render however many panes use it. */
const behind = () => { const t = viewportTexture(); const f = t.value as THREE.Texture; f.minFilter = f.magFilter = THREE.LinearFilter; f.generateMipmaps = false; return t }

/**
 * Rain, breath, frost and lantern light on a pane. With `copy` the drops bend the real picture behind them;
 * without it they are only painted, which costs almost nothing.
 */
export function glassMaterial(s: GlassState, lamps: Lamp[], copy: boolean) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })
  // colour comes out ready mixed: reflections add, drops cover
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor

  const pane = varying(attribute('pane', 'vec4') as N) as N, hole = varying(attribute('hole', 'vec4') as N) as N, id = varying(attribute('paneId', 'float') as N) as N
  const picture = copy ? behind() : null, ice = texture((s.ice ??= frostSheet()))
  /** The picture behind, seen through point `q` of the glass (metres, in the mesh's plane). */
  const through = (q: N): N => {
    const c = cameraProjectionMatrix.mul(modelViewMatrix).mul(vec4(clamp(q, hole.xy.add(0.004), hole.zw.sub(0.004)) as N, 0, 1)) as N
    const at = vec2(c.x.div(c.w).mul(0.5).add(0.5), c.y.div(c.w).mul(-0.5).add(0.5))
    return (picture as N).sample(at).level(0).rgb
  }

  const shade = Fn(() => {
    const p: N = pane.xy.toVar(), size: N = pane.zw, seed = floor(id.add(0.5)).toVar()
    const px = (length(fwidth(p)) as N).mul(0.7).toVar() // metres per pixel
    // the drop that covers this point: place inside it (-1..1), cover, radius in metres
    const q: N = vec2(0).toVar(), cover = float(0).toVar(), broad = float(0.001).toVar(), wiped = float(0).toVar(), film = float(0).toVar(), track = float(0).toVar()
    const put = (at: N, r: N, on: N = float(1)) => {
      const d = length(at) as N, e = px.div(r).clamp(0.04, 0.9)
      const c = smoothstep(e.add(1), float(1).sub(e), d).mul(on).toVar()
      q.assign(mix(q, at, c)); broad.assign(mix(broad, r, c)); cover.assign(max(cover, c))
    }

    /** Runners: one per column. It sticks and slips down a path that never changes, so its wet track stays where it was made. */
    const run = (cw: number, R: number, k: number, wipe: number) => {
      const column = floor(p.x.div(cw).add(k * 0.37)), key = column.add(seed.mul(41)).add(k * 977 + 9)
      const h = hash(key) as N, h2 = fract(h.mul(57.31)) as N, h3 = fract(h.mul(311.7)) as N, h4 = fract(h.mul(1733.3)) as N
      const on = smoothstep(h2.mul(0.86), h2.mul(0.86).add(0.14), s.runners).toVar()
      const r = h3.pow(4).mul(0.75).add(0.55).mul(R).mul(on).toVar(), mid = column.sub(k * 0.37).add(0.5).mul(cw), sway = cw * 0.5 - R
      const bow = h3.mul(0.75).add(0.1).mul(sway).toVar(), path = (y: N): N => mid.add(sin(y.mul(h2.mul(7).add(5)).add(h.mul(40))).mul(0.8).add(sin(y.mul(29).add(h4.mul(TAU))).mul(0.16)).mul(bow))
      const phase = fract(s.clock.div(h4.mul(13).add(9).mul(size.y.add(0.35))).add(h)).toVar()
      const n = floor(h2.mul(3)).add(3) // it holds on this many times
      const fall = phase.sub(sin(phase.mul(TAU).mul(n)).mul(0.62).div(n.mul(TAU))).sub(sin(phase.mul(TAU).mul(n.mul(2).add(1))).mul(0.34).div(n.mul(2).add(1).mul(TAU)))
      const y = size.y.add(0.05).sub(fall.mul(size.y.add(0.1))).toVar()
      const dx = p.x.sub(path(p.y)).toVar(), up = p.y.sub(y).toVar()
      const since = (yy: N): N => { const d = size.y.add(0.05).sub(yy).div(size.y.add(0.1)); return fract(phase.sub(d).add(1)) } // 0 just wet, 1 dry again
      const passed = smoothstep(0, r.max(0.001), up), age = mix(phase.add(1).sub(size.y.add(0.05).sub(p.y).div(size.y.add(0.1))).clamp(0, 1), phase.sub(size.y.add(0.05).sub(p.y).div(size.y.add(0.1))).clamp(0, 1), passed).toVar()
      const wide = r.mul(float(1.12).sub(age.mul(0.45)))
      wiped.assign(max(wiped, smoothstep(wide.add(0.0015).add(px), wide.mul(0.72).sub(px), abs(dx)).mul(smoothstep(0.95, 0.25, age)).mul(on).mul(wipe)))
      track.assign(max(track, smoothstep(0.0022, 0.0006, abs(dx)).mul(on)))
      // the thin water just behind it, and the beads it breaks into
      const tail = r.mul(mix(float(0.72), float(0.12), smoothstep(0, 0.16, up)))
      film.assign(max(film, smoothstep(tail.add(px), tail.sub(px), abs(dx)).mul(smoothstep(0, 0.01, up)).mul(smoothstep(0.2, 0.05, up)).mul(on)))
      const step = 0.021, row = floor(p.y.div(step)), b = hash(row.add(key.mul(53))) as N, by = row.add(0.5).add(b.sub(0.5).mul(0.3)).mul(step)
      const dry = since(by), br = r.mul(fract(b.mul(91.7)).mul(0.3).add(0.18)).mul(smoothstep(0.75, 0.1, dry)).mul(smoothstep(0, 0.02, dry)).mul(b.greaterThan(0.25).select(1, 0)).add(0.00001)
      put(vec2(p.x.sub(path(by)).sub(fract(b.mul(37.1)).sub(0.5).mul(r).mul(0.5)), p.y.sub(by).mul(0.82)).div(br), br, smoothstep(0.0004, 0.0012, br))
      const a = p.sub(vec2(path(y), y)).div(r.max(0.001)).toVar() // a hanging tear: round below, drawn out above
      a.y.assign(select(a.y.greaterThan(0), a.y.mul(0.5), a.y)); a.x.assign(a.x.mul(max(a.y, 0).mul(0.75).add(1)))
      put(a, r.max(0.001), smoothstep(0.001, 0.004, r))
    }
    /** Still beads: they grow, wait and are gone. */
    const bead = (cell: number, R: number, k: number, on: N) => {
      const g = p.div(cell).add(vec2(k * 0.31, k * 0.73)), c: N = floor(g), h = hash(c.x.add(c.y.mul(139)).add(seed.mul(7177)).add(k * 5003 + 300)) as N
      const h2 = fract(h.mul(71.3)) as N, h3 = fract(h.mul(397.1)) as N, h4 = fract(h.mul(2113.7)) as N
      const life = fract(s.slow.div(h2.mul(16).add(10)).add(h3)), r = fract(h.mul(5231.9)).pow(5).mul(0.76).add(0.24).mul(R).mul(smoothstep(0, 0.55, life)).mul(smoothstep(1, 0.95, life)).max(0.00005)
      const a = fract(g).sub(vec2(h2, h4).mul(0.44).add(0.28)).mul(cell).div(r)
      // one in three has run into its neighbour: a smaller drop hangs on its shoulder and shares its outline
      const wob = a.add(sin(a.yx.mul(2.3).add(h.mul(30))).mul(0.17)).toVar(), twin = wob.sub(vec2(h2.sub(0.5).mul(1.7), h3.mul(0.5).add(0.62))).div(0.62).toVar()
      const bent = select(h3.lessThan(0.36).and(length(twin).lessThan(length(wob))), twin, wob)
      put(bent, r, on.mul(smoothstep(h3, h3.add(0.1), s.beads.mul(1.1))).mul(smoothstep(0.75, 0.3, wiped)))
    }

    run(0.15, 0.0088, 1, 0.92)
    if (copy) run(0.083, 0.0054, 2, 0.6)
    if (copy) bead(0.0125, 0.0034, 3, smoothstep(0.0026, 0.0011, px))
    bead(0.031, 0.0088, 4, smoothstep(0.0062, 0.0026, px))

    // ---- breath on the glass: low and in the corners, wiped where water ran
    const grain = mx_noise_float(vec3(positionLocal.xy.mul(vec2(7, 11)), seed)) as N, fine = mx_noise_float(vec3(positionLocal.xy.mul(34), seed.add(9))) as N
    const side = min(p.x, size.x.sub(p.x)) as N, low = positionLocal.y.sub(hole.y).div(hole.w.sub(hole.y)).mul(0.75).add(p.y.div(size.y).mul(0.25)).toVar()
    const damp = smoothstep(0.52, 0, low).mul(1.05).add(smoothstep(0.13, 0, side).mul(smoothstep(1.1, 0, low)).mul(0.6)).add(grain.mul(0.3)).add(fine.mul(0.05))
    // The cloth reaches the inside of the right shop window. Rain still runs down the outside.
    const clear = lamps.length ? smoothstep(1.5, 1.55, positionPlace.x).mul(wipedWindow) : float(0)
    const dampLeft = float(1).sub(clear.mul(0.88))
    const mist = smoothstep(0.3, 1.02, damp.mul(s.mist.mul(0.55).add(0.55))).mul(s.mist.min(1)).mul(float(1).sub(wiped)).mul(dampLeft).toVar()

    // ---- put together: rgb is ready mixed, a is how much of the picture behind it covers
    const rgb = vec3(0).toVar(), a = float(0).toVar()
    const over = (c: N, k: N) => { rgb.assign(mix(rgb, c, k)); a.assign(a.add(float(1).sub(a).mul(k))) }
    const here = positionLocal.xy, breath = mix(mix(vec3(0.13, 0.19, 0.24), vec3(0.12, 0.27, 0.27), s.lamp).mul(s.cool), vec3(0.62, 0.42, 0.22).mul(s.warm), s.outside.mul(0.6).add(smoothstep(0.5, 0, low).mul(0.13)).mul(s.lamp))
    if (copy) {
      const w = 0.02, blur = through(here.add(vec2(w, w * 0.4))).add(through(here.add(vec2(-w * 0.4, w)))).add(through(here.add(vec2(-w, -w * 0.4)))).add(through(here.add(vec2(w * 0.4, -w)))).mul(0.25)
      over(blur.mul(0.72).add(breath.mul(0.5)), mist.mul(0.86))
    } else over(breath, mist.mul(0.5))

    // ---- the warm room in the pane
    const look = positionPlace.sub(cameraPlace).toVar(), slant = float(1).sub(abs(look.normalize().z)).toVar(), sheen = slant.mul(slant).mul(0.8).add(0.24).add(clear.mul(0.28)).toVar()
    if (lamps.length) If(s.mirror.greaterThan(0.01), () => {
      const glow = vec3(0).toVar()
      for (const [x, y, z, r, h, red] of lamps) {
        const far = s.plane.mul(2).sub(z), t = far.sub(cameraPlace.z).div(look.z), at = cameraPlace.xy.add(look.xy.mul(t)).sub(vec2(x, y)).toVar()
        const e = length(at.div(vec2(r, h))) as N, rib = sin(at.y.mul(118)).mul(0.1).add(0.9), foot = smoothstep(h, -h, at.y).mul(0.75).add(0.25)
        const tint = vec3(1, red ? 0.33 : 0.62, red ? 0.12 : 0.24), lit = smoothstep(1.06, 0.72, e).mul(rib).mul(foot)
        over(tint.mul(1.25).mul(s.warm), lit.mul(sheen).mul(s.mirror).mul(float(1).sub(mist.mul(0.6))).clamp(0, 0.8))
        glow.addAssign(tint.mul(smoothstep(3.2, 0.7, e).pow(2).mul(0.11)))
      }
      rgb.addAssign(glow.mul(s.warm).mul(sheen).mul(s.mirror).mul(float(1).sub(mist.mul(0.55))).mul(0.95))
      rgb.addAssign(vec3(0.34, 0.17, 0.07).mul(s.warm).mul(slant.mul(slant)).mul(s.mirror).mul(0.3)) // walls and shelves, too soft to read
    })

    // ---- frost, only when it snows
    If(s.frost.greaterThan(0.01), () => {
      // every pane has its own cold: the numbers lie evenly between nearly clear and grown over, so that among neighbours there is always one of each
      const own = fract(seed.mul(0.381966).add(0.13)), cold = own.pow(0.8).mul(0.94).add(0.06).mul(positionLocal.y.greaterThan(hole.y.add(hole.w.sub(hole.y).mul(0.55))).select(0.85, 1)).toVar()
      // where the four corners meet is somewhere else in each; the lower two, where the breath sinks, take the larger part
      const meet = size.mul(vec2(hash(seed.mul(13).add(3)).mul(0.36).add(0.32) as N, cold.mul(0.22).add(0.52))).toVar(), right = p.x.greaterThan(meet.x), top = p.y.greaterThan(meet.y)
      const c = vec2(select(right, size.x.sub(p.x), p.x), select(top, size.y.sub(p.y), p.y)).toVar(), corner = seed.mul(4).add(select(right, 1, 0)).add(select(top, 2, 0)).add(40).toVar()
      // another drawing in every corner (ferns.ts), turned over its diagonal or not, and as large as the cold there
      const luck = (n: number) => hash(corner.mul(31).add(n * 97 + 7)) as N, tile = floor(luck(1).mul(CORNERS - 0.01)), much = cold.mul(luck(2).mul(0.65).add(select(top, 0.45, 0.85)) as N).clamp(0, 1.15).toVar()
      const part: N = vec2(select(right, size.x.sub(meet.x), meet.x), select(top, size.y.sub(meet.y), meet.y)).toVar(), space: N = part.min(0.46).toVar()
      // nothing of one corner may reach the line where the next begins, or the pane falls apart in squares
      const inner = smoothstep(1, 0.5, max(c.x.div(part.x), c.y.div(part.y)))
      const room = vec2(min(space.x, space.y.mul(1.4)), min(space.y, space.x.mul(1.4))).mul(much.mul(1.05).add(0.3)).mul(s.frost.mul(0.3).add(0.7)).toVar()
      const e = min(c.div(room), 1).toVar(), at: N = select(luck(3).greaterThan(0.5), e.yx, e).mul(0.98).add(0.005), cell = vec2(tile.mod(4), floor(tile.div(4))).add(at).div(4)
      const fine_ = px.mul(1.43).div(max(room.x, room.y).div(512)).max(1).log2()
      const ferns = (ice as N).sample(cell).level(fine_.min(5)).r.mul(smoothstep(0, 0.5, s.frost)).mul(fine_.mul(0.35).add(1.15)).min(1).mul(smoothstep(0.03, 0.2, much)).mul(much.mul(0.25).add(0.8)).min(1).mul(smoothstep(1, 0.9, max(e.x, e.y))).mul(smoothstep(0, 0.12, inner))
      // under them a breath of white: deep in the corners, low along the sill, gone before the middle
      const reach = room.mul(1.25).max(0.03), into = length(c.div(reach)) as N, foot = p.y.div(cold.mul(0.17).add(0.012)), white = max(smoothstep(1.05, 0.05, into.add(grain.mul(0.35)).add(fine.mul(0.12))).mul(inner).mul(much.mul(0.5).add(cold.mul(0.35)).min(0.8)), smoothstep(1.1, 0, foot.add(grain.mul(0.9)).add(fine.mul(0.2))).mul(cold).mul(0.75)).mul(s.frost)
      const rime = smoothstep(0.05, 0, min(min(side, p.y), size.y.sub(p.y)).sub(grain.mul(0.022)).add(fine.mul(0.012))).mul(cold.mul(0.8).add(0.2)).mul(s.frost)
      // from inside the lamps of the room lie on it. From outside it has the light behind it, and lets it through: never darker than a veil over what is there
      const veil: N = copy ? through(here.add(0.006)).add(through(here.sub(0.006))).mul(0.5) : breath
      const lit = (inside: N, own: number) => mix(inside.mul(s.cool), veil.mul(0.5).add(mix(vec3(0.62, 0.8, 0.86).mul(s.cool), vec3(1.15, 0.98, 0.76).mul(s.warm), veil.r.min(1)).mul(own)), s.outside)
      over(lit(mix(vec3(0.2, 0.34, 0.42), vec3(0.34, 0.5, 0.56), fine.mul(0.5).add(0.5)), 0.2), rime.mul(0.5))
      over(lit(vec3(0.42, 0.58, 0.65), 0.3), white.mul(0.62).mul(dampLeft))
      over(lit(vec3(0.68, 0.88, 0.93), 0.62), ferns.mul(0.9).mul(dampLeft))
    })

    // ---- water
    const ink = vec3(0.012, 0.03, 0.05), wet = max(cover, film.mul(0.8)).toVar()
    If(wet.greaterThan(0.003), () => {
      const d = length(q) as N, bend = mix(vec2(0), q.mul(sqrt(d.min(1)).mul(0.5).add(0.5)), cover)
      const sky = smoothstep(-0.7, 0.8, q.y.negate()) // upside down: the sky lies in the bottom of a drop
      const seen: N = copy ? through(here.sub(bend.mul(broad.div(px).mul(0.017).min(0.42)))) : mix(mix(vec3(0.03, 0.07, 0.11), vec3(0.1, 0.24, 0.32), sky).mul(s.cool), mix(vec3(0.5, 0.26, 0.09), vec3(0.95, 0.62, 0.26), sky).mul(s.warm), s.outside)
      const rim = smoothstep(0.62, 0.95, d).mul(smoothstep(0.35, -0.65, q.y)).mul(0.82).add(smoothstep(0.78, 1, d).mul(0.35)).mul(cover)
      const c = mix(seen.mul(cover.mul(0.22).add(1)).add(vec3(0.02, 0.035, 0.04).mul(s.cool)), mix(ink, seen.mul(0.4), s.outside) as N /* with the lamp behind it no rim is black */, rim.clamp(0, 0.9)).toVar()
      // one warm glint above, towards the lamps, and a cool lip of street light below
      const soft = smoothstep(0.012, 0.0015, px).mul(cover)
      const spark = smoothstep(0.24, 0.13, length(q.sub(vec2(-0.3, 0.42)).mul(vec2(1, 1.5)))), lip = smoothstep(0.11, 0.05, abs(d.sub(0.7))).mul(smoothstep(0.55, 0.85, q.x.mul(0.62).sub(q.y.mul(0.78))))
      c.assign(mix(c, vec3(1.25, 0.82, 0.42).mul(s.warm), spark.mul(soft).mul(0.9))); c.assign(mix(c, vec3(0.5, 0.8, 0.88).mul(s.cool), lip.mul(soft).mul(0.55)))
      over(c, wet.mul(copy ? 1 : 0.72))
    })

    // ---- morning: dry glass, and the sun finds where the water ran
    If(s.gold.greaterThan(0.01), () => {
      const broken = smoothstep(-0.25, 0.35, mx_noise_float(vec3(p.x.mul(90), p.y.mul(9), seed)))
      const smear = smoothstep(0.15, 0.7, mx_noise_float(vec3(here.x.add(here.y.mul(0.16)).mul(13), here.y.mul(0.9), 5))).mul(smoothstep(0, 0.5, low))
      rgb.addAssign(vec3(1, 0.68, 0.3).mul(track.mul(broken).mul(0.34).add(smear.mul(0.1)).add(mist.mul(0.1))).mul(s.gold))
    })
    return vec4(rgb, a)
  })
  const out = shade() as N
  m.colorNode = out.rgb; m.opacityNode = out.a
  void screenUV
  return m
}
