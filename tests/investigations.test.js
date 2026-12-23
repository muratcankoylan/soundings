import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, MeshBasicMaterial, PerspectiveCamera, Quaternion, Vector3} from 'three'
import {createHash} from 'node:crypto'
import {investigate} from '../walk/lab/investigate.js'
import {panorama} from '../walk/lab/panorama.js'
import {comparisons} from '../walk/photographs.js'
import {boundary,typing} from '../walk/museum.js'
import {thread} from '../walk/thread.js'
import {seconds, pathAt} from '../walk/lab/seconds.js'
import {shelves, slot, rankAt, linkAt} from '../walk/lab/shelves.js'
import {pathRecord} from '../walk/lab/trail.js'
import {toe} from '../walk/lab/hall.js'

// Labels are painted on a stub canvas. No browser, network or WebGL context.
function withLabels(build) {
  const ctx = {fillText() {}, fillRect() {}, createRadialGradient: () => ({addColorStop() {}})}
  globalThis.document = {createElement: () => ({getContext: () => ctx})}
  try {
    return build()
  } finally {
    delete globalThis.document
  }
}

test('the passage opens at both ends and blocks entry through either jamb', () => {
  // Shadow's original back wall stops the walker at 7.26 m.
  const constrain = boundary(p => { p.z = Math.min(7.26, p.z) })
  function travel(x, z, dx, dz) {
    let p = {x, z}
    for (let i = 0; i < 400; i++) {
      const next = {x: p.x + dx, z: p.z + dz}
      constrain(next, p)
      assert.ok(Math.hypot(next.x - p.x, next.z - p.z) <= .021)
      p = next
    }
    return p
  }
  for (const sign of [-1, 1]) {
    assert.ok(travel(sign * 1.25, 6.5, 0, .02).z > 14)
    assert.ok(travel(sign * 1.25, 14.5, 0, -.02).z < 7)
    assert.equal(travel(sign * 1.27, 6.5, 0, .02).z, 7.26)
    assert.ok(travel(sign * 1.27, 14.5, 0, -.02).z >= 13.52)
    assert.equal(travel(0, 10, sign * .02, 0).x, sign * 1.26)
  }
})

test('a held second follows the listener across desks, respecting gaps and cut boundaries', () => {
  const start = 100
  const channels = Array.from({length: 52}, (_, i) => ({code: 'CH' + i, clips: []}))
  const clip = (id, at, duration) => ({id, start: start + at, duration})
  channels[0].clips.push(clip('before', 1, 1.25), clip('left', 2, .5),
                         clip('right', 2.75, 1.25), clip('after', 3.25, 1))
  channels[1].clips.push(clip('other', 2, 4))
  const lines = [{id: 'line', start, role: 'test', text: 'sample', page: 1}]
  const focus = channels.slice(0, 4).map(c => c.code)
  const cues = []
  const runs = []
  const audio = {
    ready: true, time: start + 2.25, stop() {}, mix() {},
    run(desks, at) { runs.push(at) },
    cue(key, cuts) { cues.push(cuts.map(v => [v.c.id, v.offset, v.at, v.duration])) }
  }
  const material = new MeshBasicMaterial()
  const wall = withLabels(() => seconds(new Group(), {brass: material, black: material},
    {start, channels, focus, lines, matches: []}, audio, false))
  const step = (x, z, muted = false) => wall.update(x, z, .05, true, undefined, 1.4, muted)
  step(-4, 6)
  step(-4, 3)
  audio.time += 4
  for (let i = 0; i < 3; i++) step(-4, 3)
  assert.deepEqual(cues, [[['left', .25, 0, .25], ['right', 0, .5, .5]]])
  assert.deepEqual(wall.status.ids, ['line', 'left', 'right'])
  for (let i = 0; i < 4; i++) step(-1, 3)
  assert.deepEqual(cues[1], [['other', .25, 0, 1]])
  assert.equal(wall.status.t, 2.25)
  for (let i = 0; i < 4; i++) step(1, 2)
  assert.equal(wall.status.mode, 'paths')
  assert.equal(wall.status.t, 2.25)
  assert.deepEqual(wall.status.ids, ['line'])
  for (let i = 0; i < 4; i++) step(-1, 3, true)
  assert.equal(cues.length, 2)
  assert.deepEqual(wall.status.ids, ['line'])
  step(-1, 6)
  assert.deepEqual(runs, [start, start + 2.25])
})

