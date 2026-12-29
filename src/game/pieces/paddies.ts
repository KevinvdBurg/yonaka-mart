// The rice fields across the line stood under water with green shoots in them. It is December: the water has been let out, the earth lies
// bare in dark furrows and the straw of the harvest stands in rows (the tufts are in farm.ts, `stubble`). Station coordinates.
import { mix, mx_fractal_noise_float, mx_noise_float, smoothstep, step, vec3 } from 'three/tsl'
import { normalPlace, positionPlace } from '../../engine/frame'

/** The fields as tools/blender/scenes/game_stop.py lays them: from x, z to x, z, inside their banks. */
export const FIELDS = [[-7.6, -10, 4, -5.2], [-22, -11, -9, -5.5], [-15, -17, -1, -11.4], [1, -19, 9, -13]] as const

export function dryFields(parts: Iterable<{ color: any }>) {
  const p = positionPlace as any, inset = 0.19
  let field: any = null
  for (const [x, z, X, Z] of FIELDS) { const a = smoothstep(x + inset - 0.03, x + inset + 0.03, p.x).mul(smoothstep(X - inset + 0.03, X - inset - 0.03, p.x)).mul(smoothstep(z + inset - 0.03, z + inset + 0.03, p.z)).mul(smoothstep(Z - inset + 0.03, Z - inset - 0.03, p.z)); field = field ? field.max(a) : a }
  const low = field.mul(step(-0.6, p.y)).mul(step(p.y, -0.2))
  const blot = mx_fractal_noise_float(vec3(p.x.mul(0.55), p.z.mul(0.9), 5), 3) as any, ragged = mx_noise_float(vec3(p.x.mul(1.6), p.z.mul(2.4), 2)) as any
  // furrows along the field, not quite straight, and a paler skin where the ground has dried
  const furrow = p.z.add(ragged.mul(0.05)).div(0.4).fract().sub(0.5).abs().mul(2) as any
  const earth = mix(mix(vec3(1.02, 0.72, 0.52), vec3(1.5, 1.12, 0.74), smoothstep(-0.35, 0.4, blot)), vec3(0.6, 0.43, 0.36), smoothstep(0.62, 0.95, furrow.add(ragged.mul(0.2)))), straw = vec3(1.9, 1.45, 0.75)
  for (const part of parts) {
    const c = part.color, light = c.dot(vec3(0.3, 0.55, 0.15)) // the light that was baked on it stays
    part.color = mix(c, mix(straw, earth, smoothstep(0.8, 0.95, normalPlace.y).mul(step(p.y, -0.485))).mul(light), low)
  }
}
