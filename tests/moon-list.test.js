// The list on the left arm answers. Whoever points at a line of it, with a finger or with a
// mouse, reads how it is done, and the button beside it says what it does. Played on the
// whole Moon, with the feet and hands of walk/body.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {way} from '../walk/guide-abroad.js'
import {TASKS,lineAt} from '../walk/moon/checklist.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
const el=id=>document.getElementById(id)
async function visit(coarse){
  const asked=[],m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,link:{reduced:()=>false,device:{coarse},how:async(id,facts)=>{asked.push([id,facts.touch]);return way(id,facts)}}}),{outside}=m,{scenes,world}=outside,read=[]
  m.lively=true;let glass
  const say=scenes.words.say.bind(scenes.words);scenes.words.say=(w,rank,seconds)=>{const ok=say(w,rank,seconds);if(ok)read.push({...w,rank,seconds});return ok}
  const v=visitor({...m,body:(T,camera,canvas,options)=>{glass=canvas;return m.body(T,camera,canvas,options)}},{x:4,z:9,rate:20})
  glass.ownerDocument.pointerLockElement=null
  async function run(seconds,until=()=>false){for(let t=0;t<seconds&&!until();t+=.05){v.step();outside.draw(.05);await new Promise(setImmediate)}}
  // A place on the page, both from 0 to 1, as a place on the glass.
  function spot(a,b){
    const [p,q,,s]=world.part('hands').page().corners,w=p.clone().addScaledVector(q.clone().sub(p),a).addScaledVector(s.clone().sub(p),b).project(outside.eye)
    return [(w.x+1)*640,(1-w.y)*400]
  }
  const send=(type,[clientX,clientY],kind=coarse?'touch':'mouse')=>glass.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerType:kind,pointerId:7,isPrimary:true,button:0,clientX,clientY}))
  // body.js hears the end of a touch in the window.
  const lift=at=>glass.ownerDocument.defaultView.dispatchEvent(Object.assign(new Event('pointerup'),{pointerType:coarse?'touch':'mouse',pointerId:7,isPrimary:true,button:0,clientX:at[0],clientY:at[1]}))
  const point=async at=>{send('pointerdown',at);await run(.05);lift(at);await run(.4)}
  return {m,v,outside,scenes,world,read,asked,run,spot,send,lift,point,up:()=>scenes.snapshot().cuff}
}
const row=i=>(118+34*i-8)/640

test('the page knows its lines, and what stands above and below them is none',()=>{
  for(const [i,t] of TASKS.entries())assert.equal(lineAt([.5,row(i)]),t)
  for(const at of [[.5,.05],[.5,.95],[.01,row(3)],[.99,row(3)]])assert.equal(lineAt(at),null)
})
const g=await visit(true)
test('a finger on a line of the list reads how it is done, the arm stays up and nobody jumps',async()=>{
  const {scenes,run,spot,point,read,asked,up}=g
  await run(.3);scenes.key('KeyQ');await run(1.4);assert.ok(up())
  for(const [i,t] of TASKS.entries()){
    await point(spot(.4,row(i)))
    assert.deepEqual(asked.at(-1),[t.id,true]);assert.equal(read.at(-1).title,'How to '+t.said);assert.equal(read.at(-1).line,way(t.id,{touch:true,clock:scenes.clock}));assert.equal(read.at(-1).rank,3)
    assert.ok(up(),t.id);assert.equal(g.outside.gait.snapshot?.().air??false,false)
  }
  assert.equal(asked.length,TASKS.length)
})
test('a slow finger on a line neither raises the camera nor takes the list away, and beside the page all is as before',async()=>{
  const {scenes,run,spot,send,lift,point,asked,up}=g,at=spot(.4,row(9)),n=asked.length
  send('pointerdown',at);await run(1);assert.ok(up());assert.ok(world(g).camera<.05);lift(at);await run(.3);assert.equal(asked.length,n+1);assert.equal(asked.at(-1)[0],'call')
  // A hand that wants to walk or to look round may begin on the page as well. This one lies left of the middle, so it walks.
  const from=g.v.body.pose(),far=spot(.8,row(2));assert.ok(far[0]<560);send('pointerdown',far);for(let i=1;i<7;i++){send('pointermove',[far[0],far[1]-20*i]);await run(.05)}lift([far[0],far[1]-120])
  const to=g.v.body.pose();assert.ok(Math.hypot(to.x-from.x,to.z-from.z)>.03);assert.ok(up())
  await run(1);const m=asked.length;await point([1270,60]);await run(.3);assert.equal(asked.length,m);assert.equal(up(),false,'a short tap beside it jumps, and the arm comes down')
})
const world=({world:w})=>w.part('hands').raised
test('a mouse does the same, and a click beside the lines says how the list is asked',async()=>{
  const d=await visit(false),{scenes,run,spot,point,read,asked,up}=d
  await run(.3);scenes.key('KeyQ');await run(1.4);await point(spot(.5,row(5)))
  assert.deepEqual(asked,[['quake',false]]);assert.equal(read.at(-1).title,'How to shake the seismometer');assert.match(read.at(-1).line,/^It comes out at 111:00|^Walk up to it in the south/);assert.ok(up())
  // A held mouse points at nothing.
  await run(14);await point([1270,60]);assert.equal(asked.length,1);assert.equal(read.at(-1).line,'Click a line, or press G and ask how it is done.')
  scenes.key('KeyQ');await run(.6);const n=read.length;await point([640,400]);assert.equal(read.length,n,'and without the list a click says nothing')
})
test('on a telephone nothing of a walk lies on the lower lines of the list',()=>{
  // The words of the key are 'low' as long as the list is up: see words.js.
  const css=readFileSync(new URL('../walk/dark.css',import.meta.url),'utf8'),narrow=css.split('\n@media(max-width:700px){\n').slice(1).map(s=>s.slice(0,s.indexOf('\n}')))
  assert.ok(narrow.some(s=>s.includes('.outside:has(#act.low) #stop{display:none}')))
})
test('the button for the real ground says in one line what it does, the first time, and then the numbers',async()=>{
  const {scenes,run,read}=g;await run(12);read.length=0
  scenes.key('KeyP');assert.equal(read[0].title,'Real ground');assert.equal(read[0].line,'Only the ground that the crew photographed stays. The rest goes dark. Touch “Real ground” again, and all of it comes back.')
  await run(6);assert.equal(read.filter(w=>w.rank===3).length,1,'it can be read');await run(30,()=>read.some(w=>/% of what lies within 30 metres/.test(w.line)));assert.ok(read.some(w=>/% of what lies within 30 metres/.test(w.line)))
  scenes.key('KeyP');assert.equal(read.at(-1).title,'Real ground');await run(1);read.length=0
  scenes.key('KeyP');await run(1);assert.ok(!read.some(w=>/^Only the ground/.test(w.line)));scenes.key('KeyP');assert.equal(el('seen').getAttribute?.('aria-pressed')??'false','false')
})
