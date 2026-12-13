// Only serve the files the procedural demo needs. Never expose the repository root.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const assets = [
  'demo/index.html', 'demo/room.js', 'demo/plates.js', 'demo/score.js',
  'walk/body.js', 'walk/proximity.js', 'walk/programme.js',
  'node_modules/three/build/three.module.js', 'node_modules/three/build/three.core.js'
]

export function preview() {
  const files = new Map(assets.map(name => ['/' + name, readFileSync(new URL(name, import.meta.url))]))
  return createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (req.headers.host !== '127.0.0.1:' + req.socket.localPort) return res.writeHead(403).end()
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, {Allow: 'GET, HEAD'}).end()
    const path = req.url.split('?')[0]
    if (path === '/' || path === '/demo') return res.writeHead(302, {Location: '/demo/'}).end()
    const key = path === '/demo/' ? '/demo/index.html' : path
    const body = files.get(key)
    if (!body) return res.writeHead(404).end()
    const type = key.endsWith('.html') ? 'text/html' : 'text/javascript'
    res.writeHead(200, {'Content-Type': type + '; charset=utf-8', 'Content-Length': body.length})
    res.end(req.method === 'HEAD' ? undefined : body)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 8077)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid port')
  preview().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/demo/'))
}