test('while the first question is asked its chart makes room, and the plate over it keeps its words', () => {
  const group = new Group(), material = new MeshBasicMaterial(), channels = Array.from({length: 52}, (_, i) => ({code: 'CH' + i, clips: []}))
  const audio = {ready: true, time: 0, stop() {}, mix() {}, run() {}, cue() {}}
  const lines = [{id: 'line', start: 0, role: 'test', text: 'sample', page: 1}]
  const shown = withLabels(() => {
    const wall = seconds(group, {brass: material, black: material}, {start: 0, channels, focus: ['CH0', 'CH1', 'CH2', 'CH3'], lines, matches: []}, audio, false)
    const seen = state => { wall.stage(state); wall.update(-4, 6, .05, true, undefined, 1.4); return group.children.filter(o => o.visible) }
    return [seen(null), seen({})]
  })
  const plate = group.children.find(o => o.geometry?.parameters?.width === 9.5)
  assert.ok(plate && shown.every(list => list.includes(plate)), 'a bare board of copper hung there')
  assert.ok(shown[1].length < shown[0].length)
})

test('the floor knows how far its walls are, so the seam of a slow card lies where they stand', () => {
  const body = toe.match(/float toe\(vec3 P\)\{([\s\S]*)\}\s*$/)[1].replace(/float (?=\w+=)/g, 'let ')
  const gap = (x, z) => Function('P,abs,min,max,vec2,length,bay', body)({x, z}, Math.abs, Math.min, Math.max, (...v) => v, v => Math.hypot(...v),
    x => 13 * Math.max(-1, Math.min(1, Math.floor(x / 13 + .5))))
  // Measured on the built rooms, three centimetres above the boards.
  for (const [x, z, far, where] of [[0, 24.18, .1, 'a study wall'], [13, 24.18, .1, 'the right one'], [-18.8, 24.18, .1, 'its last hand'], [6.5, 24.18, .1, 'a pier'],
    [6.1, 24.61, .1, 'the wall behind them'], [19.39, 18, .1, 'the side wall'], [-8, 13.45, .1, 'the wall behind the visitor'], [1.4, 10, .106, 'the passage']])
    assert.ok(Math.abs(gap(x, z) - far) < .005, `${where}: ${gap(x, z)}`)
  assert.ok(gap(0, 13.35) > 1.4 && gap(0, 13.36) > 1.4, 'no seam across the way in')
})

test('all path centres and both halves of the contact sheet can be addressed', () => {
  for (let i = 0; i < 52; i++) assert.equal(pathAt((i - 25.5) * .21), i)
  for (let rank = 0; rank < 1361; rank++) assert.equal(rankAt(...slot(rank)), rank)
  assert.equal(rankAt(0, 2), -1)
  assert.equal(linkAt(2.75, 11), 0)
  assert.equal(linkAt(.76, 11), 10)
})

test('moving across the table changes the companion even if the scans are unavailable', async t => {
  globalThis.Image = class {}
  t.after(() => { delete globalThis.Image })
  const fetch = t.mock.method(globalThis, 'fetch', async () => ({ok: false}))
  const rows = Array.from({length: 5}, (_, i) => ({id: 'print' + i, links: [], label: 'sample'}))
  Object.assign(rows[0], {
    mixed: [1, 0, 4, 1], image: [2, 0, 1, 3], next: [3, 0, 3, 2], links: [[4, 12, 2, 4]]
  })
  const atlas = {captionQuery: true, shelves: rows, cells: rows.map(p => [p.id]), ranks: rows.map((_, i) => [i, i])}
  const desk = withLabels(() => shelves(new Group(), {brass: new MeshBasicMaterial()}, atlas))
  const step = (x, z, picked) => {
    const state = {}
    desk.update(x, z, .05, {eye: 1.64, x: 0, y: 0}, state, picked)
    return state
  }
  for (const [x, method, peer] of [[5, 'MIXED', 1], [4, 'IMAGE', 2], [3, 'NEXT NUMBER', 3], [0, 'GEOMETRY', 4]]) {
    const s = step(x, 5, peer === 1 ? 0 : undefined)
    assert.equal(s.comparison, method)
    if (method === 'MIXED') assert.match(s.evidence, /SigLIP 2 searched for “sample”/)
    if (method === 'IMAGE') assert.match(s.evidence, /DINOv2 · IMAGE/)
    if (method === 'GEOMETRY') assert.match(s.evidence, /12 points/)
    assert.deepEqual(s.ids, ['print0', 'print' + peer])
  }
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(fetch.mock.callCount(), 8)
  const blank = step(0, 5)
  assert.deepEqual(blank.loaded, [false, false])
  assert.match(blank.line, /unavailable/)
  step(0, 8)
  assert.equal(step(4, 5).comparison, undefined)
})

