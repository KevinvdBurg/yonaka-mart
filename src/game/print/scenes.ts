/** Fourteen nights, each composed by hand: where the eye stands, what is there, and where the guests go. */
import { Pen, KEY, W, H, CREAM, type Pt } from './pen'
import { sky, orb, bar, ridge, waves, ripples, planks, rain, snow, stars, wind, tower, house, lantern, lanterns, umbrella, leaf } from './scenery'
import { thing } from './things'

/** A place for one guest: the middle, the top of the head and the height of a grown person there. Nearest first. */
export type Slot = { x: number; top: number; h: number; far?: boolean; flip?: boolean }
export type Ctx = { hats: number; floors: number }
export type Night = {
  title: string; /** where the title slip hangs */ plate: 'left' | 'right'
  /** who matters most first; the rest follow as they came */ order: string[]
  slots: Slot[]
  /** the place */ back(p: Pen, c: Ctx): void
  /** what stands in front of those further off (drawn after slot `after`, counted from the back) */ fore?(p: Pen, c: Ctx): void
  /** what falls in front of everything */ air?(p: Pen, c: Ctx): void
}

const jizo = (p: Pen, x: number, y: number, s: number, hat: string | null) => {
  p.ell(x, y - 40 * s, 30 * s, 46 * s, '#9aa196', 4); p.ell(x, y - 98 * s, 29 * s, 28 * s, '#b2b8aa', 4)
  p.poly([[x - 24 * s, y - 70 * s], [x + 24 * s, y - 70 * s], [x + 12 * s, y - 42 * s], [x - 12 * s, y - 42 * s]], '#c8433a', 3)
  p.stroke([[x - 14 * s, y - 100 * s], [x - 5 * s, y - 99 * s]], 3); p.stroke([[x + 5 * s, y - 99 * s], [x + 14 * s, y - 100 * s]], 3); p.stroke([[x - 6 * s, y - 86 * s], [x, y - 83 * s], [x + 6 * s, y - 86 * s]], 3)
  p.rect(x - 38 * s, y - 4 * s, 76 * s, 14 * s, '#6e776f', 3)
  if (hat) { p.path((c) => { c.moveTo(x - 33 * s, y - 108 * s); c.bezierCurveTo(x - 32 * s, y - 150 * s, x + 32 * s, y - 150 * s, x + 33 * s, y - 108 * s); c.closePath() }, hat, 4); p.ell(x, y - 142 * s, 9 * s, 9 * s, '#f2e3bf', 3) }
}
const HATS = ['#d9503c', '#e0a13a', '#3f8f86', '#8c6bb0', '#d97a94', '#c8433a']

const night1: Night = {
  title: 'Six Hats', plate: 'left', order: ['office', 'child', 'tanuki', 'student', 'baker', 'granny', 'nurse', 'taxi', 'singer'],
  slots: [{ x: 1340, top: 230, h: 1040, flip: true }, { x: 840, top: 340, h: 560 }, { x: 1040, top: 320, h: 410 }, { x: 190, top: 320, h: 360 }, { x: 540, top: 290, h: 350 }],
  back(p, c) {
    sky(p, [[0, '#1c2a4e'], [0.45, '#3c6478'], [0.8, '#8fae9e'], [1, '#c8c8a4']], 480)
    bar(p, 80, 190, 520, 46, '#22365c'); bar(p, 700, 120, 700, 52, '#1f3158'); bar(p, 380, 270, 420, 26, '#c3cbb0', 0.7)
    ridge(p, 420, 34, '#3a5f62', 1)
    tower(p, 1400, 470, c.floors, 0.66)
    for (const [x, w] of [[30, 130], [190, 110], [1180, 150]]) house(p, x!, 462, w!, 70, '#2f4660', '#1f2c4a', 2)
    waves(p, 462, H, '#3f7486', '#173258', '#a8c8c4')
    // the red bridge right across, on its posts
    const deck = (x: number) => 500 - 150 * Math.sin((Math.PI * (x + 80)) / 1540)
    const xs = Array.from({ length: 49 }, (_, i) => -80 + i * 32)
    for (const x of [130, 420, 760, 1080]) { p.rect(x, deck(x) + 20, 34, 560 - deck(x), '#8a2f2a', 5) }
    p.poly([...xs.map((x): Pt => [x, deck(x)]), ...xs.slice().reverse().map((x): Pt => [x, deck(x) + 34])], '#b8402f', 6)
    for (let x = -40; x < 1460; x += 66) p.stroke([[x, deck(x)], [x, deck(x) - 52]], 11, '#8a2f2a')
    p.stroke(xs.map((x): Pt => [x, deck(x) - 56]), 16, '#b8402f'); p.stroke(xs.map((x): Pt => [x, deck(x) - 64]), 5)
    // the bank, and the six of them
    p.path((g) => { g.moveTo(-10, 660); g.bezierCurveTo(300, 640, 640, 690, 820, 770); g.bezierCurveTo(960, 832, 1200, 780, W + 10, 740); g.lineTo(W + 10, H); g.lineTo(-10, H); g.closePath() }, '#5d7252', 7)
    for (let i = 0; i < 150; i++) { const x = p.R() * W, y = 700 + p.R() * 260; p.mark([[x, y], [x + 4, y - 16 - 10 * p.R()]], 4, i % 3 ? '#415a40' : '#84975e') }
    for (let i = 0; i < 6; i++) { const x = 100 + i * 118, y = 886 + 16 * Math.sin(i * 0.9) + i * 3, s = i === 5 ? 0.82 : 1.14; p.ell(x, y + 10, 56 * s, 15, '#41533f', 0); jizo(p, x, y, s, i < c.hats ? HATS[i]! : null) }
  },
  air(p) { rain(p, 330, 74, 0.28) },
}

