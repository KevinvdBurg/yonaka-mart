// The game's own time, for checks. The main loop of game.ts takes at most 0.1 s a frame, so on a busy Mac the game runs slower than the clock on the
// wall. A check that waits a number of milliseconds then looks too early. These two count what the game counts: the same frames, the same 0.1 s.
/** Let so many seconds of the game go by. Never shorter than the same number on the wall. */
export const pass = (p, seconds) => p.evaluate((seconds) => new Promise((done, fail) => {
  let last = performance.now(), s = 0; const from = last, step = () => { const t = performance.now(); s += Math.min(0.1, (t - last) / 1000); last = t; if (s >= seconds) done(s); else requestAnimationFrame(step) }
  setTimeout(() => fail(Error(`the game stands still: ${s.toFixed(1)} of ${seconds} s after ${Math.round((performance.now() - from) / 1000)} s`)), 60000 + seconds * 10000); requestAnimationFrame(step)
}), seconds)
/** Look every frame until it is so; `most`: seconds of the game after which it is not so (false). `what` runs in the page. */
export const until = (p, what, arg, most) => p.evaluate(([what, arg, most]) => new Promise((done, fail) => {
  const f = (0, eval)('(' + what + ')'); let last = performance.now(), s = 0; const step = () => { try { const t = performance.now(); s += Math.min(0.1, (t - last) / 1000); last = t; if (f(arg)) done(true); else if (s >= most) done(false); else requestAnimationFrame(step) } catch (e) { fail(e) } }
  setTimeout(() => fail(Error(`the game stands still: ${s.toFixed(1)} of ${most} s`)), 60000 + most * 10000); requestAnimationFrame(step)
}), [String(what), arg, most])
