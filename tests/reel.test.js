import test from 'node:test'
import assert from 'node:assert/strict'
import {reel} from '../walk/reel.js'

// An audio clock that is moved by hand, and cuts that say where they start.
function room({late=0}={}){
  const started=[],asked=[]
  const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}})
  const ctx={currentTime:10,createGain:()=>({gain:param(),connect(){},disconnect(){}}),
    createBufferSource:()=>({connect(){},disconnect(){},start(at,offset,span){started.push({at,offset,span,buffer:this.buffer,node:this})},stop(t){this.stopped=t}}),
    async decodeAudioData(bytes){return {numberOfChannels:1,duration:bytes.seconds,getChannelData:()=>new Float32Array(32).fill(bytes.loud)}}}
  const bus={input:{},on:null,level:null,active(v){bus.on=v},balance(a){bus.level=a[0]}}
  const head={async cut(id,code,signal){
    asked.push(id);if(late)await new Promise(r=>setTimeout(r,late));signal.throwIfAborted()
    const [tile,loud]=lengths[id];return {bytes:{seconds:tile+1105/16000+.01,loud}}
  }}
  return {ctx,bus,head,started,asked,output:()=>({context:ctx,bus})}
}
const lengths={a:[2,.1],b:[1.5,.4],c:[3,.2],x:[1,.1]}
const s={code:'HR1.20',seconds:6.5,cuts:[{id:'a',at:0},{id:'b',at:2},{id:'c',at:3.5}]}
test('the cuts of a stretch lie end to end on their own samples',async()=>{
  const r=room(),tape=reel(r.head,r)
  assert.equal(await tape.play(s),true)
  // Every cut lies where it was, and reaches two thousandths of a second into its neighbours:
  // the coder rings there, and an edge without its ringing ticks. Nothing comes before the first.
  const ring=n=>1105/16000-n.offset
  assert.deepEqual(r.started.map(n=>+(n.at+ring(n)-10.04).toFixed(6)),[0,2,3.5])
  assert.deepEqual(r.started.map(n=>+Math.abs(ring(n)).toFixed(6)),[0,.002,.002])
  assert.deepEqual(r.started.map(n=>+(n.span-ring(n)).toFixed(6)),[2.002,1.502,3.002])
  assert.equal(r.bus.on,true);assert.ok(Math.abs(r.bus.level-.4)<1e-6,'one volume, set by the loudest cut')
  r.ctx.currentTime=12.54;assert.ok(Math.abs(tape.seconds-2.5)<1e-9)
  r.started[2].node.onended();assert.equal(tape.playing,false);assert.equal(r.bus.on,false)
})
test('it can be joined at a later cut, and it is fetched only once',async()=>{
  const r=room(),tape=reel(r.head,r)
  await tape.load(s);await tape.play(s,1)
  assert.deepEqual(r.asked,['a','b','c']);assert.deepEqual(r.started.map(n=>+(n.at+1105/16000-n.offset-10.04).toFixed(6)),[0,1.5])
  assert.ok(Math.abs(tape.seconds-2)<.05)
  tape.halt();assert.equal(tape.playing,false);assert.ok(r.started.every(n=>n.node.stopped>=10))
})
test('whoever stops while it is still loading hears nothing',async()=>{
  const r=room({late:5}),tape=reel(r.head,r),first=tape.play(s);tape.halt()
  assert.equal(await first,false);assert.equal(r.started.length,0)
})
// The same on a slow line: each cut arrives when the test says so.
function line(){
  const r=room(),come={},cut=r.head.cut;r.head.cut=async(...a)=>{const got=cut(...a);got.catch(()=>{});await new Promise((yes,no)=>{come[a[0]]=(ok=true)=>(ok?yes():no(Error('offline')))});return got}
  return {...r,rest:()=>new Promise(r=>setTimeout(r)),async arrive(id,ok){come[id](ok);await new Promise(r=>setTimeout(r))}}
}
const long={code:'HR1.20',seconds:14,cuts:[{id:'a',at:0},{id:'b',at:2},{id:'c',at:3.5},{id:'d',at:8},{id:'e',at:11}]};lengths.d=[3,.3];lengths.e=[3,.6]
const rings=(r,n)=>+(n.at+1105/16000-n.offset-10.04).toFixed(6)
test('the voice begins as soon as its first seconds are here, and each later cut takes its own place',async()=>{
  const r=line(),tape=reel(r.head,r);let begun=null;const go=tape.play(long).then(ok=>{begun=ok});await r.rest()
  assert.deepEqual(r.asked,['a','b','c','d','e'],'all of them are asked for at once');for(const id of ['c','a','d'])await r.arrive(id);assert.equal(begun,null);assert.equal(tape.ready(long),false)
  await r.arrive('b');await go;assert.equal(begun,true);assert.ok(tape.ready(long));assert.deepEqual(r.started.map(n=>rings(r,n)),[0,2,3.5,8]);assert.ok(Math.abs(r.bus.level-.4)<1e-6)
  r.ctx.currentTime=19;await r.arrive('e');assert.equal(rings(r,r.started[4]),11);assert.ok(Math.abs(r.bus.level-.6)<1e-6,'and one that is louder does not go over the top')
  r.started[3].node.onended();assert.equal(tape.playing,true);r.started[4].node.onended();assert.equal(tape.playing,false);assert.equal(r.bus.on,false)
})
test('a cut that comes after its second is joined where the tape is by then, or stays unheard',async()=>{
  const r=line(),tape=reel(r.head,r),go=tape.play(long);await r.rest();for(const id of ['a','b','c'])await r.arrive(id);assert.equal(await go,true)
  r.ctx.currentTime=19.04;await r.arrive('d');const d=r.started[3],lead=1105/16000
  assert.ok(d.at>19.04&&d.at<19.1,'one second into it: '+d.at);assert.ok(Math.abs(d.offset-lead-(d.at-18.04))<1e-9,'what it says belongs to that moment');assert.ok(Math.abs(d.at+d.span-21.04-.002)<1e-9)
  r.ctx.currentTime=24.2;await r.arrive('e');assert.equal(r.started.length,4);assert.equal(tape.playing,true,'a pause at its end');r.started[3].node.onended();assert.equal(tape.playing,false)
  // One that never comes leaves a gap, and the tape still ends.
  const q=line(),other=reel(q.head,q),on=other.play(long);await q.rest();for(const id of ['a','b','c'])await q.arrive(id);await on;await q.arrive('d',false);assert.equal(other.playing,true);q.ctx.currentTime=24.8;assert.equal(other.playing,false);assert.equal(q.bus.on,false)
  await q.arrive('e');assert.equal(q.started.length,3)
})
test('it sounds at the second that it was told, and not at all when that is over',async()=>{
  const r=room(),tape=reel(r.head,r);await tape.load(s);assert.equal(await tape.play(s,1,1.5),true)
  assert.ok(Math.abs(r.started[0].at-11.54)<1e-9);assert.ok(Math.abs(tape.seconds-.5)<1e-9,'until then its clock runs up to that second');r.ctx.currentTime=11;assert.ok(Math.abs(tape.seconds-1.46)<1e-9)
  const q=line(),late=reel(q.head,q),go=late.play(s,0,.5);await q.rest();q.ctx.currentTime=11;for(const id of ['a','b','c'])await q.arrive(id);assert.equal(await go,false);assert.equal(q.started.length,0)
})
test('a decoder that has already removed the coder’s lead starts at zero',async()=>{
  const r=room(),plain=r.ctx.decodeAudioData;r.ctx.decodeAudioData=async b=>({...await plain(b),duration:b.seconds-1105/16000-.01})
  const tape=reel(r.head,r);await tape.play(s);assert.ok(r.started.every(n=>n.offset<1e-9))
})