const night2: Night = {
  title: 'Umbrella Weather', plate: 'left', order: ['kitsune', 'granny', 'kappa', 'student', 'child', 'nurse', 'singer', 'baker', 'taxi'],
  slots: [{ x: 250, top: 240, h: 1020 }, { x: 1330, top: 370, h: 590, flip: true }, { x: 1020, top: 450, h: 470 }, { x: 640, top: 430, h: 390 }, { x: 850, top: 420, h: 370 }],
  back(p) {
    sky(p, [[0, '#121c3c'], [1, '#2c3f68']], 400)
    // the shop, close: tiles, sign board, the lit front
    p.rect(-10, 250, W + 20, 500, '#4a3a44', 6)
    p.poly([[-20, 265], [60, 120], [1540, 120], [W + 20, 265]], '#2b3050', 7)
    for (let x = 40; x < W; x += 62) p.stroke([[x + 30, 132], [x, 258]], 5, '#151a30')
    p.rect(-20, 250, W + 40, 34, '#232844', 6)
    p.rect(580, 292, 440, 96, '#f2e3bf', 6); p.text('夜中', 800, 342, 72, KEY)
    for (const x of [44, 1140]) {
      p.rect(x, 330, 420, 400, p.grade(330, 730, [[0, '#f8d77c'], [1, '#e39a4c']]), 8)
      for (let y = 420; y < 700; y += 92) { p.rect(x + 8, y, 404, 12, '#8a4e36', 3); for (let i = 0; i < 9; i++) { const h = 28 + 34 * p.R(); p.rect(x + 20 + i * 43, y - h, 30, h, ['#c8433a', '#3f6e68', '#f2e3bf', '#8c5a86'][(i + (y % 7)) % 4]!, 3, 4) } }
      for (const dx of [140, 280]) p.stroke([[x + dx, 330], [x + dx, 730]], 9)
    }
    // the door, with its striped half curtain
    p.rect(580, 410, 440, 320, p.grade(410, 730, [[0, '#f6c86a'], [1, '#c97a40']]), 8)
    for (let i = 0; i < 5; i++) p.poly([[570 + i * 92, 398], [658 + i * 92, 398], [662 + i * 92, 520 + 10 * (i % 2)], [566 + i * 92, 520 + 10 * ((i + 1) % 2)]], i % 2 ? '#e9dcc0' : '#2f4a78', 5)
    // the wet street, with the light lying in it
    p.rect(-10, 728, W + 20, 260, p.grade(728, H, [[0, '#4b4a62'], [1, '#1c2140']]), 6)
    for (let i = 0; i < 130; i++) { const x = p.R() * W, y = 744 + p.R() * 200, lit = x < 470 || x > 1140 || (x > 580 && x < 1020); p.mark([[x, y], [x + 30 + 80 * p.R(), y]], 5 + 4 * p.R(), lit ? '#e8a456' : '#6b7096', 0.7) }
    // the stand by the door, with one more than this morning
    for (const [x, col, t] of [[1052, '#c8433a', -0.2], [1090, '#cfe0e4', 0.04], [1128, '#3f64a0', 0.22]] as const) { p.stroke([[x, 640], [x + t * 120, 540]], 9); p.poly([[x + t * 40, 590], [x - 22, 700], [x + 22, 700]], col, 5) ; p.stroke([[x + t * 120, 540], [x + t * 120 + 14, 524], [x + t * 120 + 26, 540]], 8) }
    p.poly([[1020, 670], [1160, 670], [1142, 770], [1038, 770]], '#6e5a48', 6)
  },
  air(p) { rain(p, 190, 96, 0.14, '#cfe0f4', 0.55, 4); for (let i = 0; i < 26; i++) { const x = p.R() * W, y = 780 + p.R() * 160; p.mark([[x - 14, y - 6], [x - 5, y]], 3, '#dbe8f4', 0.7); p.mark([[x + 14, y - 6], [x + 5, y]], 3, '#dbe8f4', 0.7) } umbrella(p, 1470, 200, 210, '#c8433a', 0.3) },
}

const night3: Night = {
  title: 'Familiar Sounds', plate: 'left', order: ['kitsune', 'office', 'lanternghost', 'urashima', 'granny', 'tanuki', 'student', 'baker', 'nurse', 'singer', 'taxi'],
  slots: [{ x: 1350, top: 190, h: 1150, flip: true }, { x: 520, top: 290, h: 690 }, { x: 205, top: 340, h: 500 }, { x: 1085, top: 380, h: 420, flip: true }, { x: 730, top: 360, h: 320, flip: true }],
  back(p, c) {
    sky(p, [[0, '#14285a'], [0.13, '#27497e'], [0.34, '#8aa9b0'], [0.55, '#efe0bd'], [0.76, '#f3b97c'], [1, '#dd6a48']], 520)
    orb(p, 1100, 232, 70)
    bar(p, 520, 176, 420, 32, '#f6ead0', 0.92); bar(p, 940, 268, 420, 28); bar(p, 250, 250, 380, 30, '#f6ead0', 0.9)
    ridge(p, 392, 34, '#4d6f87', 2)
    // the parade far off along the ridge
    for (let i = 0; i < 13; i++) { const x = 250 + i * 33, y = 392 + 34 * Math.sin(x * 0.0052 + 2), h = 20 + 22 * p.R(); p.poly([[x - 9, y], [x - 5, y - h * 0.8], [x + 5, y - h * 0.8], [x + 9, y]], KEY, 0); p.ell(x, y - h, 7, 7, KEY, 0); if (i % 4 === 1) p.ell(x + 13, y - h - 6, 6, 8, '#e8542f', 2) }
    tower(p, 760, 470, c.floors + 3, 1)
    waves(p, 466, H, '#4b8ea0', '#14366b')
    bar(p, -60, 566, 500, 38, '#f4ecd6', 0.6); bar(p, 900, 580, 380, 30, '#f4ecd6', 0.5)
    planks(p, [[-20, 660], [300, 610], [760, 556], [900, 566], [1340, H + 20], [-20, H + 20]], '#c89a62', '#8a5f3c', 0.09)
    // the door standing in the road
    const x = 862, y = 610
    p.rect(x - 66, y - 226, 132, 226, '#32304a', 6); p.rect(x - 50, y - 212, 100, 212, '#b4553a', 4); p.rect(x - 32, y - 192, 64, 70, '#f8cd63', 5); p.stroke([[x, y - 192], [x, y - 122]], 5); p.stroke([[x - 32, y - 157], [x + 32, y - 157]], 5); p.ell(x + 30, y - 88, 8, 8, '#e9c874', 3)
  },
  air(p) { bar(p, -90, 840, 470, 40, '#f4ecd6', 0.55); lantern(p, 96, 208, 122) },
}

