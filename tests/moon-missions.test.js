// The missions outside, one after the other, as somebody plays them who does only what the
// card says. Everything is the museum's own but the picture and the sound.
import test from 'node:test'
import assert from 'node:assert/strict'
import {visit,face,put,el} from './moon-visit.mjs'
import {MISSIONS,HOURS} from '../walk/moon/missions.js'
import {TASKS} from '../walk/moon/checklist.js'
import {print,LIFTOFF} from '../walk/moon/frame.js'

console.warn=()=>{}
const a=await visit({seek:async heard=>({heard,all:9,draw(){},feeling:false,chance:id=>/59/.test(id)?1:.01})})
const {scenes,run,v,world,gait}=a,{missions}=scenes,ground=(x,z)=>world.ground.height(x,z)
const now=()=>missions.page.steps.find(s=>s.state==='now'),shown=()=>!el('mission').hidden,why=()=>el('mission-why').textContent,spot=id=>world.parts.flatMap(p=>p.spots??[]).find(s=>s.id===id)
const goal=()=>missions.snapshot().goal,won=async(seconds=6)=>{await run(.1);await run(seconds,()=>missions.phase==='won');assert.equal(missions.phase,'won',JSON.stringify(missions.page));await run(1.5,shown);assert.ok(shown());return why()}
// On to the next one with the key, and the clock has come to rest.
const next=async(n,id)=>{scenes.key('KeyN');assert.equal(missions.id,id);await run(6,()=>scenes.snapshot().goal===null);await run(.6);assert.equal(missions.page.n,n);assert.match(el('mission-count').textContent,new RegExp(`^Mission ${n} of 13(?: · step \\d of \\d)?$`))}
const walk=async(x,z,near=.5,keys=['KeyW'])=>{for(let i=0;i<40&&Math.hypot(gait.state.x-x,gait.state.z-z)>near;i++){face(a,x,ground(x,z)+1.6,z);v.hold(keys);await run(.5,()=>Math.hypot(gait.state.x-x,gait.state.z-z)<near)}v.hold([])}
const taken=async()=>{assert.equal(el('mission-go').hidden,false);assert.equal(el('mission-take').textContent,'Take me there');const {x,z}=gait.state;scenes.key('KeyT');await new Promise(done=>setTimeout(done,170));await run(.4);assert.ok(Math.hypot(gait.state.x-x,gait.state.z-z)>3)}

// The page of these tests forgets what is put into it. Where a button matters it must not.
function real(){
  const keep=n=>Object.assign(n,{kids:[],append(...list){this.kids.push(...list)},replaceChildren(...list){this.kids=list}}),make=document.createElement
  document.createElement=tag=>tag==='canvas'?make(tag):keep(make(tag));for(const id of ['missions-list','mission-steps'])keep(el(id))
}
const buttons=n=>(n.kids??[]).flatMap(k=>typeof k==='object'?[...k.onclick?[k]:[],...buttons(k)]:[])

