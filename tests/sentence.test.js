import test from 'node:test'
import {opens} from '../walk/firststep.js'
import assert from 'node:assert/strict'
import {copies,count,red,held,first,later,span,lane,handover,crowd,choir,shelf,budget,passage,seconds,rounds} from '../walk/sentence.js'

const param=()=>({value:0,events:[],setValueAtTime(v,t){this.value=v;this.events.push([v,t])},linearRampToValueAtTime(v,t){this.events.push([v,t])},
  setTargetAtTime(v){this.value=v},cancelScheduledValues(){}})
function audio(rate=8000){
  const started=[]
  const node=more=>({connect(){},disconnect(){},...more})
  const ctx={currentTime:0,sampleRate:rate,started,
    createGain:()=>node({gain:param()}),createStereoPanner:()=>node({pan:param()}),
    createBiquadFilter:()=>node({frequency:param(),Q:param()}),
    createBuffer(channels,length){
      const data=new Float32Array(length)
      return {duration:length/rate,numberOfChannels:channels,length,getChannelData:()=>data}
    },
    createBufferSource(){
      const n=node({onended:null,start(at,offset){n.at=at;n.offset=offset;n.end=at+n.buffer.duration-offset;started.push(n)},
        stop(at){n.stopped=at;n.end=Math.min(n.end,at)}})
      return n
    },
    async decodeAudioData(bytes){
      const length=Math.round(bytes.seconds*rate),b=ctx.createBuffer(1,length),d=b.getChannelData(0)
      for(let i=0;i<length;i++)d[i]=.2*Math.sin(i*.3)
      return b
    },
    destination:null}
  ctx.destination={context:ctx,connect(){},disconnect(){}}
  return ctx
}
const angle=i=>(i-red)*2*Math.PI/count
const targets=Array.from({length:count},(_,i)=>({x:4.8*Math.sin(angle(i)),z:-9.6+4.8*Math.cos(angle(i)),s:Math.sin(angle(i)),c:Math.cos(angle(i))}))
const rows=Array.from({length:count},(_,i)=>({code:'T'+i,
  clips:copies[i]==='-'||copies[i]==='n'?[]:[{id:'c'+i,start:20,end:32,speech:true},{id:'d'+i,start:44,end:55,speech:i===red}]}))

async function stand(){
  const ctx=audio(),stats={}
  let reads=0
  const ring=choir({rows,targets,stats,read:async c=>{reads++;return {seconds:c.end-c.start}},open:async()=>({context:ctx,destination:ctx.destination})})
  await ring.engage()
  // Audio time moves in steps of a frame. Ended sources report it, as a browser does.
  async function run(seconds,i,where='hold'){
    const until=ctx.currentTime+seconds
    while(ctx.currentTime<until-1e-9){
      const r=where==='hold'?6.2:7.6
      ring.stand(where,i)
      ring.update({x:Math.sin(angle(i))*r,z:-9.6+Math.cos(angle(i))*r},{x:Math.cos(angle(i)),z:-Math.sin(angle(i))})
      ring.report()
      for(const n of ctx.started)if(!n.over&&n.end<=ctx.currentTime){n.over=true;n.onended?.()}
      await new Promise(setImmediate)
      ctx.currentTime+=1/30
    }
  }
  return {ctx,stats,ring,run,get reads(){return reads}}
}

test('every dial holds one of the two copies, or says plainly that it has neither',()=>{
  assert.equal(copies.length,count)
  assert.equal([...copies].filter(k=>k==='-').length,6,'six dials have no tape for this minute')
  for(let i=0;i<count;i++){
    const w=held(i)
    if(copies[i]==='-'){assert.equal(w,null);continue}
    assert.equal(w.from,copies[i]==='b'?later:first)
    assert.ok(w.length>=span-1e-9&&w.length<4.5)
  }
  assert.equal(held(red).kind,'a')
  assert.ok(held(38,true).from<held(38).from,'the busy desk gets its whole remark the second time')
  assert.equal(held(38,true).to,held(38).to)
  for(const i of crowd)assert.match(copies[i],/[ab]/)
  assert.equal(seconds,23)
  assert.ok(passage.from<passage.step&&passage.back<passage.surface&&passage.surface<passage.end)
})

