// The note key's other half (src/game/notes.ts): a page cannot write files, the development server can.
// Development only. Notes land in captures/notes/<date-time>/, or in YONAKA_NOTES_DIR (the test uses that).
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const MOST = 12 * 1024 * 1024, ID = /^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d(-\d+)?$/, HERE = ['localhost', '127.0.0.1', '[::1]']

/** Only this computer, only our own page. The Host header stops another site that points its name at 127.0.0.1. */
function local(req) {
  const from = req.socket.remoteAddress, host = req.headers.host ?? '', origin = req.headers.origin
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(from) || !HERE.includes(host.replace(/:\d+$/, ''))) return false
  return !origin || origin.replace(/^https?:\/\//, '') === host
}
const body = (req) => new Promise((done, fail) => {
  const parts = []; let size = 0
  req.on('data', (c) => { if ((size += c.length) <= MOST) parts.push(c) }) // read to the end, so the answer arrives
  req.on('end', () => { if (size > MOST) return fail(Object.assign(new Error('the note is too large'), { status: 413 })); try { done(JSON.parse(Buffer.concat(parts).toString())) } catch { fail(Object.assign(new Error('not a note'), { status: 400 })) } })
  req.on('error', fail)
})
const jpeg = (url) => {
  const m = typeof url === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(url)
  if (!m) throw Object.assign(new Error('no picture'), { status: 400 })
  return Buffer.from(m[1], 'base64')
}
const two = (n) => String(n).padStart(2, '0')
const stamp = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`

export default function notes() {
  return {
    name: 'yonaka-notes',
    apply: 'serve',
    // A kept note must not reload the game. Here and not in vite.config.ts: a `server` key in the file would
    // override the `watch: null` of the test tools (mergeConfig skips null), and they would start watching.
    config: (c) => (c.server?.watch === null ? undefined : { server: { watch: { ignored: ['**/captures/**'] } } }),
    configureServer(server) {
      const root = server.config.root, dir = resolve(root, process.env.YONAKA_NOTES_DIR ?? 'captures/notes')
      const commit = () => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return null } }
      function keep({ note, picture, drawn }) {
        const pictures = [['picture.jpg', jpeg(picture)], ...(drawn ? [['drawn.jpg', jpeg(drawn)]] : [])], now = new Date()
        if (typeof note !== 'object' || !note) throw Object.assign(new Error('not a note'), { status: 400 })
        mkdirSync(dir, { recursive: true })
        let id = stamp(now)
        for (let n = 2; ; n++) { try { mkdirSync(join(dir, id)); break } catch (e) { if (e.code !== 'EEXIST') throw e; id = `${stamp(now)}-${n}` } }
        for (const [name, data] of pictures) writeFileSync(join(dir, id, name), data)
        writeFileSync(join(dir, id, 'note.json'), JSON.stringify({ ...note, time: now.toISOString(), commit: commit() }, null, 2) + '\n') // last: a folder with it is whole
        return { id }
      }
      function list() {
        let ids = []; try { ids = readdirSync(dir).filter((id) => ID.test(id)).sort().reverse() } catch { /* none yet */ }
        return ids.flatMap((id) => {
          try { const n = JSON.parse(readFileSync(join(dir, id, 'note.json'), 'utf8')); return [{ id, text: String(n.text ?? ''), night: n.night, drawn: readdirSync(join(dir, id)).includes('drawn.jpg') }] } catch { return [] }
        })
      }
      /** Nothing is deleted: the folder moves aside. */
      function remove({ id }) {
        if (!ID.test(id)) throw Object.assign(new Error('no such note'), { status: 400 })
        const away = join(dir, 'removed'); mkdirSync(away, { recursive: true })
        let to = id; for (let n = 2; readdirSync(away).includes(to); n++) to = `${id}-${n}`
        renameSync(join(dir, id), join(away, to)); return { id }
      }
      server.middlewares.use('/__note', async (req, res) => {
        const send = (status, data, type = 'application/json') => { res.statusCode = status; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'no-store'); res.end(type === 'application/json' ? JSON.stringify(data) : data) }
        try {
          if (!local(req)) return send(403, { error: 'only from this computer' })
          const path = (req.url ?? '/').split('?')[0]
          if (req.method === 'GET') {
            if (path === '/') return send(200, list())
            const [, id, file] = /^\/([^/]+)\/(picture\.jpg|drawn\.jpg)$/.exec(path) ?? []
            if (!id || !ID.test(id)) return send(404, { error: 'not found' })
            try { return send(200, readFileSync(join(dir, id, file)), 'image/jpeg') } catch { return send(404, { error: 'not found' }) }
          }
          // a page of another site cannot send this type without asking first
          if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) return send(400, { error: 'not a note' })
          if (path === '/') return send(200, keep(await body(req)))
          if (path === '/remove') return send(200, remove(await body(req)))
          send(404, { error: 'not found' })
        } catch (e) { send(e.status ?? 500, { error: e.message }) }
      })
    },
  }
}
