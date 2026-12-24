// The wait for the Moon: who shares a picture with whom, who does the sums, and that they are the same
// wherever they are done.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Worker as Thread} from 'node:worker_threads'
import {breath} from '../walk/moon/index.js'
import {pieces} from '../walk/moon/make.js'
import {sums} from '../walk/moon-sums.js'
import {moon} from './robot-moon.mjs'

// A clock that only work and pictures move.
function clock(picture,hurry){
  const c={t:0,pictures:0,at:[]};c.next=breath({hurry,now:()=>c.t,frame:async()=>{c.pictures++;c.at.push(c.t);c.t+=picture}})
  c.steps=async(n,ms)=>{for(let i=0;i<n;i++){c.t+=ms;await c.next()}}
  return c
}
test('nobody who only looks round feels that the Moon is built, and nobody who waits for it waits for pictures',async()=>{
  // Until now 110 small steps cost 110 pictures, whoever waited.
  const calm=clock(16,()=>false);await calm.steps(110,5);assert.equal(calm.pictures,110)
  const quick=clock(16,()=>true);await quick.steps(110,5);assert.ok(quick.pictures<=28,String(quick.pictures));assert.ok(quick.t<110*21/1.9)
  // Below eight milliseconds nobody pauses, not even where a picture takes one.
  const short=clock(1,()=>true);await short.steps(7,1);assert.equal(short.pictures,0);await short.steps(1,1);assert.equal(short.pictures,1)
  // Where a picture takes half a second, one of them comes at least every quarter of a second.
  const slow=clock(600,()=>true);await slow.steps(200,10);const between=slow.at.slice(2).map((t,i)=>t-slow.at[i+1]-600);assert.ok(between.length>4&&between.every(ms=>ms===250),String(between))
  // A step that takes long is followed by a picture at once.
  const long=clock(16,()=>true);await long.steps(5,400);assert.equal(long.pictures,5)
})
test('the button may be pressed half way',async()=>{
  let hurry=false;const c=clock(100,()=>hurry);await c.steps(20,2);assert.equal(c.pictures,20);hurry=true;await c.steps(50,2);assert.equal(c.pictures,21);hurry=false;await c.steps(5,2);assert.equal(c.pictures,26)
})

const views=(v,n='')=>ArrayBuffer.isView(v)?[[n,v]]:v&&typeof v==='object'?Object.entries(v).flatMap(([k,x])=>views(x,n+'.'+k)):[[n,v]]
function digest([name,value]){
  const h=createHash('sha256');for(const [n,a] of views(value)){h.update(n+a?.constructor?.name+a?.length);h.update(ArrayBuffer.isView(a)?new Uint8Array(a.buffer,a.byteOffset,a.byteLength):String(a))}
  return [name,h.digest('hex')]
}
const all=Object.fromEntries([...pieces()].map(digest)),names=['ground','near','wide','far','coarse','fine','earth']
// A worker of Node with worker.js in it. 'breaks' says which one falls over, and after how many pieces.
function crew(breaks=()=>Infinity){
  const log={asked:[],now:0,most:0}
  log.Worker=function(url){
    let left=Infinity
    const thread=new Thread(new URL('data:text/javascript,'+encodeURIComponent(`import {parentPort} from 'node:worker_threads'
globalThis.onmessage=null
globalThis.postMessage=(data,list)=>parentPort.postMessage(data,list)
await import(${JSON.stringify(String(url))})
parentPort.on('message',data=>globalThis.onmessage({data}))`)))
    log.most=Math.max(log.most,++log.now)
    const hand={postMessage(name){log.asked.push(name);left=breaks(name);thread.postMessage(name)},terminate(){log.now--;thread.terminate()}}
    // What is still on its way when it has fallen over comes too late.
    thread.on('message',data=>{if(left>0){left--;hand.onmessage({data})}else if(left===0){left=-1;hand.onerror({})}})
    return hand
  }
  return log
}
async function staffed(log,run){globalThis.Worker=log.Worker;try{return await run()}finally{delete globalThis.Worker}}

