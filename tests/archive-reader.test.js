import assert from 'node:assert/strict'
import test from 'node:test'
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'

// A new module per case gives each visitor a fresh cache. Every request,
// including an unexpected one, stays inside this mock.
const local = 'radio-1-02-180-1'
const remote = 'radio-1-02-180-2'
const silence = 'radio-1-02-180-3'
const rows = {
  [local]: [0, 2.5, 12, 0, 2, 'local-sha', true],
  [remote]: [0, 2.5, 12, 2, 3, 'remote-sha', false],
  [silence]: [0, 2.5, -1, 0, 0, null, false]
}

async function visit(t, serve = () => undefined) {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push(url)
    const response = serve(url, options)
    if (response) return response
    if (url === './radio/sources.json') return Response.json([{channel:'CAPCOM'}])
    if (url === './radio/180.json') return Response.json(rows)
    assert.fail('Unexpected request ' + url)
  })
  const {archiveFetch} = await import('../site/archive.js?' + encodeURIComponent(t.name))
  return {archiveFetch, requests}
}

test('gallery assets resolve relative to the deployed museum', async t => {
  const {archiveFetch, requests} = await visit(t, () => new Response())
  for (const [path, expected] of [
    ['/journey', './journey.json'], ['/surface', './surface.json'],
    ['/spindle/180', './spindle/180.json'], ['/voice/flight', './voice/flight.mp3'],
    ['/walk/lab/scans.json', 'lab/scans.json'], ['/surface/a.jpg', './surface/a.jpg'],
    ['/media/b.jpg', './media/b.jpg'], ['/screen/c.mp4', './screen/c.mp4'],
    ['./comparison.json', './comparison.json']
  ]) {
    await archiveFetch(path)
    assert.equal(requests.at(-1), expected)
  }
})

test('concurrent rights lookups share indexes and never fetch audio', async t => {
  const {archiveFetch, requests} = await visit(t)
  const [clip, gap] = await Promise.all([remote, silence].map(async id =>
    (await archiveFetch('/loops/rights/' + id)).json()))
  assert.deepEqual(clip, {channel:'CAPCOM', record:remote, uncertainty:2.5, playable:true, clipSha256:'remote-sha'})
  assert.equal(gap.playable, false)
  await assert.rejects(archiveFetch('/loops/media/' + silence), /No audio/)
  await assert.rejects(archiveFetch('/loops/media/radio-1-02-180-4'), /Unknown radio interval/)
  assert.deepEqual(requests.sort(), ['./radio/180.json', './radio/sources.json'])
})

test('the rights of a recording are read in a browser without Response.json', async t => {
  const answer = value => new Response(JSON.stringify(value))
  const {archiveFetch} = await visit(t, url => answer(url === './radio/sources.json' ? [{channel:'CAPCOM'}] : rows))
  const json = Response.json
  t.after(() => { Response.json = json })
  delete Response.json
  assert.equal((await (await archiveFetch('/loops/rights/' + remote)).json()).clipSha256, 'remote-sha')
})

test('a failed index can be retried without reloading the other index', async t => {
  let first = true
  const {archiveFetch, requests} = await visit(t, url => {
    if (first && url === './radio/180.json') {
      first = false
      return new Response(null, {status:503})
    }
  })
  const path = '/loops/rights/' + remote
  await assert.rejects(archiveFetch(path), /Missing radio index/)
  assert.equal((await (await archiveFetch(path)).json()).record, remote)
  assert.deepEqual(requests.sort(), ['./radio/180.json', './radio/180.json', './radio/sources.json'])
})

test('mounted audio is fetched directly with the original abort signal', async t => {
  const {signal} = new AbortController()
  const {archiveFetch} = await visit(t, (url, options) => {
    if (url === './radio/' + local + '.mp3') {
      assert.equal(options.signal, signal)
      return new Response('ab')
    }
  })
  assert.equal(await (await archiveFetch('/loops/media/' + local, {signal})).text(), 'ab')
})

