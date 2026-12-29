import * as THREE from 'three/webgpu'
import { color, float, floor, mix, mx_noise_float, normalLocal, normalize, positionLocal, smoothstep, time, uniform, vec3, vertexColor } from 'three/tsl'
import { cameraPlace, normalPlace, positionPlace } from './frame'

export type InkLight = { key: THREE.Vector3; keyColor: string; rim: THREE.Vector3; rimColor: string; fill: string }

/** Gouache shading for characters: three soft bands with brushed borders, a cool painted rim, no gloss. */
export function inkMaterial(light: InkLight, base?: any, side: THREE.Side = THREE.FrontSide, /** how far the brush may push the borders of the bands: little on large flat things, or they get blotches */ brush = 1, /** where on the thing itself: only something merged of several things has to say so */ local: any = positionLocal) {
  const m = new THREE.MeshBasicNodeMaterial({ side })
  const paint = base ?? vertexColor().rgb
  const n = normalize(normalPlace) as any, v = normalize(cameraPlace.sub(positionPlace)) as any
  const dab = (mx_noise_float(local.mul(vec3(34, 34, 15))) as any).mul(0.55).add(mx_noise_float(local.mul(90)).mul(0.25)).mul(brush)
  const d = n.dot(normalize(vec3(light.key.x, light.key.y, light.key.z))).add(dab.mul(0.2))
  const lit = mix(color(light.fill).mul(0.62), color('#c98f70').mul(0.95), smoothstep(-0.28, 0.02, d))
  const bands = mix(lit, mix(color(light.keyColor), vec3(1, 0.95, 0.86), 0.62).mul(1.12), smoothstep(0.22, 0.52, d))
  const edge = float(1).sub(n.dot(v).abs())
  const rim = smoothstep(0.52, 0.78, edge.add(dab.mul(0.1))).mul(smoothstep(0.0, 0.45, n.dot(normalize(vec3(light.rim.x, light.rim.y, light.rim.z)))))
  const ground = smoothstep(-0.05, 0.4, positionPlace.y).mul(0.32).add(0.68)
  m.colorNode = paint.mul(dab.mul(0.2).add(1)).mul(bands).mul(ground).add(color(light.rimColor).mul(rim).mul(0.42))
  return m
}

/** The paint of a brush outline, redrawn 8 times a second. swell: the way out times the width; local: as in inkMaterial. */
export function inkLine(swell: any, local: any = positionLocal) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide })
  const beat = floor(time.mul(8)).mod(4).mul(3.7)
  const press = (mx_noise_float(local.mul(13).add(beat.mul(0.13))) as any).mul(0.75).add((mx_noise_float(local.mul(42).add(beat)) as any).mul(0.35)).add(0.78).clamp(0.12, 1.7)
  m.positionNode = positionLocal.add(swell.mul(press))
  m.colorNode = color('#1f1a2b')
  return m
}
/** Brush outline: a slightly swollen back-facing copy whose width changes along the line. */
export function inkOutline(mesh: THREE.Mesh, width = 0.006) {
  const o = new THREE.Mesh(mesh.geometry, inkLine(normalLocal.mul(uniform(width))))
  mesh.add(o)
  return o
}