test('the ring has three distances, with a step of slack between them',()=>{
  assert.equal(lane(5.3),'near');assert.equal(lane(6.2),'hold');assert.equal(lane(7.9),'all');assert.equal(lane(9.5),'all')
  assert.equal(lane(5.0),null);assert.equal(lane(10),null);assert.equal(lane(NaN),null)
  assert.equal(lane(5.65),'hold');assert.equal(lane(5.65,'near'),'near')
  assert.equal(lane(6.93),'all');assert.equal(lane(6.93,'hold'),'hold');assert.equal(lane(6.87,'all'),'all')
})

test('a step sideways keeps the place in the sentence',async()=>{
  assert.equal(handover(1.2,3),1.2)
  assert.equal(handover(2.95,3),null);assert.equal(handover(-1,3),null);assert.equal(handover(3.6,3),null)
  const v=await stand()
  await v.run(1.6,red)
  const before=v.ring.at()-first
  assert.ok(before>.8,'the sentence is under way')
  await v.run(.4,red+2)
  const [node]=v.ctx.started.slice(-1)
  assert.ok(Math.abs(node.offset-before)<.12,'the next tape enters where this one was')
  assert.ok(Math.abs(v.ring.at()-later-before-.4)<.12,'on its own clock')
  assert.equal(v.ring.voices.filter(x=>!x.leaving).length,1)
  assert.equal(v.stats.lead,'T'+(red+2));assert.equal(v.stats.mode,'hold')
})

test('one dial says it three times and then leaves the visitor alone',async()=>{
  const v=await stand()
  await v.run(5,red)
  assert.equal(v.stats.passes,1);assert.ok(v.stats.playing)
  await v.run(9.5,red)
  assert.equal(v.stats.passes,rounds);assert.ok(v.stats.resting);assert.ok(!v.stats.playing)
  const heard=v.ctx.started.length
  await v.run(10,red)
  assert.equal(v.ctx.started.length,heard,'silence stays silence')
  v.ring.again();await v.run(1,red)
  assert.equal(v.ctx.started.length,heard+1);assert.ok(v.stats.playing)
})

test('the next time round waits while somebody is talking',async()=>{
  const v=await stand()
  await v.run(1,red)
  v.ring.wait(true);await v.run(9,red)
  assert.equal(v.ctx.started.length,1)
  v.ring.wait(false);await v.run(.5,red)
  assert.equal(v.ctx.started.length,2)
})

test('at the wall twelve tapes speak on their own clocks, and one in the original mix',async()=>{
  const v=await stand()
  await v.run(2.2,red,'all')
  assert.equal(v.stats.mode,'all')
  assert.equal(v.ctx.started.length,crowd.length)
  const early=v.ctx.started.filter((_,k)=>copies[crowd[k]]==='a').map(n=>n.at),late=v.ctx.started.filter((_,k)=>copies[crowd[k]]==='b').map(n=>n.at)
  assert.ok(Math.min(...late)-Math.min(...early)>1.3&&Math.min(...late)-Math.min(...early)<1.42)
  const lamps=new Float32Array(count)
  assert.ok(v.ring.glow(lamps))
  for(const i of [0,4,8,37,45,46,48,51])assert.equal(lamps[i],0,'nothing lights a dial without the sentence')
  v.ring.setDry(true);await v.run(.2,red,'all')
  assert.equal(v.stats.voices.filter(x=>x.gain>0).length,1)
  assert.equal(v.stats.voices.find(x=>x.gain>0).channel,'T'+red)
})

test('an empty dial is silent and does not hold up the next one',async()=>{
  const v=await stand()
  await v.run(1,45)
  assert.equal(v.ctx.started.length,0);assert.ok(!v.stats.playing);assert.equal(v.ring.at(),null)
  await v.run(1,44)
  assert.equal(v.ctx.started.length,1);assert.equal(v.stats.lead,'T44')
})

test('leaving stops every tape and forgets the pass',async()=>{
  const v=await stand()
  await v.run(1.5,red,'all')
  v.ring.stop();v.ring.report()
  assert.ok(v.ctx.started.every(n=>n.stopped!==undefined))
  assert.ok(!v.stats.playing);assert.equal(v.stats.mode,null);assert.equal(v.ring.engaged,false)
})

