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
test('a decoder that has already removed the coder’s lead starts at zero',async()=>{
  const r=room(),plain=r.ctx.decodeAudioData;r.ctx.decodeAudioData=async b=>({...await plain(b),duration:b.seconds-1105/16000-.01})
  const tape=reel(r.head,r);await tape.play(s);assert.ok(r.started.every(n=>n.offset<1e-9))
})