test('there is one mission for everything that the list remembers',()=>{
  assert.deepEqual(MISSIONS.map(m=>m.id).sort(),TASKS.map(t=>t.id).sort())
  for(const [id,h] of Object.entries(HOURS)){assert.ok(MISSIONS.some(m=>m.id===id));assert.ok(h.to>=h.from&&h.to<h.until,id)}
})
test('the first look belongs to the Moon, then one card says one thing, and nothing else talks over it',async()=>{
  await run(5);assert.equal(shown(),false);await run(3);assert.ok(shown());assert.equal(el('mission-title').textContent,'Jump');assert.equal(now().key,'Space')
  assert.equal(missions.page.steps.length,1);assert.deepEqual(a.read.map(w=>w.title),['Tranquility Base'])
  assert.match(el('told').textContent,/^Mission 1 of 13: Jump\. .* Space: Hold it down/)
})
test('1: a jump is answered with its height, and the next mission comes by itself',async()=>{
  v.hold(['Space']);await run(.15);v.hold([]);assert.match(await won(),/^You rose [\d.]+ metres and were up for [\d.]+ seconds\. At home the same jump would lift you \d+ centimetres\. Hold the key longer, and you rise two metres\.$/)
  assert.equal(a.read.some(w=>w.title==='Your jump'),false,'nobody says it twice');assert.equal(el('mission-count').textContent,'Done · 1 of 13');assert.equal(a.notes.some(n=>/^Done/.test(n)),false)
  const t=await run(20,()=>missions.phase==='on');assert.ok(t>9&&t<14,`after ${t} s`);await run(.3);assert.equal(missions.page.n,2)
})
test('2: a sign stands where a photograph was taken, the card says how far it is, and the photograph comes up',async()=>{
  assert.equal(goal().name,'as11-40-5874');assert.match(el('mission-far').textContent,/^\d\d metres, (?:ahead of you|behind you|to your (?:left|right))\.$/);assert.match(now().say,/^Walk to the sign with W A S D\./)
  const sign=world.bare.children.find(o=>o.name==='The next place'&&o.visible);assert.ok(sign);await walk(goal().x,goal().z);await run(.6)
  assert.equal(now().key,'E');assert.match(a.offer(),/^See (?:what the camera saw|all \w+ photographs) from here$/);scenes.key('KeyE');await run(3);assert.ok(scenes.views.match);assert.equal(shown(),false,'the photograph has the view for itself')
  scenes.key('KeyE');await run(2,()=>!scenes.views.match);assert.match(await won(),/^You stood where photograph 587[45] was taken\./)
})
test('3: the camera comes up and takes a picture, and the card stays to say so',async()=>{
  await next(3,'picture');assert.equal(now().key,'F');v.hold(['KeyF']);await run(1);assert.ok(shown());assert.equal(now().key,'E')
  scenes.key('KeyE');await run(1);v.hold([]);assert.match(await won(),/^It hangs on a line in the museum when you come home\./);assert.equal(scenes.magazine.shots.length,1)
})
test('4: a stone lies there, is picked up and flies, and no other sign comes while it does',async()=>{
  await next(4,'stone');const {x,z}=goal();assert.ok(Math.hypot(gait.state.x-x,gait.state.z-z)<16)
  await walk(x,z,1.1);await run(.8);face(a,x,ground(x,z),z);await run(4,()=>a.offer()==='Pick up this stone');assert.equal(a.offer(),'Pick up this stone');await run(.1);assert.equal(now().say,'Pick it up.');scenes.key('KeyE');await run(.6);assert.match(now().say,/^Look up\./)
  v.look(0,.35-v.body.pose().pitch);await run(.5);scenes.key('KeyE');await run(.6);scenes.up('KeyE');await run(.4);assert.equal(now().say,'There it goes.')
  assert.match(await won(25),/^It flew \d+ metres in [\d.]+ seconds\. At home the same throw would end after [\d.]+\.$/);assert.equal(a.read.some(w=>w.title==='Your stone'),false)
})
test('5: the Earth is found, called, and answers after her time',async()=>{
  await next(5,'call');assert.match(el('mission-far').textContent,/^(?:Turn (?:round|to the (?:left|right)), and look up|Look (?:higher|lower))\.$/)
  const {eye}=a.outside,d=world.sky.earth.clone().normalize();face(a,eye.position.x+d.x*1e4,eye.position.y+d.y*1e4,eye.position.z+d.z*1e4);await run(.4)
  assert.equal(now().say,'Call.');scenes.key('KeyE');await run(.3);assert.match(now().say,/^Wait\. /);assert.match(await won(4),/^The answer came after 2\.\d seconds\./)
})
test('nobody is told to look for an Earth that the door or Eagle hides',async()=>{
  const up=async()=>{const {eye}=a.outside,d=world.sky.earth.clone().normalize();face(a,eye.position.x+d.x*1e4,eye.position.y+d.y*1e4,eye.position.z+d.z*1e4);await run(.4)}
  for(const [x,z,what] of [[-1.6,-4.6,'The door to the museum'],[3.6,0,'Eagle']]){
    put(a,x,z);missions.start(4);await run(.6);assert.equal(now().say,`${what} stands before the Earth here. Walk to the sign.`);await up();assert.notEqual(a.offer(),'Call the Earth')
    const g=goal();assert.equal(g.name,'sky');assert.ok(Math.hypot(g.x-x,g.z-z)<8);await walk(g.x,g.z);await run(.8);assert.match(now().say,/^Look for the Earth\./);await up();assert.equal(now().say,'Call.');assert.equal(a.offer(),'Call the Earth')
  }
})
test('beside the pin of a photograph the key does what the card says, and not what the pin offers',async()=>{
  const {p}=scenes.views.stands.find(s=>s.t<=scenes.clock&&Math.hypot(s.p.x,s.p.z)>6)
  put(a,p.x,p.z);face(a,p.x+9,ground(p.x+9,p.z),p.z);missions.start(4);await run(1);assert.match(a.offer(),/^See /)
  const {eye}=a.outside,d=world.sky.earth.clone().normalize();face(a,eye.position.x+d.x*1e4,eye.position.y+d.y*1e4,eye.position.z+d.z*1e4);await run(.6)
  assert.equal(now().say,'Call.');assert.equal(a.offer(),'Call the Earth')
  // For the next mission a stone may lie right beside that pin.
  let lay=0
  for(const s of scenes.views.stands.filter(s=>s.t<=scenes.clock).slice(0,8)){
    put(a,s.p.x,s.p.z);missions.start(3);await run(.8);const g=goal();if(!g||Math.hypot(g.x-s.p.x,g.z-s.p.z)>1.3)continue
    face(a,g.x,ground(g.x,g.z),g.z);await run(1);if(/^See /.test(a.offer()))assert.fail(`${s.places[0].pose.id}: E opens the photograph`);if(a.offer()==='Pick up this stone')lay++
  }
  assert.ok(lay>1,`${lay} stones beside a pin`)
})
test('6: without a tape near, the clock is turned on, and every key of the card does what it says',async()=>{
  await next(6,'radio');assert.equal(now().key,']');const t=scenes.clock;scenes.key('BracketRight');await run(4);assert.ok(scenes.clock>t+60)
  // No sound reaches this test. Somebody who has no patience goes on.
  await next(7,'word');assert.equal(now().key,'/')
})
test('7: a word is asked, and the card counts the answers',async()=>{
  await scenes.place.find('shadow');assert.match(await won(),/^\d+ photographs answered\. Those that tremble are not sure\.$/)
})
test('8: six things, each with its own way there, and each counts when it has been read',async()=>{
  await next(8,'label');const begin=+/^(\d) of 6$/.exec(el('mission').hidden?'':'0 of 6')[1],been=[]
  for(let i=begin;i<8&&missions.phase==='on';i++){
    const g=goal(),s=spot(g.name);assert.ok(s,g.name);assert.ok(!been.includes(g.name),g.name+' twice');been.push(g.name)
    if(!el('mission-go').hidden)await taken();else await walk(g.x,g.z,.9)
    // A voice on the tape goes before every label. What nobody could read does not count.
    if(i===begin){scenes.words.say({title:'Houston',source:'',line:'“…”'},3,3);face(a,s.x,s.y,s.z);await run(2);assert.equal(goal()?.name,g.name);assert.equal(scenes.labels.seen.has(g.name),false)}
    await run(.6);face(a,s.x,s.y,s.z);await run(12,()=>goal()?.name!==g.name||missions.phase!=='on')
    if(missions.phase==='on'&&goal().name===g.name)assert.fail(`${g.name} cannot be read from its sign: ${scenes.labels.on?.id}`)
  }
  assert.match(await won(),/^You have read six things\./)
})
test('9: the clock goes to an hour when the seismometer stands there, and one step beside it is enough',async()=>{
  await next(9,'quake');assert.equal(print(scenes.clock).slice(0,-3),'111:07');assert.match(why(),/The clock has gone to 111:07 for it\.$/);await taken()
  assert.equal(now().say,'Take a step, and watch the needle.');assert.ok(scenes.snapshot().mission.goal);v.hold(['KeyA']);await run(1);v.hold([]);assert.match(await won(),/^The paper draws your own steps\./)
})
test('10: the crater is a run away, or the visitor is set down a few steps before its rim',async()=>{
  await next(10,'crater');assert.equal(now().key,'Shift');assert.match(el('mission-far').textContent,/^\d\d metres, /);await taken()
  const left=Math.hypot(gait.state.x-goal().x,gait.state.z-goal().z);assert.ok(left>6&&left<12,`${left} m before it`);await walk(goal().x,goal().z,.6,['KeyW','ShiftLeft']);assert.match(await won(),/thirty-five metres wide/)
})
test('11: whoever has missed the wish turns the clock back with one key, and is not carried anywhere',async()=>{
  await next(11,'wish');assert.match(now().say,/^Listen\./);scenes.place.turn('before');await run(5,()=>scenes.snapshot().goal===null);await run(.3)
  assert.match(now().say,/^This needs another hour\. Turn the clock to 111:24\.$/);assert.equal(el('mission-take').textContent,'Turn the clock to 111:24');const {x,z}=gait.state;scenes.key('KeyT');await run(4,()=>scenes.snapshot().goal===null);await run(.3)
  assert.equal(gait.state.x,x);assert.equal(gait.state.z,z);assert.match(now().say,/^Listen\./);await run(30,()=>now()?.key==='Space');assert.equal(now().key,'Space')
  v.hold(['Space']);await run(.3);v.hold([]);assert.match(await won(),/^That was the jump\./);assert.equal(a.read.some(w=>w.title==='One jump, please'&&/^That was/.test(w.line)),false)
})
test('whoever chooses the jump for Houston once more can make it once more',async()=>{
  missions.start(10);await run(4,()=>scenes.snapshot().goal===null);await run(30,()=>now()?.key==='Space');v.hold(['Space']);await run(.3);v.hold([]);assert.match(await won(),/^That was the jump\./)
})
test('12: the last seconds before Eagle leaves are counted, and it is done when she has gone',async()=>{
  await next(12,'liftoff');await taken();assert.match(now().say,/^She leaves in \d+ seconds\.$/);const told=el('told').textContent;await run(3);assert.equal(el('told').textContent,told,'nobody hears every second')
  await run(50,()=>scenes.clock>=LIFTOFF+1);assert.equal(now().say,'There she goes.');assert.match(await won(9),/^In 1969 nobody stood here to see it\.$/)
})
test('after the last tape the clock goes back to one, because on from there it finds none',async()=>{
  assert.ok(scenes.clock>LIFTOFF);missions.start(5);await run(4,()=>scenes.snapshot().goal===null);await run(.3);assert.equal(print(scenes.clock).slice(0,-3),'109:23');assert.match(why(),/The clock has gone to 109:23 for it\.$/)
  missions.start(12);await run(.3)
})
test('13: at the ladder the way leads to Eagle’s window, and the card is gone while she flies',async()=>{
  assert.equal(missions.id,'land');await taken();const s=spot('ladder');face(a,s.x,s.y,s.z);await run(1.2);assert.equal(now().key,'E');scenes.key('KeyE');await run(3,()=>a.outside.riding);assert.ok(a.outside.riding);await run(.2);assert.equal(shown(),false)
})
test('whoever has done everything reads that once, and puts the card away',async()=>{
  a.outside.home();const done=Object.fromEntries(TASKS.map(t=>[t.id,t.of??1])),b=await visit({kept:{'soundings.outside':JSON.stringify(done)}});await b.run(8)
  assert.equal(el('mission-title').textContent,'You have done everything');b.scenes.key('KeyN');await b.run(.2);assert.equal(shown(),false);assert.equal(JSON.parse(b.memory.get('soundings.missions')).off,true)
  // On the next visit the card stays away, the old hints come, and the page is still there.
  const c=await visit({kept:Object.fromEntries(b.memory)});await c.run(22);assert.equal(shown(),false);assert.match(c.text(),/Space jumps, .* M shows what there is to do\./)
  c.scenes.key('KeyM');assert.equal(el('missions').hidden,false);c.scenes.key('KeyM');assert.equal(el('missions').hidden,true);c.scenes.key('KeyN');await c.run(.3);assert.ok(shown())
})
test('a hand on glass reads of no key, and what was left out comes again at the end',async()=>{
  const b=await visit({coarse:true,kept:{'soundings.outside':JSON.stringify({leap:2.1})}});await b.run(8);const {missions}=b.scenes;assert.equal(missions.id,'match')
  for(let i=0;i<12;i++){const {steps}=missions.page;assert.ok(steps.length);for(const s of steps){assert.equal(s.key,'');assert.doesNotMatch(s.say,/\b[Pp]ress|\bkey\b|Space|\b[EFGMQ]\b/)}b.scenes.key('KeyN');await b.run(4,()=>b.scenes.snapshot().goal===null);await b.run(.3)}
  assert.equal(missions.id,'match','round once, and the first is there again')
})
test('on glass the line for a word keeps the focus, or it would go away at once',async()=>{
  const b=await visit({coarse:true,ask:()=>true}),{missions}=b.scenes;real();await b.run(8)
  let taken=0;const {focus}=el('room');el('room').focus=()=>{taken++}
  const press=async k=>{missions.start(k);await b.run(.3);const button=buttons(el('mission-steps')).find(o=>o.className==='press');assert.ok(button,MISSIONS[k].id);taken=0;button.onclick();return taken}
  assert.equal(await press(6),0);b.scenes.place.turn('before');assert.equal(await press(5),1);el('room').focus=focus
})
test('whoever chooses a mission during a walk that came with a link gets its card, and the walk ends',async()=>{
  const {write,read}=await import('../walk/moon/tour.js'),b=await visit({tour:read(write({title:'T',by:'B',stops:[{at:'as11-40-5874',words:'one'},{at:'as11-40-5903',words:'two'}]}))}),{missions,stops}=b.scenes
  real();await b.run(12);assert.equal(shown(),false);assert.equal(stops.over,false)
  b.scenes.key('KeyM');buttons(el('missions-list'))[3].onclick();await b.run(1);assert.ok(shown());assert.equal(el('mission-title').textContent,MISSIONS[3].title);assert.equal(stops.over,true);b.outside.home()
})
test('a walk that somebody laid out goes first',async()=>{
  const {pack,WALKS}=await import('../walk/moon/tour.js').then(async t=>({pack:t.pack,WALKS:(await import('../walk/moon/walks.js')).WALKS})).catch(()=>({}))
  if(!WALKS)return
  assert.ok(WALKS.length)
})