test('two workers make the same ground, stones, soil and Earth as one, byte for byte',async()=>{
  assert.deepEqual(Object.keys(all),names)
  const c=crew(),{list,left}=await staffed(c,()=>sums(8));assert.deepEqual([left,c.asked,c.most,c.now],[[],['land','soil'],2,0]);assert.deepEqual(Object.fromEntries(list.map(digest)),all);assert.equal(list.length,7)
  // With two cores they work one after the other.
  const d=crew(),alone=await staffed(d,()=>sums(2));assert.deepEqual([alone.left,d.asked,d.most],[[],['land','soil'],1]);assert.deepEqual(Object.fromEntries(alone.list.map(digest)),all)
  // A page that is older than its worker asks for everything with a 0.
  assert.deepEqual([...pieces(0)].map(p=>p[0]),names)
})
test('what a worker does not bring is asked for again with the next try, and nothing else is',async()=>{
  const c=crew(name=>name==='soil'?1:Infinity),first=await staffed(c,()=>sums(8));assert.deepEqual(first.left,['soil']);assert.deepEqual(first.list.map(p=>p[0]),['ground','near','wide','far','earth']);assert.equal(c.now,0)
  const d=crew(),second=await staffed(d,()=>sums(8,Promise.resolve(first)));assert.deepEqual(d.asked,['soil']);assert.deepEqual(second.left,[]);assert.deepEqual(Object.fromEntries(second.list.map(digest)),all)
  // Where no worker can be had at all, everything is left for the page.
  assert.deepEqual(await sums(8),{list:[],left:['land','soil']})
})
test('a worker that says nothing for half a minute is given up, and one that is only slow is not',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});const hands=[],ended=[],calm=()=>new Promise(setImmediate);let made
  await staffed({Worker:function(){const hand={postMessage(name){hand.name=name},terminate(){ended.push(hand.name)}};hands.push(hand);return hand}},async()=>{
    void sums(8).then(all=>{made=all});await calm();assert.deepEqual(hands.map(h=>h.name),['land','soil'])
    for(let i=0;i<3;i++){t.mock.timers.tick(20_000);hands[0].onmessage({data:['piece '+i,1]})}
    assert.deepEqual(ended,['soil']);await calm();assert.equal(made,undefined)
    hands[0].onmessage({data:null});await calm();assert.deepEqual([made.list.length,made.left,ended],[3,['soil'],['soil','land']])
    t.mock.timers.tick(90_000);assert.equal(ended.length,2)
  })
})
test('a worker that fails is replaced by the page, and the Moon still opens on the same ground',async()=>{
  const walk=new URL('../walk',import.meta.url).pathname,c=crew(name=>name==='land'?2:Infinity),site=await staffed(c,()=>sums(8))
  assert.deepEqual(site.left,['land'])
  const [whole,broken,none]=[await moon('_site',{walk}),await moon('_site',{walk,link:{site}}),await moon('_site',{walk,link:{site:{list:[],left:[undefined]}}})]
  for(const m of [broken,none])for(let x=-90;x<=90;x+=7.3)for(let z=-90;z<=90;z+=7.3)assert.equal(m.world.ground.height(x,z),whole.world.ground.height(x,z))
})
test('the sums begin beside the scripts, and the museum hurries only for somebody who waits',()=>{
  const code=readFileSync(new URL('../walk/outside.js',import.meta.url),'utf8');assert.ok(code.indexOf('site=sums(')<code.indexOf('coming=bring()'))
  const line=/\n\s*const hurry=(.+)\n/.exec(code)[1],ask=o=>new Function('pressed','card','chosen','letters','ahead','stood','return ('+line+')()')(!!o.pressed,o.card??'',o.chosen??'',o.letters??'',o.ahead??0,o.stood??0)
  assert.equal(ask({}),false);assert.equal(ask({stood:1.5}),false,'who only passes the photograph')
  for(const who of [{pressed:1},{card:'x'},{chosen:'x'},{letters:'x'},{ahead:3},{stood:2.1}])assert.equal(ask(who),true)
  // It is handed over as a question, and asked again at every step.
  assert.match(code,/openMoon\(\{\.\.\.kit,site,hurry,/)
})
