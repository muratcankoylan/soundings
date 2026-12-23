// All room coordinates, cue IDs and checksums belong to the installed client.
// Only the way a record is read changes on a static host.
const packs = 'https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/756173e636b84eb1e636dfed7d574c68974b592f/radio/'
const pages = new Map()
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

async function radio(request, id, options) {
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
  const filename = String(part).padStart(4, '0') + '.bin'
  const result = await fetch(packs + filename, {
    headers:{Range:'bytes=' + start + '-' + (start + length - 1)},
    credentials:'omit', referrerPolicy:'no-referrer', signal:options?.signal, cache
  })
  if (!result.ok) throw Error('Recording unavailable')
  // A mirror may ignore Range. The caller checks SHA-256 before decoding.
  const data = await result.arrayBuffer()
  const clip = result.status === 206 ? data : data.slice(start, start + length)
  if (clip.byteLength !== length) throw Error('Incomplete recording')
  return new Response(clip, {headers:{'Content-Type':'audio/mpeg'}})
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
