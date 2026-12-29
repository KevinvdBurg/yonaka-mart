import { Color, Vector3, type Node } from 'three/webgpu'
import { Fn, If, float, luminance, mix, mx_fractal_noise_float, mx_noise_float, screenSize, screenUV, smoothstep, time, uniform, vec2, vec3 } from 'three/tsl'
import { candleLight, relit } from './by-candle'
import { atFour, late, snowlight } from './late'

/** What the look hands over: the finished picture so far, how far away each pixel is in metres, where it is in street coordinates, and how strongly it sits on a drawn edge (0..1). `near` gives the raw picture at an offset in screen fractions. */
export type TwoIn = { colour: Node<'vec3'>; distance: Node<'float'>; world: Node<'vec3'>; edge: Node<'float'>; near: (offset: Node<'vec2'>) => Node<'vec3'> }

/** Where the crossing starts, in street coordinates. The moments part sets it when the event fires. */
export const twoOrigin = uniform(new Vector3(0.35, 1.45, 2.4))
/** How far the ink and then the returning colour have travelled, in metres. The gold flakes ride on these. */
export const twoFront = { ink: uniform(-9), back: uniform(-9), reach: 11 }

/** 0..1: a warm flood over the whole picture, to step through into another place. */
export const flood = uniform(0)

const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u) }

