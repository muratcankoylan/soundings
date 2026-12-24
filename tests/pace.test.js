// What made the frames slow may pass: the museum builds itself, another program is busy. A card that is
// too weak stays so. walk/pace.js has to tell the two apart, and nobody may feel that it tries.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pace} from '../walk/pace.js'

// Frames of 'ms(t,p)' milliseconds until 'end' seconds. Every new size, with its second.
function run(p,ms,end,{from=0,least=.5,each=()=>{}}={}){
  const sizes=[];let t=from,size=p.scale
  while(t<end){const d=ms(t,p);each(t);p.frame(d,least);t+=d/1000;if(p.scale!==size)sizes.push([t,size=p.scale])}
  return sizes
}
const busy=(a,b)=>t=>t>a&&t<b?33.4:16.7

test('four slow seconds do not cost the sharp picture for the rest of the visit',()=>{
  // Until now it stayed at .8 until the page was loaded again.
  const moon=pace({slow:21}),sizes=run(moon,busy(10,14.1),45);assert.deepEqual(sizes.map(s=>s[1]),[.8,1]);assert.ok(sizes[1][0]<44,String(sizes[1][0]))
  // What the rooms had left out comes back as well.
  const rooms=pace({spare:true});run(rooms,busy(4,9),12);assert.equal(rooms.lean,true);run(rooms,()=>16.7,39,{from:12});assert.deepEqual([rooms.lean,rooms.scale],[false,1])
  // Several steps come back one after the other.
  const far=pace({slow:21});run(far,(t,p)=>t<30?8+60*p.scale**2:16.7,140);assert.equal(far.scale,1)
  // Every computer hesitates now and then. That does not take the twenty seconds away again.
  let n=0;const human=pace({slow:21});run(human,busy(10,14.1),16);run(human,()=>++n%900<5?33.4:16.7,60,{from:16});assert.equal(human.scale,1)
  // Nor does it end the try itself.
  const nervous=pace({slow:21});let since=0;run(nervous,busy(10,14.1),16);run(nervous,(t,p)=>p.scale<1||++since>8?16.7:33.4,50,{from:16});assert.equal(nervous.scale,1)
  const measured=pace({slow:21});measured.begin(.7);run(measured,()=>16.7,60,{least:.7});assert.equal(measured.scale,1)
})
test('while the museum builds itself no pixel goes, and a card that is far too slow is helped all the same',()=>{
  const p=pace({spare:true});assert.deepEqual(run(p,busy(0,20),40,{each:t=>{if(t<20)p.rest()}}),[]);assert.equal(p.lean,false)
  // The seconds before anything is judged do not begin anew: slow right after it, it is helped as fast as ever.
  const q=pace({slow:21});run(q,()=>33.4,20,{each:()=>q.rest()});const [[t]]=run(q,(t,p)=>8+30*p.scale**2,40,{from:20});assert.ok(t<=26.1,String(t))
  const weak=pace({slow:21});assert.ok(run(weak,(t,p)=>8+90*p.scale**2,12,{each:()=>weak.rest()}).length>=1)
})
test('a card that is slow at every size is left alone, and the picture is not changed again and again',()=>{
  for(const ms of [33.3,60])for(const how of [{},{spare:true},{slow:21}]){const p=pace(how),sizes=run(p,()=>ms,600);assert.ok(sizes.length<=4,ms+' '+sizes.length);assert.deepEqual([p.lean,p.scale],[false,1])}
  // Where fewer pixels help, larger pictures are tried ever more rarely, for two seconds each.
  for(const more of [25,34,60]){
    const p=pace(),sizes=run(p,(t,p)=>8+more*p.scale**2,600),up=sizes.filter(([,s],i)=>i&&s>sizes[i-1][1]);assert.ok(up.length<=3,more+': '+up.length)
    for(const [t] of up){const [back]=sizes.find(([u])=>u>t);assert.ok(back-t<2.2)}
    for(let i=1;i<up.length;i++)assert.ok(up[i][0]-up[i-1][0]>=78*i)
  }
})
test('a card that becomes slow after a minute goes down within six seconds, also when it was once left alone',()=>{
  const p=pace(),[[t,s]]=run(p,(t,p)=>t<60?16.7:8+25*p.scale**2,70);assert.ok(t<=66.1,String(t));assert.equal(s,.8)
  const left=pace();run(left,busy(4,14),100);assert.equal(left.scale,1);const [[u,v]]=run(left,(t,p)=>8+25*p.scale**2,110,{from:100});assert.ok(u<=106.1,String(u));assert.equal(v,.8)
})
test('a larger picture waits until the visitor stands still, and a phone tries it twice',()=>{
  let still=false;const p=pace({slow:21,may:up=>!up||still});run(p,busy(10,14.1),60);assert.equal(p.scale,.8);still=true;run(p,()=>16.7,63,{from:60});assert.equal(p.scale,1)
  const phone=pace({tries:2}),sizes=run(phone,(t,p)=>8+34*p.scale**2,3600);assert.equal(sizes.filter(([,s],i)=>i&&s>sizes[i-1][1]).length,2);assert.equal(phone.scale.toFixed(2),'0.64')
  // With less motion a smaller one waits as well, and is not judged before it is there.
  let moving=true;const calm=pace({slow:21,may:()=>!moving}),cost=(t,p)=>8+30*p.scale**2;assert.deepEqual(run(calm,cost,30),[]);moving=false;run(calm,cost,40,{from:30});assert.ok(calm.scale<1)
})
test('with less motion a weak card is helped in Eagle too, where the view never rests',()=>{
  const may=new Function('still','state','outside','return '+/const may=(.+?),tries=/.exec(readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'))[1]),ask=(still,reduced,riding)=>[true,false].map(may(still,{reduced},{riding}))
  assert.deepEqual([ask(0,false,''),ask(1,false,''),ask(0,true,''),ask(1,true,''),ask(0,true,'fall')],[[false,true],[true,true],[false,false],[true,true],[false,true]])
})
test('the museum tells it when something else is going on, and on the Moon the rooms count for nothing',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),a=code.indexOf('  function watch(real){'),b=code.indexOf('\n  }\n',a)+4;assert.ok(a>0&&b>a)
  assert.ok(code.indexOf('\n    watch(real)\n')<code.indexOf('afar.frame('),'before the frame is counted')
  const frame=new Function('outside','wings','walker','real','hectic','still','stood','speed','afar',code.slice(a,b)+';watch(real);return {hectic,still,stood}')
  const go=(outside,busy,hectic,pose={x:0,z:0,yaw:0,pitch:0},stood=pose)=>{let rests=0;const r=frame({riding:'',...outside},{busy},{pose:()=>pose},.1,hectic,1,stood,{rest(){rests++}},{rest(){}});return {...r,rests}}
  assert.deepEqual([go({loading:true},false,0),go({},true,0),go({},false,1)].map(r=>r.rests),[1,1,1]);assert.equal(go({},false,.05).rests,0)
  assert.equal(go({active:true},true,0).rests,0,'a phone has chores for the rooms as long as somebody is outside')
  assert.ok(go({},false,0).still>1);assert.equal(go({},false,0,{x:.1,z:0,yaw:0,pitch:0},{x:0,z:0,yaw:0,pitch:0}).still,0);assert.equal(go({riding:'fall'},false,0).still,0);assert.equal(go({},false,0,undefined,{}).still,0)
})
