// A walk that somebody laid out for somebody else, followed to its end on the whole Moon
// without a graphics card: see walk/moon/stops.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moon,follow} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {read,write} from '../walk/moon/tour.js'
import {pack,turned} from '../walk/moon/postcard.js'
import {laid,span,onward} from '../walk/moon/stops.js'
import {ours,signed,WALKS} from '../walk/moon/walks.js'
import {createSign} from '../walk/moon/signpost.js'
import {poses} from '../walk/moon/poses.js'
import {apply,invert} from '../walk/moon/gate.js'
import {LIFTOFF} from '../walk/moon/frame.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
const spot=(clock,x,z,yaw=0)=>pack({clock,position:[x,1.64,z],quaternion:turned(yaw,0,0)},()=>0),day=86400
const NIGHT=LIFTOFF+9*day // the Sun has set four days before
const WORDS=['Who took this picture?','Look into his visor. Who is that?','Now look the other way.','','Two hundred metres. Can you still see Eagle?','It is night. Where does the light come from?','You cannot stand under Eagle. Why not?','They have just gone. What did they leave?']
const tour=read(write({title:'What is not in the picture?',by:'Anna',stops:['as11-40-5874','as11-40-5903',spot(398580,-16,12,1),spot(398580,-16,12,-1.8),
  spot(400000,-200,30),spot(NIGHT,-30,-14),spot(398580,0,0),spot(LIFTOFF+40,12,5,1.2)].map((at,i)=>({at,words:WORDS[i]}))}))
// What the map page might send as well: a photograph from Eagle's window, and one that is not there.
tour.stops.splice(1,0,{at:'as11-40-5847',words:'From the window'},{at:'as11-40-5999',words:'Nowhere'})

const issues=[],notes=[];let net=async()=>{},paused=false
const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:t=>issues.push(t),link:{tour,
  photo:async(id,signal)=>{await net(id,signal);return new m.T.Texture()},record:(...a)=>notes.push(a),running:()=>!paused}})
const {outside}=m,{scenes,gait}=outside,v=visitor(m,{x:4,z:9,rate:20}),list=laid(tour,poses,outside.world.ground.height)
m.lively=true
const now=()=>scenes.snapshot(),text=id=>{const o=document.getElementById(id);return o.hidden?'':o.textContent},go=()=>document.getElementById('stop-on').lastElementChild.textContent
async function run(seconds,until=()=>false){for(let t=0;t<seconds&&!until();t+=.05){v.step();await new Promise(setImmediate)}}
async function press(){v.hold(['KeyE']);await run(.1);v.hold([]);await run(.1)}
// Somebody who has just come in through the easel, and has the first slip before them.
async function begin(){if(outside.active)outside.home();assert.ok(await outside.into(outside.letter.id));await run(8,()=>now().stops.shown==='here');await run(1)}
async function there(n){assert.ok(await Promise.all([outside.stop(n-1),run(60,()=>now().stops.phase==='here')]).then(([ok])=>ok));await run(8,()=>now().stops.shown==='here');await run(1);assert.equal(now().stops.n,n)}