/** Two o'clock: the picture side of the moment the shop crosses over. Ink runs out from the door through the room itself; behind it the world is only gold line on dark lacquer, holding its breath; then the colour comes back, deeper. `apply` goes in after the grade, before grain and vignette. */
export function createTwo() {
  const on = uniform(0), gutter = uniform(0), veil = uniform(0), gold = uniform(new Color('#ffc468'))
  return {
    apply: (i: TwoIn): Node<'vec3'> => Fn(() => {
      const c = vec3(i.colour).toVar()
      If(on.greaterThan(0), () => { // costs nothing while nothing happens
      const w = i.world, out = w.z.sub(2.75).max(0).mul(0.6), d = w.sub(twoOrigin).length().sub(out).min(9)
      const ragged = mx_fractal_noise_float(w.mul(vec3(1.5, 0.9, 1.5)), 3).mul(0.9).add(mx_noise_float(w.mul(vec3(9, 2.4, 9))).mul(0.16)).toVar()
      const ink = twoFront.ink.sub(d.add(ragged)).toVar(), back = twoFront.back.sub(d.add(ragged.negate().mul(0.8))).toVar()
      const inside = smoothstep(0, 0.05, ink).mul(float(1).sub(smoothstep(0, 0.07, back))).toVar()

      // The drawing: edges in depth, plus edges in the painting itself, so labels, planks and faces are drawn too.
      const px = vec2(1).div(screenSize).mul(screenSize.y.div(720).max(1)).mul(1.15)
      const l = (x: number, y: number) => luminance(i.near(px.mul(vec2(x, y)))).add(0.02).log()
      const gx = l(1, 0).sub(l(-1, 0)), gy = l(0, 1).sub(l(0, -1))
      const drawn = smoothstep(0.16, 0.75, gx.mul(gx).add(gy.mul(gy)).sqrt())
      const dry = smoothstep(-0.55, 0.15, mx_noise_float(w.mul(vec3(13, 13, 13))))
      const line = drawn.mul(0.72).max(i.edge).mul(dry.mul(0.75).add(0.25)).toVar()
      // Light runs along the lines, outward, like a breath.
      const pulse = d.mul(1.5).sub(time.mul(3.2)).sin().mul(0.5).add(0.5).pow(3)
      const lum = luminance(c)
      const lacquer = mix(vec3(0.004, 0.007, 0.013), vec3(0.018, 0.04, 0.056), lum.mul(1.2).add(mx_noise_float(w.mul(3.1)).mul(0.12)).clamp(0, 1))
      const leaf = gold.mul(line).mul(pulse.mul(0.85).add(0.5)).mul(lum.mul(0.5).add(0.72))
      // Lamps do not go out. They sink to embers, so the dark has a heart.
      const ember = smoothstep(0.5, 0.95, lum).mul(smoothstep(0.02, 0.22, c.r.sub(c.b)))
      const dream = lacquer.add(leaf.mul(1.25)).add(vec3(0.95, 0.33, 0.07).mul(ember).mul(0.62))

      const low = c.mul(float(1).sub(gutter.mul(vec3(0.42, 0.6, 0.78))))
      c.assign(mix(low, dream, inside.mul(on)))
      // The two fronts: a wet black lip on the ink, a burning gold lip where the colour returns.
      const lip = smoothstep(-0.16, 0, ink).mul(float(1).sub(smoothstep(0, 0.42, ink))).mul(on)
      c.assign(mix(c, vec3(0.003, 0.006, 0.012), lip.mul(0.92)))
      const seam = smoothstep(-0.05, 0, ink).mul(float(1).sub(smoothstep(0, 0.045, ink)))
      const burn = smoothstep(-0.03, 0, back).mul(float(1).sub(smoothstep(0, 0.5, back))).pow(2.4)
      c.addAssign(mix(vec3(0.75, 0.2, 0.03), gold, burn.mul(burn)).mul(seam.mul(0.6).add(burn.mul(0.8)).add(burn.pow(8).mul(0.35))).mul(on))
      // The last gold cools on the lines after the colour is back.
      c.addAssign(gold.mul(line).mul(smoothstep(0, 0.1, back)).mul(veil).mul(0.55))
      })
      If(candleLight.dark.greaterThan(0), () => { c.assign(relit(c, i.world)) }) // the power is out: look/by-candle.ts
      If(late.add(snowlight).greaterThan(0), () => { c.assign(atFour(c, i.world)) }) // four in the morning, or snow in the street, in the shop: look/late.ts
      If(flood.greaterThan(0), () => {
        // Lamplight pours in from the middle and leaves the same way: the things nearest the light go last.
        const wash = mx_fractal_noise_float(vec3(screenUV.mul(vec2(3.2, 1.7)), time.mul(0.35)), 3).mul(0.3), from = screenUV.sub(0.5).mul(vec2(1.5, 1)).length(), k = smoothstep(0, 0.6, flood.mul(1.75).sub(from.mul(0.9)).add(wash).sub(0.12))
        const amber = mix(vec3(0.62, 0.2, 0.035), vec3(1, 0.68, 0.3), smoothstep(0.9, 0.05, from.add(wash.mul(0.6))))
        c.assign(mix(c.add(amber.mul(c).mul(k).mul(2)), amber, k.mul(k)))
      })
      return c
    })(),
    /** u runs 0..1 over the moment; it is 1 or more when nothing is happening. */
    update(u: number, reduced: boolean) {
      const s = u * 5.6
      if (u >= 1) { on.value = gutter.value = veil.value = 0; twoFront.ink.value = twoFront.back.value = -9; return }
      if (reduced) { // no sweep: the drawing breathes in and out over the whole picture at once
        twoFront.ink.value = 99; twoFront.back.value = -9; gutter.value = 0; veil.value = 0; on.value = ease(s / 1.5) * (1 - ease((s - 3.4) / 1.8)); return
      }
      on.value = 1
      // Three uneven dips, well under three a second, then low until the ink has passed.
      gutter.value = (0.5 * Math.exp(-(((s - 0.18) / 0.11) ** 2)) + 0.75 * ease((s - 0.45) / 0.35)) * (1 - ease((s - 3.6) / 1.2))
      twoFront.ink.value = s < 0.5 ? -9 : -0.9 + (twoFront.reach + 1.5) * clamp((s - 0.5) / 2.2) ** 1.7
      twoFront.back.value = s < 3.15 ? -9 : -0.9 + (twoFront.reach + 1.5) * clamp((s - 3.15) / 1.9) ** 1.6
      veil.value = ease((s - 3.15) / 0.4) * (1 - ease((s - 4.1) / 1.45))
    },
  }
}
