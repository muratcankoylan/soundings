// The first time outside. Nobody has told the visitor anything yet: the list shows itself
// once, the landing begins where people look for it, and a jump, a throw and a doubt say in
// plain words what they were.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {EYE} from './robot-flood.mjs'
import {apply} from '../walk/moon/gate.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
// What the window tells the Moon when a key goes down, in whichever part of the page.
let heard={}
globalThis.addEventListener=(type,run)=>{(heard[type]??=[]).push(run)}
const press=(code,more={})=>{for(const run of heard.keydown??[])run({code,...more})},click=target=>{for(const run of heard.pointerdown??[])run({type:'pointerdown',target})},el=id=>document.getElementById(id),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

async function visit({still=false,coarse=false,kept={},...link}={}){
  heard={};const memory=new Map(Object.entries(kept)),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>void memory.set(k,v),removeItem:k=>void memory.delete(k)}
  const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,link:{reduced:()=>still,device:{coarse},storage,...link}}),{outside}=m,{scenes}=outside,{words}=scenes,read=[],notes=[]
  let clock=0
  m.lively=true
  const say=words.say.bind(words),aside=words.aside.bind(words)
  words.say=(w,rank,seconds)=>{const ok=say(w,rank,seconds);if(ok)read.push({...w,seconds,at:clock});return ok}
  words.aside=(text,...more)=>{if(text)notes.push(text);return aside(text,...more)}
  const v=visitor({...m,arrive:body=>m.wear(body)},{x:0,z:0,rate:20,yaw:m.turn})
  async function run(seconds,until=()=>false){let t=0;for(;t<seconds&&!until();t+=v.dt){v.step();clock+=v.dt;await new Promise(setImmediate)}return t}
  // Through the large photograph, as everybody goes the first time.
  m.camera.position.set(m.print[0],EYE,m.print[1]-.01);outside.step(0);assert.ok(outside.active)
  return {m,v,outside,scenes,world:outside.world,gait:outside.gait,read,notes,memory,run,cuff:()=>scenes.snapshot().cuff,offer:()=>el('act').hidden?'':el('act').lastElementChild.textContent,
    text:()=>read.map(w=>w.title+': '+w.line).join('\n')}
}

const put=(a,x,z)=>{const [u,,w]=apply(a.outside.door.outside,[6,0,1]);for(const p of [[u,w],[x,z]]){a.gait.place(...p);a.outside.step(0)}}
// Turns the head to a place, as a hand on the mouse would.
function face(a,x,y,z){
  const {eye}=a.outside,f=new a.m.T.Vector3()
  for(let i=0;i<6;i++){
    a.v.step();eye.getWorldDirection(f);const dx=x-eye.position.x,dy=y-eye.position.y,dz=z-eye.position.z
    a.v.look(wrap(Math.atan2(-dx,-dz)-Math.atan2(-f.x,-f.z)),Math.atan2(dy,Math.hypot(dx,dz))-Math.asin(f.y))
  }
}