test('carry identifies the original print and follows a heard tape across four orderings', () => {
  const print = {id: 'original', links: [], image: [1], label: 'A'}
  const tape = {id: 'cut', channel: 'CH1', rank: {text: 2, clock: 1, sound: 2, collapsed: 1},
                sound: .8, match: true}
  const index = {
    atlas: {shelves: [print, {id: 'companion'}], cells: [['A'], ['B']]},
    voice: {source: 'ref', text: 'sample', rows: [tape, {id: 'ref'}]},
    time: {start: 10, lines: [{start: 6, id: 'prior'}],
           channels: [{clips: [{id: 'alarm', start: 7, duration: 2.76}]}]}
  }
  const vault = {stats: {printed: 2, active: ['original', 'companion']}}
  const bank = {stats: {alarm: 'alarm', count: 2, pending: 'cut'}}
  const group = new Group()
  const link = thread(index, group, {vault, bank})
  assert.deepEqual(link.observe('The Photographs').ids, ['original'])
  link.observe('Shadow')
  assert.equal(link.take(), 0)
  assert.equal(link.take(), null)
  vault.stats.companions = {reason: 'overlap', support: 41, ids: ['companion']}
  const held = link.observe('The Photographs')
  assert.deepEqual(held.ids, ['original', 'companion'])
  assert.match(held.evidence, /B   \/   41 matching points/)
  link.observe('The Descent')
  assert.equal(link.tape, undefined)
  bank.stats.playing = 'cut'
  link.observe('The Descent')
  link.observe('Shadow')
  const locator = group.children[0]
  const positions = []
  for (const [transition, mode] of ['text', 'clock', 'sound', 'collapsed'].entries()) {
    const status = {name: 'voice', transition, mode, ids: ['ref'], evidence: ''}
    link.mark(status, false)
    assert.deepEqual(status.ids, ['ref', 'cut'])
    assert.ok(locator.visible)
    positions.push(locator.position.x)
  }
  assert.ok(positions[0] > positions[1])
  assert.equal(positions[0], positions[2])
  assert.ok(positions[3] > 0)
  const muted = {name: 'voice', ids: []}
  link.mark(muted, true)
  assert.equal(locator.visible, false)
  assert.deepEqual(muted.ids, [])
  bank.stats.playing = 'alarm'
  link.observe('The Descent')
  const time = {name: 'time', ids: ['now'], evidence: ''}
  link.mark(time, false)
  assert.deepEqual(time.ids, ['now', 'alarm', 'prior'])
  assert.match(time.evidence, /0\.24 s/)
  bank.stats.count++
  assert.throws(() => thread(index, new Group(), {vault, bank}), /identifiers changed/)
})

test('replay interpolates position and yaw without interpolating mute or plate IDs', () => {
  const camera = new PerspectiveCamera()
  const trail = pathRecord('')
  trail.begin()
  camera.position.set(-2, 1.64, 8)
  camera.rotation.y = 3.1
  trail.record(0, camera, 2.125, true)
  camera.position.set(2, 1.64, 6)
  camera.rotation.y = -3.1
  camera.zoom = 2
  trail.record(.1, camera, 0, false, 0)
  trail.record(.1, camera, 0, true, 1360)
  const hash = trail.finish()
  const replay = pathRecord(hash)
  assert.ok(replay.playing)
  assert.deepEqual(replay.advance(.05, camera), {t: 2.125, picked: null, muted: true})
  assert.deepEqual(camera.position.toArray(), [0, 1.64, 7])
  assert.equal(camera.zoom, 1.5)
  assert.ok(Math.abs(Math.abs(camera.rotation.y) - Math.PI) < 1e-6)
  assert.deepEqual(replay.advance(.1, camera), {t: 0, picked: 0, muted: false})
  assert.deepEqual(replay.advance(.06, camera), {t: 0, picked: 1360, muted: true})
  assert.equal(replay.playing, false)
  assert.equal(pathRecord(hash.slice(0, -1)).playing, false)
  camera.position.x = 19
  trail.begin()
  trail.record(0, camera)
  trail.record(.1, camera)
  assert.equal(pathRecord(trail.finish()).playing, false)
})

