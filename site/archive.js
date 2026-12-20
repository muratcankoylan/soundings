// All room coordinates, cue IDs and checksums belong to the installed client.
// Only the way a record is read changes on a static host.
const packs = 'https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/756173e636b84eb1e636dfed7d574c68974b592f/radio/'
const pages = new Map()
function index(name, cache) {
  const prior = pages.get(name)
  // A checksum failure can mean stale offsets. Concurrent clips share
  // the new index without inheriting one another's abort signals.
  if (prior && (cache !== 'reload' || prior.refreshing)) return prior.work
  if (!prior && pages.size > 4) pages.delete(pages.keys().next().value)
  const page = {refreshing:cache === 'reload'}
  page.work = fetch('./radio/' + name + '.json', {cache}).then(r => {
    if (!r.ok) throw Object.assign(Error('Missing radio index'), {status:r.status})
    return r.json()
  }).catch(error => {
    if (pages.get(name) === page) pages.delete(name)
    throw error
  }).finally(() => { page.refreshing = false })
  pages.set(name, page)
  return page.work
}

async function radio(request, id, options) {
  const cache = options?.cache
  const [sources, rows] = await Promise.all([index('sources', cache), index(id.split('-')[3], cache)])
  options?.signal?.throwIfAborted()
  const row = rows[id]
  if (!row) throw Error('Unknown radio interval')
  const [source, uncertainty, part, start, length, clipSha256, mounted] = row
  if (request === 'rights') {
    return Response.json({...sources[source], record:id, uncertainty, playable:part >= 0, clipSha256})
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

export function archiveFetch(input, options) {
  const path = input instanceof URL ? input.pathname : input
  const entry = /^\/loops\/(rights|media)\/(radio-[12]-\d\d-\d+-\d+)$/.exec(path)
  if (entry) return radio(entry[1], entry[2], options)
  if (path === '/journey' || path === '/surface' || path.startsWith('/spindle/'))
    return fetch('.' + path + '.json', options)
  if (path.startsWith('/voice/')) return fetch('.' + path + '.mp3', options)
  if (path.startsWith('/walk/lab/')) return fetch(path.slice(6), options)
  if (/^\/(media|screen|surface)\//.test(path)) return fetch('.' + path, options)
  return fetch(input, options)
}
