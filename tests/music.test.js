import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScore,musicLevel} from '../walk/music.js'

const faded=()=>new Promise(done=>setTimeout(done,70))

function player(t){
  const players=[],errors=[],gains=[]
  const original=globalThis.Audio
  t.after(()=>{if(original)globalThis.Audio=original;else delete globalThis.Audio})
  globalThis.Audio=class {
    paused=true
    currentTime=0
    duration=240
    calls=0
    constructor(){players.push(this)}
    play(){this.calls++;this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const ctx={state:'running',currentTime:0,
    createMediaElementSource:()=>({connect(){}}),
    createGain(){
      const gain={value:1,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}}
      gains.push(gain)
      return {gain,connect(){}}
    }}
  const score=createScore(ctx,e=>errors.push(e))
  async function tick(room,advance=0,mix=1){
    ctx.currentTime+=advance
    score.update(room,mix)
    await Promise.resolve()
    score.update(room,mix)
    return score.snapshot()
  }
  return {ctx,players,errors,score,gains,tick}
}

test('music streams on demand and remembers each room across fades, pauses and interruptions',async t=>{
  const {ctx,players,score,gains,tick}=player(t)
  await tick('Shadow')
  score.enable(true)
  ctx.state='suspended'
  await tick('Shadow')
  assert.equal(players.length,0)
  ctx.state='running'
  const first=await tick('Shadow')
  assert.ok(first.gain>.1&&first.gain<.12)
  const [shadow]=players
  shadow.currentTime=73
  await tick('The Photographs')
  assert.equal(gains[1].value,0)
  assert.ok(gains[2].value>0)
  assert.ok(!shadow.paused)
  assert.equal((await tick('Shadow',.4)).position,73)
  await tick('The Descent',.5)
  assert.ok(players[1].paused)
  await tick('The Descent',4)
  assert.ok(shadow.paused)
  for(const room of ['The First Step','Investigations'])await tick(room)
  assert.equal(new Set(players.map(p=>p.src)).size,5)
  assert.equal((await tick('Investigations',0,0)).gain,0)
  score.pause()
  assert.ok(players.every(p=>p.paused))
  assert.equal((await tick('Shadow')).position,73)
  score.enable(false)
  assert.equal(score.snapshot().level,0)
  await tick('Shadow')
  assert.ok(!shadow.paused,'it fades before it stops')
  await faded()
  assert.ok(players.every(p=>p.paused))
})

test('a long stay has soft endings and varied rests counted only in that room',async t=>{
  const {players,score,tick}=player(t)
  score.enable(true)
  await tick('Shadow')
  const [p]=players
  for(const seconds of [18,32,46,18]){
    p.currentTime=238
    assert.equal((await tick('Shadow',238)).gain,0)
    p.ended=true
    p.onended()
    assert.equal((await tick('Shadow')).gap,seconds)
    await tick('Investigations')
    assert.equal((await tick('Shadow',100)).gap,seconds)
    assert.equal((await tick('Shadow',seconds-.1)).playing,false)
    const s=await tick('Shadow',.2)
    assert.ok(s.playing&&s.position===0&&s.gain>0)
  }
})

test('user activation retries autoplay once, failed media cannot block other rooms',async t=>{
  const {players,errors,score,tick}=player(t)
  score.enable(true)
  const play=Audio.prototype.play
  Audio.prototype.play=async function(){this.calls++;throw {name:'NotAllowedError'}}
  await tick('Shadow')
  await tick('Shadow',10)
  assert.equal(players[0].calls,1)
  Audio.prototype.play=play
  score.gesture()
  assert.ok((await tick('Shadow')).playing)
  players[0].onerror()
  for(let i=0;i<10;i++)assert.ok((await tick('Shadow')).failed)
  assert.equal(players[0].calls,2)
  assert.equal(errors.length,1)
  assert.ok((await tick('Investigations')).playing)
})

test('music that did not come once is asked for again after a minute, and only one line tells of it',async t=>{
  const {players,errors,score,tick}=player(t);let loads=0
  Audio.prototype.load=function(){++loads}
  score.enable(true);await tick('Shadow');players[0].onerror();assert.ok((await tick('Shadow',59)).failed);assert.equal(loads,0)
  players[0].paused=true;assert.ok((await tick('Shadow',2)).playing);assert.equal(loads,1)
  players[0].onerror();assert.ok((await tick('Shadow',30)).failed);assert.ok((await tick('Shadow',31)).playing);assert.equal(loads,2);assert.equal(errors.length,1)
})

test('resuming after blocked autoplay retries in the gesture, before the next frame',async t=>{
  const {players,score,tick}=player(t)
  score.enable(true)
  const play=Audio.prototype.play
  Audio.prototype.play=async function(){throw {name:'NotAllowedError'}}
  await tick('Shadow')
  score.pause()
  Audio.prototype.play=play
  score.gesture('Shadow')
  assert.equal(players[0].calls,1)
  assert.ok((await tick('Shadow')).playing)
  score.enable(false)
  score.gesture('Shadow')
  await faded()
  assert.ok(players[0].paused)
})

test('a slow context resume keeps the gesture-authorised player alive',async t=>{
  const {ctx,players,score,tick}=player(t)
  score.enable(true)
  ctx.state='suspended'
  const {promise,resolve}=Promise.withResolvers()
  score.gesture('Shadow',promise)
  await tick('Shadow')
  assert.equal(players[0].paused,false)
  ctx.state='running'
  resolve()
  assert.ok((await tick('Shadow')).gain>0)
  assert.equal(players[0].calls,1)
  ctx.state='suspended'
  await tick('Shadow')
  assert.equal(players[0].paused,true)
})

test('leaving during play startup discards delayed failures',async t=>{
  const {players,errors,score,tick}=player(t)
  score.enable(true)
  const play=Audio.prototype.play
  let reject
  Audio.prototype.play=()=>new Promise((_,fail)=>{reject=fail})
  await tick('Shadow')
  Audio.prototype.play=play
  await tick('The First Step')
  assert.ok(players[0].paused)
  reject(new Error('late'))
  assert.ok((await tick('Shadow')).playing)
  assert.deepEqual(errors,[])
})

test('exhibits and requested tapes take priority over voice, radio and the score',()=>{
  const guide={connected:true,talking:true},radio={playing:'cut'}
  assert.equal(musicLevel(true,guide,radio),0)
  assert.equal(musicLevel(false,{...guide,recording:true},radio),0)
  assert.equal(musicLevel(false,guide,radio),.08)
  assert.equal(musicLevel(false,{connected:true},radio),.25)
  assert.equal(musicLevel(false,null,radio),.5)
  assert.equal(musicLevel(false,null,{pending:'cut'}),.5)
  assert.equal(musicLevel(false),1)
})