const a=await visit()
test('the list on the cuff shows itself once, on the very first visit, and long enough to be read',async()=>{
  const up=await a.run(40,a.cuff);assert.ok(up>18&&up<24,`after ${up} s`);await a.run(.1);assert.equal(a.offer(),'Lower your arm')
  assert.equal(a.read.at(-1).line,'This is the list on your left cuff: what you can do out here, if you like. Q shows it again.')
  // The words before it had their whole time.
  const [way,list]=a.read.slice(-2);assert.match(way.line,/^The way home stands /);assert.ok(list.at-way.at>=way.seconds-.1,`${way.line} stood there for ${list.at-way.at} s`)
  assert.match(a.notes.at(-1),/^Space jumps, and higher if you hold it\. Hold F, then press E: that takes a picture\. Shift runs\.$/)
  const down=await a.run(9,()=>!a.cuff());assert.ok(down>4.5&&down<5.2,`for ${down} s`)
  // The words stay longer than the arm, and no other hint pushes them away.
  const more=await a.run(20,()=>!/left cuff/.test(el('line').textContent)||el('dispatch').hidden);assert.ok(more>10,`read for ${down+more} s`)
  let again=false;await a.run(30,()=>{again||=a.cuff();return false});assert.equal(again,false)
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
  assert.equal(a.scenes.list.lines().find(l=>l.id==='leap').value,`${up.toFixed(1)} m, ${seconds.toFixed(1)} s`);assert.ok(a.notes.includes('Done. Your list is on Q.'))
  await jump();assert.equal(mine().length,1)
})
test('whoever throws a stone at their own feet is told to look up first',async()=>{
  const hand=a.world.part('throw'),stone=async()=>{for(let x=-20;x<0&&!hand.held;x+=.4){put(a,x,-14);await a.run(.05);const s=a.world.stones.within(a.gait.state.x,a.gait.state.z,1.9,.02).find(s=>s.d<.14);if(s)hand.take(s)}assert.ok(hand.held);a.read.length=0}
  const toss=async pitch=>{await stone();a.v.look(0,pitch-a.v.body.pose().pitch);await a.run(.6);a.scenes.key('KeyE');await a.run(.3);a.scenes.up('KeyE');await a.run(20,()=>a.read.some(w=>w.title==='Your stone'));return a.read.find(w=>w.title==='Your stone').line}
  assert.equal(await toss(-1.2),'It fell at your feet. Look up first, then throw.');assert.match(await toss(.3),/^It flew \d+ metres in /)
})
test('any key takes the arm down at once, and whoever raised it by hand keeps it',async()=>{
  const b=await visit(),near=b.scenes.views.places.find(p=>!p.pose.own&&p.pose.t<b.scenes.clock&&Math.hypot(p.pin[0],p.pin[2])>9)
  // Beside a photograph there is something else to read. The list waits.
  await b.run(.2);put(b,near.pin[0],near.pin[2]);await b.run(24);assert.ok(b.scenes.views.near);assert.equal(b.cuff(),false)
  // Whoever is writing a word to the photographs or to the guide would lose the arm with the next letter.
  document.activeElement={matches:()=>true};put(b,-18,-20);await b.run(4);assert.equal(b.cuff(),false)
  // On a phone the field is left when the question is on its way, and the answer comes in the same panel.
  document.activeElement=null;document.body={classList:{contains:name=>name==='escorted'}};await b.run(4);assert.equal(b.cuff(),false)
  delete document.body;await b.run(9,b.cuff);assert.ok(b.cuff())
  press('KeyW',{repeat:true});await b.run(.2);assert.ok(b.cuff(),'a key that was down before says nothing new')
  press('KeyW');await b.run(.1);assert.equal(b.cuff(),false)
  b.scenes.key('KeyQ');press('KeyW');await b.run(6);assert.ok(b.cuff())
  // A mouse that is held fast cannot point at a line of the list, so its click is a key like any other.
  const c=await visit(),picture=c.m.renderer.domElement;put(c,-18,-20);await c.run(30,c.cuff);await c.run(1.5);assert.ok(c.cuff())
  click(picture);assert.ok(c.cuff(),'a free hand points at the page');document.pointerLockElement=picture;click(picture);await c.run(.1);document.pointerLockElement=null;assert.equal(c.cuff(),false)
})
test('whoever came through a photograph, and only stands there, is shown the list as well',async()=>{
  const d=await visit();d.outside.home();assert.ok(await d.outside.into('as11-40-5903'));d.read.length=0
  const up=await d.run(45,d.cuff);assert.equal(d.scenes.views.near.pose.id,'as11-40-5903');assert.ok(up>24&&up<36,`after ${up} s`)
  // First the photograph has its words, then the place, then the way home.
  assert.deepEqual(d.read.map(w=>w.line.split(' ').slice(0,3).join(' ')),['This is where','The way home','This is the'])
})
test('with reduced motion only the line comes, and the photographs in doubt lean',async()=>{
  const sure=['as11-40-5903','as11-40-5850'],c=await visit({still:true,seek:async heard=>({heard,all:9,draw(){},feeling:heard==='loneliness',chance:id=>id===sure[0]?1:id===sure[1]?.6:.01})})
  let up=false;await c.run(30,()=>{up||=c.cuff();return false});assert.equal(up,false);assert.match(c.text(),/Your list: There is a list on your left cuff: what you can do out here, if you like\. Q shows it\./)
  await c.scenes.place.find('shadow');assert.match(c.read.at(-1).line,/The ones that lean are not sure\.$/);await c.scenes.place.find('loneliness');assert.match(c.read.at(-1).line,/so they lean\.$/)
  // The digits below a photograph are no word. They lead to its pin, also before its time.
  const later=c.scenes.views.places.find(p=>p.pose.t>c.scenes.clock+60),[,digits]=/(\d{4})$/.exec(later.pose.id)
  put(c,later.pin[0]+9,later.pin[2]);await c.scenes.place.find(digits);assert.match(c.read.at(-1).line,/^Its camera stood 9 metres away, (?:ahead of you|behind you|to your (?:left|right))\. Its pin stands there now\.$/)
  assert.ok(later.stand.asked);await c.scenes.place.find('AS11-44-6642');assert.equal(later.stand.asked,false);assert.match(c.read.at(-1).line,/^Nobody knows a place out here for photograph 6642\.$/)
})
test('who has been here before is only told where the list is, and a hand on glass reads of no key',async()=>{
  const d=await visit({coarse:true,kept:{'soundings.outside':JSON.stringify({leap:2.1})}})
  let up=false;const on=t=>d.run(t,()=>{up||=d.cuff();return false});await on(30);assert.equal(up,false);assert.match(d.text(),/raise the camera, then tap with the other thumb\. “List” shows what there is to do\./)
  put(d,-14,-20);d.v.hold(['KeyW']);await on(14);d.v.hold([]);await on(40);assert.match(d.text(),/Tap “Guide” and type: photographs of shadow\./);assert.equal(up,false)
  assert.doesNotMatch(d.text()+d.notes.join(' '),/Space|Hold F|\bQ\b|[Pp]ress|\bkeys?\b/)
})
