import {holdComparisons,lowerComparisons} from './lab/audio.js'
import {balance} from './programme.js'

// These are complete mounted cuts from the two Investigations exhibits.
// Keep printed words separate from machine captions and tape timing.
const tapes = new Map([
  ['request', {
    id:'radio-2-13-369000-8456192', channel:'HR2.13', start:369528.512, duration:2.560,
    sha:'e10ad035aab3a0e27d901956f8d95353840a82d031333865b4ec6b753ae0b8ea',
    line:'record-line-314-369528-2', note:'Printed page 312 · CDR · “Give us a reading on the 1202 PROGRAM ALARM.”'
  }],
  ['reply', {
    id:'radio-2-13-369000-8535552', channel:'HR2.13', start:369533.472, duration:2.240,
    sha:'1831a83d6d9f6cf23013a692507e6aea014b227a79e7c58ffead55c81466b40b',
    line:'record-line-314-369533-3', note:'Printed page 312 · CC · “Roger. We got - We’re GO on that alarm.”'
  }],
  ['earth', {
    id:'radio-1-15-369000-7982592', channel:'HR1.15', start:369498.912, duration:2.944,
    sha:'8461824dbd7180ef137ed06d0d73b388f553db00561b592823f9579f07ace299',
    note:'Printed page 311 · “Got the Earth right out our front window.”'
  }],
  ['echo', {
    id:'radio-2-28-369000-7982080', channel:'HR2.28', start:369498.880, duration:2.976,
    sha:'918f8b664aebc6ca6edf369fb5e06b4e990c7417a7fac3b23bd95418e6ffb835',
    note:'No machine caption · Possible relay of the Earth call'
  }],
  ['step', {
    id:'radio-1-03-393360-8074240', channel:'HR1.03', start:393864.640, duration:2.912,
    sha:'1e23a1a2e8cfb351e089bafdfe7631b3c884a818598e13ea1028e9c22c19a087',
    note:'Printed page 377 · The words at the first step'
  }],
  ['columbia', {
    id:'radio-2-13-370200-7001088', channel:'HR2.13', start:370637.568, duration:5.120,
    sha:'084b5a0a20a83c28beec3d1167ac9516f288ad284ff6e978e42e50357b168e07',
    note:'Scan page 322 · CMP · “And don’t forget one in the command module.”'
  }]
])
const shot = 'record-ksc-dvc1560-5'
const voiceGap = .22, maxWait = 1.8, fade = .012
function caption(cut) {
  const t = cut.start
  const clock = [Math.floor(t/3600), Math.floor(t/60)%60, (t%60).toFixed(3)]
    .map(v=>String(v).padStart(2,'0')).join(':')
  return cut.channel+' · Tape '+clock+' ±2.5 s · '+cut.note
}

function track(value) {
  if (!value) return null
  const t = value.getAudioTracks ? value.getAudioTracks()[0] : value
  if (!t || t.kind !== 'audio' || t.readyState === 'ended') throw Error('Expected live audio')
  return t
}

