// Where everybody bends. Points in the units of the drawing (700 to a metre), before rig.scale.
export type Point = [number, number]

/** shoulder, elbow, hand. `plumb`: what hangs from the hand (a case, a stick) keeps hanging straight. */
export type Limb = { s: Point; e: Point; h: Point; plumb?: boolean }
export type Joints = {
  l: Limb; r: Limb
  /** Between the two legs, and where the legs start. No cut: one leg, or none. */
  cut?: number; hip: number
  /** Where the skirt ends, if it does not walk along. */ hem?: number
  /** What the left hand does when nobody asks anything of it: half shoulders out, and up from the hip to the neck. Without: as drawn. */ calm?: Point
  /** An arm drawn folded has no paint where it lies against itself. Its layer `armL_open` or `armR_open` shows it hanging, with these joints, and takes over as soon as the hand goes anywhere. */ open?: { l?: Limb; r?: Limb; /** The hanging drawing has its own hand on it. */ hand?: boolean }
  /** Which hands have nothing in them. */
  free: '' | 'l' | 'r' | 'lr'
  /** Where a gift rests when no hand is free. */
  rest?: Point
}
const limb = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, plumb?: boolean): Limb => ({ s: [sx, sy], e: [ex, ey], h: [hx, hy], ...(plumb ? { plumb } : {}) })

