// The clerk's hand, open and palm down, for stroking. It stands in the world where it is put, not at the eye.
import * as T from 'three/webgpu'
import type { HandsHost } from '../contracts'
import { stage } from './stage'
import { grips } from './grips'

/** Frame of `object`: x to the right of the viewer, y up, z back to them. The palm is at the origin. */
export function pettingHand(parent: T.Group) {
  const s = stage(parent, {} as HandsHost), object = new T.Group()
  s.root.add(object)
  s.hold('pet', 1, () => [[0, 0, 9]], { ...grips.pinch, fingers: [-0.74, -0.1, -0.62], palm: [0.04, -1, 0.1], arm: [0.5, -0.12, 0.85], off: 0, open: [0.1, 0.16, 0.1], shut: [0.14, 0.22, 0.14], aim: [0.75, 0.62, 0.35], aimTo: [0.75, 0.62, 0.35], thumb: [0, 0.2, 0.2] }, object)
  object.scale.setScalar(0.88); s.root.visible = false
  return { object, show: (on: boolean) => { s.root.visible = on } }
}