// The remote meter sits before the gate. Muted packets are consumed in real
// time, so they can never be queued for playback over the end of a recording.
function incoming(ctx,remote) {
  const stream = new MediaStream([remote])
  const source = ctx.createMediaStreamSource(stream)
  const meter = ctx.createAnalyser(), gate = ctx.createGain()
  gate.gain.value = 0
  meter.fftSize = 2048
  const samples = new Float32Array(meter.fftSize)
  source.connect(meter)
  meter.connect(gate)
  // Close and dry, but from the side the companion's lamp is on.
  const side = ctx.createStereoPanner?.()
  if (side) {gate.connect(side);side.connect(ctx.destination)}
  else gate.connect(ctx.destination)
  // Keep Chromium's remote track pulling even when the only output is the
  // graph. This element has no audible route and never carries microphone data.
  const sink = new Audio()
  sink.muted = true
  sink.srcObject = stream
  sink.play().catch(()=>{}) // The Web Audio graph is the actual output.
  let open = false, dry = null, away = null
  function ramp(volume,to) {
    const t = ctx.currentTime
    volume.cancelScheduledValues(t)
    volume.setValueAtTime(volume.value,t)
    volume.linearRampToValueAtTime(to,t+fade)
  }
  return {
    gate(value) {
      if (open === value) return
      open = value
      ramp(gate.gain,value ? 1 : 0)
    },
    // Somebody on the Moon hears the friend through 'line' (guide-line.js) and
    // not beside the lamp. Null brings the voice back into the room.
    send(line) {
      if (line === away) return
      if (!dry) {
        dry = ctx.createGain()
        gate.disconnect()
        gate.connect(dry)
        dry.connect(side ?? ctx.destination)
      }
      if (away) gate.disconnect(away)
      if (line) gate.connect(line)
      away = line
      ramp(dry.gain,line ? 0 : 1)
    },
    place(pan) {side?.pan.setTargetAtTime(pan,ctx.currentTime,.12)},
    speaking() {
      meter.getFloatTimeDomainData(samples)
      let power = 0
      for (const x of samples) power += x*x
      return power > samples.length * .004 ** 2
    },
    close() {
      source.disconnect()
      meter.disconnect()
      gate.disconnect()
      dry?.disconnect()
      side?.disconnect()
      sink.pause()
      sink.srcObject = null
      remote.stop()
    }
  }
}