const night4: Night = {
  title: 'Snow Silence', plate: 'left', order: ['noppera', 'student', 'futakuchi', 'hitotsume', 'granny'],
  slots: [{ x: 1350, top: 250, h: 990, flip: true }, { x: 240, top: 330, h: 620 }, { x: 510, top: 420, h: 450 }, { x: 1080, top: 370, h: 420 }, { x: 800, top: 290, h: 340 }],
  back(p, c) {
    sky(p, [[0, '#0f1a3e'], [0.55, '#2c4474'], [1, '#8aa0bc']], 420)
    orb(p, 1010, 170, 104, '#f4f2e2', '#cfe0f4')
    ridge(p, 330, 30, '#7f93b0', 4); ridge(p, 372, 22, '#e3e8ea', 1.4)
    tower(p, 1400, 392, c.floors, 0.6)
    for (const [x, w] of [[40, 130], [200, 100], [330, 150], [560, 100], [1010, 120], [1160, 150]]) house(p, x!, 398 + (x! % 3) * 6, w!, 56, '#38456a', '#28325a', 2, true)
    p.rect(-10, 398, W + 20, H, p.grade(398, H, [[0, '#2a4670'], [1, '#0b1634']]), 6)
    ripples(p, 420, H, '#5c7aa4', 120)
    // the bridge seen down its length
    const deck: Pt[] = [[690, 404], [910, 404], [1420, H + 20], [180, H + 20]]
    p.poly(deck, p.grade(400, H, [[0, '#c4cede'], [1, '#f2f3ee']]), 7)
    for (const [x0, x1] of [[690, 180], [910, 1420]] as const) {
      const at = (t: number): Pt => [x0 + (x1 - x0) * t, 404 + (H + 20 - 404) * t]
      for (const t of [0.02, 0.09, 0.19, 0.33, 0.52, 0.78]) { const [x, y] = at(t), h = 24 + 190 * t; p.rect(x - 4 - 14 * t, y - h, 8 + 28 * t, h + 12, '#a83a30', 4); p.ell(x, y - h, 9 + 22 * t, 6 + 12 * t, '#f2f3ee', 4) }
      p.stroke([at(0), at(0.9)].map(([x, y], i): Pt => [x, y - (i ? 196 : 26)]), 17, '#a83a30'); p.stroke([at(0), at(0.9)].map(([x, y], i): Pt => [x, y - (i ? 208 : 30)]), 8, '#f2f3ee')
    }
    // two lines of prints go halfway over, and stop
    for (let i = 0; i < 11; i++) { const t = 1 - i / 17, y = 404 + 556 * t ** 1.05, s = 0.25 + t; for (const [sd, ph] of [[-1, 0], [1, 1]]) { const x = 800 + sd! * 120 * t * 1.1 + (i % 2 === ph ? 16 : -16) * s; p.ell(x, y - 14, 12 * s, 19 * s, '#566c94', 0) } }
  },
  air(p) { snow(p, 420) },
}

const night5: Night = {
  title: 'The Inspector', plate: 'left', order: ['inspector', 'tanuki', 'singer', 'granny', 'office', 'taxi', 'baker', 'nurse', 'student'],
  slots: [{ x: 1300, top: 220, h: 1060, flip: true }, { x: 610, top: 420, h: 520 }, { x: 360, top: 400, h: 430 }, { x: 1060, top: 360, h: 390 }, { x: 160, top: 390, h: 340 }],
  back(p, c) {
    sky(p, [[0, '#2e4450'], [0.6, '#8aa29c'], [1, '#e2d6b0']], 480)
    bar(p, 560, 150, 640, 50, '#48636a'); bar(p, -60, 250, 520, 34, '#5d7876'); bar(p, 900, 330, 560, 22, '#eee2bc', 0.8)
    ridge(p, 446, 46, '#5f7c70', 3); ridge(p, 486, 20, '#4a6256', 0.6)
    tower(p, 430, 492, c.floors, 0.58)
    p.rect(-10, 482, W + 20, H, p.grade(482, H, [[0, '#8a8468'], [1, '#4f4a40']]), 5)
    // the line, running away to the left
    const vp: Pt = [40, 488]
    for (const x of [-520, -120]) p.stroke([vp, [x, H + 20]], 11, '#2a2a30')
    for (let i = 1; i < 12; i++) { const t = (i / 12) ** 1.8, y = 488 + 480 * t; p.stroke([[40 - 640 * t, y], [40 - 60 * t + 30 * t, y]], 4 + 16 * t, '#5a4434') }
    // the platform
    p.poly([[70, 486], [180, 486], [W + 20, 640], [W + 20, H + 20], [330, H + 20]], '#c7b183', 7)
    p.poly([[70, 486], [330, H + 20], [384, H + 20], [86, 486]], '#e8b84a', 5)
    for (let i = 1; i < 8; i++) { const t = (i / 8) ** 1.5; p.mark([[76 + 290 * t, 486 + 474 * t], [W, 486 + 474 * t + 70 * t]], 4, '#9a8560') }
    // the waiting shed with the timetable
    p.rect(640, 330, 26, 300, '#5a3f36', 5); p.rect(1140, 330, 26, 330, '#5a3f36', 5)
    p.rect(668, 370, 472, 240, '#6e5a4c', 6); for (let x = 720; x < 1140; x += 54) p.stroke([[x, 372], [x, 606]], 4)
    p.poly([[590, 346], [660, 268], [1150, 268], [1220, 346]], '#8e4640', 7); for (let x = 680; x < 1160; x += 46) p.stroke([[x, 276], [x - 20, 340]], 4)
    p.rect(760, 396, 260, 168, '#f2e3bf', 6); p.text('時刻表', 890, 426, 34, KEY); for (let y = 456; y < 550; y += 24) p.stroke([[780, y], [860, y]], 4), p.stroke([[890, y], [1000, y]], 2)
    p.stroke([[786, 530], [900, 506], [996, 534]], 3, '#b8361f')
    // one lamp is on
    p.stroke([[466, 690], [466, 270], [500, 244]], 14); p.glow(514, 268, 150, '#ffd98a', 0.16); p.poly([[484, 244], [552, 244], [538, 292], [498, 292]], '#f8d77c', 6); p.poly([[474, 248], [518, 214], [562, 248]], KEY, 0)
    p.ell(560, 880, 150, 26, '#8fa4a0', 0); p.ell(1040, 760, 110, 17, '#8fa4a0', 0)
  },
  air(p) { rain(p, 520, 30, 0.45, '#eef4ee', 0.6, 3); umbrella(p, 960, 868, 108, '#3f64a0', 1.25) },
}

