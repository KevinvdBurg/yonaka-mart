import * as THREE from 'three/webgpu'
import { cameraPosition, hash, instanceIndex, modelWorldMatrixInverse, vec3, vec4 } from 'three/tsl'
import type { Node } from 'three/webgpu'

export type Effect = { object: THREE.Object3D; update: (dt: number, t: number) => void }

/** A random number in 0..1 that stays the same for one instance. */
export const rand = (k: number) => hash(instanceIndex.mul(13).add(k))

/** Camera position in the effect's own space. */
export const camLocal = () => modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz

/** Level unit vectors at `c`: towards the camera, and to the right of it. For quads that turn about Y. */
export function facing(c: Node<'vec3'>) {
  const d = camLocal().sub(c)
  const to = vec3(d.x, 0, d.z).normalize()
  return { to, right: vec3(to.z, 0, to.x.negate()), dist: d.length() }
}

/** `count` copies of one quad, placed entirely by the material's positionNode. One draw call. */
export function instances(geometry: THREE.BufferGeometry, material: THREE.Material, count: number): Effect {
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  return { object: mesh, update: () => {} }
}

export const sheet = (o: THREE.MeshBasicNodeMaterialParameters = {}) =>
  new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o })
