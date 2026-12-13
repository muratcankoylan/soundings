import assert from 'node:assert/strict'
import test from 'node:test'
import {address} from '../site/browser-address.js'
import {resolve} from '../site/questions.js'

test('descent questions select the reviewed stations in playback order', () => {
  for (const [text, intent, path] of [
    ['Where can I hear the uncertainty before the landing?', 'uncertainty', ['warning','request','clearance','recurrence','sixty','thirty']],
    ['Play the computer alarm', 'alarm', ['warning','request','clearance','recurrence']],
    ['Pardon me, replay twelve oh two.', 'first', ['warning','request','clearance']],
    ['Did they get another 1202?', 'repeat', ['warning','recurrence']],
    ['What was the response to 1202?', 'decision', ['request','clearance','recurrence']],
    ['On the Flight loop, what was the response to 1202?', 'ground', ['warning','flight','guidance','request','clearance']],
    ['Play the fuel calls', 'margin', ['sixty','thirty']]
  ]) {
    const answer = resolve(text)
    assert.equal(answer.text, text)
    assert.equal(answer.intent, intent)
    assert.deepEqual(answer.path, path)
    assert.equal(answer.confidence, intent === 'ground' ? 'contextual' : 'interpretive')
    assert.ok(answer.reason)
  }
})

test('surface stations distinguish a timing comparison from the same spoken event', () => {
  for (const [text, intent, path] of [
    ['Replay Neil’s first moon step.', 'first-step', ['eva-step','eva-leap']],
    ['Compare the transcript and the clocks for the first step', 'clock', ['eva-step','eva-leap']],
    ['What did Houston see on the ladder?', 'ladder', ['eva-ladder','eva-soil']],
    ['How did the crew walk on the moon?', 'walking', ['eva-walk','eva-training']],
    ['Show the lunar soil', 'soil', ['eva-soil','eva-toe','eva-print']],
    ['How deep did the boots sink?', 'footprints', ['eva-print','eva-toe']],
    ['Play the moonwalk', 'overview', ['eva-ladder','eva-step','eva-leap','eva-soil','eva-toe','eva-print','eva-walk','eva-training']]
  ]) {
    assert.deepEqual(resolve(text), {text, intent:'surface-' + intent, path})
  }
})

test('ambiguous times and unsupported claims never start a guided passage', () => {
  for (const text of [
    'Can you show the warning at 12:02?', 'Play the alarm on Apollo 12',
    'Who said 1202?', 'What was the response to 1203?', 'How much fuel was left?',
    'Play the first step on Mars', 'After landing, play twelve oh two',
    'What can I hear here?', '1202'.padEnd(201)
  ]) {
    const answer = resolve(text)
    assert.equal(answer.text, text)
    assert.equal(answer.intent, null, text)
    assert.equal(answer.confidence, 'declined')
    assert.deepEqual(answer.path, [])
  }
  for (const invalid of [null, 1202, '   ', 'x'.repeat(221)]) {
    assert.throws(() => resolve(invalid), TypeError)
  }
})

test('a completed visit cannot consume a later route', () => {
  const text = 'Play the first step'
  resolve(text).path.length = 0
  assert.deepEqual(resolve(text).path, ['eva-step','eva-leap'])
})

function visitor(t, respond = () => false) {
  const reports = [], history = [], played = []
  const room = address({
    show:message => reports.push(message), interrupt() {},
    play:path => played.push(path), record:(kind, value) => history.push([kind, value]),
    local:() => ({stop() {}, respond})
  })
  t.after(room.stop)
  return {room, reports, history, played}
}

function recognition(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'SpeechRecognition')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'SpeechRecognition', previous)
    else delete globalThis.SpeechRecognition
  })
  const devices = []
  class Engine {
    static available = t.mock.fn(async () => 'available')
    static install = t.mock.fn()
    constructor() { devices.push(this) }
    get processLocally() { return this.local }
    set processLocally(value) { this.local = value }
    start() { this.started = true }
    stop() { this.stopped = true }
    abort() { this.aborted = true }
  }
  globalThis.SpeechRecognition = Engine
  return {Engine, devices}
}