const night6: Night = {
  title: 'Blackout', plate: 'right', order: ['office', 'kasa', 'futakuchi', 'crane', 'taxi', 'student', 'baker', 'granny', 'nurse', 'singer'],
  slots: [{ x: 300, top: 240, h: 1010 }, { x: 1010, top: 330, h: 590, flip: true }, { x: 1360, top: 340, h: 500, flip: true }, { x: 1180, top: 300, h: 390 }, { x: 580, top: 310, h: 370 }],
  back(p, c) {
    p.rect(-10, -10, W + 20, H + 20, '#1a1830', 0)
    // the window: the town gone dark, and the sky split
    p.rect(470, 80, 700, 500, p.grade(80, 580, [[0, '#2a3566'], [1, '#6a78a0']]), 10)
    p.clip([[470, 80], [1170, 80], [1170, 580], [470, 580]], () => {
      bar(p, 430, 170, 420, 60, '#1c2450'); bar(p, 860, 130, 400, 54, '#232c5a')
      p.poly([[1000, 80], [936, 240], [984, 236], [900, 420], [1052, 208], [996, 214], [1070, 80]], '#fbf3c4', 5)
      ridge(p, 500, 24, '#141a36', 2); tower(p, 560, 530, c.floors, 0.56, '#202746', '#1b213c', '#0e1228')
      for (const [x, w] of [[640, 120], [800, 150], [990, 130]]) house(p, x!, 590, w!, 66, '#111630', '#0a0e22', 0)
      rain(p, 130, 60, 0.45, '#c4d4f4', 0.7)
    })
    for (const x of [703, 937]) p.rect(x - 9, 80, 18, 500, '#4a3550', 5)
    p.rect(470, 330, 700, 16, '#4a3550', 5); p.rect(446, 578, 748, 30, '#5c4258', 6)
    // shelves in the dark
    for (const [x, w] of [[-10, 410], [1240, 380]]) for (let y = 220; y < 660; y += 130) { p.rect(x!, y, w!, 20, '#3a2b3e', 4); for (let i = x! + 14; i < x! + w! - 50; i += 58) { const h = 40 + 46 * p.R(); p.rect(i, y - h, 40, h, ['#35294a', '#2c3450', '#42293a'][(i + y) % 3 | 0] ?? '#35294a', 4, 6) } }
    p.rect(-10, 700, W + 20, 280, '#2e2030', 6); for (let x = -10; x < W; x += 130) p.stroke([[x, 706], [x - 90, H]], 4, '#140e1c')
    // one candle does all the light there is
    for (const [r, a] of [[640, 0.07], [450, 0.09], [290, 0.11], [160, 0.16]]) { p.g.globalAlpha = a!; p.g.fillStyle = '#ffb347'; p.g.beginPath(); p.g.arc(790, 640, r!, 0, 7); p.g.fill() }
    p.g.globalAlpha = 1
  },
  fore(p) {
    p.rect(620, 800, 350, 46, '#8a5636', 7, 8); p.rect(650, 842, 290, 140, '#5e3828', 7)
    p.ell(790, 800, 70, 16, '#c9a25a', 5); p.rect(764, 676, 52, 124, '#f6ead0', 6, 8); p.stroke([[776, 684], [776, 728]], 9, '#d9c8a0'); p.stroke([[790, 676], [790, 656]], 5)
    p.glow(790, 610, 92, '#ffd98a', 0.24); p.path((g) => { g.moveTo(790, 546); g.bezierCurveTo(818, 596, 838, 620, 818, 646); g.bezierCurveTo(800, 668, 766, 656, 762, 630); g.bezierCurveTo(760, 606, 786, 588, 790, 546) }, '#ffb338', 5); p.ell(791, 636, 13, 22, '#fff0b0', 0)
  },
}

const firework = (p: Pen, x: number, y: number, r: number, color: string) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.mark([[x + c * r * 0.35, y + s * r * 0.35], [x + c * r * 0.82, y + s * r * 0.82 + r * 0.05]], 8, color); p.mark([[x + c * r, y + s * r + r * 0.1], [x + c * r * 1.04, y + s * r * 1.04 + r * 0.11]], 14, color) } p.ell(x, y, r * 0.12, r * 0.12, CREAM, 0) }
const night7: Night = {
  title: 'Festival', plate: 'left', order: ['kitsune', 'granny', 'tanuki', 'crane', 'yamabiko'],
  slots: [{ x: 1350, top: 250, h: 1010, flip: true }, { x: 270, top: 360, h: 620 }, { x: 540, top: 440, h: 470 }, { x: 1110, top: 390, h: 430 }, { x: 380, top: 190, h: 380 }],
  back(p, c) {
    sky(p, [[0, '#0c1438'], [0.55, '#2a2a66'], [1, '#8a466a']], 640)
    stars(p, 90, 420)
    firework(p, 620, 170, 130, '#f6b04a'); firework(p, 900, 270, 90, '#ea6a70'); firework(p, 1180, 150, 110, '#7cc8c0')
    ridge(p, 520, 36, '#2a2550', 5); tower(p, 120, 560, c.floors, 0.66, '#5a2f4a', '#4a2742', '#1a1c3c')
    for (const [x, w] of [[220, 150], [420, 120], [1120, 150], [1420, 170]]) house(p, x!, 610, w!, 96, '#332b52', '#1f1c40', 2)
    p.rect(-10, 606, W + 20, 370, p.grade(606, H, [[0, '#b06a4c'], [1, '#5a3040']]), 6)
    for (let i = 0; i < 120; i++) { const x = p.R() * W, y = 624 + p.R() * 320; p.ell(x, y, 8 + 14 * p.R(), 4 + 4 * p.R(), i % 2 ? '#8a4c44' : '#d08a58', 0) }
    // the stall: posts, counter, striped roof, the pot
    for (const x of [656, 1090]) p.rect(x, 420, 26, 350, '#7a4a30', 5)
    p.rect(682, 450, 408, 150, '#f2c468', 5); for (let i = 0; i < 6; i++) lanternSmall(p, 720 + i * 66, 462)
    p.rect(640, 590, 496, 40, '#c8905a', 6); p.rect(660, 628, 456, 150, '#8a5434', 6); p.text('おでん', 800, 702, 74, '#f6ead0')
    for (let i = 0; i < 8; i++) p.poly([[612 + i * 70, 330], [682 + i * 70, 330], [682 + i * 70, 426], [647 + i * 70, 452], [612 + i * 70, 426]], i % 2 ? '#f2e3bf' : '#c8433a', 5)
    p.poly([[600, 340], [660, 268], [1108, 268], [1184, 340]], '#a8342c', 7)
    p.ell(790, 584, 74, 16, '#4a3a3a', 5); thing(p, 'oden_egg', 960, 556, 74)
    lanterns(p, -20, 80, 760, 210, 130, 9, 30); lanterns(p, 760, 210, 1620, 60, 130, 10, 30)
  },
}
function lanternSmall(p: Pen, x: number, y: number) { p.ell(x, y + 18, 16, 20, '#d64a2c', 3); p.rect(x - 8, y - 4, 16, 6, KEY, 0) }

