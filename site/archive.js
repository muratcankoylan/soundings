// All room coordinates, cue IDs and checksums belong to the installed client.
// Only the way a record is read changes on a static host.
const packs = 'https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/756173e636b84eb1e636dfed7d574c68974b592f/radio/'
const pages = new Map()
// The cuts that lie on this site, by reel, desk and stretch of tape. The build writes them in: see shelf() in
// installation.py. A cut weighs some fifteen kilobytes and the index of its stretch half a megabyte, so nobody
// waits for that one to hear the first voice in a doorway.
const here = {}
const lies = id => {
  const [, reel, desk, stretch, start] = id.split('-')
  return here[[reel, desk, stretch].join('-')]?.split(' ').includes(start)
}
function index(name, cache) {
  const prior = pages.get(name)
  const refresh = cache === 'reload'
  // Keep the last offsets usable during refresh. Every clip still has
  // to match the digest supplied by the exhibit before it can play.
  if (prior?.rows && !refresh) return prior.rows
  if (prior?.work && (!refresh || prior.refresh)) return prior.work
  if (!prior && pages.size > 4) pages.delete(pages.keys().next().value)
  // A late ordinary response can finish for its original caller but
  // must never overwrite a newer forced reload.
  const page = {refresh, rows:prior?.rows}
  page.work = fetch('./radio/' + name + '.json', {cache}).then(r => {
    if (!r.ok) throw Object.assign(Error('Missing radio index'), {status:r.status})
    return r.json()
  }).then(rows => {
    page.rows = rows
    return rows
  }).catch(error => {
    // Only offsets already available when this request started qualify.
    if (page.rows) return page.rows
    if (pages.get(name) === page) pages.delete(name)
    throw error
  }).finally(() => { page.work = null })
  pages.set(name, page)
  return page.work
}

// A stretch of a tape is many cuts, and most of them lie side by side in the archive. Those
// that are asked for at one moment come in one request: the 47 cuts of the President's
// call in three. Each is handed on as soon as it is here, so the first can already sound
// while the last is on its way.
const MOMENT = 16 // milliseconds
let wanted = []
function ask(part, start, length, options) {
  return new Promise((done, fail) => {
    if (!wanted.length) setTimeout(send, MOMENT)
    wanted.push({part, start, end:start + length, signal:options?.signal, cache:options?.cache, done, fail})
  })
}
function send() {
  const cuts = wanted.sort((a, b) => a.part - b.part || a.start - b.start)
  wanted = []
  while (cuts.length) {
    const run = [cuts.shift()]
    for (let next = cuts[0], last = run[0]; next && next.part === last.part && next.start === last.end &&
      next.signal === last.signal && next.cache === last.cache; next = cuts[0]) run.push(last = cuts.shift())
    void bring(run)
  }
}
async function bring(run) {
  const {part, start, signal, cache} = run[0], end = run.at(-1).end, waiting = run.slice()
  try {
    const result = await fetch(packs + String(part).padStart(4, '0') + '.bin', {
      headers:{Range:'bytes=' + start + '-' + (end - 1)},
      credentials:'omit', referrerPolicy:'no-referrer', signal, cache
    })
    if (!result.ok) throw Object.assign(Error('Recording unavailable'), {status:result.status})
    // A mirror may ignore Range. The caller checks SHA-256 before decoding.
    const whole = result.status !== 206, data = new Uint8Array(end - start), reader = result.body.getReader()
    let at = whole ? 0 : start
    for (;;) {
      const {done, value} = await reader.read()
      if (done) break
      const from = Math.max(0, start - at), to = Math.min(value.length, end - at)
      if (to > from) data.set(value.subarray(from, to), at + from - start)
      at += value.length
      while (waiting.length && at >= waiting[0].end) {
        const cut = waiting.shift()
        cut.done(data.slice(cut.start - start, cut.end - start))
      }
      if (whole && !waiting.length) {
        reader.cancel().catch(() => {})
        break
      }
    }
    if (waiting.length) throw Error('Incomplete recording')
  } catch (error) {
    for (const cut of waiting) cut.fail(error)
  }
}

async function radio(request, id, options) {
  if (request === 'media' && lies(id)) {
    const cut = fetch('./radio/' + id + '.mp3', options)
    // The index follows behind it. The next tape may be one that has to be looked up, and the one in the
    // projector's light has only a few seconds to come.
    cut.then(() => index(id.split('-')[3])).catch(() => {})
    return cut
  }
  const cache = options?.cache
  const [sources, rows] = await Promise.all([
    request === 'rights' ? index('sources', cache) : null,
    index(id.split('-')[3], cache)
  ])
  options?.signal?.throwIfAborted()
  const row = rows[id]
  if (!row) throw Error('Unknown radio interval')
  const [source, uncertainty, part, start, length, clipSha256, mounted] = row
  if (request === 'rights') {
    // Response.json() came with Safari 17. An iPhone 8 or X stays on 16.
    return new Response(JSON.stringify({...sources[source], record:id, uncertainty, playable:part >= 0, clipSha256}),
      {headers:{'Content-Type':'application/json'}})
  }
  if (part < 0) throw Error('No audio at this position')
  if (mounted) return fetch('./radio/' + id + '.mp3', options)
  return new Response(await ask(part, start, length, options), {headers:{'Content-Type':'audio/mpeg'}})
}

// The baked light changes little from one row to the next. The build ships the
// differences, packed to an eighth of the size. The reader checks the digest of
// the restored file, and its second attempt goes straight to the original.
async function light(path, options) {
  const packed = globalThis.DecompressionStream && options?.cache !== 'reload' && await fetch(path + '.pack', options)
  if (!packed?.ok) return fetch(path, options)
  const above = new Uint8Array(4096)
  let at = 0
  return new Response(packed.body.pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TransformStream({
    transform(part, out) {
      for (let i = 0; i < part.length; i++) {
        above[at] += part[i]
        part[i] = above[at]
        at = (at + 1) % 4096
      }
      out.enqueue(part)
    }
  })))
}

export function archiveFetch(input, options) {
  const path = input instanceof URL ? input.pathname : input
  const entry = /^\/loops\/(rights|media)\/(radio-[12]-\d\d-\d+-\d+)$/.exec(path)
  if (entry) return radio(entry[1], entry[2], options)
  if (path === '/journey' || path === '/surface' || path.startsWith('/spindle/'))
    return fetch('.' + path + '.json', options)
  if (path.startsWith('/voice/')) return fetch('.' + path + '.mp3', options)
  if (/^\.\/light-[A-Z]+\.bin$/.test(path)) return light(path, options)
  if (path.startsWith('/walk/lab/')) return fetch(path.slice(6), options)
  if (/^\/(media|screen|surface)\//.test(path)) return fetch('.' + path, options)
  return fetch(input, options)
}
