import test from 'node:test'
import assert from 'node:assert/strict'
import {createFloor} from '../walk/guide-floor.js'
import {filmBench} from '../walk/print.js'
import {audio as comparisons} from '../walk/lab/audio.js'
import {missionIndex} from '../walk/mission.js'

const flush = ()=>new Promise(resolve=>setImmediate(resolve))
const track = ()=>({kind:'audio',enabled:true,stop(){this.readyState='ended'}})
const samples = new Float32Array([.4,-.1,.06])
function fixture(t,options={}) {
  const starts=[], heard=[], notes=[], gains=[], reads=[], receipts=[], room=[]
  const connect=()=>({connect(){},disconnect(){this.closed=true}})
  const ctx={
    currentTime:0,state:'running',sampleRate:48000,destination:{},volume:0,
    createGain(){
      const gain={value:0,ramps:[],cancelScheduledValues(){},
        setValueAtTime(x){this.value=x},
        linearRampToValueAtTime(x,at){this.value=x;this.ramps.push([x,at])}}
      gains.push(gain)
      return {...connect(),gain}
    },
    createBufferSource(){
      return {...connect(),start(at,offset,length){starts.push({at,offset,length,node:this})},
        stop(at){this.stopAt=at}}
    },
    createAnalyser(){return {...connect(),getFloatTimeDomainData:y=>y.fill(ctx.volume)}},
    createMediaStreamSource(stream){
      assert.equal(stream.track,remote)
      return connect()
    },
    async decodeAudioData(duration) {
      return {numberOfChannels:1,duration:duration+.1,getChannelData:()=>samples}
    }
  }
  const mic=track(),remote=track()
  if (options.voice) {
    const {Audio,MediaStream}=globalThis
    globalThis.MediaStream=class {constructor([one]){this.track=one}}
    globalThis.Audio=class {async play(){assert.equal(this.muted,true)} pause(){}}
    t.after(()=>Object.assign(globalThis,{Audio,MediaStream}))
  }
  const floor=createFloor({
    ctx,interrupt:()=>room.push('stop'),audio:{guide:on=>room.push(on)},
    describe:s=>notes.push(s),record:(_,data)=>receipts.push(data),
    bench:{releaseGuide(){}},memory:{note:id=>heard.push(id),save(){}},
    read:async (url,sha,signal)=>{
      reads.push({url,sha,signal})
      return {'8456192':2.56,'8535552':2.24,'7982592':2.944,'7982080':2.976}[url.split('-').at(-1)]
    },
    ...options
  })
  const tick=time=>{ctx.currentTime=time;floor.update()}
  const lab=comparisons()
  lab.init(ctx)
  floor.enter()
  if (options.voice) floor.connect(mic,remote)
  t.after(()=>floor.leave())
  tick(.11)
  return {ctx,floor,lab,tick,mic,remote,starts,heard,gains,reads,notes,receipts,room}
}

test('original request and reply have separate clocks, captions and terminal receipts',async t=>{
  const {floor,tick,heard,notes,receipts,starts,reads,lab,room}=fixture(t)
  assert.deepEqual(room,['stop',true])
  await lab.cue('automatic',[])
  assert.equal(lab.key,'')
  const cut=missionIndex([],()=>assert.fail()).choose(['record-photo-s69-39600'],()=>false)
  const request=floor.listen('request')
  await flush()
  assert.equal(reads[0].url,'/loops/media/'+cut.id)
  assert.equal(reads[0].sha,cut.sha)
  assert.equal(starts[0].length,2.56)
  assert.equal(starts[0].offset,1105/16000)
  assert.equal(floor.snapshot().state,'loading')
  tick(.14)
  assert.equal((await request).line,'record-line-314-369528-2')
  assert.match(notes[0],/HR2.13 · Tape 102:38:48.512 ±2.5 s/)
  assert.deepEqual(heard,[])
  tick(2.69)
  starts[0].node.onended()
  assert.deepEqual(heard,[cut.id])
  assert.deepEqual(receipts.map(r=>r.state),['loading','started','ended'])
  tick(3)
  const reply=floor.listen('reply')
  await flush()
  tick(3.1)
  assert.equal((await reply).cut,'radio-2-13-369000-8535552')
  assert.equal(starts[1].length,2.24)
  assert.match(notes.at(-1),/102:38:53.472 .*Print p. 314 · CC/)
  floor.leave()
  assert.equal(notes.at(-1),'')
  assert.deepEqual(room,['stop',true,false])
  await lab.cue('manual',[])
  assert.equal(lab.key,'manual')
})

test('barge-in while decoding retires the ticket, including a late decoder and stale onended',async t=>{
  const {ctx,floor,starts,tick,reads,heard}=fixture(t)
  const ready=Promise.withResolvers(),decode=ctx.decodeAudioData
  ctx.decodeAudioData=()=>ready.promise
  const pending=floor.listen('request')
  await flush()
  floor.stop()
  assert.ok(reads[0].signal.aborted)
  assert.equal((await pending).state,'interrupted')
  assert.equal((await floor.listen('again')).state,'unavailable')
  ctx.decodeAudioData=decode
  ready.resolve(await decode(2.56))
  const earth=floor.listen('earth')
  await flush()
  tick(.16)
  assert.equal((await earth).cut,'radio-1-15-369000-7982592')
  assert.equal(starts.length,1)
  const echo=floor.listen('echo')
  assert.ok(starts[0].node.stopAt<=.18)
  starts[0].node.onended()
  assert.equal(floor.snapshot().cue,'echo')
  assert.deepEqual(heard,[])
  await flush()
  tick(.3)
  tick(.4)
  assert.equal((await echo).cut,'radio-2-28-369000-7982080')
  assert.equal(starts.length,2)
  floor.stop()
  const replay=floor.listen('again')
  await flush()
  tick(.6)
  tick(.7)
  assert.equal((await replay).cue,'echo')
})