const night8: Night = {
  title: 'Special Delivery', plate: 'left', order: ['yamabiko', 'office', 'crane', 'nurse', 'granny', 'taxi', 'baker', 'singer', 'student'],
  slots: [{ x: 1220, top: 270, h: 790, flip: true }, { x: 250, top: 360, h: 690 }, { x: 580, top: 440, h: 500 }, { x: 800, top: 420, h: 400 }, { x: 430, top: 340, h: 340 }],
  back(p) {
    sky(p, [[0, '#1b1f4a'], [0.4, '#4a4a86'], [0.72, '#c07a8a'], [1, '#f6c08a']], 560)
    stars(p, 70, 260); orb(p, 640, 420, 62, '#fbe7b0', '#ffd8a0')
    // a long way down, the sea, and one shop with its lights on
    p.rect(-10, 488, W + 20, 500, p.grade(488, 800, [[0, '#b97890'], [1, '#2c3a70']]), 4)
    ripples(p, 500, 720, '#e8b8a0', 70)
    p.poly([[642, 520], [698, 500], [756, 520]], '#20284a', 4); p.rect(654, 520, 90, 32, '#20284a', 4); p.rect(672, 526, 52, 19, '#f8d77c', 3); p.glow(698, 536, 62, '#ffd98a', 0.3)
    bar(p, 70, 520, 380, 36, '#e9c4c0', 0.92); bar(p, 800, 610, 460, 30, '#dcb4c4', 0.85); bar(p, 330, 660, 300, 28, '#c8a8c4', 0.8)
    // the top of the mountain
    p.path((g) => { g.moveTo(-10, 690); g.bezierCurveTo(200, 650, 330, 730, 560, 760); g.bezierCurveTo(900, 800, 1100, 640, 1330, 610); g.bezierCurveTo(1470, 596, 1560, 640, W + 10, 660); g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10) }, p.grade(620, H, [[0, '#eef0ee'], [1, '#aab6d0']]), 7)
    for (let i = 0; i < 40; i++) { const x = p.R() * W, y = 800 + p.R() * 140; p.mark([[x, y], [x + 50 + 70 * p.R(), y + 6]], 5, '#8c9abc', 0.8) }
    for (const [x, y, s] of [[60, 700, 1.3], [150, 690, 0.9], [1520, 640, 1.2], [1440, 612, 0.8]]) { p.rect(x! - 8 * s!, y! - 20 * s!, 16 * s!, 44 * s!, '#4a3a34', 4); for (let k = 0; k < 3; k++) p.poly([[x! - (58 - k * 12) * s!, y! - (8 + k * 46) * s!], [x!, y! - (90 + k * 46) * s!], [x! + (58 - k * 12) * s!, y! - (8 + k * 46) * s!]], '#24504c', 5) }
    // the halt on the mountain: the train that brought him, on its bit of rail, and the one lamp
    const y = 640, x0 = 846
    p.poly([[790, y + 14], [1560, y - 4], [1590, y + 16], [800, y + 36]], '#e6ecf2', 4)
    for (let i = 0; i < 17; i++) p.rect(812 + i * 44, y + 4 - i * 0.9, 24, 14, '#5d4238', 3)
    p.stroke([[800, y + 6], [1570, y - 8]], 7, '#4c4a62')
    p.rect(x0, y - 142, 660, 132, '#b8402f', 6); p.rect(x0 + 4, y - 138, 652, 78, '#e9dcc0', 0); p.poly([[x0 - 10, y - 140], [x0 + 24, y - 172], [x0 + 636, y - 172], [x0 + 670, y - 140]], '#2b3050', 6)
    p.poly([[x0 + 6, y - 158], [x0 + 30, y - 180], [x0 + 300, y - 184], [x0 + 630, y - 180], [x0 + 654, y - 158], [x0 + 420, y - 164], [x0 + 200, y - 162]], '#eef0ee', 5)
    for (let i = 0; i < 8; i++) if (i !== 3) p.rect(x0 + 22 + i * 79, y - 122, 58, 50, '#f8d77c', 4)
    p.rect(x0 + 262, y - 124, 50, 112, '#f6c86a', 4); p.stroke([[x0 + 6, y - 57], [x0 + 254, y - 57]], 8, '#d9a24a'); p.stroke([[x0 + 320, y - 57], [x0 + 654, y - 57]], 8, '#d9a24a')
    for (const u of [70, 122, 530, 582]) p.ell(x0 + u, y - 6, 15, 15, KEY, 0)
    p.glow(778, y - 150, 90, '#ffd98a', 0.3); p.rect(770, y - 176, 12, 214, '#5d4238', 4); p.poly([[748, y - 160], [776, y - 192], [804, y - 160]], '#356a62', 5); p.ell(776, y - 152, 13, 13, '#fff0b8', 3)
  },
  air(p) { snow(p, 120) },
}

