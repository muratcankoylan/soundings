import {acoustics} from '../walk/acoustics.js'

// A visit can end during decode. Only the visitor's current station can speak.
export function listening(camera, files, state, notice, describe) {
  let ctx, bus, tape, pending, buffers, active, next = 0
  let visit = 0
  function start() {
    if (document.hidden) return
    if (!ctx) {
      try {
        ctx = new AudioContext({latencyHint:'interactive'})
        bus = acoustics(ctx)
        bus.update(camera)
        tape = bus.source({id:'CAPCOM', point:[2.36,1.25,1.62], level:1})
        buffers = Promise.all(files.map(bytes => ctx.decodeAudioData(bytes))).catch(() => {
          notice('The radio clips could not be decoded.')
          return null
        })
      } catch {
        notice('Sound is unavailable. You can still explore the room.')
        return
      }
    }
    if (ctx.state === 'suspended' && !pending) {
      pending = ctx.resume().catch(() => notice('Allow audio to hear the radio.'))
        .finally(() => { pending = null })
    }
  }

  function stop() {
    visit++
    if (!active) return
    const {node, gain} = active
    active = null
    state.playing = false
    gain.gain.setTargetAtTime(0, ctx.currentTime, .009)
    node.stop(ctx.currentTime + .05)
    tape.active(false)
    bus.capstan(false)
  }

  async function play(index, source) {
    stop()
    const id = visit
    const deck = source === 'tape'
    if (deck) index = next
    state.turn = index
    state.revealed = false
    describe(index)
    start()
    const sounds = await buffers
    await pending
    if (!sounds || id !== visit || document.hidden || ctx.state !== 'running') return
    const node = ctx.createBufferSource()
    node.buffer = sounds[index]
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + .012)
    tape.move(deck ? [2.36,1.25,1.62] : [-4.37+(index ? .501 : -.501),1.24,-3.57])
    tape.active(true)
    node.connect(gain).connect(tape.input)
    active = {node, gain}
    state.deck = deck
    state.playing = true
    if (deck) {
      bus.capstan(true)
      state.signal = {clock:ctx, start:ctx.currentTime, rate:node.buffer.sampleRate,
        pcm:node.buffer.getChannelData(0)}
    }
    node.onended = () => {
      node.disconnect()
      gain.disconnect()
      if (visit !== id) return
      active = null
      tape.active(false)
      bus.capstan(false)
      state.playing = false
      state.revealed = deck && index === 0
      // Returning to the deck advances only after a complete excerpt.
      next = 1 - index
      if (deck && index === 0) describe(index, true)
    }
    node.start()
  }
  function suspend() {
    stop()
    if (ctx?.state === 'running') ctx.suspend().catch(() => {})
  }
  return {start, stop, play, suspend,
    step:(p, speed, side) => bus?.step(p, speed, side, 'wood'),
    update(rolling) {
      bus?.motor(rolling)
      bus?.update(camera)
    }
  }
}
