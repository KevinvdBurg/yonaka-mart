// Night 10: the room's own curtain, off its tie, with the wind in it. The cloth is taken out of the baked room, so it keeps its paint and its light.
import * as THREE from 'three/webgpu'
import { attribute, float, mix, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl'

/** 1 while the wind has it. `still`: how much it moves. */
export const loose = uniform(0)
export const breath = uniform(0)
const X0 = -0.42, WIDE = 0.46, TOP = 1.79, LONG = 0.93

/** Takes the tied curtain out of the wall of the room (tools/blender/scenes/game_room.py, window_wall) and gives back the same cloth hanging free. */
export function looseCurtain(room: THREE.Mesh, color: any) {
  const g = room.geometry, P = g.attributes.position!, U = g.attributes.uv!, ix = g.index!
  // the wall lets go of its own copy: every point of it falls back behind the plaster
  const p = positionLocal, inside = p.x.greaterThan(-0.46).and(p.x.lessThan(0.06)).and(p.y.greaterThan(0.845)).and(p.y.lessThan(1.783)).and(p.z.greaterThan(-1.7225)).and(p.z.lessThan(-1.62))
  ;(room.material as THREE.MeshBasicNodeMaterial).positionNode = inside.and(loose.greaterThan(0.5)).select(vec3(-0.34, 1.75, -1.86), p)
  // whose triangles hang together: the cloth, without the tie round it
  const boss = new Map<string, string>(), key = (i: number) => [P.getX(i), P.getY(i), P.getZ(i)].map((n) => n.toFixed(4)).join(), find = (k: string): string => { let r = k; while (boss.get(r) !== r) r = boss.get(r)!; boss.set(k, r); return r }
  const near = (i: number) => P.getX(i) > -0.47 && P.getX(i) < 0.07 && P.getY(i) > 0.84 && P.getY(i) < 1.81 && P.getZ(i) > -1.735 && P.getZ(i) < -1.6, tris: number[][] = []
  for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!t.every(near)) continue; tris.push(t); const k = t.map(key); for (const x of k) if (!boss.has(x)) boss.set(x, x); boss.set(find(k[1]!), find(k[0]!)); boss.set(find(k[2]!), find(k[0]!)) }
  const parts = new Map<string, { low: number; tris: number[][] }>()
  for (const t of tris) { const k = find(key(t[0]!)), it = parts.get(k) ?? { low: 9, tris: [] }; it.tris.push(t); it.low = Math.min(it.low, ...t.map((i) => P.getY(i))); parts.set(k, it) }
  const cloth = [...parts.values()].filter((x) => x.low < 0.95).sort((a, b) => b.tris.length - a.tris.length)[0]; if (!cloth) return null
  // how far down and how far across each point is, as it was gathered
  const pos: number[] = [], uvs: number[] = [], way: number[] = []
  for (const i of cloth.tris.flat()) {
    const v = THREE.MathUtils.clamp((TOP - P.getY(i)) / LONG, 0, 1), tie = 0.55 * Math.exp(-(((v - 0.62) / 0.2) ** 2)), u = THREE.MathUtils.clamp((P.getX(i) - X0) / (WIDE * (1 - tie)), 0, 1)
    pos.push(X0 + WIDE * u, P.getY(i), P.getZ(i)); uvs.push(U.getX(i), U.getY(i)); way.push(u, v)
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); out.setAttribute('way', new THREE.Float32BufferAttribute(way, 2))
  const w = attribute<'vec2'>('way', 'vec2') as any, u = w.x, v = w.y, t = breath as any, deep = v.pow(1.5), swell = t.mul(0.62).sin().mul(0.5).add(t.mul(0.27).add(1.3).sin().mul(0.5)).mul(0.5).add(0.5) // a long breath and a longer one
  const out_ = deep.mul(float(0.3).add(swell.mul(0.3))).mul(u.mul(0.45).add(0.72)), ripple = v.mul(5.2).sub(t.mul(1.5)).add(u.mul(2.4)).sin().mul(0.03).mul(deep)
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })
  m.positionNode = positionLocal.add(vec3(deep.mul(0.05).mul(t.mul(0.5).add(v.mul(2)).sin()).add(deep.mul(u.mul(0.09).add(0.07))), deep.mul(0.08).add(deep.mul(swell).mul(0.17)).add(deep.mul(u).mul(0.07)), out_.add(ripple)))
  // where it is one layer thin, at its edge and hem, the evening comes through
  m.colorNode = mix(color, (color as any).mul(1.25).add(vec3(0.045, 0.04, 0.055)), smoothstep(0.82, 1, u).max(smoothstep(0.93, 1, v).mul(0.6)))
  const o = new THREE.Mesh(out, m); o.name = 'loose curtain'; o.frustumCulled = false; o.visible = false; return o
}