const night9: Night = {
  title: 'Nobody Tonight', plate: 'right', order: ['zashiki', 'crane'],
  slots: [{ x: 1220, top: 330, h: 800, flip: true }, { x: 700, top: 420, h: 560 }, { x: 330, top: 410, h: 470 }, { x: 960, top: 380, h: 390 }, { x: 510, top: 300, h: 340 }],
  back(p) {
    p.rect(-10, -10, W + 20, H + 20, p.grade(0, H, [[0, '#2b3f5c'], [1, '#22304a']]), 0)
    // the window by the seat, and the quiet street
    p.rect(880, 130, 380, 320, p.grade(130, 450, [[0, '#101a40'], [1, '#3d5684']]), 10); orb(p, 1150, 232, 52, '#f4f2e2', '#cfe0f4')
    house(p, 900, 448, 110, 90, '#141c38', '#0c1228', 1); house(p, 1040, 448, 150, 62, '#141c38', '#0c1228', 0)
    p.stroke([[1070, 134], [1070, 448]], 12); p.stroke([[884, 290], [1256, 290]], 12); p.rect(860, 446, 420, 26, '#7a5a4c', 6)
    // the clock
    p.ell(760, 160, 62, 62, '#e9dcc0', 8); p.stroke([[760, 160], [760, 116]], 7); p.stroke([[760, 160], [790, 172]], 7); p.rect(736, 222, 48, 112, '#6e4a3a', 5); p.ell(760, 302, 17, 17, '#e0a93a', 4)
    // the floor, in perspective, with the moon lying on it
    p.rect(-10, 640, W + 20, 340, '#4a4658', 6)
    for (let x = -600; x < 2200; x += 190) p.mark([[800 + (x - 800) * 0.42, 642], [800 + (x - 800) * 1.35, H]], 4, '#332f44')
    for (const y of [690, 760, 860]) p.mark([[0, y], [W, y]], 4, '#332f44')
    p.poly([[900, 660], [1090, 660], [920, 900], [640, 900]], '#7c8aa8', 0); p.poly([[1110, 660], [1250, 660], [1180, 900], [950, 900]], '#7c8aa8', 0)
    // every packet turned to face the wall; one is gone
    p.poly([[-10, 90], [600, 170], [600, 700], [-10, 800]], '#5c3f44', 7)
    for (let r = 0; r < 4; r++) {
      const at = (t: number): Pt => [t * 590, 210 + r * 150 + t * (50 - r * 36)]
      p.poly([at(0), at(1), [at(1)[0], at(1)[1] + 18], [at(0)[0], at(0)[1] + 24]], '#8a5e46', 5)
      for (let i = 0; i < 8; i++) { if (r === 2 && i === 4) continue; const t = 0.03 + i * 0.118, [x, y] = at(t), s = 1.12 - t * 0.34, w = 56 * s, h = (96 - (i % 3) * 8) * s
        p.poly([[x, y], [x + 4 * s, y - h], [x + w - 4 * s, y - h], [x + w, y]], ['#c9b48a', '#b89c74', '#d6c6a0', '#a8906c'][(i + r) % 4]!, 4); p.stroke([[x + 6 * s, y - h + 10 * s], [x + w - 6 * s, y - h + 10 * s]], 3); p.stroke([[x + w / 2, y - h + 14 * s], [x + w / 2, y - 6 * s]], 2) }
    }
    // the stockroom door, open a crack
    p.rect(1310, 150, 250, 500, '#1a1424', 9); p.rect(1310, 150, 74, 500, '#f6c86a', 0); p.poly([[1310, 650], [1384, 650], [1250, 900], [1050, 900]], '#b8925e', 0)
    p.poly([[1384, 150], [1552, 172], [1552, 668], [1384, 650]], '#8e5840', 7); p.ell(1414, 420, 12, 12, '#e9c874', 4)
    p.glow(1346, 400, 140, '#ffd98a', 0.12)
  },
  fore(p) {
    thing(p, 'ramune', 140, 860, 84); thing(p, 'dango', 290, 900, 96)
    // a white feather lies where nobody has been
    p.path((g) => { g.moveTo(420, 902); g.bezierCurveTo(460, 858, 540, 846, 590, 858); g.bezierCurveTo(552, 896, 490, 912, 420, 902) }, '#f6f4ea', 5); p.stroke([[394, 910], [566, 866]], 4)
  },
}

const night10: Night = {
  title: 'Showa Night', plate: 'left', order: ['urashima', 'clerk', 'student', 'kasa', 'nurse', 'office', 'baker', 'taxi', 'granny', 'singer'],
  slots: [{ x: 1330, top: 240, h: 1030, flip: true }, { x: 690, top: 330, h: 640 }, { x: 1010, top: 390, h: 480, flip: true }, { x: 160, top: 380, h: 400 }, { x: 520, top: 350, h: 360 }],
  back(p, c) {
    sky(p, [[0, '#8a4a34'], [0.45, '#d08a4c'], [1, '#f4d69a']], 520)
    // the sun as a printer of 1978 would have it
    for (let i = 0; i < 24; i += 2) { const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2; p.poly([[860, 360], [860 + Math.cos(a) * 1200, 360 + Math.sin(a) * 1200], [860 + Math.cos(b) * 1200, 360 + Math.sin(b) * 1200]], '#e3a052', 0) }
    orb(p, 860, 360, 156, '#c4492f'); orb(p, 860, 360, 128, '#d8603a')
    tower(p, 1090, 520, c.floors, 0.56, '#8a4434', '#763a30', '#4a3040')
    for (const [x, w, h] of [[-20, 220, 150], [230, 170, 110], [440, 140, 90], [1180, 220, 130], [1430, 200, 170]]) house(p, x!, 540, w!, h!, '#7a4a3c', '#4a3040', 2)
    p.rect(-10, 530, W + 20, 450, p.grade(530, H, [[0, '#c9a070'], [1, '#8a6448']]), 6)
    for (let i = 0; i < 9; i++) p.mark([[-10, 560 + i * i * 6 + i * 14], [W, 556 + i * i * 6 + i * 14]], 3, '#9a7450', 0.8)
    // wires from pole to pole
    p.rect(330, 96, 24, 520, '#4a3430', 5); p.rect(270, 130, 150, 18, '#4a3430', 4); for (const [y, s] of [[132, 70], [168, 90]]) p.stroke(Array.from({ length: 30 }, (_, i): Pt => [342 + i * 44, y! + s! * Math.sin((i / 29) * Math.PI)]), 3)
  },
  fore(p) {
    p.g.save(); p.k.save(); p.g.translate(0, 110); p.k.translate(0, 110)
    // the radio and three old bottles on a bench
    p.rect(820, 690, 330, 30, '#8a5434', 6); for (const x of [840, 1110]) p.rect(x, 718, 22, 90, '#6a4030', 5)
    p.rect(840, 590, 150, 102, '#7a2f2a', 6, 14); p.ell(888, 641, 36, 36, '#e9dcc0', 5); for (let y = 620; y < 670; y += 14) p.stroke([[862, y], [914, y]], 3); p.rect(938, 610, 34, 20, '#e9dcc0', 3); p.ell(955, 660, 14, 14, KEY, 0); p.stroke([[960, 590], [1010, 530]], 5)
    for (const [i, x] of [1030, 1072, 1114].entries()) { p.poly([[x - 7, 624], [x + 7, 624], [x + 7, 644], [x + 15, 658], [x + 15, 690], [x - 15, 690], [x - 15, 658], [x - 7, 644]], '#cfe0d8', 4); if (i) p.rect(x - 13, i === 1 ? 668 : 650, 26, i === 1 ? 20 : 38, '#e98a8e', 0) }
    p.g.restore(); p.k.restore()
    // the post box, red, right in front
    p.rect(368, 640, 170, 340, '#b8402f', 8, 22); p.path((g) => { g.moveTo(350, 660); g.bezierCurveTo(356, 560, 550, 560, 556, 660); g.closePath() }, '#c8483a', 8); p.rect(348, 650, 210, 30, '#8a2f2a', 6, 10); p.rect(398, 708, 110, 22, KEY, 0, 8); p.rect(402, 752, 102, 90, '#f2e3bf', 5); for (const [w, y] of [[34, 778], [34, 798]]) p.mark([[453 - w!, y!], [453 + w!, y!]], 11, '#b8361f'); p.mark([[453, 798], [453, 830]], 11, '#b8361f')
  },
  air(p) { wind(p, [[60, 250, 320], [950, 220, 260], [560, 480, 180]]); for (let i = 0; i < 24; i++) leaf(p, p.R() * W, 180 + p.R() * 700, 14 + 14 * p.R(), p.R() * 7, ['#a8482a', '#c79a3a', '#8a5a34'][i % 3]!) },
}

