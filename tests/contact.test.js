import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {contacts} from '../walk/contact.js'
import {
  checkTurn,clockOrder,comparisons,evidence,heardOnAnyChannel,missionIndex
} from '../walk/mission.js'

const frame=id=>'record-photo-as11-'+id
const shadow=frame('40-5930')
const unheard=()=>false

test('24 frame comparisons carry separately dated turns and recovered tape intervals',()=>{
  const pairs=comparisons.filter(v=>v.frame)
  assert.equal(pairs.length,24)
  assert.equal(new Set(pairs.map(v=>v.frame)).size,24)
  assert.equal(new Set(pairs.map(v=>v.met)).size,19)
  const {choose,probes}=missionIndex([],()=>assert.fail())
  assert.equal([...probes.values()].flat().filter(r=>r.kind==='fallback').length,281)
  const orders={before:0,within:0,after:0}
  for(const v of pairs){
    const photo='record-'+v.frame
    const proof=evidence(v,photo)
    assert.equal(choose([photo],unheard),v)
    assert.equal(proof.exposureMET,null)
    assert.equal(proof.relation,'thematic')
    assert.equal(proof.transcript.uncertainty,1)
    assert.equal(proof.tape.uncertainty,2.5)
    orders[proof.order]++
  }
  assert.deepEqual(orders,{before:7,within:14,after:3})
  const cue=choose([shadow],unheard)
  assert.deepEqual(evidence(cue,shadow),{
    relation:'thematic',order:'before',event:[392853,401953],exposureMET:null,
    tape:{start:369844.8,end:369846.592,channel:'HR1.15 CAPCOM R',uncertainty:2.5},
    transcript:{met:369844,uncertainty:1,page:317,role:'LMP',excerpt:'Watch your shadow out there.'}
  })
  assert.equal(choose([frame('36-5310'),shadow],unheard),undefined)
})

test('a printed turn can contain a much later phrase, but an adjacent turn cannot substitute',()=>{
  const v=comparisons.find(v=>v.frame==='photo-as11-44-6696')
  assert.ok(v.start-v.met>64)
  checkTurn(v)
  for(const bad of [{met:v.end},{bound:v.start},{printed:''},{channel:'HR1.16 A'},{start:v.start+1},
    {uncertainty:NaN},{sha:'bad'},{end:Infinity}])
    assert.throws(()=>checkTurn({...v,...bad}),/Unverified tape/)
  assert.equal(clockOrder(v), 'unknown')
  assert.equal(clockOrder(v,[v.end+2,702186]), 'uncertain')
  assert.equal(clockOrder(v,[v.start-3,v.end+3]), 'within')
})

const points=[frame('38-5560'),frame('39-5737'),frame('39-5806'),frame('39-5807'),shadow]
const point=i=>({id:points[i],point:new T.Vector3(8,1,0),normal:new T.Vector3(0,0,1)})
const crater={
  id:'radio-1-15-370200-5246464',anchor:0,photos:[0,1,2,3],relation:'thematic',
  motif:'Craters',note:'',channel:'HR1.15 CAPCOM R',sha:'a'.repeat(64),uncertainty:2.5,
  start:370527.904,end:370530.944,met:370516,page:321,role:'CDR',
  printed:'football-field sized crater',heard:'football field size crater'
}
const rocks={
  id:'radio-1-14-370200-6059520',anchor:1,photos:[0,1,2],relation:'thematic',preference:[0,2],
  motif:'Lunar rocks',note:'',channel:'HR1.14 CAPCOM L',sha:'b'.repeat(64),uncertainty:2.5,
  start:370578.72,end:370581.6,met:370562,page:321,role:'LMP',
  printed:'every variety of rock you could find',heard:'every variety of rock you could find'
}

test('SigLIP 2 breaks ties after the inscription, playback memory, clock and shared subject',()=>{
  const {choose}=missionIndex([crater,rocks],point)
  assert.equal(choose([points[2]],unheard),rocks)
  assert.equal(choose([points[0]],unheard),crater)
  assert.equal(choose([points[2],points[3]],unheard),crater)
  const played=id=>id==='radio-2-16-370200-6060032'
  assert.equal(choose([points[2]],v=>heardOnAnyChannel(v.id,played)),crater)
  const launch={
    ...rocks,id:'radio-1-15-0-3442176',channel:'HR1.15 CAPCOM R',start:215.136,end:218.72,
    met:216,page:4,heard:'gave me a window',printed:'Yes. They finally gave me a window to look out.'
  }
  assert.equal(missionIndex([launch,crater],point).choose([points[2]],unheard),crater)
  for(const bad of [{preference:[4]},{met:370517},{page:3210},{heard:'unrelated'},{printed:'unrelated'}])
    assert.throws(()=>missionIndex([{...crater,...bad}],point),/Unverified image/)
})

