/** What can be given, drawn once each, small and flat. Each sits in a box about 100 across, its middle at 0, 0. */
import { Pen, KEY, type Paint, type Pt } from './pen'

export function thing(p: Pen, id: string, x: number, y: number, s: number) {
  const k = s / 100, P = (pts: Pt[]) => pts.map(([a, b]) => [x + a * k, y + b * k] as Pt), lw = Math.max(3, Math.min(5, s / 18))
  const poly = (pts: Pt[], f: Paint | null, w = lw) => p.poly(P(pts), f, w), ell = (a: number, b: number, rx: number, ry: number, f: Paint | null, w = lw) => p.ell(x + a * k, y + b * k, rx * k, ry * k, f, w)
  const rect = (a: number, b: number, w: number, h: number, f: Paint | null, r = 4, l = lw) => p.rect(x + a * k, y + b * k, w * k, h * k, f, l, r * k), line = (pts: Pt[], w = lw, c = KEY) => p.stroke(P(pts), w, c)
  const steam = () => { for (const o of [-18, 8, 30]) { const pts: Pt[] = []; for (let t = 0; t <= 8; t++) pts.push([x + (o + 10 * Math.sin(t * 0.9 + o)) * k, y + (-42 - t * 7) * k]); p.mark(pts, 7 * k + 2, '#fbf3dc', 0.85) } }
  const cup = (body: string, drink: string, handle = false) => { if (handle) ell(40, 0, 17, 20, null, lw + 2); poly([[-38, -26], [38, -26], [30, 30], [18, 40], [-18, 40], [-30, 30]], body); ell(0, -26, 38, 12, '#efe3c6'); ell(0, -25, 30, 7, drink, 0); steam() }
  const bottle = (body: string, label: string, cap: string, mark: string) => { poly([[-11, -62], [11, -62], [11, -34], [24, -14], [24, 56], [18, 62], [-18, 62], [-24, 56], [-24, -14], [-11, -34]], body); rect(-13, -74, 26, 14, cap, 3); rect(-24, 2, 48, 34, label, 0, 0); ell(0, 19, 11, 11, mark, 2) }
  const rice = (mark: string | null) => { p.path((c) => { c.moveTo(x, y - 46 * k); c.bezierCurveTo(x + 26 * k, y - 40 * k, x + 60 * k, y + 16 * k, x + 46 * k, y + 34 * k); c.quadraticCurveTo(x, y + 52 * k, x - 46 * k, y + 34 * k); c.bezierCurveTo(x - 60 * k, y + 16 * k, x - 26 * k, y - 40 * k, x, y - 46 * k) }, '#fbf4e2', lw); rect(-20, 14, 40, 30, '#2e3d34', 3); if (mark) ell(0, -12, 11, 10, mark, 0); else for (const [a, b] of [[-14, -8], [10, -18], [14, 2], [-4, -24], [0, -4]] as Pt[]) ell(a, b, 3, 2, '#cbbf9f', 0) }
  const oden = (what: () => void) => { steam(); poly([[-46, -4], [46, -4], [34, 34], [16, 44], [-16, 44], [-34, 34]], '#b4462f'); ell(0, -4, 46, 13, '#d9a04e'); line([[20, -58], [2, 0]], lw, '#8a5a34'); what(); line([[-44, 14], [44, 14]], 4, '#f3d9a0') }
  const dollar = (a: string) => { poly([[-40, -20], [40, -20], [44, 34], [-44, 34]], a); line([[-42, -4], [42, -4]]) }
  switch (id) {
    case 'oden_egg': return oden(() => { ell(-8, -18, 20, 25, '#c98a45'); ell(-13, -26, 6, 8, '#e8b87a', 0) })
    case 'oden_daikon': return oden(() => { ell(-6, -10, 26, 18, '#e9d3a0'); ell(-6, -16, 26, 12, '#f2e2b8') })
    case 'oden_konnyaku': return oden(() => { poly([[-30, 0], [0, -46], [24, 0]], '#8d8578'); for (const [a, b] of [[-10, -8], [2, -20], [8, -6]] as Pt[]) ell(a, b, 3, 3, '#4c463f', 0) })
    case 'oden_chikuwa': return oden(() => { poly([[-34, -34], [-20, -42], [18, -6], [2, 2]], '#d9a866'); ell(-27, -38, 8, 8, '#7a4a28') })
    case 'oden_mochi': return oden(() => { ell(-6, -16, 24, 20, '#d9a44e'); poly([[-20, -44], [-6, -32], [10, -46], [4, -30], [-14, -30]], '#d9a44e'); line([[-18, -32], [6, -32]], 4, '#3f6e48') })
    case 'oden_kombu': return oden(() => { poly([[-28, -36], [-8, -22], [14, -40], [18, -26], [-2, -10], [-22, 0], [-30, -10], [-16, -20], [-32, -26]], '#2f4a34'); ell(-8, -19, 9, 9, '#3f6040') })
    case 'onigiri_plain': return rice(null)
    case 'onigiri_salmon': return rice('#e8825a')
    case 'onigiri_plum': return rice('#b8323a')
    case 'bento': case 'bento_hot': rect(-52, -20, 104, 56, '#6f2f2a', 8); rect(-44, -12, 46, 40, '#fbf4e2', 3); ell(-21, 8, 7, 7, '#b8323a', 0); rect(8, -12, 36, 18, '#e0a13a', 3); rect(8, 10, 36, 18, '#4f8f5a', 3); if (id === 'bento_hot') steam(); return
    case 'nikuman': ell(0, 34, 46, 9, '#e9dcc0'); p.path((c) => { c.moveTo(x - 44 * k, y + 28 * k); c.bezierCurveTo(x - 48 * k, y - 26 * k, x - 12 * k, y - 36 * k, x, y - 28 * k); c.bezierCurveTo(x + 12 * k, y - 36 * k, x + 48 * k, y - 26 * k, x + 44 * k, y + 28 * k); c.quadraticCurveTo(x, y + 46 * k, x - 44 * k, y + 28 * k) }, '#f6ead2', lw); line([[0, -26], [-18, 2]], 3, '#a58a66'); line([[0, -26], [0, 6]], 3, '#a58a66'); line([[0, -26], [18, 2]], 3, '#a58a66'); steam(); return
    case 'pan_melon': ell(0, 6, 46, 36, '#e8bc58'); for (const o of [-24, 0, 24]) { line([[o - 16, -22], [o + 16, 32]], 3, '#a87428'); line([[o + 16, -22], [o - 16, 32]], 3, '#a87428') } return
    case 'pudding': ell(0, 34, 52, 11, '#e9e4d4'); poly([[-26, -26], [26, -26], [38, 30], [-38, 30]], '#f2ce6a'); poly([[-28, -28], [28, -28], [32, -10], [16, -4], [6, -14], [-10, -4], [-31, -12]], '#8a4a22'); return
    case 'dango': line([[-40, 50], [34, -42]], lw + 2, '#c89a62'); ell(-20, 24, 19, 19, '#e9909a'); ell(2, -3, 19, 19, '#f6ecd4'); ell(24, -30, 19, 19, '#8fae62'); return
    case 'coffee_cup': return cup('#e9dcc0', '#4a2a1c', true)
    case 'tea_cup': return cup('#3f6e68', '#8a9a4a')
    case 'peach_drink': return bottle('#e98a8e', '#f7ead0', '#6f4a52', '#f2a06a')
    case 'ramune': return bottle('#8fd0d4', '#f7ead0', '#3f6e88', '#4a8ac0')
    case 'tea_bottle': return bottle('#b98a4a', '#e9dcc0', '#3f6e48', '#8a5a34')
    case 'milk_bottle': return bottle('#f6f4ea', '#8fb8d0', '#c8433a', '#f6f4ea')
    case 'ice': poly([[-34, -30], [-22, -46], [22, -46], [34, -30], [42, 40], [-42, 40]], '#cfe6ea'); for (const [a, b] of [[-18, 6], [14, -8], [8, 22]] as Pt[]) rect(a - 11, b - 11, 22, 22, '#f2fbfb', 3, 3); return
    case 'hat_knit': p.path((c) => { c.moveTo(x - 42 * k, y + 24 * k); c.bezierCurveTo(x - 44 * k, y - 42 * k, x + 44 * k, y - 42 * k, x + 42 * k, y + 24 * k); c.closePath() }, '#c8433a', lw); rect(-46, 14, 92, 22, '#e8d9b4', 8); ell(0, -34, 13, 13, '#e8d9b4'); return
    case 'towel': poly([[-40, -36], [32, -40], [40, 34], [-34, 40]], '#f4ecd8'); line([[-37, 16], [38, 11]], 7, '#3f6e8a'); line([[-36, 27], [39, 22]], 4, '#c8433a'); return
    case 'blanket': rect(-52, -24, 104, 56, '#a83c34', 14); for (const o of [-24, 4, 30]) line([[o, -22], [o, 30]], 6, '#e0c070'); line([[-50, -2], [50, -2]], 5, '#2f4a54'); return
    case 'scarf': poly([[-46, -30], [30, -38], [34, -12], [-10, -6], [-4, 46], [-30, 48], [-30, -4], [-48, -8]], '#c23a30'); line([[-30, 34], [-5, 33]], 5, '#8a2420'); return
    case 'candle': p.glow(x, y - 34 * k, 40 * k, '#ffd27a', 0.22); rect(-13, -10, 26, 54, '#f4e8cc', 3); poly([[0, -52], [14, -26], [6, -14], [-6, -14], [-14, -26]], '#f6a83a'); ell(0, 44, 30, 8, '#8a6a3a'); return
    case 'matches': rect(-40, -18, 80, 44, '#c8433a', 3); rect(-28, -10, 46, 28, '#f4e8cc', 2); ell(-5, 4, 8, 8, '#e0a13a', 2); line([[20, -34], [44, -10]], 4, '#c89a62'); ell(19, -35, 5, 5, '#8a2420'); return
    case 'soap': rect(-38, -16, 76, 42, '#a8cfa8', 16); ell(-20, -30, 11, 11, '#eef8f4'); ell(8, -40, 8, 8, '#eef8f4'); ell(26, -24, 6, 6, '#eef8f4'); return
    case 'fan_paper': line([[0, 8], [0, 54]], 11, '#c89a62'); ell(0, -12, 40, 36, '#f4ecd8'); ell(8, -18, 12, 12, '#c8433a', 0); for (const a of [-22, -8, 8, 22]) line([[0, 22], [a, -42]], 2); return
    case 'mask_paper': poly([[-38, -44], [-12, -20], [12, -20], [38, -44], [36, 8], [0, 44], [-36, 8]], '#f4ecd8'); poly([[-34, -36], [-18, -20], [-32, -14]], '#c8433a', 0); poly([[34, -36], [18, -20], [32, -14]], '#c8433a', 0); line([[-24, -2], [-8, 4]], 5); line([[24, -2], [8, 4]], 5); ell(0, 30, 6, 5, KEY, 0); return
    case 'bell': line([[0, -48], [0, -26]], 6, '#c8433a'); ell(0, 4, 32, 32, '#e0a93a'); line([[-30, 6], [30, 6]]); ell(0, 22, 6, 6, KEY, 0); line([[0, 22], [0, 34]]); return
    case 'notebook': poly([[-34, -44], [34, -38], [28, 46], [-40, 40]], '#3f5e8a'); poly([[-18, -28], [20, -25], [18, -4], [-20, -7]], '#f4ecd8', 2); return
    case 'postcard': rect(-50, -32, 100, 66, '#f4ecd8', 3); poly([[-42, 24], [-18, -10], [-2, 10], [14, -4], [42, 24]], '#5a86a0', 2); ell(24, -14, 8, 8, '#e8704a', 0); return
    case 'magazine': poly([[-36, -46], [38, -40], [32, 46], [-42, 40]], '#e0a13a'); ell(-2, 6, 20, 22, '#c8433a'); line([[-26, -30], [28, -26]], 7, '#f4ecd8'); return
    case 'soup_flask': rect(-24, -40, 48, 86, '#4f7a5a', 12); rect(-18, -60, 36, 22, '#d9d2c0', 6); line([[-22, -8], [22, -8]], 6, '#d9d2c0'); steam(); return
    case 'mikan': ell(0, 6, 40, 34, '#f09a2e'); poly([[0, -26], [18, -42], [28, -30], [6, -22]], '#4f7a3a'); ell(0, -24, 5, 4, '#6a4a20', 0); return
    case 'umbrella_red': case 'umbrella_blue': case 'umbrella_clear': { const c = id === 'umbrella_red' ? '#c8433a' : id === 'umbrella_blue' ? '#3f64a0' : '#cfe0e4'; line([[0, -40], [0, 48], [14, 56], [20, 44]], lw + 1, '#6a4a34'); p.path((g) => { g.moveTo(x - 58 * k, y - 8 * k); g.quadraticCurveTo(x, y - 90 * k, x + 58 * k, y - 8 * k); for (let i = 2; i >= -2; i -= 2) g.quadraticCurveTo(x + (i * 19.3 + 0) * k, y - 24 * k, x + (i * 19.3 - 19.3) * k, y - 8 * k); g.closePath() }, c, lw); return }
    default: dollar('#c8915a'); poly([[-40, -20], [40, -20], [30, -34], [-30, -34]], '#d9a870'); line([[0, -34], [0, 34]], 5, '#c8433a'); ell(-9, -40, 9, 6, '#c8433a', 2); ell(9, -40, 9, 6, '#c8433a', 2)
  }
}
/** Every item drawn above by its own name; anything else is a wrapped parcel. */
export const DRAWN = 'oden_egg oden_daikon oden_konnyaku oden_chikuwa oden_mochi oden_kombu onigiri_plain onigiri_salmon onigiri_plum bento bento_hot nikuman pan_melon pudding dango coffee_cup tea_cup peach_drink ramune tea_bottle milk_bottle ice hat_knit towel blanket scarf candle matches soap fan_paper mask_paper bell notebook postcard magazine soup_flask mikan umbrella_red umbrella_blue umbrella_clear'.split(' ')
