// The two figures of the paper that show the Moon: whether the printed chart, the sheet of pictures and the words still
// belong to the landing as the museum has it. tests/paper-browser.mjs moves them by hand.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {calls, flight, tape, CONTACT, FEET, STOP} from '../walk/moon/landing.js'
import {poses} from '../walk/moon/poses.js'
import {BEGIN, END, FROM, SHEET, STILL, UNTIL, begin, chart, clock, height, reading, seconds, words} from '../site/descent.js'

const read = name => readFileSync(new URL('../' + name, import.meta.url))
const figures = read('site/figures.html').toString(), paper = read('PAPER.md').toString()
// The size of a picture, from the first bytes of a WebP file.
function size(name) {
  const file = read(name), kind = file.toString('latin1', 12, 16)
  assert.equal(file.toString('latin1', 8, 12), 'WEBP', name)
  if (kind === 'VP8 ') return [file.readUInt16LE(26) & 16383, file.readUInt16LE(28) & 16383]
  if (kind === 'VP8X') return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1]
  const bits = file.readUInt32LE(21)
  return [(bits & 16383) + 1, (bits >> 14 & 16383) + 1]
}

test('the chart that stands there without a script is the one that the landing gives', () => {
  assert.equal(read('site/descent.html').toString(), chart(), 'run node survey/figures.mjs again')
  assert.equal(chart().match(/<i /g).length, calls.length)
  assert.equal(chart().match(/<tr><td>/g).length, calls.length)
})

test('every height stands beside the sentence in which it was read out', () => {
  assert.equal(calls.length, 18)
  for (const [t, feet] of calls) {
    const {who, text} = words(t), said = text.replace(/[^\d ½]/g, ' ').split(/\s+/)
    // “30”, “70” and “50” are 330, 270 and 250 feet. The text under the table says so.
    assert.ok(said.includes(String(feet)) || (feet > 200 && said.includes(String(feet % 100))), `${feet} feet at ${clock(t)}: “${text}”`)
    assert.ok(['Neil Armstrong', 'Buzz Aldrin'].includes(who))
    assert.deepEqual([height(t).feet, height(t).kind], [feet, 'Read out loud'])
  }
})

// For seven of the eighteen the tape once began after the sentence with the number.
test('whoever wants to hear a height hears the sentence that holds it', () => {
  const [, , , , , cuts, said] = tape, at = n => BEGIN + (cuts[n] - cuts[0]) / 16000
  const early = t => words(t).at - at(begin(t))
  for (const [t, feet] of calls) assert.ok(early(t) >= -.4 && early(t) < 2.5, `${feet} feet: the tape begins ${early(t).toFixed(1)} seconds before the words`)
  // The article asks its readers to put the marker here and to listen again.
  const line = said.find(([, , , text]) => text === 'Watch your shadow out there.')
  for (const near of [0, .5, 1, 1.5]) assert.ok(Math.abs(early(BEGIN + line[0] + near)) < .6, `the tape begins ${early(BEGIN + line[0] + near).toFixed(1)} seconds before the shadow`)
  // No sentence loses its beginning to a cut that has started just before it.
  for (const [a, , , text] of said) {
    const start = at(begin(BEGIN + a)) - BEGIN, before = cuts.map((_, n) => at(n) - BEGIN).filter(b => b <= a && a - b < 1)
    if (before.length) assert.ok(start <= a, `“${text}” begins ${(start - a).toFixed(1)} seconds late`)
  }
  assert.equal(begin(BEGIN), 0)
  // A pause in the talk is no reason to wait: it begins with the last words before it.
  for (let t = BEGIN; t < UNTIL; t += .5) assert.ok(at(begin(t)) <= t + 1 && t - at(begin(t)) < 13, clock(t))
})

test('a picture of the window lies near every second, and the sheet holds them all', () => {
  const shots = seconds()
  for (const t of [...calls.map(([t]) => t), CONTACT, STOP]) assert.ok(shots.includes(t), clock(t))
  for (let i = 1; i < shots.length; i++) assert.ok(shots[i] > shots[i - 1] && shots[i] - shots[i - 1] <= 5.001, clock(shots[i]))
  assert.ok(shots[0] >= FROM && shots.at(-1) <= UNTIL)
  const {wide, high, across} = SHEET
  assert.deepEqual(size('docs/descent.webp'), [wide * across, high * Math.ceil(shots.length / across)], 'run node survey/figures.mjs again')
  assert.ok(shots.includes(STILL), 'the printed picture is one of them')
  assert.deepEqual(size('docs/window.webp'), [2 * wide, 2 * high])
})

test('what the figure says at a second fits the height, from the first picture to the ground', () => {
  // The tape begins before the chart. Its first words are Houston's.
  assert.deepEqual([words(BEGIN).who, words(BEGIN).text, height(BEGIN).kind], ['Houston', 'Roger. 1202. We copy it.', 'Before the first call'])
  for (let t = BEGIN; t <= UNTIL; t += .5) {
    const now = reading(t)
    assert.match(now.clock, /^102:4[2345]:\d\d$/)
    assert.ok(now.text && now.who, now.clock)
    assert.ok(now.at <= t + .5, now.clock)
    assert.match(now.height, /^(About )?\d+ feet$|^On the ground$/)
    // A height stands for half a second before and after it was read out, and she falls on meanwhile. The curve does not go
    // through the first two calls: docs/tranquility.md says so.
    const feet = at => flight(at).height / FEET, off = Math.abs(parseFloat(now.height.replace(/\D/g, '') || '0') - feet(t))
    assert.ok(off < (t < 369800 ? 40 : 7) + .6 * Math.abs(feet(t + .5) - feet(t - .5)), `${now.clock}: ${now.height}, and the curve has ${feet(t).toFixed(1)}`)
  }
  assert.equal(height(STOP).text, 'On the ground')
  assert.equal(height(CONTACT).kind, 'The probes touch')
  assert.ok(BEGIN < FROM && END > STOP && END - BEGIN < 222)
})

test('our three pictures have the size of the scans that they lie on', () => {
  const pairs = [...figures.matchAll(/ours-(\d{4})\.webp/g)].map(([, id]) => id)
  assert.deepEqual([...new Set(pairs)], ['5930', '5931', '5874'])
  const known = new Set((Array.isArray(poses) ? poses : Object.values(poses)).map(p => p.id.slice(-4)))
  for (const id of new Set(pairs)) {
    assert.deepEqual(size(`docs/ours-${id}.webp`), [1224, 1280])
    assert.ok(known.has(id), id + ' has a place in the museum')
  }
})

test('the paper asks for each figure once, in a paragraph of its own', () => {
  for (const name of ['crossing', 'descent']) assert.equal(paper.split(`\n\n<!-- ${name} -->\n\n`).length, 2, name)
})