test('the moving easel carries the quotation through playback and stays quiet after it',async t=>{
  const text=[],events=[],captions=[],reads=[]
  const context={save(){},restore(){},translate(){},fillRect(){},fillText(s){text.push(s)}}
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
  const graph={connect(){},disconnect(){},start(){},stop(){}}
  const gain={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}}
  const ctx={currentTime:0,state:'running',createGain:()=>({...graph,gain}),
    createBufferSource:()=>graph,async decodeAudioData(){return {duration:1.85,getChannelData:()=>new Float32Array(64).fill(.05)}}}
  const vault={manifest:'fixture',stats:{active:[shadow]},lifting:true,point,
    root:new T.Group(),easel:new T.Group()}
  const controls={record:(type,data)=>events.push({type,data}),describe:s=>captions.push(s),
    issue:assert.fail,read:async (url,hash)=>{reads.push([url,hash])}}
  const links=contacts(vault,{schema:1,platesSha:'fixture',voices:[crater]},controls)
  links.init(ctx,{source:()=>({move(){},active(){}})})
  links.interrupt=links.complete=()=>{}
  const update=t=>{ctx.currentTime=t;links.update({position:new T.Vector3(8,1,0)},false)}
  const hit={id:shadow,index:4}
  links.touch(hit)
  update(0);update(.89)
  assert.equal(reads.length,0)
  update(.91)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(reads.length,1)
  assert.equal(reads[0][0],'/loops/media/radio-1-15-369600-3916800')
  assert.equal(reads[0][1],comparisons[0].sha)
  assert.equal(events[0].type,'association')
  assert.equal(events[0].data.photo,shadow)
  assert.equal(events[0].data.transcript.met,369844)
  assert.equal(events[0].data.order,'before')
  assert.match(captions[0],/102:44:04\.800 ±2\.5s/)
  assert.ok(text.includes('“Watch your shadow out there.”'))
  assert.ok(text.includes('RADIO BEFORE PHOTO'))
  graph.onended()
  links.touch(hit)
  update(5);update(7)
  assert.equal(links.stats.count,1)
  assert.equal(links.stats.playing,null)
})

test('a line goes on behind whoever walks on, and fades when they leave the room',async t=>{
  const context={save(){},restore(){},translate(){},fillRect(){},fillText(){}}
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
  const fades=[],graph={connect(){},disconnect(){},start(){},stop(){}}
  const gain={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime:(...a)=>fades.push(a),cancelScheduledValues(){}}
  const ctx={currentTime:0,state:'running',createGain:()=>({...graph,gain}),
    createBufferSource:()=>graph,async decodeAudioData(){return {duration:1.85,getChannelData:()=>new Float32Array(64).fill(.05)}}}
  const vault={manifest:'fixture',stats:{active:[shadow]},lifting:true,point,root:new T.Group(),easel:new T.Group()}
  const links=contacts(vault,{schema:1,platesSha:'fixture',voices:[crater]},{record(){},describe(){},issue:assert.fail,read:async()=>{}})
  links.init(ctx,{source:()=>({move(){},active(){}})})
  links.interrupt=links.complete=()=>{}
  const update=(t,x)=>{ctx.currentTime=t;links.update({position:new T.Vector3(x,1,0)},false)}
  links.touch({id:shadow,index:4});update(1,8);update(2,8)
  await new Promise(resolve=>setImmediate(resolve))
  update(2.1,40);assert.ok(links.busy&&!fades.length)
  update(2.2,6.4);assert.deepEqual(fades,[[0,2.2,.3]],'no word is cut')
  update(2.9,5);assert.ok(links.busy&&fades.length===1)
  update(3.5,9);assert.ok(!links.busy,'coming back finds the room quiet')
})

test('a line asked for by an exhibit plays although it was heard before, and says when it has ended',async t=>{
  const context={save(){},restore(){},translate(){},fillRect(){},fillText(){}}
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
  const nodes=[],moves=[],captions=[],done=[]
  const gain={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}}
  const ctx={currentTime:0,state:'running',createGain:()=>({connect(){},disconnect(){},gain}),
    createBufferSource(){const n={connect(){},disconnect(){},start(){},stop(){}};nodes.push(n);return n},async decodeAudioData(){return {duration:5.12,getChannelData:()=>new Float32Array(64).fill(.05)}}}
  const vault={manifest:'fixture',stats:{active:[]},lifting:false,point,root:new T.Group(),easel:new T.Group()}
  const links=contacts(vault,{schema:1,platesSha:'fixture',voices:[crater]},
    {record(){},describe:s=>captions.push(s),issue:assert.fail,read:async()=>{},memory:{has:()=>true}})
  links.init(ctx,{source:()=>({move:p=>moves.push(p),active(){}})})
  let stopped=0
  links.interrupt=()=>stopped++;links.complete=id=>done.push(id)
  const id='radio-2-13-370200-7001088',ended=links.cue(id,[20,1.6,3.6])
  // Walking on past a print must not cancel it while it loads.
  links.update({position:new T.Vector3(30,1,3.6)},true)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(links.stats.playing,id)
  assert.deepEqual(moves,[[20,1.6,3.6]])
  assert.equal(stopped,1,'the room radio makes way')
  assert.match(captions[0],/one in the command module.*CMP.*102:57:19.*scan page 322/)
  nodes[0].onended()
  assert.equal(await ended,true)
  assert.deepEqual(done,[id])
  assert.equal(links.stats.playing,null)
  // Interrupted, it reports that it was not heard to the end.
  const again=links.cue(id,[20,1.6,3.6])
  await new Promise(resolve=>setImmediate(resolve))
  links.stop();nodes[1].onended()
  assert.equal(await again,false)
  assert.equal(await links.cue('radio-9-99-0-0',[0,0,0]),false)
})
