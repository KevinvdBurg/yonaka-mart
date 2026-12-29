// The one song the jukebox knows, played on the instruments of the score (audio/instruments.ts) and through a small old loudspeaker.
import type { Engine } from '../audio/engine'
import { fade, glide, Group } from '../audio/core'
import { instruments, type Inst } from '../audio/instruments'
import { note } from '../audio/music'

export const BPM = 96, BEATS = 36
const spb = 60 / BPM
type Note = [beat: number, inst: Inst, midi: number, beats: number, loud: number, pan: number]
/** G, E minor, G, D, G, E minor, A, G and a last G that rings: only the five notes of the score's own scale. */
const BARS: [root: number, chord: number[]][] = [[2, [2, 4, 5]], [1, [1, 2, 4]], [2, [2, 4, 5]], [0, [0, 3, 5]], [2, [2, 4, 5]], [1, [1, 2, 4]], [3, [3, 5, 6]], [2, [2, 4, 5]]]
const TUNE: [beat: number, degree: number, beats: number][] = [
  [0, 4, 1], [1, 5, 0.66], [1.66, 4, 0.34], [2, 3, 1], [3, 2, 1], [4, 1, 1.6], [5.66, 2, 0.34], [6, 3, 2],
  [8, 4, 1], [9, 5, 0.66], [9.66, 6, 0.34], [10, 5, 1], [11, 4, 1], [12, 3, 3], [15.66, 3, 0.34],
  [16, 4, 1], [17, 5, 0.66], [17.66, 4, 0.34], [18, 3, 1], [19, 2, 1], [20, 1, 1.6], [21.66, 0, 0.34], [22, 1, 2],
  [24, 2, 1], [25, 3, 0.66], [25.66, 4, 0.34], [26, 3, 1], [27, 1, 1], [28, 2, 3], [31.66, 4, 0.34], [32, 5, 1], [33, 4, 0.66], [33.66, 5, 0.34], [34, 7, 2],
]
const notes: Note[] = [
  ...TUNE.flatMap(([b, d, l]): Note[] => [[b, 'mallet', note('yo', d), l * 1.2, 0.62, 0.12], ...(b >= 16 ? [[b + 0.02, 'shaku', note('yo', d), l * 0.95, 0.34, -0.2] as Note] : [])]),
  ...BARS.flatMap(([root, chord], i): Note[] => [[i * 4, 'piano', note('yo', root, -2), 1.8, 0.62, -0.1], [i * 4 + 2, 'piano', note('yo', root + 3, -2), 1.6, 0.46, -0.1],
    ...[1, 3].flatMap((b) => [...chord.map((d): Note => [i * 4 + b, 'piano', note('yo', d, -1), 0.5, 0.26, 0.05]), [i * 4 + b, 'brush', 98, 0.5, 0.16, 0.2] as Note]), [i * 4 + 3.66, 'brush', 98, 0.3, 0.07, 0.2]]),
  ...[2, 4, 5].map((d): Note => [34, 'piano', note('yo', d, -1), 5, 0.34, 0]), [34, 'piano', note('yo', 2, -2), 5, 0.55, -0.1],
]
notes.sort((a, b) => a[0] - b[0])

export type Song = ReturnType<typeof startSong>
export function startSong(e: Engine) {
  const kit = e.kit, high = kit.filter('highpass', 170), low = kit.filter('lowpass', 5200), body = kit.filter('peaking', 1100, 0.8, 3), out = kit.gain(0), side = kit.pan(0), group = new Group(kit, [high, low, body, out, side])
  high.connect(low); low.connect(body); body.connect(out); out.connect(side); side.connect(e.mix.music)
  const start = e.now + 0.35; let i = 0, over = false
  glide(e.mix.score.gain, e.now, 0.06, 0.35) // the score makes room, as it does for the parade
  return {
    /** Beats since the first note. Below zero while the arm goes down. */
    get beat() { return (e.now - start) / spb },
    /** Every frame: how loud it is where the ear is, and from which side. */
    update(loud: number, pan: number) {
      if (over) return
      const now = e.now; glide(out.gain, now, 1.15 * loud, 0.12); glide(side.pan, now, pan, 0.12)
      for (; i < notes.length && start + notes[i]![0] * spb < now + 1.6; i++) { const [b, inst, m, d, v, p] = notes[i]!, t = start + b * spb; if (t > now - 0.05) instruments[inst](kit, high, group, Math.max(t, now), m, d * spb, v, p) }
    },
    /** `held`: something else has the score silent just now, and gives it back itself. */
    stop(seconds: number, held = false) {
      if (over) return; over = true
      const now = e.now; fade(out.gain, now, 0, seconds); if (!held) glide(e.mix.score.gain, now + seconds * 0.5, 1, 1.4)
      setTimeout(() => { group.close(); out.disconnect() }, seconds * 1000 + 300)
    },
  }
}