// As the build leaves it, with the names of the cuts that lie on the site.
test('a cut on this site does not wait for its index, which follows for whoever looks up the next one', async t => {
  const source = readFileSync(new URL('../site/archive.js', import.meta.url), 'utf8'), asked = [], {signal} = new AbortController()
  assert.equal(source.split('const here = {}').length, 2)
  const reader = async name => (await import('data:text/javascript,' + encodeURIComponent('// ' + name + '\n' +
    source.replace('const here = {}', "const here = {'1-02-180':'1 22','2-02-180':'2'}")))).archiveFetch
  let come, refused = false
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    asked.push(url)
    if (options?.signal?.aborted) throw options.signal.reason
    if (url === './radio/180.json') {
      if (refused) return new Response(null, {status:429})
      await new Promise(done => { come = done })
      return Response.json(rows)
    }
    if (url === './radio/sources.json') return Response.json([{channel:'CAPCOM'}])
    if (url.endsWith('.mp3')) { assert.equal(options.signal, signal);assert.equal(options.cache, 'reload') }
    return new Response(url.endsWith('.mp3') ? 'ab' : 'cde', {status:url.endsWith('.mp3') ? 200 : 206})
  })
  const archiveFetch = await reader('one'), index = './radio/180.json', cut = './radio/' + local + '.mp3'
  // It is heard while the index is still on its way.
  assert.equal(await (await archiveFetch('/loops/media/' + local, {signal, cache:'reload'})).text(), 'ab')
  assert.deepEqual(asked, [cut, index])
  // The second cut is not on the site, though another reel and a longer number have it in their names.
  const next = archiveFetch('/loops/media/' + remote)
  come()
  assert.equal(await (await next).text(), 'cde')
  assert.equal(asked.length, 3);assert.match(asked[2], /\/0012\.bin$/)
  // Who recorded it and how sure its clock is stands in the index only.
  assert.equal((await (await archiveFetch('/loops/rights/' + local)).json()).clipSha256, 'local-sha')
  assert.equal(asked.filter(url => url === index).length, 1)
  // An index that does not come takes nothing from the cut, and a cut that nobody wants any more brings none.
  refused = true;asked.length = 0
  assert.equal(await (await (await reader('two'))('/loops/media/' + local, {signal, cache:'reload'})).text(), 'ab')
  await new Promise(setImmediate);assert.deepEqual(asked, [cut, index]);asked.length = 0
  await assert.rejects((await reader('three'))('/loops/media/' + local, {signal:AbortSignal.abort()}), {name:'AbortError'})
  await new Promise(setImmediate);assert.deepEqual(asked, [cut])
})

test('a cancelled lookup never starts an audio download', async t => {
  const {archiveFetch} = await visit(t)
  await assert.rejects(archiveFetch('/loops/media/' + remote, {signal:AbortSignal.abort()}), {name:'AbortError'})
})

for (const [status, body] of [[206, 'cde'], [200, 'abcdef']]) {
  test('the requested bytes are identical for HTTP ' + status, async t => {
    const {signal} = new AbortController()
    const {archiveFetch} = await visit(t, (url, options) => {
      if (url.startsWith('./')) return
      assert.equal(new URL(url).protocol, 'https:')
      assert.match(new URL(url).pathname, /\/radio\/0012\.bin$/)
      assert.equal(options.headers.Range, 'bytes=2-4')
      assert.equal(options.credentials, 'omit')
      assert.equal(options.referrerPolicy, 'no-referrer')
      assert.equal(options.signal, signal)
      return new Response(body, {status})
    })
    const clip = await archiveFetch('/loops/media/' + remote, {signal})
    assert.equal(clip.headers.get('Content-Type'), 'audio/mpeg')
    assert.equal(await clip.text(), 'cde')
  })
}