export function createFloor({ctx,audio,read,bench,interrupt,describe,record,memory,radio,friend=null,sounding=()=>false}) {
  let active = false, mic = null, remote = null, voice = null, muted = false
  let current = null, last = null, state = 'idle', cue = null, cut = null
  let speaking = false, closed = false, quietFrom = null, lastSample = 0, micAfter = 0
  let film = null, filmTicket = 0
  let radioOn = true, duckUntil = 0
  let owned = false, lowered = false
  // While the visitor is outside, the line that carries the voice to them.
  let line = null

  // The museum stays alive around a conversation. A requested tape takes the
  // whole room for its own length. A spoken sentence only lowers the exhibits,
  // so the visitor never loses the recording they walked up to.
  function share() {
    const take = active && !!current, lower = active && !take && ctx.currentTime < duckUntil
    if (take === owned && lower === lowered) return
    if (take !== owned) {
      if (take) interrupt()
      holdComparisons(ctx,take)
    }
    lowerComparisons(ctx,lower ? .16 : 1)
    audio?.guide(take ? true : lower ? .16 : false)
    owned = take
    lowered = lower
  }

  // The continuous programme is already normalised per cut. Keep it audible
  // between turns, lower under an open mic and lower again during narration.
  // Only an explicit tape request takes exclusive use of the speakers.
  function mixRadio() {
    if (speaking && !closed && !line) duckUntil = ctx.currentTime + .28
    if (!radio) return
    const gain = ctx.currentTime < duckUntil || friend?.heard ? .09 : mic || remote ? .32 : .62
    radio.level(!active ? 1 : !radioOn || current || line ? 0 : gain)
  }
  function background(enabled) {
    if (!active || !radio || line || typeof enabled !== 'boolean') return false
    radioOn = enabled
    mixRadio()
    const status = snapshot()
    record('guide-radio',status)
    return status.background
  }

  function snapshot() {
    const background = radioOn && !line && !!radio?.enabled()
    return {
      active, owner:!active ? 'walk' : current?.node || line?.tape ? 'archive' : 'guide',
      background, broadcast:background ? radio.stats.broadcast : null,
      radioLevel:background ? radio.stats.level : 0,
      state, cue, cut:cut?.id??null, channel:cut?.channel??null, start:cut?.start??null,
      duration:cut?.duration??null, uncertainty:cut ? 2.5 : null, line:cut?.line??null,
      mic:!!mic?.enabled, muted, speaking:speaking && !closed, film
    }
  }
  function report(next) {
    state = next
    const receipt = snapshot()
    record('guide-tape',receipt)
    return receipt
  }
  function capture() {
    if (!mic || mic.readyState === 'ended') return
    // An open microphone would hear the exhibit's voices as the visitor's, and
    // out there those of the original tapes.
    if (line?.tape) micAfter = ctx.currentTime + .09
    const enabled = active && !muted && !current?.node && !(line ? line.tape : sounding()) && ctx.currentTime >= micAfter
    if (mic.enabled !== enabled) mic.enabled = enabled
  }
  function enter() {
    if (active) return
    active = true
    mixRadio()
    share()
    // The longest outgoing exhibit fade lasts 82 ms.
    micAfter = ctx.currentTime + .09
  }
  function connect(input,output) {
    if (!active) {
      for (const endpoint of [input,output]) {
        for (const t of endpoint?.getAudioTracks?.() ?? [endpoint]) t?.stop()
      }
      return false
    }
    const nextMic = track(input), nextRemote = track(output)
    if (nextMic && mic !== nextMic) {
      mic?.stop()
      mic = nextMic
      capture()
    }
    if (nextRemote && remote !== nextRemote) {
      voice?.close()
      voice = incoming(ctx,nextRemote)
      if (line) voice.send(line.input)
      remote = nextRemote
      quietFrom = null
    }
    mixRadio()
    return true
  }
  // What has left the museum already cannot be taken back: it still arrives.
  function hush() {
    voice?.gate(false)
    closed = true
    quietFrom = null
  }
  // Somebody has gone outside with a line of their own, or is home again (null).
  function abroad(next = null) {
    if (next === line) return
    if (next) finish('interrupted')
    line = next
    voice?.send(line?.input ?? null)
    duckUntil = 0
    mixRadio()
    share()
    capture()
  }
  function finish(next) {
    const job = current
    if (!job) return
    current = null
    clearTimeout(job.deadline)
    job.controller.abort()
    if (job.node) {
      const now = ctx.currentTime
      if (next !== 'ended') {
        const gain = job.output.gain
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(gain.value,now)
        gain.linearRampToValueAtTime(0,now+fade)
        job.node.stop(now+fade)
      } else {
        memory?.note(job.cut.id)
        memory?.save()
      }
      describe('')
      // The gate was closed before playback. Credit quiet samples collected
      // during the tape so an immediate follow-up can open it again.
      if (quietFrom !== null && now-lastSample <= voiceGap && now-quietFrom >= voiceGap)
        closed = false
      micAfter = now + .09
      capture()
    }
    mixRadio()
    share()
    job.resolve(report(next))
  }
  function announce(job) {
    if (state !== 'loading') return
    last = job.cue
    describe(caption(job.cut))
    job.resolve(report('started'))
  }
  function play(job) {
    const level = balance(job.buffer.getChannelData(0))
    if (!level) throw Error('No signal in tape')
    const t = ctx.currentTime
    const node = ctx.createBufferSource(), output = ctx.createGain()
    const {duration} = job.cut
    const at = t+fade+.004
    node.buffer = job.buffer
    output.gain.value = 0
    output.gain.setValueAtTime(0,at)
    output.gain.linearRampToValueAtTime(level,at+.006)
    output.gain.setValueAtTime(level,at+duration-.006)
    output.gain.linearRampToValueAtTime(0,at+duration)
    node.connect(output)
    output.connect(ctx.destination)
    node.onended = ()=>{
      node.disconnect()
      output.disconnect()
      if (current !== job) return
      announce(job)
      finish('ended')
    }
    hush()
    if (mic) mic.enabled = false
    try {
      node.start(at,job.offset,duration)
    } catch (error) {
      node.disconnect()
      output.disconnect()
      capture()
      throw error
    }
    Object.assign(job,{node,output,at})
    clearTimeout(job.deadline)
  }
  function update() {
    if (!active) return
    const t = ctx.currentTime
    capture()
    speaking = voice?.speaking()??false
    line?.update(t,speaking && !closed)
    mixRadio()
    share()
    // A long render stall or a suspended tab cannot certify a quiet gap.
    if (speaking || t-lastSample > voiceGap) quietFrom = null
    if (!speaking) quietFrom ??= t
    lastSample = t
    const quiet = quietFrom !== null && t-quietFrom >= voiceGap
    if (current?.node) {
      if (t >= current.at) announce(current)
      return
    }
    if (closed && quiet) closed = false
    // Out there a tape closes the ear and not the mouth: see guide-line.js.
    voice?.gate(!closed && (!!line || t >= micAfter))
    if (current?.buffer && t >= micAfter &&
        (!voice || quiet || t-current.ready >= maxWait)) {
      try {play(current)}
      catch {finish('unavailable')}
    }
  }
  async function prepare(job) {
    const {id,sha,duration} = job.cut
    try {
      const bytes = await read('/loops/media/'+id,sha,job.controller.signal)
      if (current !== job) return
      const buffer = await ctx.decodeAudioData(bytes)
      if (current !== job) return
      const extra = buffer.duration - duration
      if (buffer.numberOfChannels !== 1 || !Number.isFinite(extra) ||
          extra < -1/ctx.sampleRate || extra > .16) throw Error('Unexpected recording')
      // Same 16 kHz encoder delay allowance as the installed archive player.
      job.offset = Math.min(1105/16000,Math.max(0,extra))
      job.ready = ctx.currentTime
      job.buffer = buffer
      update()
    } catch {
      if (current === job) finish('unavailable')
    }
  }
  function listen(which) {
    const name = which === 'again' ? last : which
    if (!active || !tapes.has(name) || ctx.state !== 'running')
      return Promise.resolve({...snapshot(),state:'unavailable',cue:null,cut:null,channel:null,
        start:null,duration:null,uncertainty:null,line:null})
    finish('interrupted')
    cue = name
    cut = tapes.get(name)
    return new Promise(resolve=>{
      const job = current = {resolve,cue,cut,controller:new AbortController()}
      job.deadline = setTimeout(()=>{if (current === job) finish('unavailable')},10000)
      mixRadio()
      share()
      report('loading')
      void prepare(job)
    })
  }
  async function project(action) {
    if (!active || !['play','hold','release'].includes(action)) return {state:'unavailable',shot:null}
    const id = ++filmTicket
    // Hold what is on the screen. Playing asks for the Mission Control shot.
    const result = await bench.control(action === 'hold' && bench.stats?.active || shot,action)
    if (id !== filmTicket) return {state:'interrupted',shot}
    film = result
    return result
  }
  function stop(hushVoice=true) {
    if (!active) return
    if (hushVoice) hush()
    finish('interrupted')
    filmTicket++
    bench.releaseGuide()
    film = null
  }
  // A failed or expired voice connection can return to the same typed walk.
  // Keep the visitor's radio choice and last confirmed tape until End.
  function disconnect() {
    voice?.close()
    mic?.stop()
    voice = remote = mic = quietFrom = null
    muted = speaking = closed = false
    duckUntil = 0
    mixRadio()
  }
  function leave() {
    if (!active) return
    stop()
    active = false
    radioOn = true
    // Hanging up ends the line. What is under way is not heard any more.
    line?.close()
    line = null
    disconnect()
    film = last = cue = cut = null
    state = 'idle'
    share()
  }
  return {enter,connect,disconnect,listen,project,stop,hush,leave,update,snapshot,background,abroad,
    get active(){return active},
    get away(){return !!line},
    // Captions travel with their sound. False at home, where they stand at once.
    carry(text){line?.carry(text);return !!line},
    get recording(){return !!current},
    get talking(){return active && ctx.currentTime < duckUntil},
    get connected(){return !!(mic || remote)},
    // An exhibit is speaking in this room. The companion lets it.
    get sounding(){return !line && !!sounding()},
    place(pan){voice?.place(pan)},
    mute(value){muted = !!value;capture()},
    rendered(){if (active) bench.rendered()}
  }
}
