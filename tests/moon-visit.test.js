// The scenes outside, played on the whole Moon without a graphics card.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {apply} from '../walk/moon/gate.js'
import {clockOf} from '../walk/moon/today.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
const issues=[],make=link=>moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:text=>issues.push(text),link})
const m=await make(),{outside}=m,{scenes,gait}=outside,{views}=scenes
const clock=()=>scenes.clock,v=visitor(m,{x:4,z:9,rate:20})
m.lively=true
// Lets time pass as the museum does, and pictures arrive in between.
async function run(seconds,until=()=>false){
  for(let t=0;t<seconds&&!until();t+=.05){v.step();await new Promise(setImmediate)}
}
// Round the frame of the way back, not through it.
async function stand({stand:{p}}){
  const [x,,z]=apply(outside.door.outside,[6,0,1])
  for(const [u,v] of [[x,z],[p.x+.2,p.z+.1]]){gait.place(u,v);outside.step(0)}
  await run(.2);await run(12,()=>views.close);await run(.1)
}

test('somebody who comes in through a photograph is there at its second',async()=>{
  outside.home();assert.ok(await outside.into('as11-40-5915'))
  const {t}=views.places.find(p=>p.pose.id==='as11-40-5915').pose
  assert.ok(Math.abs(clock()-t)<1);assert.equal(scenes.snapshot().match.id,'as11-40-5915')
  await run(6);assert.equal(scenes.snapshot().match,null)
  // They came to stay: the clock goes on from there.
  assert.ok(clock()-t>4&&clock()-t<8)
})
test('a look through a photograph turns the clock to its second, and stepping back turns it back',async()=>{
  assert.ok(scenes.place.turn('wish'));await run(4,()=>scenes.snapshot().goal===null)
  const before=clock(),place=views.places.find(p=>!p.stand.ring&&p.pose.t<before-600)
  await stand(place);assert.ok(views.close);const {t}=views.near.pose
  scenes.key('KeyE');await run(3);assert.ok(clock()-t>=0&&clock()-t<3,clock()+' '+t)
  scenes.key('KeyE');await run(3);assert.ok(Math.abs(clock()-before)<20,clock()+' '+before)
  // Whoever turns the clock themselves in between stays where they turned it to.
  await stand(place);scenes.key('KeyE');await run(3);scenes.place.turn('flag');await run(3)
  const flag=clock();scenes.key('KeyE');await run(3);assert.ok(Math.abs(clock()-flag)<6)
})
test('the clock goes on to this very minute through the dark, and back again',async()=>{
  const {world}=outside,{film}=world,skies=new Set(),digits=new Set(),hour=document.getElementById('hour'),now=()=>clockOf(Date.now())
  const cross=async id=>{
    skies.clear();digits.clear();let dark=0;assert.ok(scenes.place.turn(id))
    await run(6,()=>{const s=Math.round(world.clock/3600);if(!skies.has(s)&&skies.size)dark=film.uniforms.fade.value;skies.add(s);digits.add(hour.textContent);return scenes.snapshot().goal===null})
    assert.equal(skies.size,2,'no sky in between');assert.ok(dark>.99,'and nobody sees the change');assert.ok(digits.size>8);assert.equal(film.uniforms.fade.value,0)
  }
  const walk=async seconds=>{v.hold(['KeyW']);await run(seconds);v.hold([]);await run(.5)}
  await stand(views.stands[0].places[0]);await walk(2);await cross('now');assert.ok(Math.abs(clock()-now())<8);assert.equal(scenes.place.look().hour,'now')
  for(const v of [world.sun.direction,world.sky.earth])assert.ok(v.toArray().every(Number.isFinite))
  // Nobody has stood there since. A visitor from our own time leaves no print and takes no stone.
  const {x,z}=outside.gait.state,crew=world.prints.within(x,z,30).length,mine=world.prints.count;assert.ok(mine>0)
  await walk(3)
  assert.ok(Math.hypot(outside.gait.state.x-x,outside.gait.state.z-z)>1);assert.equal(world.prints.count,mine);assert.equal(world.prints.within(x,z,30).length,crew)
  await cross('flag');assert.ok(Math.abs(clock()-396601)<9);assert.equal(scenes.place.look().hour,'flag')
  await walk(2);assert.ok(world.prints.count>mine)
  // Whoever goes home in the middle of it finds the hour that they asked for.
  scenes.place.turn('now');await run(1);assert.ok(film.uniforms.fade.value>0);outside.home();assert.equal(film.uniforms.fade.value,0);assert.ok(Math.abs(clock()-now())<8)
  assert.ok(await outside.into('as11-40-5927'));scenes.place.turn('flag');await run(5,()=>scenes.snapshot().goal===null)
})
test('no pin stands before its photograph was taken, unless it answers a word',async()=>{
  const last=views.stands.findLast(s=>s.t>clock()+60&&views.stands.every(o=>o===s||o.p.distanceTo(s.p)>5));assert.ok(last)
  await stand(last.places[0]);assert.notEqual(views.near?.stand,last)
  views.answer([last.places[0]]);await run(6,()=>views.close);assert.equal(views.near?.stand,last)
  views.answer();await run(2);assert.equal(views.near,null)
})
test('all prints of a panorama come up, and count as seen',async()=>{
  const ring=views.stands.find(s=>s.ring);if(!ring)return
  scenes.place.turn('inside');await run(4,()=>scenes.snapshot().goal===null)
  await stand(ring.places[0]);assert.match(scenes.snapshot().prompt||'',/See all \w+ photographs from here/)
  scenes.key('KeyE');await run(14,()=>views.ring.full);assert.ok(views.ring.full)
  for(const p of ring.places)assert.ok(scenes.snapshot().found.includes(p.pose.id))
  assert.ok(Math.abs(clock()-ring.t)<12);scenes.key('KeyE');await run(3);assert.equal(scenes.snapshot().match,null)
})
test('what the photographs know can be shown and put away, and never stays on at home',async()=>{
  const how=outside.world.regolith.uniforms.seenHow
  scenes.key('KeyP')
  await run(8,()=>scenes.snapshot().seen?.ready);await run(2)
  assert.ok(scenes.snapshot().seen.ready&&how.value>.9);assert.ok(scenes.snapshot().seen.share>0)
  outside.home();assert.equal(how.value,0);assert.equal(outside.active,false)
  assert.deepEqual(issues,[])
})
test('a picture that somebody takes leads somebody else to the same place and second',async()=>{
  scenes.place.turn('flag');await run(3);outside.home()
  assert.ok(await outside.into('as11-40-5927'));await run(6)
  v.hold(['KeyW']);await run(9);v.hold([]);await run(1.5)
  v.look(.7,-.2);v.hold(['KeyF']);await run(.8);scenes.tap('mouse');await run(.5,()=>outside.shots().length===1);v.hold([])
  const [shot]=outside.shots(),card=outside.card(0);assert.ok(shot);assert.match(card.photo,/^[\w-]{20}$/);assert.ok(card.walk.length>20)

  const n=await make({card:card.photo,guest:card.walk}),there=n.outside,w=visitor(n,{x:4,z:9,rate:20});n.lively=true
  assert.ok(there.letter.canvas);assert.ok(there.places.has('for-you'));there.home();assert.ok(await there.into('for-you'))
  const s=there.gait.state;assert.ok(Math.hypot(s.x-shot.position[0],s.z-shot.position[2])<.02);assert.ok(Math.abs(there.scenes.clock-shot.clock)<1)
  // The footprints of the one who took it end where the other one stands now.
  const [last]=there.world.prints.within(s.x,s.z,.6);assert.ok(last);assert.ok(there.world.prints.guests>8)
  for(let i=0;i<120;i++){w.step();await new Promise(setImmediate)}
  // It is not one of the crew's, and does not count as one.
  assert.deepEqual(there.scenes.snapshot().found,[]);assert.equal(there.scenes.place.look().match,null)
  // At home the picture hangs on a line, and leads back to where it was taken.
  scenes.place.turn('landed');await run(3);outside.home();assert.ok(outside.leads('own-0'));assert.ok(!outside.leads('own-1'));assert.ok(!outside.leads('own-x'))
  assert.equal(await outside.into('own-1'),false);assert.ok(await outside.into('own-0'))
  const back=outside.gait.state;assert.ok(Math.hypot(back.x-shot.position[0],back.z-shot.position[2])<.02);assert.ok(Math.abs(clock()-shot.clock)<1)
  assert.equal(scenes.snapshot().match.id,'own-0');assert.equal(scenes.place.look().match,null);await run(6)
  assert.equal(scenes.snapshot().match,null);assert.ok(!scenes.snapshot().found.includes('own-0'))
  // Whoever forgets their footprints does not send them either.
  outside.forget();assert.equal(outside.card(0).walk,'');assert.equal(outside.card(0).photo,card.photo)
  // A full film takes no more. A new one does, and the old pictures are gone.
  outside.fresh();assert.deepEqual(outside.shots(),[]);assert.equal(outside.leads('own-0'),false);assert.equal(outside.sheet(),null)
  assert.deepEqual(issues,[])
})