test('typing resolves locally and an old answer cannot replace a later one', async t => {
  const {devices, Engine} = recognition(t)
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw Error('No remote service') })
  const late = Promise.withResolvers()
  let staleSignal
  const {room, played, reports} = visitor(t, (answer, signal, elapsed, status) => {
    if (answer.text === 'Play the fuel calls') {
      return late.promise.then(() => {
        staleSignal = signal
        status('Expired')
        return false
      })
    }
    return answer.text === 'What can I hear here?'
  })
  const first = room.type('Play the fuel calls')
  await room.type('What can I hear here?')
  assert.deepEqual(played, [])
  await room.type('Play the first step')
  late.resolve()
  await first
  assert.ok(staleSignal.aborted)
  assert.ok(!reports.includes('Expired'))
  assert.deepEqual(played, [['eva-step','eva-leap']])
  assert.equal(fetch.mock.callCount(), 0)
  assert.equal(Engine.available.mock.callCount(), 0)
  assert.equal(devices.length, 0)
  assert.equal(room.busy, false)
})

test('push-to-talk requires an installed language pack and an enforced local flag', async t => {
  const {Engine, devices} = recognition(t)
  const {room, reports} = visitor(t)
  for (const state of ['unavailable','downloadable','downloading']) {
    Engine.available.mock.mockImplementation(async () => state)
    await room.held(true)
    room.held(false)
    assert.match(reports.at(-1), /type a question in Pause/)
    assert.equal(room.busy, false)
  }
  assert.equal(Engine.install.mock.callCount(), 0)
  assert.equal(devices.length, 0)
  Engine.available.mock.mockImplementation(async () => 'available')
  Object.defineProperty(Engine.prototype, 'processLocally', {get:() => false, set() {}})
  await room.held(true)
  assert.ok(!devices[0].started)
  delete Engine.prototype.processLocally
  await room.held(true)
  assert.equal(devices.length, 1)
  assert.match(reports.at(-1), /type a question in Pause/)
})

test('a release during language detection or microphone permission cancels the session', async t => {
  const {devices} = recognition(t)
  const {room, played} = visitor(t)
  const checking = room.held(true)
  room.held(false)
  await checking
  assert.equal(devices.length, 0)
  await room.held(true)
  const mic = devices[0], delayed = mic.onstart
  room.held(false)
  delayed()
  assert.ok(mic.aborted)
  assert.deepEqual(played, [])
  assert.equal(room.busy, false)
})

test('release uses only the final local transcript and stores no question text', async t => {
  const {devices, Engine} = recognition(t)
  const {room, played, history} = visitor(t)
  const question = 'Play the fuel calls'
  await room.held(true)
  assert.deepEqual(Engine.available.mock.calls[0].arguments, [{langs:['en-US'], processLocally:true}])
  const mic = devices[0]
  assert.ok(mic.started && mic.processLocally && !mic.continuous)
  mic.onstart()
  const result = isFinal => ({resultIndex:0, results:[{0:{transcript:question}, isFinal}]})
  mic.onresult(result(false))
  assert.deepEqual(played, [])
  room.held(false)
  assert.ok(mic.stopped && room.busy)
  await mic.onresult(result(true))
  assert.deepEqual(played, [['sixty','thirty']])
  assert.ok(!JSON.stringify(history).includes(question))
  assert.equal(room.busy, false)
})

test('permission errors offer typing and pause cancels stale speech', async t => {
  const {devices} = recognition(t)
  const {room, reports, played} = visitor(t)
  await room.held(true)
  devices[0].onerror({error:'not-allowed'})
  assert.match(reports.at(-1), /type a question in Pause/)
  assert.equal(room.busy, false)
  await room.held(true)
  const mic = devices[1], late = mic.onresult
  mic.onstart()
  room.stop()
  await late({resultIndex:0, results:[{0:{transcript:'Play the fuel calls'}, isFinal:true}]})
  assert.ok(mic.aborted)
  assert.deepEqual(played, [])
  assert.equal(room.busy, false)
})

test('recording and the wait for a final result both have deadlines', async t => {
  const {devices} = recognition(t)
  const {room, reports} = visitor(t)
  const timers = new Map()
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => { timers.set(ms, fn) })
  await room.held(true)
  const mic = devices[0]
  mic.onstart()
  timers.get(7000)()
  assert.ok(mic.stopped && room.busy)
  timers.get(3000)()
  assert.ok(mic.aborted && !room.busy)
  assert.match(reports.at(-1), /type it in Pause/)
})