test('the walk runs one tape on, and the clock is that tape’s own',async()=>{
  const v=await stand()
  const ready=v.ring.tape(()=>({x:0,z:-3}))
  await new Promise(setImmediate)
  for(let k=0;k<20;k++)await new Promise(setImmediate)
  assert.equal(await ready,true)
  await v.run(1.4,red)
  assert.equal(v.stats.mode,'tape');assert.equal(v.stats.lead,'T'+red)
  assert.ok(Math.abs(v.ring.at()-passage.from-1.35)<.08)
  const tapes=v.ctx.started.length
  await v.run(12,30)
  assert.equal(v.stats.mode,'tape','the visitor’s own dial does not interrupt it')
  assert.equal(v.ctx.started.length,tapes,'only the kept sound of HR1.03 plays here')
  await v.run(passage.end-passage.from-12,30)
  assert.equal(v.stats.mode,'after')
  v.ring.rest();await v.run(6,30)
  assert.equal(v.stats.mode,'hold')
  assert.ok(v.stats.resting&&!v.stats.playing,'it stays quiet after the walk')
  await v.run(1,31)
  assert.ok(v.stats.playing,'until they step to another dial')
})

test('decoded sound stays inside its budget and is not fetched twice',async()=>{
  const ctx=audio();let reads=0
  const cuts=shelf(rows,async c=>{reads++;return {seconds:c.end-c.start}},20)
  const all=[...copies].map((_,i)=>i).filter(i=>held(i)&&!held(i).silent)
  for(const i of all.slice(0,12)){const w=held(i);await cuts.take(ctx,i,w.from,w.to)}
  assert.ok(cuts.seconds<=20)
  const again=held(all[11]),before=reads
  await cuts.take(ctx,all[11],again.from,again.to)
  assert.equal(reads,before)
  assert.ok(budget<=60)
})

test('the ring leaves through the exhibits’ own volume, so a spoken guide can lower it',async()=>{
  const {acoustics}=await import('../walk/acoustics.js')
  const made=[]
  const level=(v=0)=>({value:v,setValueAtTime(x){this.value=x},setTargetAtTime(x){this.value=x}})
  const node=more=>{const n={to:[],connect(x){n.to.push(x)},disconnect(){n.to=[]},...more};made.push(n);return n}
  const out=node({name:'out'})
  const ctx={currentTime:1,sampleRate:8000,destination:out,createGain:()=>node({gain:level(1)}),
    createConvolver:()=>node({}),createBiquadFilter:()=>node({frequency:level(),Q:level()}),
    createDelay:()=>node({delayTime:level()}),createStereoPanner:()=>node({pan:level()}),
    createBuffer:(channels,length)=>{const data=Array.from({length:channels},()=>new Float32Array(length));return {getChannelData:c=>data[c]}}}
  const audio=acoustics(ctx)
  // Everything in the museum passes one last gain, which closes on the Moon.
  const [all]=audio.ring.to;assert.deepEqual(all.to,[out])
  audio.guide(.16);assert.equal(audio.ring.gain.value,.16)
  audio.guide(true);assert.equal(audio.ring.gain.value,0)
  audio.guide(false);assert.equal(audio.ring.gain.value,1)
  // The original mix mutes the room, never the recordings themselves.
  audio.dry(true);assert.equal(audio.ring.gain.value,1)
  audio.dispose();assert.deepEqual(audio.ring.to,[])
})

test('walking straight up to a dial hears the sentence before the tape log opens',()=>{
  const near=i=>({lane:'near',index:i})
  assert.equal(opens(false,false,{lane:'hold',index:red},{index:red,passes:3,resting:true}),false)
  assert.equal(opens(false,false,near(red),{index:red,passes:0}),false,'straight in, nothing heard yet')
  assert.equal(opens(false,true,near(red),{index:red,passes:1}),false,'there is time for a step sideways')
  assert.equal(opens(false,true,near(red),{index:red,passes:3,resting:true}),true,'they stayed')
  assert.equal(opens(false,false,near(red),{index:red,passes:1}),true,'they heard it and leaned in')
  assert.equal(opens(false,false,near(red),{index:red+1,passes:2}),false,'that was another dial')
  assert.equal(opens(true,true,near(red+1),{index:-1,passes:0}),true,'an open log stays open along the ring')
  const silent=[...copies].findIndex(k=>'n-'.includes(k))
  assert.equal(opens(false,false,near(silent),{index:-1,passes:0}),true,'a dial without the sentence has only its log')
})