test('speaker playback closes the mic, fades a long answer and discards speech over the tape',async t=>{
  const {floor,tick,ctx,gains,starts,mic,remote}=fixture(t,{voice:true})
  assert.equal(mic.enabled,true)
  ctx.volume=.08
  const reply=floor.listen('reply')
  await flush()
  tick(1.8)
  assert.equal(starts.length,0)
  tick(2)
  assert.equal(mic.enabled,false)
  assert.equal(floor.snapshot().owner,'archive')
  const [level,at]=gains[0].ramps.at(-1)
  assert.equal(level,0)
  assert.ok(at<starts[0].at)
  tick(2.03)
  assert.equal((await reply).state,'started')
  tick(4.28)
  starts[0].node.onended()
  assert.equal(mic.enabled,false)
  tick(4.4)
  assert.equal(mic.enabled,true)
  assert.equal(gains[0].value,0)
  ctx.volume=0
  tick(4.5)
  assert.equal(gains[0].value,0)
  tick(4.7)
  tick(4.74)
  assert.equal(gains[0].value,1)
  floor.hush()
  assert.equal(gains[0].value,0)
  floor.mute(true)
  tick(5)
  assert.equal(mic.enabled,false)
  floor.leave()
  assert.equal(mic.readyState,'ended')
  assert.equal(remote.readyState,'ended')
  const late=track()
  assert.equal(floor.connect(late,remote),false)
  assert.equal(late.readyState,'ended')
})

test('a natural pause grants the tape early, a stalled meter never reopens stale speech',async t=>{
  const {floor,tick,ctx,gains,starts,mic}=fixture(t,{voice:true})
  ctx.volume=.1
  const tape=floor.listen('earth')
  await flush()
  tick(.25)
  ctx.volume=0
  tick(.33)
  tick(.48)
  assert.equal(starts.length,0)
  tick(.58)
  tick(.61)
  assert.equal((await tape).state,'started')
  assert.equal(mic.enabled,false)
  floor.stop()
  assert.equal(mic.enabled,false)
  tick(.72)
  assert.equal(mic.enabled,true)
  tick(1.9)
  assert.equal(gains[0].value,0)
  tick(2)
  tick(2.2)
  assert.equal(gains[0].value,1)
})

test('unknown, corrupt or truncated cuts leave the last confirmed tape intact',async t=>{
  const {ctx,floor,tick,reads,starts}=fixture(t)
  assert.equal((await floor.listen('../../media')).state,'unavailable')
  assert.equal(reads.length,0)
  const first=floor.listen('request')
  await flush()
  tick(.2)
  await first
  const decode=ctx.decodeAudioData
  ctx.decodeAudioData=async ()=>({duration:.1,numberOfChannels:1})
  assert.equal((await floor.listen('reply')).state,'unavailable')
  ctx.decodeAudioData=async ()=>{throw Error('corrupt')}
  assert.equal((await floor.listen('earth')).state,'unavailable')
  assert.equal(starts.length,1)
  ctx.decodeAudioData=decode
  const last=floor.listen('again')
  await flush()
  tick(.4)
  tick(.5)
  assert.equal((await last).cue,'request')
})

test('a guide film receipt needs an actual screen draw, hold keeps that frame and release resumes',async t=>{
  const ids=Array.from({length:96},(_,i)=>'shot-'+i)
  const shots=ids.map(id=>({id,links:[],duration:2,transfer:[0,2],text:id}))
  const registry={origin:ids[0],reels:[{ids,label:'Test'}],shots}
  const image={duration:2,currentTime:.6,videoWidth:320,videoHeight:148,readyState:3,
    paused:false,pause(){this.paused=true},removeAttribute(){},load(){}}
  const media={video:{image,dispose(){}}}
  const screen={onAfterRender(){},material:{uniforms:{film:{value:media.video}}}}
  const sign={c:{fillText(){},fillRect(){}},map:{}}
  const room={rig:{screen},changer:{slip:sign,brass:sign}}
  let target=null
  const bench=filmBench({},registry,room,{getRenderTarget:()=>target},media,{
    thread(){image.paused=bench.stats.held},read:async()=>{throw Error('unavailable')},record(){}})
  t.after(()=>bench.close())
  assert.equal((await bench.control('bogus','play')).state,'unavailable')
  let state='waiting'
  const ready=bench.control(ids[0],'hold').then(r=>state=r.state)
  await flush()
  bench.rendered()
  assert.equal(state,'waiting')
  assert.equal(image.paused,true)
  screen.onAfterRender()
  bench.rendered()
  await ready
  assert.equal(state,'held')
  assert.equal((await bench.control(ids[0],'release')).state,'released')
  assert.equal(image.paused,false)
  const playing=bench.control(ids[0],'play').then(r=>state=r.state)
  await flush()
  screen.onAfterRender()
  bench.rendered()
  await flush()
  assert.equal(state,'held','a stationary playhead cannot confirm playback')
  target={}
  image.currentTime=.7
  screen.onAfterRender()
  bench.rendered()
  await flush()
  assert.equal(state,'held','reflection draw alone cannot confirm playback')
  target=null
  screen.onAfterRender()
  bench.rendered()
  await playing
  assert.equal(state,'playing')
  const stale=bench.control(ids[1],'play')
  bench.releaseGuide()
  assert.equal((await stale).state,'interrupted')
  assert.equal((await bench.control(ids[1],'play')).state,'unavailable')
  assert.equal(bench.stats.active,ids[0])
})