test('what leads nowhere is left out, and the others keep their order',()=>{
  assert.deepEqual(list.map(s=>s.n),[1,2,3,4,5,6,7,8]);assert.deepEqual(list.map(s=>s.words),WORDS)
  assert.deepEqual(list.map(s=>s.id),['as11-40-5874','as11-40-5903','stop-3','stop-4','stop-5','stop-6','stop-7','stop-8'])
  for(const none of [null,undefined,false,{stops:[]}])assert.deepEqual(laid(none,poses,()=>0),[])
})
test('the button says how far, which way and how much later',()=>{
  const a={x:0,z:0,t:398000,yaw:0},to=(x,z,t=0,yaw=0)=>onward(a,{x,z,t:a.t+t,yaw})
  assert.equal(to(-35,0,720),'35 metres west, 12 minutes later');assert.equal(to(20,-20),'28 metres north-east');assert.equal(to(0,2,-3600*3),'2 metres south, 3 hours earlier')
  assert.equal(to(.4,0,720),'the same place, 12 minutes later');assert.equal(to(0,0,0,3),'turn round');assert.equal(to(0,0,0,1),'turn to the left');assert.equal(to(0,0,0,-1),'turn to the right');assert.equal(to(0,0),'the same place')
  assert.deepEqual([30,60,-90,3600,5400,86400,3*day,40*day,90*day,800*day,57.4*365.25*day].map(span),['','a minute later','2 minutes earlier','60 minutes later','2 hours later','24 hours later','3 days later','40 days later','3 months later','2 years later','57 years later'])
})
test('it is always said who speaks, and nobody can pretend to be the museum',()=>{
  assert.equal(signed(tour),'Written by a visitor, signed “\u2068Anna\u2069”');assert.equal(signed({stops:tour.stops}),'Written by a visitor')
  assert.equal(signed({...tour,by:'Soundings'},'Chosen'),'Chosen by a visitor, signed “\u2068Soundings\u2069”')
  const own={title:'Follow the shadow',by:'',stops:[{at:'as11-40-5874',words:'Look.'}]},same=read(write(own))
  assert.ok(ours(same,[own]));assert.equal(signed(same,'Written',[own]),'Made by Soundings')
  for(const other of [{...same,title:'x'},{...same,by:'x'},{...same,stops:[{...same.stops[0],words:'Look!'}]},{...same,stops:[...same.stops,...same.stops]},null])assert.ok(!ours(other,[own]))
  for(const walk of WALKS){assert.deepEqual(read(write(walk)).stops,walk.stops);assert.ok(ours(read(write(walk))))}
})
test('somebody walks from sign to sign to the end',async()=>{
  await begin();assert.equal(text('stop-count'),'A walk for you · 1 of 8');assert.equal(text('stop-title'),tour.title);assert.equal(text('stop-by'),'Written by a visitor, signed “\u2068Anna\u2069”')
  const {met,end}=await follow(m,v)
  assert.deepEqual(met.map(p=>[p.n,p.words]),WORDS.map((words,i)=>[i+1,words]));assert.match(end[0],/The end of this walk/);assert.match(end[1],/last place.*map of Tranquility Base/)
  for(const [i,p] of met.entries()){
    assert.ok(p.off<2.6,`place ${p.n}: the slip came up ${p.off.toFixed(1)} m away`);assert.ok(p.late>-.1&&p.late<15,`place ${p.n}: the clock is ${p.late.toFixed(1)} s late`)
    assert.match(p.on,i<7?new RegExp(`^On to ${i+2}: `):/^Finish the walk$/);assert.match(p.count,new RegExp(`\\b${i+1} of 8\\b`))
    assert.match(p.by,p.words?/^Written by a visitor/:/^Chosen by a visitor/);assert.equal(p.title,i?'':tour.title)
  }
  assert.match(met[2].count,/look to your (left|right)|turn round/,'whoever comes on foot is told which way to look')
  assert.equal(now().stops.phase,'off');assert.equal(now().stops.shown,'');assert.equal(scenes.stops.sign.mesh.visible,false)
  assert.ok(outside.tour.places.every(p=>p.known))
})
test('the one key alone leads through all of it, and the visitor stands where the camera was',async()=>{
  await begin();const {met,walked}=await follow(m,v,{feet:false})
  assert.equal(met.length,8);assert.ok(walked<4,'nobody had to walk '+walked)
  for(const p of met){
    const s=list[p.n-1];assert.ok(p.off<.02,`place ${p.n}: ${p.off}`)
    // At the same spot nobody is carried anywhere. They turn by themselves.
    if(p.n!==4)assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw-s.yaw),Math.cos(p.yaw-s.yaw)))<.02,`place ${p.n} looks another way`)
  }
  // What stands there keeps its place. They stand beside it.
  const [x,z]=[list[6].x,list[6].z];await there(7);assert.ok(Math.hypot(gait.state.x-x,gait.state.z-z)>1);assert.equal(m.solids().some(o=>m.gap(o,gait.state.x,gait.state.z)<-.02),false)
})
test('whoever goes home finds that place on the easel, and goes on from there',async()=>{
  await begin();await there(2);outside.home()
  assert.deepEqual([outside.letter.id,outside.letter.n,outside.letter.of,outside.letter.begun,outside.letter.scan],['as11-40-5903',2,8,true,true]);assert.equal(now().stops.shown,'')
  await begin();assert.equal(now().stops.n,2);assert.equal(text('stop-words'),WORDS[1]);assert.equal(text('stop-title'),'')
  // Through the large photograph they come out somewhere else, and are led back.
  outside.home();m.arrive(v.body,{x:4,z:9});await run(1);assert.match(text('stop-way'),/^Back to 2 of 8: \d+ metres, (ahead of|behind|to your)/);assert.equal(go(),'Take me there')
  // A place that nobody photographed is made for the easel as soon as they are home.
  await there(3);outside.home();outside.step(.1);for(let i=0;i<200&&outside.open>0;i++){m.camera.position.set(0,1.64,3.6);outside.step(.1)}
  outside.draw(.1);assert.equal(outside.letter.id,'stop-3');assert.equal(outside.letter.state,'ready');assert.ok(outside.letter.canvas);assert.equal(outside.letter.t,398580)
})
test('the way home stands between two places, and the line says where the next one is',async()=>{
  await there(2);await press();await run(4,()=>now().goal===null);assert.equal(now().stops.phase,'way');assert.match(text('stop-way'),/^On the way to 3 of 8: 21 metres, .*, behind the door to the museum$/)
  // From the other side of the site it is not in the way.
  gait.place(12,16);await run(.2);assert.match(text('stop-way'),/^On the way to 3 of 8: 28 metres, (ahead of|behind|to your)[\w ]*$/)
  // Whoever is taken there stands a step before it, and goes on round it, not home.
  await there(2);const [,,before]=apply(invert(outside.door.outside),[gait.state.x,0,gait.state.z]);assert.ok(before<-.7&&before>-.8,String(before))
  const {met}=await follow(m,v);assert.deepEqual(met.map(p=>p.n),[2,3,4,5,6,7,8]);assert.ok(outside.active)
  // And whoever walks straight on into the museum has lost nothing: the next picture is on the easel.
  await there(2);await press();await run(4,()=>now().goal===null)
  const [x,z]=now().stops.at,aside=Math.atan2(gait.state.x-x,gait.state.z-z)-v.body.pose().yaw
  v.look(Math.atan2(Math.sin(aside),Math.cos(aside)));v.hold(['KeyW']);await run(8,()=>!outside.active);v.hold([])
  assert.equal(outside.active,false);assert.deepEqual([outside.letter.id,outside.letter.n,outside.letter.begun],[list[2].id,3,true])
  await begin();assert.deepEqual([now().stops.n,text('stop-words')],[3,WORDS[2]])
})
test('whoever comes out before the first place reads that a walk was made for them',async()=>{
  outside.home();outside.unfollow();await begin();assert.equal(now().stops.n,1)
  // Nobody has to follow it.
  outside.unfollow();await run(.2);assert.equal(now().stops.shown,'');assert.equal(scenes.stops.sign.mesh.visible,false);await run(3);assert.equal(now().stops.shown,'')
  await there(5);assert.equal(text('stop-words'),WORDS[4])
})
test('the pin of a photograph works as always, and after that the key goes on',async()=>{
  await there(1);assert.ok(now().stops.key,'they have just come through it');assert.equal(now().prompt,false)
  // Whoever looks down at the pin means the pin.
  const eye=outside.eye.position,{pin}=scenes.views.places.find(p=>p.pose.id==='as11-40-5874'),pose=()=>v.body.pose(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  await run(6,()=>scenes.views.close);const [dx,dy,dz]=[pin[0]-eye.x,pin[1]+.36-eye.y,pin[2]-eye.z]
  v.look(wrap(Math.atan2(-dx,-dz)-pose().yaw),Math.atan2(dy,Math.hypot(dx,dz))-pose().pitch);await run(.6)
  assert.equal(now().prompt,'See what the camera saw from here');assert.equal(now().stops.key,false);assert.match(go(),/^On to 2/,'the slip has its own button meanwhile')
  await press();await run(2);assert.equal(now().match.id,'as11-40-5874')
  // Nothing of the museum's stands in that photograph, and whoever looks through it looks the right way.
  assert.equal(scenes.stops.sign.mesh.visible,false);assert.doesNotMatch(text('stop-count'),/look|turn/)
  await press();await run(2);assert.equal(now().match,null);assert.equal(now().stops.n,1);assert.equal(scenes.stops.sign.mesh.visible,true)
})
test('the museum names nothing beside a slip that somebody still reads',async()=>{
  // Armstrong stands right there, and somebody may just have asked who took this picture.
  const beside=()=>document.getElementById('dispatch').hidden&&document.getElementById('aside').hidden
  scenes.forget();outside.home();outside.unfollow();await begin();assert.equal(now().stops.n,1);assert.ok(scenes.stops.quiet)
  assert.equal(scenes.labels.on,null);assert.ok(beside(),text('line')+text('aside'));assert.ok(scenes.list.story().done.includes('match'),'it is ticked off all the same')
  // Whoever looks round wants to know.
  await run(.5);v.look(.2,0);await run(2);assert.ok(scenes.stops.reading&&!scenes.stops.quiet);assert.equal(scenes.labels.on?.id,'armstrong')
  // And so does whoever has read it.
  await begin();assert.equal(scenes.labels.on,null);await run(9,()=>scenes.labels.on);assert.equal(scenes.labels.on?.id,'armstrong')
})
test('nothing else stops working: the camera, the clock, a stone and a call',async()=>{
  await there(5);v.hold(['KeyF']);await run(1);assert.equal(now().stops.shown,'','the slip is not in the finder');assert.equal(now().prompt,'Take the picture')
  const before=now().pictures;await press();await run(1);v.hold([]);await run(1);assert.equal(now().pictures,before+1);assert.equal(now().stops.shown,'here')
  assert.ok(scenes.place.turn('flag'));await run(4,()=>now().goal===null);assert.equal(now().stops.shown,'here');assert.match(go(),/^On to 6: \d+ metres \S+, \d+ days later$/,'counted from the second that was meant')
  // Whoever looks round on purpose can pick up a stone. Before that the key belongs to the slip.
  assert.ok(now().stops.key);let stone=false
  for(let i=0;i<240&&!stone;i++){v.look(.11,i?0:-.75);await run(.1);stone=now().prompt==='Pick up this stone'}
  assert.ok(stone);await press();assert.ok(scenes.place.look().holding);await press();await run(3);assert.equal(scenes.place.look().holding,false)
})
test('no word of it reaches the companion, a service or the notes of the museum',async()=>{
  await there(2);const said=JSON.stringify([scenes.place.look(),scenes.place.list(),scenes.story(),outside.story(),outside.snapshot(),notes,document.title??''])
  for(const words of [...WORDS.filter(Boolean).map(w=>w.slice(0,12)),'Anna',tour.title])assert.ok(!said.includes(words),words)
  assert.ok(notes.some(([kind,n])=>kind==='outside/stop'&&n===2))
})
test('a photograph that does not arrive keeps nobody away from its place',async()=>{
  await there(3);net=async()=>{throw Error('offline')};await there(1);assert.equal(now().match,null);assert.match(text('line')+text('chapter'),/has not arrived/);assert.ok(Math.hypot(gait.state.x-list[0].x,gait.state.z-list[0].z)<.05)
  net=async()=>{}
})
test('whoever pauses on the way is not carried off, and the shutter opens again',async()=>{
  await there(3);let come;net=()=>new Promise(done=>{come=done});const way=outside.stop(1);await run(1);assert.equal(go(),'One moment …')
  const {x,z}=gait.state;paused=true;come();assert.equal(await way,false);paused=false;net=async()=>{};assert.ok(Math.hypot(gait.state.x-x,gait.state.z-z)<.01)
  await run(1);assert.equal(now().stops.phase,'way');assert.equal(go(),'Take me there')
})
test('the sign throws no shadow, is seen from afar, and is there at once for whoever asked for less motion',()=>{
  const top=(reduced,seconds,far)=>{
    const sign=createSign({T:m.T,parent:new m.T.Group(),film:outside.world.film,ground:{height:()=>0},reduced:()=>reduced});assert.equal(sign.mesh.visible,false)
    sign.stand(3,0,0,0);for(let t=0;t<seconds;t+=.05)sign.update(.05,{x:0,z:far})
    const {array}=sign.mesh.geometry.attributes.position;assert.equal(sign.mesh.castShadow,false);assert.equal(sign.mesh.visible,true);sign.dispose()
    return Math.max(...array.filter((_,i)=>i%3===1))
  }
  assert.ok(top(false,.05,10)<.5,'it grows out of the ground');assert.equal(top(true,.05,10),top(true,2,10));assert.ok(Math.abs(top(false,2,10)-top(true,2,10))<1e-4)
  assert.ok(top(true,1,200)>3*top(true,1,10));assert.ok(top(true,1,1)<.1,'whoever stands there has only the ring before them')
})
// Whoever adds one to walks.js hears here if somebody cannot follow it.
test('each walk of the museum’s own leads to its end on foot, and says that the museum made it',async()=>{
  for(const walk of WALKS){
    const place=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:t=>issues.push(t),link:{tour:read(write(walk)),photo:async()=>new m.T.Texture(),running:()=>true}}),guest=visitor(place,{x:4,z:9,rate:20})
    place.lively=true;place.outside.home();assert.ok(await place.outside.into(place.outside.letter.id));const {met,end}=await follow(place,guest)
    // A question on the last slip has its answer at the end.
    assert.equal(/^Neil Armstrong, with the camera, the record says\. That was the last place/.test(end[1]),walk.stops.at(-1).words.endsWith('?'),walk.title)
    assert.deepEqual(met.map(p=>p.words),walk.stops.map(s=>s.words),walk.title);assert.ok(met.every(p=>p.by==='Made by Soundings'),walk.title);assert.doesNotMatch(met[0].count,/for you/)
  }
})
test('for as long as somebody only stands and reads, the key goes on, also beside the pin of a photograph',async()=>{
  // The first place is a view that somebody chose for themselves, half a metre from where a camera stood.
  const {t,position:[x,,z]}=poses.find(p=>p.id==='as11-40-5903'),tour=read(write({title:'Two places',by:'',stops:[spot(t+60,x+.4,z+.3,.4),spot(t+60,x-9,z+9)].map(at=>({at,words:'Look at the ground here.'}))}))
  const place=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:t=>issues.push(t),link:{tour,photo:async()=>new m.T.Texture(),running:()=>true}}),{outside}=place,{scenes}=outside,guest=visitor(place,{x:4,z:9,rate:20})
  const at=()=>scenes.snapshot(),pass=async(seconds,until=()=>false)=>{for(let s=0;s<seconds&&!until();s+=.05){guest.step();await new Promise(setImmediate)}},fresh='See what the camera saw from here'
  place.lively=true;assert.ok((await Promise.all([outside.stop(0),pass(60,()=>at().stops.phase==='here')]))[0])
  await pass(8,()=>scenes.views.close);await pass(1.2);assert.ok(scenes.views.close,'the photograph is there');assert.equal(at().match,null)
  for(let i=0;i<12;i++){assert.ok(at().stops.key,'after '+i+' seconds');assert.equal(at().prompt,false);await pass(1)}
  // Whoever looks round, or takes a step, gets the photograph again.
  guest.look(.5);await pass(1.2,()=>at().prompt===fresh);assert.equal(at().prompt,fresh);assert.equal(at().stops.key,false)
  guest.look(-.5);await pass(.4);assert.ok(at().stops.key);guest.hold(['KeyA']);await pass(1.2,()=>at().prompt===fresh);guest.hold([]);assert.equal(at().prompt,fresh)
})
test('whoever was set beside Eagle, because the place lies inside her, looks through a photograph there and then goes on',async()=>{
  const tour=read(write({title:'Under Eagle',by:'',stops:[spot(4117e6,0,0),spot(4000e6,20,-20)].map(at=>({at,words:'Look.'}))}))
  const place=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:t=>issues.push(t),link:{tour,photo:async()=>new m.T.Texture(),running:()=>true}}),{outside}=place,{scenes}=outside,guest=visitor(place,{x:4,z:9,rate:20})
  const at=()=>scenes.snapshot(),pass=async(seconds,until=()=>false)=>{for(let s=0;s<seconds&&!until();s+=.05){guest.step();await new Promise(setImmediate)}},tap=async()=>{guest.hold(['KeyE']);await pass(.1);guest.hold([]);await pass(1.5)}
  place.lively=true;assert.ok((await Promise.all([outside.stop(0),pass(60,()=>at().stops.phase==='here')]))[0]);await pass(8,()=>scenes.views.close);await pass(1.5)
  // Three metres from the place that was meant, and beside the pin of a photograph.
  Object.assign(outside.gait.state,{x:1.75,z:-2.83});await pass(6,()=>at().prompt);assert.equal(at().prompt,'See what the camera saw from here')
  await tap();assert.ok(at().match);assert.equal(at().prompt,'Step back');await tap();assert.equal(at().match,null);assert.equal(at().stops.phase,'here');assert.ok(at().stops.key,'the key now says '+at().prompt)
})
test('whoever loads the page anew in the middle goes on at the place where they were',async()=>{
  const walk=read(write(WALKS[0])),mark={at:[]},open=async()=>{
    const place=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:t=>issues.push(t),link:{tour:walk,mark,photo:async()=>new m.T.Texture(),running:()=>true}}),guest=visitor(place,{x:4,z:9,rate:20}),{outside}=place,at=()=>outside.scenes.snapshot().stops
    place.lively=true;const pass=async(seconds,until)=>{for(let s=0;s<seconds&&!until();s+=.05){guest.step();await new Promise(setImmediate)}};return {outside,at,pass,go:async i=>assert.ok((await Promise.all([outside.stop(i),pass(60,()=>at().phase==='here'&&at().n===i+1)]))[0])}
  }
  const before=await open();assert.equal(before.outside.letter.begun,false);await before.go(0);await before.go(2)
  const after=await open(),{letter,tour}=after.outside;assert.deepEqual([letter.id,letter.n,letter.of,letter.begun],[walk.stops[2].at,3,5,true]);assert.deepEqual(tour.places.map(p=>p.known),[true,false,true,false,false])
  after.outside.home();assert.ok(await after.outside.into(letter.id));await after.pass(8,()=>after.at().shown==='here');assert.equal(text('stop-count').slice(0,6),'3 of 5');assert.equal(text('stop-words'),walk.stops[2].words)
  // Whoever has finished it, or has left it, begins anew.
  after.outside.unfollow();assert.equal((await open()).outside.letter.begun,false)
})
test('nothing went wrong on the way',()=>{assert.deepEqual(issues,[])})