test('comparison cases skip repeated frames even when all captions and groups match', () => {
  const rows = ['next', 'overlap', 'visual', 'next'].map((reason, i) => ({
    group: 1, label: 'Lunar surface', partner: (i + 1) % 4, reason, support: i === 1 ? 7 : 0
  }))
  const table = rows.map((_, i) => [(i + 2) % 4, (i + 3) % 4])
  assert.deepEqual(comparisons(rows, table)[1], [2, 3, 0])
  for (const invalid of [[1, 3], [2, 0], [4, 2], [2]]) {
    assert.throws(() => comparisons(rows, [invalid, ...table.slice(1)]), /comparison/)
  }
  rows[1].support = 0
  assert.throws(() => comparisons(rows, table), /evidence/)
})

function photoCase() {
  const frames = ['AS11-37-5400', 'AS11-40-5931', 'AS11-40-5930', 'AS11-38-5600']
  const shelves = frames.map(frame => ({
    id: 'record-photo-' + frame.toLowerCase(), frame, aspect: 1, label: 'Lunar surface', links: []
  }))
  shelves[2].mixed = [0, 0, 3, 1]
  shelves[2].image = [3, 0, 1, 2]
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  return {
    atlas: {a: 2, b: 1, shelves, captionQuery: true, side: 2, ranks: [[1, 3], [3, 2], [0, 0], [2, 1]],
            cells: frames.map(frame => [frame, [0, 0, 1, 1]])},
    photo: {a: shelves[2], b: shelves[1], HA: I, HB: I, points: [[0, 0]],
            stats: {metres: 1.237, imageRank: 2, mixedRank: 3, ties: 1}}
  }
}

test('until its two photographs have come the wall shows empty mounts, says so and counts no points', async t => {
  const {openMedia, opened, updateMedia} = await import('../walk/media.js')
  const data = photoCase()
  data.hashes = Object.fromEntries(['/a.jpg', '/b.jpg', '/AS11-37-5400.jpg', '/AS11-38-5600.jpg', '/atlas.jpg']
    .map(p => [p, createHash('sha256').update('late' + p).digest('hex')]))
  let line = false
  const waiting = []
  t.mock.method(globalThis, 'fetch', async path => {
    if (!line) await new Promise(resolve => waiting.push(resolve))
    return new Response('late' + path.slice('/walk/lab'.length))
  })
  globalThis.Image = class { async decode() {} }
  const labels = []
  const ctx = {fillText: text => labels.push(text), fillRect() {}}
  globalThis.document = {createElement: () => ({getContext: () => ctx})}
  t.after(() => { delete globalThis.Image; delete globalThis.document })
  openMedia({initTexture() {}})
  const root = new Group()
  const panel = await panorama(root, {brass: new MeshBasicMaterial()}, data, false)
  const glass = []
  root.traverse(o => { if (o.material?.uniforms?.leftScan) glass.push(o.material.uniforms.come.value) })
  opened(new Group())
  const eye = {position: new Vector3(-10.6, 1.64, 20), quaternion: new Quaternion()}
  const stand = async seconds => {
    let view
    for (let i = 0; i < seconds * 20; i++) {
      updateMedia(.05, eye)
      await new Promise(resolve => setTimeout(resolve))
      view = panel.update(2.4, 5, .05, true)
    }
    return view
  }
  const early = await stand(4)
  assert.equal(early.there, false)
  assert.match(early.line, /on their way/)
  assert.ok(labels.includes('The two photographs are on their way.'))
  assert.equal(early.ringed, 0, 'the points that line up are drawn on nothing')
  assert.deepEqual(glass[0].toArray(), [0, 0], 'black, before there is a picture')
  line = true
  for (const go of waiting) go()
  const late = await stand(6)
  assert.equal(late.there, true)
  assert.doesNotMatch(late.line, /on their way/)
  assert.equal(late.ringed, data.photo.points.length)
  assert.deepEqual(glass[0].toArray(), [1, 1])
})

