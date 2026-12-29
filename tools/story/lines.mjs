// The rules for lines that a machine can count. node tools/story/lines.mjs
// Fails on: a text over 150 characters in any reading, a line about how it was made that lacks one of its three ways or is over 70,
// something poured, ladled or shaped that a guest takes without saying how it was, a margin note that is not kept, a wish that says nothing without the line before it, and forbidden words.
import { readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { items } from '../../src/game/story/items.ts'
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const bad = [], PART = /\[([^\]?]+)\?([^\]:]*)(?::([^\]]*))?\]/g
const made = (x) => Object.keys(items).some((i) => ['oden', 'rice', 'coffee', 'micro'].includes(items[i].from) && (x.endsWith('*') ? x !== '*' && i.startsWith(x.slice(0, -1)) : x === i))
const longest = (t) => { const seen = new Map(), fixed = t.replace(PART, (_, c, y, n) => { const k = c.split('=')[0]; seen.set(k, Math.max(seen.get(k) ?? 0, y.length, n?.length ?? 0)); return '' }).length; return fixed + [...seen.values()].reduce((a, b) => a + b, 0) }
const readings = (t) => { const m = /\[([^\]?]+)\?([^\]:]*)(?::([^\]]*))?\]/.exec(t); return m ? [m[2], m[3] ?? ''].flatMap((x) => readings(t.replace(m[0], x))) : [t] }
let texts = 0, ways = 0, dear = 0
for (const [id, beats] of Object.entries(book.blocks)) for (const b of beats) {
  for (const t of [b.text, b.alone, ...(b.opts ?? []).map((o) => o.text)]) if (t) { texts++; if (longest(t) > 150) bad.push(`${id}: ${longest(t)} characters: ${t}`); if (/will remember/i.test(t)) bad.push(`${id}: ${t}`); if (/\bdear\b/i.test(t) && b.who === 'granny') dear++ }
  if (b.text?.includes('[quality=')) { ways++; const got = [...b.text.matchAll(PART)].filter((m) => m[1].startsWith('quality')); if (got.map((m) => m[1]).join() !== 'quality=2,quality=1,quality=0') bad.push(`${id}: not three ways: ${b.text}`); for (const m of got) if (m[2].length > 70) bad.push(`${id}: ${m[2].length} characters: ${m[2]}`); if (new Set(got.map((m) => m[2])).size < 3) bad.push(`${id}: two ways read the same: ${b.text}`) }
  if (b.t === 'want') for (const r of readings(b.alone ?? b.text).filter(Boolean)) if (r.length < 14 || /^(And|Which|So|Now|Next)\b/.test(r)) bad.push(`${id}: cannot be read alone in the scroll, give it a line "scroll ...": ${r}`)
  if (b.t === 'want') for (const t of b.takes) if (!t.stay && !t.shopOnly && t.items.some(made) && !(book.blocks[t.body] ?? []).some((x) => x.text?.includes('[quality='))) bad.push(`${id}: ${b.who} takes ${t.items} and does not say how it was`)
}
console.log(`${texts} texts, ${ways} say how it was made, "dear" in ${dear} lines of the old woman`); for (const x of bad) console.log('  ' + x)
console.log(bad.length ? 'FAIL' : 'PASS'); process.exit(bad.length ? 1 : 0)
