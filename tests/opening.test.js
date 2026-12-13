import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {proximity, shadowAt} from '../walk/proximity.js'

const museum = new URL('../museum/', import.meta.url)
const read = path => readFileSync(new URL(path, museum))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const manifest = read('checksums.json')
const hashes = JSON.parse(manifest)
const {layout, recordings} = JSON.parse(read('room/room.json'))

test('Shadow ships only the reviewed photographs, transcript pages, recordings and film', () => {
  const files = ['1.mp3', '2.mp3', '317.jpg', '318.jpg', 'portrait.jpg', 'shadow.jpg', 'surface.mp4']
  assert.deepEqual(readdirSync(new URL('media/', museum)).sort(), files)
  assert.deepEqual(Object.keys(hashes).filter(k => k.startsWith('media/')).sort(),
    files.map(name => 'media/' + name))
  assert.deepEqual(recordings.map(r => [r.page, r.met]), [[317, 369844], [318, 369921]])
})

test('Shadow assets match the approved manifest', () => {
  // Updating both an exhibit and its checksum still requires a new review.
  assert.equal(sha256(manifest), 'bcadd112988bb04730d19e4d415c1b586399a51c7dab68230b5abbb25f6ab7ef')
  for (const [name, expected] of Object.entries(hashes)) {
    assert.equal(sha256(read(name)), expected, name)
  }
})

function visitor() {
  const events = []
  let feet
  const visits = proximity({
    nearest: (_, held) => shadowAt(feet, held, [], []),
    arrive: hit => events.push('enter ' + hit.id),
    depart: hit => events.push('leave ' + hit.id)
  })
  return (position, ticks = 10) => {
    feet = position
    for (let i = 0; i < ticks; i++) visits.update(.05, 'Shadow')
    return events.splice(0)
  }
}

// Stand half a metre in front of the actual tabletop, outside its collision box.
function approach(name, offset = 0) {
  const {p, d} = layout.parts.find(part => part.name === name)
  return {x:p[0] + offset, z:p[2] + d[2]/2 + .5}
}

test('the tape deck ignores a passing visit and triggers once per sustained approach', () => {
  const walk = visitor()
  const entrance = {x:1.72, z:4.69}
  const deck = approach('Tape top')
  assert.deepEqual(walk(entrance), [])
  assert.deepEqual(walk(deck, 2), [])
  assert.deepEqual(walk(entrance), [])
  assert.deepEqual(walk(deck), ['enter tape'])
  assert.deepEqual(walk(deck, 120), [])
  assert.deepEqual(walk(entrance, 6), [])
  assert.deepEqual(walk(deck), [])
  assert.deepEqual(walk(entrance), ['leave tape'])
  assert.deepEqual(walk(deck), ['enter tape'])
})

test('moving across the transcript stand hands off the two pages without retriggering at the seam', () => {
  const walk = visitor()
  const left = approach('Paper top', -.501)
  const right = approach('Paper top', .501)
  assert.deepEqual(walk(left), ['enter paper0'])
  assert.deepEqual(walk(approach('Paper top', .02)), [])
  assert.deepEqual(walk(right, 4), [])
  assert.deepEqual(walk(left), [])
  assert.deepEqual(walk(right), ['leave paper0', 'enter paper1'])
  assert.deepEqual(walk(approach('Paper top', -.02)), [])
  assert.deepEqual(walk(left), ['leave paper1', 'enter paper0'])
  assert.deepEqual(walk({x:0, z:0}), ['leave paper0'])
})