// Six cuts of a tape. Four lie side by side, then there is a gap, and one is in another file.
const side = Object.fromEntries([[0,3],[3,2],[5,4],[9,1],[20,2]].map(([start,length],i) => ['radio-1-02-240-' + i, [0, 2.5, 12, start, length, 'sha', false]]))
side['radio-1-02-240-5'] = [0, 2.5, 13, 10, 2, 'sha', false]
test('cuts that lie side by side and are asked for together come in one request, each as soon as it is here', async t => {
  const asked = [], {signal} = new AbortController()
  let tape = null
  const {archiveFetch} = await visit(t, (url, options) => {
    if (url === './radio/240.json') return Response.json(side)
    if (url.startsWith('./')) return
    asked.push([/(\d+)\.bin$/.exec(url)[1], options.headers.Range]);assert.equal(options.signal, signal)
    if (asked.length > 1) return new Response('xy', {status:206})
    return new Response(new ReadableStream({start(to) { tape = to }}), {status:206})
  })
  const heard = [], cuts = [3,0,1,5,2,4].map(i => archiveFetch('/loops/media/radio-1-02-240-' + i, {signal}).then(async r => heard.push(i + await r.text()), () => heard.push(i + ' lost')))
  const rest = () => new Promise(done => setTimeout(done, 30))
  await rest();await rest()
  assert.deepEqual(asked, [['0012','bytes=0-9'],['0012','bytes=20-21'],['0013','bytes=10-11']])
  const put = text => tape.enqueue(new TextEncoder().encode(text))
  assert.deepEqual(heard.sort(), ['4xy','5xy']);heard.length = 0
  put('ab');await rest();assert.deepEqual(heard, []);put('cde');await rest();assert.deepEqual(heard.sort(), ['0abc','1de'])
  // A line that breaks takes only what has not come. The reader asks for that once more.
  put('fghi');await rest();tape.error(Error('broken'));await Promise.all(cuts);assert.deepEqual(heard.slice(2).sort(), ['2fghi','3 lost'])
})
test('neighbours for two visitors who may leave at different times stay apart', async t => {
  const asked = [], one = new AbortController(), two = new AbortController()
  const {archiveFetch} = await visit(t, (url, options) => {
    if (url === './radio/240.json') return Response.json(side)
    if (!url.startsWith('./')) { asked.push(options.headers.Range);return new Response('abc'.slice(0, asked.length === 1 ? 3 : 2), {status:206}) }
  })
  await Promise.all([archiveFetch('/loops/media/radio-1-02-240-0', {signal:one.signal}), archiveFetch('/loops/media/radio-1-02-240-1', {signal:two.signal})])
  assert.deepEqual(asked, ['bytes=0-2','bytes=3-4'])
})

test('truncated ranges, short packs and failed responses cannot reach playback', async t => {
  const replies = [206, 200, 404]
  const {archiveFetch} = await visit(t, url => {
    if (!url.startsWith('./')) return new Response('ab', {status:replies.shift()})
  })
  for (const error of [/Incomplete recording/, /Incomplete recording/, /Recording unavailable/]) {
    await assert.rejects(archiveFetch('/loops/media/' + remote), error)
  }
})
test('a reader learns why a recording did not come, and does not ask twice where asking is no use', async t => {
  const {archiveFetch} = await visit(t, url => url.startsWith('./') ? undefined : new Response(null, {status:429}))
  await assert.rejects(archiveFetch('/loops/media/' + remote), {message:'Recording unavailable', status:429})
})

test('retry refreshes stale radio offsets and the byte range together', async t => {
  const ranges = []
  const {archiveFetch, requests} = await visit(t, (url, options) => {
    if (url === './radio/180.json' && options?.cache !== 'reload')
      return Response.json({[remote]: [0, 2.5, 12, 0, 3, 'old', false]})
    if (url.startsWith('https:')) {
      ranges.push([options.headers.Range,options.cache])
      return new Response('abcdef')
    }
  })
  const path = '/loops/media/' + remote
  assert.equal(await (await archiveFetch(path)).text(), 'abc')
  const fresh = await Promise.all([1,2].map(() => archiveFetch(path,{cache:'reload'})))
  for (const clip of fresh) assert.equal(await clip.text(), 'cde')
  assert.equal((await (await archiveFetch('/loops/rights/' + remote)).json()).clipSha256,'remote-sha')
  assert.equal(requests.filter(p=>p==='./radio/180.json').length,2)
  assert.equal(requests.filter(p=>p==='./radio/sources.json').length,1)
  assert.deepEqual(ranges,[['bytes=0-2',undefined],['bytes=2-4','reload'],['bytes=2-4','reload']])
})