test('photo questions distinguish title retrieval, whole images and missing evidence', () => {
  const data = photoCase()
  const title = investigate('Which photograph ranks first for SigLIP 2?', data)
  assert.match(title.answer, /SigLIP 2 puts AS11-37-5400 first using the title/)
  assert.equal(title.stops[0].label, 'SigLIP 2')
  assert.ok(title.stops[0].ids.includes(data.atlas.shelves[0].id))
  const picture = investigate('DINOv2 ranking for 5931', data)
  assert.equal(picture.stops[0].label, 'DINOv2')
  assert.match(picture.answer, /5931 at 2 by appearance/)
  assert.ok(investigate('Were frames 5930 and 5931 simultaneous?', data).abstain)
  data.atlas.shelves[2].mixed[0] = 3
  assert.ok(investigate('Which photograph ranks first for SigLIP 2?', data).abstain)
})

test('panorama fetches each winner by full ID and uses current ranks and physical distance', async t => {
  const data = photoCase()
  const paths = ['/a.jpg', '/b.jpg', '/AS11-37-5400.jpg', '/AS11-38-5600.jpg', '/atlas.jpg']
  data.hashes = Object.fromEntries(paths.map(p => [p, createHash('sha256').update(p).digest('hex')]))
  const fetch = t.mock.method(globalThis, 'fetch', async path => new Response(path.slice('/walk/lab'.length)))
  globalThis.Image = class { async decode() {} }
  const labels = []
  const ctx = {fillText: text => labels.push(text), fillRect() {}}
  globalThis.document = {createElement: () => ({getContext: () => ctx})}
  t.after(() => { delete globalThis.Image; delete globalThis.document })
  const kit = {brass: new MeshBasicMaterial()}
  const panel = await panorama(new Group(), kit, data, false)
  assert.deepEqual(fetch.mock.calls.map(c => c.arguments[0]), paths.map(p => '/walk/lab' + p))
  const view = panel.update(-3, 5, .05, true)
  assert.match(view.line, /AS11-37-5400.*5931 ranks 3/)
  assert.match(view.evidence, /1\.24 m apart/)
  assert.ok(view.evidence.includes('\n') && !view.evidence.includes('\\n'))
  assert.equal(view.ids[1], data.atlas.shelves[0].id)
  panel.update(-1, 5, .05, true)
  assert.match(view.line, /AS11-38-5600.*5931 ranks 2/)
  assert.equal(view.ids[1], data.atlas.shelves[3].id)
  assert.ok(labels.some(s => s.includes('AS11-37-5400') && s.includes('SigLIP 2')))
  data.photo.stats.imageRank = 3
  await assert.rejects(panorama(new Group(), kit, data, false), /rankings disagree/)
})

test('a shared walk keeps the selected photograph when the gallery changes order', () => {
  const previous = Array.from({length: 1361}, (_, i) => (i + 2) % 1361)
  const camera = new PerspectiveCamera()
  camera.position.set(0, 1.64, 6)
  const trail = pathRecord('', previous)
  trail.begin()
  trail.record(0, camera, 0, false, 1359)
  trail.record(.1, camera, 0, false, 0)
  const hash = trail.finish()
  assert.equal(pathRecord(hash).advance(0, camera).picked, 0)
  assert.equal(pathRecord(hash).advance(.1, camera).picked, 2)
  assert.equal(pathRecord(hash, previous).advance(0, camera).picked, 1359)
  assert.equal(pathRecord(hash, previous).advance(.1, camera).picked, 0)
  previous[0] = previous[1]
  assert.throws(() => pathRecord(hash, previous), /Invalid print position/)
})

test('a slash or a minus typed into a field stays in it',()=>{
  // As the browser reads it: a list of selectors, one of them with an exception.
  const at=(tag,type='')=>({closest:list=>list.split(',').some(q=>q===tag||q.startsWith(tag+':not')&&!q.includes(`type=${type}]`))?{}:null})
  assert.ok(typing(at('input','text')));assert.ok(typing(at('textarea')));assert.ok(typing(at('select')))
  assert.ok(!typing(at('input','checkbox')),'a box to tick keeps no letters')
  assert.ok(!typing(at('canvas')));assert.ok(!typing(null))
})