export const joints: Record<string, Joints> = {
  noppera: { l: limb(-124, 845, -222, 711, -239, 853), r: limb(134, 840, 187, 649, 197, 458), cut: -3, hip: 470, free: 'lr', calm: [0.42, 0.66], open: { l: limb(-124, 845, -177, 649, -187, 470) } },
  futakuchi: { l: limb(-167, 684, -245, 550, -365, 548), r: limb(149, 684, 258, 530, 135, 456), cut: 0, hip: 140, free: 'lr' },
  kitsune: { l: limb(-73, 804, -186, 651, -132, 716), r: limb(86, 802, 149, 558, 158, 312), cut: -15, hip: 63, free: 'r', open: { l: limb(-73, 804, -188, 626, 2, 630), r: limb(86, 802, 201, 626, 11, 630) } },
  child: { l: limb(-70, 300, -112, 235, -122, 165), r: limb(70, 300, 112, 235, 122, 165), cut: 0, hip: 110, free: 'lr' },
  kappa: { l: limb(-110, 390, -205, 300, -100, 250), r: limb(108, 384, 212, 388, 236, 482), cut: 0, hip: 200, free: 'lr' },
  taxi: { l: limb(-118, 850, -222, 690, -150, 560), r: limb(128, 842, 208, 700, 196, 650), cut: 5, hip: 490, free: 'r', open: { r: limb(128, 842, 186, 710, 206, 566), hand: true } },
  crane: { l: limb(-61, 730, -108, 600, -118, 445), r: limb(65, 723, 108, 575, 160, 640), cut: 0, hip: 330, free: 'lr' },
  crane_wet: { l: limb(-61, 730, -108, 600, -118, 445), r: limb(65, 723, 95, 575, -75, 605), cut: 0, hip: 330, free: 'l' },
  granny: { l: limb(-37, 625, -108, 500, -152, 378), r: limb(150, 600, 212, 525, 290, 418, true), cut: 30, hip: 290, free: 'l', open: { r: limb(149, 600, 220, 475, 264, 353) } },
  student: { l: limb(-110, 640, -195, 490, -115, 745), r: limb(80, 636, 150, 520, 150, 415), cut: -12, hip: 300, free: 'lr', open: { l: limb(-110, 640, -180, 520, -180, 415) } },
  office: { l: limb(-92, 700, -150, 560, -142, 420), r: limb(112, 690, 165, 560, 180, 440, true), cut: -7, hip: 330, free: 'l', open: { r: limb(112, 700, 170, 560, 162, 420) } },
  inspector: { l: limb(-70, 718, -150, 560, -85, 525), r: limb(70, 718, 130, 590, 50, 630), cut: 0, hip: 440, hem: 300, free: 'r', open: { r: limb(70, 718, 132, 600, 152, 478) } },
  lanternghost: { l: limb(-196, 565, -275, 520, -285, 430), r: limb(190, 565, 270, 600, 312, 715), hip: 250, free: 'lr' },
  hitotsume: { l: limb(-90, 380, -160, 270, -96, 326), r: limb(80, 376, 180, 280, 120, 334), cut: 0, hip: 160, free: '', rest: [108, 344] },
  teapot: { l: limb(-135, 270, -180, 301, -227, 301), r: limb(126, 261, 171, 324, 184, 441), hip: 130, free: 'r' },
  zashiki: { l: limb(-80, 295, -142, 223, -180, 238), r: limb(86, 295, 143, 235, 116, 325), cut: 0, hip: 125, free: 'r', open: { r: limb(86, 295, 143, 215, 178, 138) } },
  urashima: { l: limb(-112, 803, -203, 614, -66, 546), r: limb(121, 803, 203, 643, 102, 735), cut: 0, hip: 390, free: '', rest: [-138, 706] },
  yamabiko: { l: limb(-420, 820, -440, 420, -133, 458), r: limb(390, 830, 470, 410, 142, 435), cut: 0, hip: 150, free: 'lr' },
  forgotten: { l: limb(-147, 882, -230, 755, -284, 676, true), r: limb(69, 911, 127, 700, 118, 505), cut: -8, hip: 350, free: 'r' },
  clerk: { l: limb(-122, 838, -176, 676, -178, 495), r: limb(125, 835, 201, 637, 137, 617), cut: 12, hip: 480, free: 'lr' },
  nurse: { l: limb(-92, 820, -235, 770, -60, 940), r: limb(76, 812, 165, 660, 188, 580, true), cut: 8, hip: 420, free: 'l', open: { l: limb(-92, 820, -181, 660, -208, 580), r: limb(76, 812, 165, 660, 192, 570) } },
  baker: { l: limb(-190, 844, -345, 675, -190, 585), r: limb(190, 832, 268, 670, 155, 598), cut: 0, hip: 410, free: 'l', open: { l: limb(-190, 834, -270, 680, -290, 490), r: limb(190, 832, 270, 680, 290, 490) } },
  singer: { l: limb(-108, 770, -265, 650, -395, 712), r: limb(96, 766, 215, 650, 168, 835), cut: 15, hip: 130, free: 'lr', open: { l: limb(-108, 770, -188, 640, -201, 480), r: limb(96, 766, 176, 640, 189, 480) } },
  you: { l: limb(-104, 640, -160, 480, -150, 345), r: limb(76, 636, 135, 480, 130, 340), cut: -8, hip: 290, free: 'lr' },
  kasa: { l: limb(-141, 376, -249, 352, -284, 246), r: limb(150, 385, 258, 352, 299, 440), hip: 262, free: 'lr' },
  tanuki: { l: limb(-150, 500, -285, 320, -40, 415), r: limb(160, 480, 300, 375, 395, 520), cut: 0, hip: 190, free: 'l' },
}
/** The drawn finger of the `_point` hands: its angle and how far its tip is from the wrist. */
export const fingers: Record<string, { a: number; far: number }> = { noppera: { a: 1.74, far: 160 }, futakuchi: { a: 2.75, far: 125 } }
/** Who carries the hair at the back along when the head turns. The rest wear a basket, a shell or a bag there. */
export const hairBehind = new Set(['futakuchi', 'crane', 'crane_wet', 'inspector', 'zashiki', 'singer', 'nurse'])
/** What is only seen when an act asks for it, next to every layer with a "_" in its name. */
export const asked = new Set(['eyesDown', 'turned', 'backOpen'])
/** Whose folded arm hangs all the time: it is drawn folded for the portraits, round a can. */
export const hangs = new Set(['taxi'])
/** Who rests a hand at the head while standing, and lets it hang on the way (their `open` arm). */
export const walksOpen = new Set(['nurse', 'student'])
/** What is worn on the back is painted beside the body, so that it shows from the front. From behind it hangs in the middle: this much to the side, in the units of the drawing. */
export const burden: Record<string, number> = { student: -150, granny: 205 }