test('playback keeps usable offsets during a failed refresh and needs no credit lookup', async t => {
  let finish
  const pending = new Promise(resolve => { finish = resolve })
  const {archiveFetch, requests} = await visit(t, (url, options) => {
    if (url === './radio/sources.json') return new Response(null,{status:503})
    if (url === './radio/180.json' && options.cache === 'reload') return pending
    if (url.startsWith('https:')) return new Response('abcdef')
  })
  const path = '/loops/media/' + remote
  assert.equal(await (await archiveFetch(path)).text(), 'cde')
  const retry = archiveFetch(path,{cache:'reload'})
  const ordinary = archiveFetch(path)
  finish(new Response(null,{status:503}))
  for (const response of await Promise.all([retry,ordinary,archiveFetch(path)]))
    assert.equal(await response.text(),'cde')
  assert.equal(requests.filter(p=>p==='./radio/180.json').length,2)
  assert.ok(!requests.includes('./radio/sources.json'))
})

test('a forced reload bypasses an older pending index and keeps the fresh result', async t => {
  let finish
  const pending = new Promise(resolve => { finish = resolve })
  const {archiveFetch, requests} = await visit(t, (url, options) => {
    if (url === './radio/180.json' && options.cache !== 'reload') return pending
  })
  const path = '/loops/rights/' + remote
  const ordinary = archiveFetch(path)
  const retry = archiveFetch(path,{cache:'reload'})
  finish(Response.json({[remote]: [0, 2.5, 12, 0, 3, 'old', false]}))
  assert.equal((await (await ordinary).json()).clipSha256,'old')
  assert.equal((await (await retry).json()).clipSha256,'remote-sha')
  assert.equal((await (await archiveFetch(path)).json()).clipSha256,'remote-sha')
  assert.equal(requests.filter(p=>p==='./radio/180.json').length,2)
})

test('failed refresh cannot promote rows still pending when it began', async t => {
  let stop, finish
  const old = new Promise(resolve => { finish = resolve })
  const fresh = new Promise(resolve => { stop = resolve })
  let first = true
  const {archiveFetch} = await visit(t, (url, options) => {
    if (url !== './radio/180.json') return
    if (options.cache === 'reload') return fresh
    if (first) {
      first = false
      return old
    }
  })
  const path = '/loops/rights/' + remote
  const ordinary = archiveFetch(path)
  const retry = archiveFetch(path,{cache:'reload'})
  finish(Response.json({[remote]: [0, 2.5, 12, 0, 3, 'old', false]}))
  assert.equal((await (await ordinary).json()).clipSha256,'old')
  stop(new Response(null,{status:503}))
  await assert.rejects(retry,/Missing radio index/)
  assert.equal((await (await archiveFetch(path)).json()).clipSha256,'remote-sha')
})

test('the packed light unpacks to the original file, and a broken pack falls back to it', async t => {
  const row = 4096, original = Uint8Array.from({length:row*5}, (_, i) => (i*7+(i/row|0)*31)%256)
  const packed = gzipSync(original.map((v, i) => i < row ? v : v-original[i-row]))
  let host = 'packed'
  const {archiveFetch, requests} = await visit(t, url => {
    if (url === './light-DIRECT.bin') return new Response(original)
    if (url === './light-DIRECT.bin.pack')
      return host === 'packed' ? new Response(packed) : host === 'broken' ? new Response('not a pack') : new Response(null, {status:404})
  })
  const read = options => archiveFetch('./light-DIRECT.bin', options).then(r => r.arrayBuffer()).then(b => new Uint8Array(b))
  assert.deepEqual(await read(), original)
  assert.deepEqual(requests, ['./light-DIRECT.bin.pack'])
  host = 'older site'
  assert.deepEqual(await read(), original)
  host = 'broken'
  await assert.rejects(read())
  // The reader asks a second time with 'reload'. That goes straight to the original.
  requests.length = 0
  assert.deepEqual(await read({cache:'reload'}), original)
  assert.deepEqual(requests, ['./light-DIRECT.bin'])
})