const night11: Night = {
  title: 'Your Turn', plate: 'left', order: ['crane', 'tanuki', 'kitsune', 'futakuchi'],
  slots: [{ x: 250, top: 250, h: 900 }, { x: 1300, top: 330, h: 660, flip: true }, { x: 960, top: 300, h: 600, flip: true }, { x: 610, top: 330, h: 520 }, { x: 800, top: 220, h: 360 }],
  back(p, c) {
    p.rect(-10, -10, W + 20, H + 20, p.grade(0, H, [[0, '#8a4a3a'], [1, '#5a2c30']]), 0)
    for (let x = 40; x < W; x += 180) p.stroke([[x, -10], [x, H]], 7, '#4a2028')
    // the round window, from the best seat
    p.ell(800, 350, 330, 330, p.grade(20, 680, [[0, '#14245a'], [1, '#56679a']]), 16)
    const ring: Pt[] = Array.from({ length: 60 }, (_, i) => [800 + 322 * Math.cos((i / 60) * Math.PI * 2), 350 + 322 * Math.sin((i / 60) * Math.PI * 2)])
    p.clip(ring, () => { stars(p, 260, 500); orb(p, 650, 190, 52, '#f8edc8', '#ffd8a0'); ridge(p, 520, 30, '#22305a', 2); tower(p, 920, 560, c.floors + 2, 0.72, '#7a3b4c', '#6a3344', '#1c2248'); for (const [x, w] of [[480, 150], [680, 120], [1000, 140]]) house(p, x!, 660, w!, 100, '#1c2248', '#10142e', 2) })
    p.ell(800, 350, 330, 330, null, 16); p.ell(800, 350, 350, 350, null, 8)
    lantern(p, 1450, 190, 92)
    p.rect(-10, 700, W + 20, 280, '#b98a56', 6); for (let y = 720; y < H; y += 26) p.mark([[0, y], [W, y]], 2.5, '#96683c', 0.8)
  },
  fore(p) {
    // the low table, with more tea than one person can drink
    p.poly([[310, 772], [1290, 772], [1420, 884], [180, 884]], '#8a4e32', 8); p.rect(180, 884, 1240, 46, '#6a3826', 7, 8); for (const x of [250, 1310]) p.rect(x, 930, 60, 60, '#6a3826', 7)
    for (let i = 0; i < 4; i++) p.mark([[330 - i * 26, 796 + i * 24], [1270 + i * 26, 796 + i * 24]], 3, '#6a3826', 0.8)
    for (const [x, y] of [[470, 800], [640, 846], [960, 846], [1130, 800]]) thing(p, 'tea_cup', x!, y!, 78)
    thing(p, 'oden_egg', 800, 824, 120)
  },
}

const night12: Night = {
  title: 'The Notice', plate: 'right', order: ['inspector', 'kitsune', 'tanuki', 'crane', 'zashiki'],
  slots: [{ x: 1330, top: 230, h: 1040, flip: true }, { x: 960, top: 340, h: 620, flip: true }, { x: 260, top: 420, h: 540 }, { x: 560, top: 380, h: 440 }, { x: 710, top: 460, h: 360 }],
  back(p, c) {
    sky(p, [[0, '#2a1c48'], [0.4, '#8a3450'], [0.75, '#d8603c'], [1, '#f6b45a']], 640)
    orb(p, 700, 560, 120, '#fbd878', '#ffc070')
    bar(p, -80, 230, 620, 40, '#4a2450'); bar(p, 660, 150, 520, 30, '#3a2050'); bar(p, 900, 420, 640, 34, '#a8404c')
    tower(p, 520, 660, c.floors + 3, 1.05, '#7a3440', '#66283a', '#241c40')
    ridge(p, 610, 26, '#4a2a4c', 3)
    for (const [x, w, h] of [[-30, 220, 80], [200, 200, 60], [560, 180, 76], [760, 230, 54], [1020, 170, 90], [1210, 240, 66], [1470, 180, 100]]) house(p, x!, 690, w!, h!, '#3a2444', '#231a3c', 2)
    // the roof they are all arguing on
    p.rect(-10, 690, W + 20, 290, '#3c4260', 7)
    for (let r = 0; r < 6; r++) for (let x = (r % 2) * 40 - 40; x < W + 40; x += 80) p.path((g) => { g.moveTo(x, 700 + r * 50); g.quadraticCurveTo(x + 6, 756 + r * 50, x + 40, 756 + r * 50); g.quadraticCurveTo(x + 74, 756 + r * 50, x + 80, 700 + r * 50) }, r % 2 ? '#444c6c' : '#3a4060', 4)
    p.rect(-10, 676, W + 20, 30, '#222844', 6)
    // the washing, straight out in the wind
    p.stroke([[640, 290], [900, 340], [1220, 280]], 4)
    for (const [x, y, col] of [[690, 298, '#f2e3bf'], [820, 322, '#3f6e8a'], [960, 326, '#c8433a'], [1100, 302, '#f2e3bf']] as const) p.poly([[x, y], [x + 70, y + 6], [x + 128, y + 52], [x + 112, y + 94], [x + 60, y + 60], [x + 6, y + 82]], col, 5)
  },
  air(p) {
    wind(p, [[30, 330, 260], [620, 250, 320], [1060, 300, 200]], '#f6e0c0')
    // the fax from head office, and all its copies
    for (const [x, y, a, s] of [[180, 150, -0.4, 1.2], [620, 110, 0.5, 0.9], [830, 250, -0.2, 0.7], [1060, 150, 0.3, 1], [1520, 190, -0.6, 0.85], [90, 500, 0.7, 0.8], [1130, 520, -0.5, 0.7]] as const) {
      const c = Math.cos(a), n = Math.sin(a), at = (u: number, v: number): Pt => [x + (u * c - v * n) * s, y + (u * n + v * c) * s]
      p.poly([at(-50, -66), at(10, -60), at(52, -66), at(48, 62), at(-6, 72), at(-54, 60)], '#f8f2e0', 5)
      for (let v = -38; v < 40; v += 18) p.stroke([at(-34, v), at(30 - ((v + 40) % 3) * 12, v + 2)], 3)
      p.stroke([at(-30, 44), at(8, 46)], 6, '#b8361f')
    }
  },
}

