// The first time outside, for somebody who walks freely, without the missions: see
// moon-missions.test.js for them. The landing begins where people look for it, and a jump, a
// throw and a doubt say in plain words what they were.
import test from 'node:test'
import assert from 'node:assert/strict'
import {EYE} from './robot-flood.mjs'
import {visit,put,face,el} from './moon-visit.mjs'

console.warn=()=>{}
const free={'soundings.missions':JSON.stringify({off:true})}
const a=await visit({kept:free})
test('whoever walks without missions reads once where they are, how to get home, what the keys do and where the missions are',async()=>{
  let card=false,arm=false;await a.run(.1);await a.run(60,()=>{card||=!el('mission').hidden;arm||=a.cuff();return false})
  assert.equal(card,false);assert.equal(arm,false,'nothing comes up by itself')
  const lines=a.read.map(w=>w.line),at=text=>lines.findIndex(l=>text.test(l))
  assert.deepEqual([/^Here the photograph was taken/,/^The way home stands /,/^Space jumps, and higher if you hold it\. Hold F, then press E: that takes a picture\. Shift runs\. M shows what there is to do\.$/].map(at),[0,1,2])
  assert.equal(lines.filter(l=>/M shows what there is to do/.test(l)).length,1)
  // Each of them had its whole time.
  for(let i=1;i<3;i++)assert.ok(a.read[i].at-a.read[i-1].at>=a.read[i-1].seconds-.3,lines[i-1])
})
test('whoever looks for a way into Eagle at her ladder is taken to her window for the landing',async()=>{
  const s=a.world.parts.flatMap(p=>p.spots??[]).find(s=>s.name==='The ladder'),d=Math.hypot(s.x,s.z),stand=async far=>{put(a,s.x/d*(d+far),s.z/d*(d+far));face(a,s.x,s.y,s.z);await a.run(1.2)}
  // Photographs were taken from every place round here. From close by the ladder comes first.
  await stand(1.4);assert.ok(a.scenes.views.close);assert.equal(a.offer(),'Be at Eagle’s window as she lands');assert.match(el('line').textContent,/Nobody can climb in from here, but you can stand at Eagle’s window as she comes down\.$/)
  face(a,s.x*1.6,0,s.z*1.6);await a.run(1);assert.match(a.offer(),/^See /,'and looking down, the photograph')
  await stand(5);assert.match(a.offer(),/^(?:See |Be at Eagle)/)
  await stand(1.4);a.scenes.key('KeyE');await a.run(3,()=>a.outside.riding);assert.ok(a.outside.riding);a.outside.home()
})
test('a long jump is compared with one at home, once, and the cuff has its height',async()=>{
  a.m.camera.position.set(a.m.print[0],EYE,a.m.print[1]-.01);a.outside.step(0);assert.ok(a.outside.active);put(a,-14,-12);await a.run(2);a.read.length=0
  const jump=async()=>{a.v.hold(['Space']);await a.run(.6);a.v.hold([]);await a.run(5,()=>!a.gait.state.air);await a.run(.2)},mine=()=>a.read.filter(w=>w.title==='Your jump')
  await jump();const [,up,seconds,home]=mine()[0].line.match(/^You rose ([\d.]+) metres, and it took ([\d.]+) seconds\. With the same speed off the ground you would rise (\d+) centimetres at home\.$/).map(Number)
  // Up for half of the time. What gravity takes from the speed there and here is as 1.622 to 9.80665.
  assert.ok(Math.abs(up-1.622*seconds**2/8)<.1,up+' m in '+seconds+' s');assert.ok(Math.abs(home/100-up*1.622/9.80665)<.02,home+' cm at home')
  assert.equal(a.scenes.list.lines().find(l=>l.id==='leap').value,`${up.toFixed(1)} m, ${seconds.toFixed(1)} s`);assert.ok(a.notes.includes('Done. M shows what else there is.'))
  await jump();assert.equal(mine().length,1)
})
test('whoever throws a stone at their own feet is told to look up first',async()=>{
  const hand=a.world.part('throw'),stone=async()=>{for(let x=-20;x<0&&!hand.held;x+=.4){put(a,x,-14);await a.run(.05);const s=a.world.stones.within(a.gait.state.x,a.gait.state.z,1.9,.02).find(s=>s.d<.14);if(s)hand.take(s)}assert.ok(hand.held);a.read.length=0}
  const toss=async pitch=>{await stone();a.v.look(0,pitch-a.v.body.pose().pitch);await a.run(.6);a.scenes.key('KeyE');await a.run(.3);a.scenes.up('KeyE');await a.run(20,()=>a.read.some(w=>w.title==='Your stone'));return a.read.find(w=>w.title==='Your stone').line}
  assert.equal(await toss(-1.2),'It fell at your feet. Look up first, then throw.');assert.match(await toss(.3),/^It flew \d+ metres in /)
})
test('with reduced motion the photographs in doubt lean, and digits lead to a pin',async()=>{
  const sure=['as11-40-5903','as11-40-5850'],c=await visit({still:true,kept:free,seek:async heard=>({heard,all:9,draw(){},feeling:heard==='loneliness',chance:id=>id===sure[0]?1:id===sure[1]?.6:.01})})
  await c.scenes.place.find('shadow');assert.match(c.read.at(-1).line,/The ones that lean are not sure\.$/);await c.scenes.place.find('loneliness');assert.match(c.read.at(-1).line,/so they lean\.$/)
  // The digits below a photograph are no word. They lead to its pin, also before its time.
  const later=c.scenes.views.places.find(p=>p.pose.t>c.scenes.clock+60),[,digits]=/(\d{4})$/.exec(later.pose.id)
  put(c,later.pin[0]+9,later.pin[2]);await c.scenes.place.find(digits);assert.match(c.read.at(-1).line,/^Its camera stood 9 metres away, (?:ahead of you|behind you|to your (?:left|right))\. Its pin stands there now\.$/)
  assert.ok(later.stand.asked);await c.scenes.place.find('AS11-44-6642');assert.equal(later.stand.asked,false);assert.match(c.read.at(-1).line,/^Nobody knows a place out here for photograph 6642\.$/)
})
test('a hand on glass reads of no key',async()=>{
  const d=await visit({coarse:true,kept:{...free,'soundings.outside':JSON.stringify({leap:2.1})}})
  await d.run(30);assert.match(d.text(),/raise the camera, then tap with the other thumb\. “Missions” shows what there is to do\./)
  put(d,-14,-20);d.v.hold(['KeyW']);await d.run(14);d.v.hold([]);await d.run(40);assert.match(d.text(),/Tap “Guide” and type: photographs of shadow\./)
  assert.doesNotMatch(d.text()+d.notes.join(' '),/Space|Hold F|\bQ\b|[Pp]ress|\bkeys?\b/)
})
test('Q shows the page on the left cuff, and it goes down with the same key or with E',async()=>{
  const b=await visit({kept:free});put(b,-18,-20);await b.run(1);b.scenes.key('KeyQ');await b.run(1.4);assert.ok(b.cuff());assert.equal(b.offer(),'Lower your arm')
  b.scenes.key('KeyE');await b.run(.2);assert.equal(b.cuff(),false);b.scenes.key('KeyQ');await b.run(.2);assert.ok(b.cuff());b.scenes.key('KeyQ');await b.run(.2);assert.equal(b.cuff(),false)
})
