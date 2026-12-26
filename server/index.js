import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync, createReadStream, statSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { api } from './api.js'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 3000)
const dataDir = process.env.DATA_DIR || './data'
mkdirSync(dataDir, { recursive: true })
const sql = new DatabaseSync(resolve(dataDir, 'festflow.sqlite'))
sql.exec(
  'PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS states (id TEXT PRIMARY KEY, data TEXT, version INTEGER, updated INTEGER)'
)
const store = {
  load(key) {
    const row = sql.prepare('SELECT data,version FROM states WHERE id=?').get(key)
    return row ? { data: JSON.parse(row.data), etag: row.version } : null
  },
  save(key, db, etag) {
    const args = [JSON.stringify(db), Date.now(), key]
    if (!etag) sql.prepare("DELETE FROM states WHERE id!='main' AND updated<?").run(Date.now() - 8 * 86400000)
    return !!(
      etag
        ? sql
            .prepare('UPDATE states SET data=?,updated=?,version=version+1 WHERE id=? AND version=?')
            .run(...args, etag)
        : sql.prepare('INSERT OR IGNORE INTO states (data,updated,id,version) VALUES (?,?,?,1)').run(...args)
    ).changes
  },
}
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
}
const vite = dev ? await (await import('vite')).createServer({ server: { middlewareMode: true } }) : null
createServer(async (req, res) => {
  try {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'same-origin')
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/api/app') {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        if ((size += chunk.length) > 120000) {
          res.writeHead(413)
          res.end()
          return
        }
        chunks.push(chunk)
      }
      const response = await api(
        new Request(url, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        }),
        store,
        req.socket.remoteAddress
      )
      const headers = Object.fromEntries(response.headers)
      headers['set-cookie'] = response.headers.getSetCookie()
      res.writeHead(response.status, headers)
      res.end(await response.text())
      return
    }
    if (dev) return vite.middlewares(req, res)
    const path = resolve('dist', '.' + url.pathname)
    if (path.startsWith(resolve('dist') + '/') && statSync(path, { throwIfNoEntry: false })?.isFile()) {
      res.setHeader('Content-Type', mime[extname(path)] || 'application/octet-stream')
      if (path.includes('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      createReadStream(path).pipe(res)
    } else {
      res.setHeader('Content-Type', mime['.html'])
      res.end(readFileSync('dist/index.html'))
    }
  } catch (error) {
    console.error(error)
    res.writeHead(500)
    res.end('Could not complete request.')
  }
}).listen(port, '0.0.0.0', () => console.log('FestFlow listening on ' + port))