const night13: Night = {
  title: 'The Empty Stool', plate: 'left', order: ['forgotten', 'clerk', 'granny', 'student', 'baker', 'nurse', 'taxi', 'singer', 'office'],
  slots: [{ x: 300, top: 300, h: 880 }, { x: 1130, top: 330, h: 660, flip: true }, { x: 1420, top: 400, h: 500, flip: true }, { x: 600, top: 430, h: 400 }, { x: 930, top: 390, h: 340 }],
  back(p, c) {
    sky(p, [[0, '#071030'], [0.55, '#1c3466'], [1, '#4a7490']], 640)
    stars(p, 260, 560)
    orb(p, 820, 270, 190, '#f6efd2', '#d8e8f0'); for (const [x, y, r] of [[760, 220, 36], [880, 300, 50], [800, 360, 22], [900, 190, 18]]) p.ell(x!, y!, r!, r!, '#e6ddc0', 0)
    ridge(p, 590, 30, '#2c4e66', 1); tower(p, 1360, 610, c.floors, 0.6, '#3a3a5c', '#30304e', '#141a38')
    p.rect(-10, 620, W + 20, 120, '#17244a', 0); for (let i = 0; i < 150; i++) { const x = p.R() * W, y = 626 + p.R() * 90; p.g.fillStyle = i % 3 ? '#f8cd63' : '#f6e8c0'; p.g.fillRect(x, y, 6 + 6 * p.R(), 6) }
    p.path((g) => { g.moveTo(-10, 700); g.bezierCurveTo(300, 640, 620, 610, 860, 620); g.bezierCurveTo(1150, 634, 1400, 690, W + 10, 720); g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10) }, p.grade(610, H, [[0, '#3f6a5a'], [1, '#17332f']]), 7)
    for (let i = 0; i < 260; i++) { const x = p.R() * W, y = 690 + p.R() * 280; p.mark([[x, y], [x + 10 * (p.R() - 0.5), y - 16 - 20 * p.R()]], 4, i % 3 ? '#27483e' : '#6a9474') }
  },
  fore(p) {
    // the stool that slid back by itself, with what was put down on it
    p.glow(760, 700, 230, '#ffe0a0', 0.1)
    p.ell(760, 930, 170, 30, '#0f2420', 0)
    for (const [x, d] of [[672, -30], [848, 30]]) p.poly([[x! - 14, 750], [x! + 14, 750], [x! + d! + 16, 920], [x! + d! - 16, 920]], '#7a4a30', 6)
    p.rect(682, 840, 156, 20, '#7a4a30', 5)
    p.ell(760, 756, 136, 36, '#8a5434', 7); p.ell(760, 736, 136, 36, '#c8905a', 7)
    p.ell(718, 730, 62, 17, '#e9e4d4', 5); thing(p, 'onigiri_plain', 716, 696, 82); thing(p, 'tea_cup', 838, 712, 78)
    p.poly([[857, 690], [864, 697], [858, 706]], '#f2e3bf', 3)
  },
}

/** A road as it climbs: a middle line through these places, this wide at each. */
function road(p: Pen, at: [number, number, number][]) {
  const left: Pt[] = [], right: Pt[] = [], q = (i: number) => at[Math.max(0, Math.min(at.length - 1, i))]!
  const spline = (i: number, t: number, n: 0 | 1 | 2) => { const a = q(i - 1)[n], b = q(i)[n], c = q(i + 1)[n], d = q(i + 2)[n], t2 = t * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t2 * t) }
  const mid: [number, number, number][] = []
  for (let i = 0; i < at.length - 1; i++) for (let s = 0; s < 14; s++) mid.push([spline(i, s / 14, 0), spline(i, s / 14, 1), spline(i, s / 14, 2)])
  mid.forEach(([x, y, w], i) => { const a = mid[Math.max(0, i - 1)]!, b = mid[Math.min(mid.length - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; left.push([x + nx * w * 0.5, y + ny * w * 0.34]); right.push([x - nx * w * 0.5, y - ny * w * 0.34]) })
  // far parts first, so that a nearer bend lies over them
  for (let i = mid.length - 2; i >= 0; i--) p.poly([left[i]!, left[i + 1]!, right[i + 1]!, right[i]!], '#c2a274', 0), p.stroke([left[i]!, left[i + 1]!], 6), p.stroke([right[i]!, right[i + 1]!], 6)
}

const night14: Night = {
  title: 'The Parade', plate: 'left',
  order: ['you', 'office', 'child', 'kitsune', 'tanuki', 'granny', 'student', 'lanternghost', 'kappa', 'urashima', 'noppera', 'hitotsume', 'nurse', 'baker', 'taxi', 'singer', 'teapot'],
  // the clerk in front; behind, the road climbs in rows
  slots: [{ x: 250, top: 270, h: 920 }, { x: 720, top: 510, h: 450 }, { x: 1040, top: 540, h: 440 }, { x: 1360, top: 500, h: 460, flip: true }, { x: 560, top: 380, h: 350 }, { x: 800, top: 370, h: 350 }, { x: 1030, top: 380, h: 350 }, { x: 1250, top: 360, h: 350, flip: true }, { x: 1470, top: 350, h: 350, flip: true },
    { x: 420, top: 220, h: 320 }, { x: 660, top: 200, h: 320 }, { x: 890, top: 190, h: 320 }, { x: 1120, top: 180, h: 320 }, { x: 1350, top: 170, h: 320, flip: true }],
  back(p, c) {
    sky(p, [[0, '#101a44'], [0.4, '#34528a'], [0.68, '#a87a94'], [1, '#f8c884']], 470)
    bar(p, 500, 110, 620, 42, '#1c2a58'); bar(p, 1060, 190, 560, 34, '#2c3c6c')
    orb(p, 180, 420, 80, '#fbd878', '#ffc070')
    ridge(p, 400, 36, '#4a5a80', 2.4)
    tower(p, 1500, 420, c.floors, 0.5)
    ridge(p, 462, 26, '#3d6260', 0.4)
    p.rect(-10, 500, W + 20, 480, p.grade(500, H, [[0, '#3f6650'], [1, '#22402f']]), 0)
    road(p, [[760, 1060, 520], [1180, 850, 320], [760, 772, 250], [260, 722, 180], [330, 610, 140], [820, 590, 130], [1330, 560, 110], [1180, 492, 70], [760, 488, 50], [900, 455, 26]])
    for (let i = 0; i < 190; i++) { const x = p.R() * W, y = 486 + p.R() * 470; p.mark([[x, y], [x + 26, y]], 4, i % 2 ? '#8a7050' : '#d8bc8c', 0.6) }
    lanterns(p, -20, 300, 560, 250, 60, 7, 20); lanterns(p, 1040, 250, 1620, 290, 60, 7, 20)
  },
  air(p) { rain(p, 240, 64, 0.3, '#e8eefc', 0.45) },
}

export const NIGHTS: Night[] = [night1, night2, night3, night4, night5, night6, night7, night8, night9, night10, night11, night12, night13, night14]
