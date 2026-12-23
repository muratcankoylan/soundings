// One long outing with everything that may go wrong on it: tapes and pictures that do
// not come, a window that loses the keys, a clock that is turned at the wrong moment.
// What the visitor reads has to be true all the same, and nothing of theirs gets lost.
import test,{mock} from 'node:test'
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {recorder} from './robot-recorder.mjs'
import {apply} from '../walk/moon/gate.js'
import {pack} from '../walk/moon/postcard.js'
import {packTrail} from '../walk/moon/prints.js'
import {unfold} from '../walk/moon/radio.js'
import {clockOf} from '../walk/moon/today.js'
import {twilight} from '../walk/moon/hours.js'
import {LANDING,HATCH,parse} from '../walk/moon/frame.js'
import {flight,CONTACT} from '../walk/moon/landing.js'
import {YOURS} from '../walk/moon/witness.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
// What the window tells the Moon when another one gets the keys.
let blur=null
globalThis.addEventListener=(type,run)=>{if(type==='blur')blur=run}
// A browser that can write films.
let film=null
Object.assign(globalThis,{HTMLCanvasElement:class{captureStream(){}},MediaRecorder:class{state='inactive';static isTypeSupported=()=>true;constructor(){film=this}start(){this.state='recording'}pause(){this.state='paused'}resume(){this.state='recording'}stop(){this.state='inactive'}}})
const tape=recorder(),{reel}=tape,played=[];let loud=false
tape.heard=s=>played.push([s,m.outside.scenes.snapshot().goal])
// The rest of the museum, as far as it is asked. A photograph may be on its way, or lost.
const home=[],read=[],ticks=[],issues=[],kept=new Map([['soundings.missions','{"off":true}']]),storage={getItem:k=>kept.get(k)??null,setItem(k,v){if(full)throw Error('QuotaExceededError');kept.set(k,v)},removeItem(k){kept.delete(k)}}
let photo=null,weigh=null,still=false,refuse='',glass=false,full=false
const letter={clock:LANDING+1800,position:[.4,1.66,.3],quaternion:[0,0,0,1]},far=Array.from({length:30},(_,i)=>({x:20+i*.7,z:30,yaw:0,side:i%2,deep:.5,kind:0,mine:true}))
// One photograph that covers all of the ground, for the key P. It may be lost as well.
let lost=false
const cover={box:[-28,-34,92,38],perMetre:1},flat={lean:true,table:async()=>{if(lost)throw Error('offline');return {...cover,whole:{...cover,file:'whole'},near:null,photographs:['as11-40-5850'],who:Array.from({length:72},()=>'01'.repeat(120))}},picture:async()=>({width:120,height:72,close(){}})}
let m=null
m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:text=>issues.push(text),link:{card:pack(letter,()=>0),guest:packTrail(far),storage,flat,quality:'medium',device:{get coarse(){return glass}},
  sound:()=>loud?tape:null,tape:tape.tape,tell:line=>home.push(line),reduced:()=>still,record(what,v){if(what===refuse){refuse='';throw Error('refused')}ticks.push([what,v])},
  photo:async(id,signal)=>photo?photo(id,signal):new m.T.Texture(),seek:text=>weigh(text)}})
const {outside}=m,{scenes,gait,world}=outside,{views,words}=scenes,v=visitor(m,{x:4,z:9,rate:20}),el=id=>document.getElementById(id)
m.lively=true
// Everything that is shown, with the seconds that it was asked to stay.
const gaps=[] // every line of NASA's transcript with three stars in it, and what stands under it
{const say=words.say.bind(words);words.say=(w,rank,seconds)=>{const ok=say(w,rank,seconds);if(ok){read.push({...w,rank});if(w.line?.includes('***'))gaps.push(w.source)}return ok}
  const aside=words.aside.bind(words);words.aside=(line='',...rest)=>{if(line.includes('***'))gaps.push(line);return aside(line,...rest)}}
el('seen').setAttribute=(k,on)=>{el('seen').lit=on}
async function run(seconds,until=()=>false){for(let t=0;t<seconds&&!until();t+=.05){tape.now+=.05;v.step();await new Promise(setImmediate)}}
// Straight to a place, round the frame of the way back and not through it.
function put(x,z){const [a,,b]=apply(outside.door.outside,[6,0,1]);for(const p of [[a,b],[x,z]]){gait.place(...p);outside.step(0)}}
const turn=async(id,seconds=4)=>{assert.ok(scenes.place.turn(id));await run(seconds,()=>scenes.snapshot().goal===null)}
const out=async(id='as11-40-5927')=>{v.hold([]);outside.home();assert.ok(await outside.into(id));await run(5)}
const line=()=>el('dispatch').hidden?'':el('line').textContent,offer=()=>el('act').hidden?'':el('act').lastElementChild.textContent,text=()=>read.map(w=>w.title+': '+w.line).join('\n')

test('a picture from the hour after the landing can be walked into, and what is said about it is true',async()=>{
  assert.ok(letter.clock<HATCH);assert.ok(outside.leads('for-you'));outside.home();assert.ok(await outside.into('for-you'))
  assert.ok(Math.abs(scenes.clock-letter.clock)<1);assert.equal(m.inside()(gait.state.x,gait.state.z),false,'and nobody is set down inside Eagle')
  await run(1);assert.match(text(),/A photograph for you/);assert.doesNotMatch(text(),/footprints that end at your feet/,'they end elsewhere')
  await run(4);await turn('landed');assert.ok(world.prints.guests>9);assert.doesNotMatch(text(),/only footprints/)
})
test('without any sound nobody is told that a minute has no tape, when it has one',async()=>{
  // This one holds a phone, and reads about fingers and not about keys.
  glass=true;await out();await turn('step');read.length=0;const below=new Set();await run(36,()=>{below.add(el('aside').textContent);return false});assert.doesNotMatch(text(),/has no tape/)
  const all=text()+[...below].join(' ');assert.match(all,/raise the camera, then tap with the other thumb/);assert.match(all,/“Missions” shows what (?:there is to do|else there is)/);assert.doesNotMatch(all,/Space|Hold F|\bQ\b|[Pp]ress|\bkeys?\b/);glass=false
})
test('while the clock turns no voice of another minute is heard',async()=>{
  loud=true;await out();await turn('step');await run(12);assert.ok(played.length&&reel.playing)
  // From hour to hour, past all that was said in between.
  played.length=0;scenes.place.turn('camera');await run(.1);assert.equal(reel.playing,false,'and the one that spoke stops at once')
  for(const id of ['flag','ways','washington']){await run(5);scenes.place.turn(id)}
  await run(8);assert.ok(played.length);for(const [s,goal] of played)assert.equal(goal,null,s.title+' sounded while the clock turned')
})
test('what three stars in a line mean is said once, where they first stand',async()=>{
  loud=true;await out();await turn('ways');await run(150,()=>gaps.length>2);assert.ok(gaps.length>1,gaps.join(' | '))
  assert.match(gaps[0],/\. Three stars: nobody could write these words down$/);for(const line of gaps.slice(1))assert.doesNotMatch(line,/Three stars/)
})
test('a sound that stands still does not hold the time, and a tape that does not come is said to be missing',async()=>{
  await turn('step');await run(8);assert.ok(reel.playing);tape.tapes='still';await run(2);const was=scenes.clock;await run(8);assert.ok(scenes.clock-was>7.5,scenes.clock-was)
  // Told once at every hour, and long enough to be read.
  // Away from Eagle: whoever looks under it reads about the engine instead.
  tape.tapes='lost';for(const id of ['flag','step']){let seen=0;await turn(id);v.look(.7,-.2);await run(40,()=>{seen+=/tape of this minute has not arrived/.test(line())?.05:0});assert.ok(seen>8&&seen<10,id+' '+seen)}
  tape.tapes='run'
})
test('whoever asks for captions reads every voice, even beside other words and with the notes hidden',async()=>{
  const spoken=unfold().find(s=>s.title==='At the foot of the ladder').words.map(w=>w[3]),seen=new Set(),look=()=>{for(const id of ['dispatch','aside'])if(!el(id).hidden)for(const s of spoken)if((id==='aside'?el(id).textContent:line()).includes(s))seen.add(s)}
  el('notes').checked=true
  for(const plain of [false,true]){
    el('unmarked').checked=plain;words.aside();seen.clear();await turn('step');words.say({title:'Your stone',line:'It is in your hand.'},3,60);await run(30,()=>{look();return seen.size===spoken.length});assert.deepEqual([...seen],spoken,'notes hidden: '+plain)
    scenes.place.turn('camera');assert.ok(el('aside').hidden||!spoken.some(s=>el('aside').textContent.includes(s)),'what was said goes with the voice when the clock turns')
  }
  el('notes').checked=el('unmarked').checked=false
})
test('a tape of the archive is announced by who speaks on it, and not by its number',async()=>{
  read.length=0;await turn('landed');await run(20);const tape=read.find(w=>w.rank===2);assert.ok(tape,text());assert.match(tape.title,/^The (?:line to the crew|desk in Houston that speaks to the crew)$/);assert.match(tape.source,/tape HR/)
})
test('a picture needs light, the finder does not flicker, and only what a link can name becomes one',async()=>{
  // Whoever presses as fast as they can sees the finder go black no more than three times a second.
  await out();await turn('flag');v.look(.7,-.2);v.hold(['KeyF']);await run(.8);const taken=()=>outside.shots().length
  for(let i=0;i<20;i++){scenes.tap('mouse');await run(.05)}
  await run(.4);const quick=taken();assert.ok(quick>1&&quick<4,quick+' in a second')
  assert.match(text(),/makes a link of it/);assert.ok(outside.card(0))
  // On the way to our own time the picture is dark for a while.
  scenes.place.turn('now');await run(1.2);assert.ok(world.film.uniforms.fade.value>.9);assert.notEqual(offer(),'Take the picture');scenes.tap('mouse');await run(.5);assert.equal(taken(),quick)
  await turn('flag',6);outside.fresh()
  // Nobody stops who walks on. A link names no place farther out than 300 metres.
  put(330,0);await run(.5);scenes.tap('mouse');await run(.5);assert.equal(taken(),1);assert.equal(outside.card(0),null);assert.ok(outside.leads('own-0'),'but it is a way back for the visitor')
  // A browser without room says so once. The pictures stay in the camera.
  full=true;read.length=0;for(let i=0;i<2;i++){scenes.tap('mouse');await run(.6)}
  assert.equal(taken(),3);assert.equal(text().match(/no room to keep all of them/g).length,1);full=false;v.hold([]);outside.fresh()
})
test('one finger, or one key after the other, takes a picture as well, and the shutter waits for nobody who walks on',async()=>{
  await out();await turn('flag');v.look(.7,-.2);const before=outside.shots().length,taken=()=>outside.shots().length-before,raise=async()=>{v.hold(['KeyF']);await run(.8);v.hold([])}
  await raise();await run(1.5);assert.equal(offer(),'Take the picture');scenes.key('KeyE');await run(.5);assert.equal(taken(),1);assert.notEqual(offer(),'Take the picture','one, and not another one with the next key')
  await raise();v.hold(['KeyW']);await run(.6);assert.notEqual(offer(),'Take the picture');v.hold([]);await run(.5)
  await raise();await run(4);assert.notEqual(offer(),'Take the picture');assert.equal(taken(),1);outside.fresh()
})
test('a button hears the second finger as well, and nobody presses it twice with one tap',()=>{
  const press=(id,...how)=>{const b=el(id),was=scenes.turns;document.elementFromPoint=()=>({closest:()=>b});for(const k of how)k==='click'?b.onclick({}):b.onpointerup({pointerType:k,clientX:0,clientY:0});return scenes.turns-was}
  scenes.place.turn('ways');assert.equal(press('later','touch'),1,'while the first finger is down, a browser makes no click');assert.equal(press('later','click'),0,'and the one that may still follow says nothing new')
  assert.equal(press('earlier','mouse','click'),1);const b=el('earlier'),was=scenes.turns;document.elementFromPoint=()=>null;b.onpointerup({pointerType:'touch'});assert.equal(scenes.turns,was,'a finger that has slid off the button does nothing')
})
test('a stone leaves the hand only when it is thrown, and only a throw counts',async()=>{
  const hand=world.part('throw'),stone=()=>world.stones.within(gait.state.x,gait.state.z,1.9,.02).find(s=>s.d<.14),thrown=()=>ticks.filter(t=>t[0]==='outside/throw').length
  await out();for(let x=-20;x<0&&!hand.held;x+=.4){put(x,-14);await run(.05);const s=stone();if(s)hand.take(s)}
  assert.ok(hand.held);await run(.5);const before=thrown()
  // The window loses the keys while the arm is drawn back: nobody hears the key come up.
  for(const lose of [()=>scenes.up('KeyE',true),()=>outside.rest(),()=>blur()]){
    assert.equal(offer(),'Hold to throw farther');scenes.key('KeyE');await run(.4);lose();await run(2.5);assert.ok(hand.held);assert.equal(thrown(),before)
  }
  // Nothing from 1969 is taken along to our own time. It only falls.
  await turn('now',6);await run(3);assert.equal(hand.held,null);assert.equal(scenes.story().today.stone,null);assert.ok(!scenes.story().today.done.includes('stone'))
  assert.ok(!scenes.story().today.done.includes('liftoff'),'and our own time is not the liftoff')
})
test('no stone is offered that lies below a photograph, but one that the visitor threw lies on top of it',async()=>{
  const hand=world.part('throw'),look=s=>{put(s.x,s.z+.75);const e=[s.x-gait.state.x,world.ground.height(s.x,s.z)-world.ground.height(gait.state.x,gait.state.z)-1.64,s.z-gait.state.z],p=v.body.pose();v.look(Math.atan2(-e[0],-e[2])-p.yaw,Math.asin(e[1]/Math.hypot(...e))-p.pitch)}
  const offered=()=>/^Pick up/.test(offer()),mine=()=>[...hand.laid.values()].at(-1)
  await out();let stone=null
  for(let x=-22;x<0&&!stone;x+=.5)for(const s of world.stones.within(x,-11,1.5,.05).filter(s=>s.d<.12)){look(s);await run(.2);if(offered()){stone=s;break}}
  // As long as no photograph comes, our own ground is lit where one knows it, and the stone stays in sight.
  // The first time one line says what the button does, and the numbers come after it.
  const counted=()=>/photographs have been taken out here/.test(read.at(-1)?.line)
  assert.ok(stone);lost=true;read.length=0;scenes.key('KeyP');assert.match(read[0].line,/^Only the ground that the crew photographed stays\./);await run(16,counted);assert.ok(counted(),read.map(r=>r.line).join(' | '));assert.match(issues.pop(),/photographs on the ground: offline/);assert.ok(offered())
  scenes.key('KeyP');await run(.3);lost=false;scenes.key('KeyP');await run(6,()=>!offered());assert.ok(!offered(),'nobody can see it now: '+offer());assert.equal(scenes.snapshot().seen.lying,1)
  scenes.key('KeyP');await run(.3);assert.ok(offered());scenes.key('KeyE');await run(.5);assert.ok(hand.held)
  scenes.key('KeyP');const before=hand.laid.size;scenes.key('KeyE');await run(.4);scenes.up('KeyE');await run(20,()=>hand.laid.size>before);assert.equal(hand.laid.size,before+1)
  assert.ok(mine().yaw>YOURS-1,'a shader knows it by this');look(mine());await run(.4);assert.ok(offered(),'it lies there for everybody to see: '+offer());scenes.key('KeyP');await run(.2)
})
test('what stands on the screen is what the key does, also in the moment after a photograph',async()=>{
  await out();await turn('inside');const place=views.places.find(p=>!p.pose.own&&!p.stand.ring&&p.pose.t<scenes.clock);put(place.stand.p.x+.1,place.stand.p.z+.1);v.look(place.yaw-v.body.pose().yaw);await run(4,()=>offer().startsWith('See '))
  scenes.key('KeyE');await run(3);assert.ok(scenes.snapshot().match);assert.match(line(),/Your eye is where the lens was/);assert.equal(offer(),'Step back')
  // Who held the camera, and how well its place is known, stand with the photograph.
  assert.match(line(),/ Good to (?:\d\d? cm|\d\.\d m), from \d+ points that it shares with other photographs\. /);assert.match(el('source').textContent,/taken by (?:Neil Armstrong|Buzz Aldrin), the record says/)
  scenes.key('KeyE');await run(.1);assert.doesNotMatch(line(),/Your eye is/,'it is not there any more')
  // The Earth is in sight. The key calls it as soon as the screen says so.
  const e=world.sky.earth,p=v.body.pose();let called=null
  for(let i=0;i<60&&!called;i++){
    v.look(Math.atan2(-e.x,-e.z)-v.body.pose().yaw,Math.asin(e.y/e.length())-v.body.pose().pitch);await run(.05)
    if(offer()==='Call the Earth'){scenes.key('KeyE');called=scenes.story().calls}
  }
  assert.equal(called,1)
})
test('a photograph that did not come is offered again to whoever comes back, and nobody hears of it at home',async()=>{
  await out();await turn('inside');const place=views.places.find(p=>!p.pose.own&&!p.stand.ring&&p.stand.places.length===1&&p.pose.t<scenes.clock),{p}=place.stand,near=async()=>{put(p.x+.1,p.z+.1);v.look(place.yaw-v.body.pose().yaw);await run(.2);await run(3,()=>views.close)}
  photo=()=>Promise.reject(Error('offline'));await near();assert.match(text(),/That photograph could not be loaded/);assert.equal(views.close,false)
  photo=null;put(p.x+40,p.z);await run(.5);await near();assert.ok(views.close,'the line is back')
  // On its way while the visitor goes home. The line fails only then.
  put(p.x+40,p.z);await run(.5);let fail=null;photo=()=>new Promise((_,no)=>{fail=no});await near();assert.ok(fail);home.length=0;outside.home();fail(Error('offline'));await run(.5);assert.deepEqual(home,[])
  photo=null;await out();await turn('inside');await near();assert.ok(views.close)
})
test('of two photographs from one spot the later one is not there before its time',async()=>{
  const s=views.stands.find(s=>!s.ring&&s.places.at(-1).pose.t>s.t+3),last=s.places.at(-1),clock=last.pose.t-1
  const stay=async clock=>{for(let i=0;i<40;i++){views.update(.05,{x:s.p.x,z:s.p.z,yaw:last.yaw,clock});await new Promise(setImmediate)}}
  await out();await stay(clock);assert.equal(views.near.stand,s);assert.ok(views.near.pose.t<=clock,views.near.pose.id)
  // And it does not stay when the clock is turned back, even for somebody who keeps looking round.
  await stay(last.pose.t+1);assert.equal(views.near,last);views.update(.05,{x:s.p.x,z:s.p.z,yaw:last.yaw+.5,clock});assert.equal(views.near,null)
})
test('a line that hangs keeps nobody in the dark',async()=>{
  outside.home();home.length=0;photo=()=>new Promise(()=>{});mock.timers.enable({apis:['setTimeout']})
  let done=null;outside.into('as11-40-5915').then(v=>{done=v});await new Promise(setImmediate);mock.timers.tick(7900);await new Promise(setImmediate);assert.equal(done,null)
  mock.timers.tick(200);for(let i=0;i<4;i++)await new Promise(setImmediate);mock.timers.reset();assert.equal(done,false);assert.equal(outside.active,false)
  assert.deepEqual(home,['This photograph is still on its way. Walk on against it once more.']);photo=null;assert.ok(await outside.into('as11-40-5915'))
})
test('a word finds its photographs whatever letters it is written with, and what answers goes home with nobody',async()=>{
  const asked=[],answer=async text=>{asked.push(text);return {heard:text,all:9,draw(){},chance:id=>id==='as11-40-5872'?1:0}},pins=()=>views.stands.filter(s=>s.asked).length
  weigh=answer;await out();await turn('step');await scenes.place.find('ombré');assert.deepEqual(asked,['ombré']);assert.deepEqual(scenes.seek.shown,['as11-40-5872']);assert.equal(pins(),1)
  // It was taken later. When its print has gone, the way to it has gone as well.
  for(let i=0;i<130;i++)scenes.update(1,{here:gait.state,open:1,active:true});assert.deepEqual(scenes.seek.shown,[]);assert.equal(pins(),0)
  await scenes.place.find('тень');assert.equal(asked.length,1);assert.match(line(),/know English words only/)
  weigh=()=>Promise.reject(Error('offline'));await scenes.place.find('shadow');assert.match(line(),/cannot be asked just now/)
  weigh=answer;await scenes.place.find('shadow');assert.equal(scenes.seek.shown.length,1);outside.home();assert.deepEqual(scenes.seek.shown,[]);assert.equal(pins(),0)
})
test('our own time goes on while the museum pauses',async()=>{
  await out();await turn('now',6);const real=Date.now;Date.now=()=>real()+36e5;await run(.1);assert.ok(Math.abs(scenes.clock-clockOf(Date.now()))<2);Date.now=real;await turn('flag',6)
})
test('after this very minute comes the next sunset or sunrise, and it takes about a minute',async()=>{
  await out();await turn('now',6);read.length=0;const soon=twilight();scenes.key('BracketRight');await run(5,()=>scenes.snapshot().goal===null)
  assert.match(text(),soon.goes?/^The next sunset: .* the Sun goes down here\. .*The Sun is in the west, /:/^The next sunrise: .* the Sun comes up here, .*The Sun comes in the east, /)
  assert.ok(text().includes(soon.when));assert.equal(scenes.place.look().hour,'twilight')
  assert.ok(Math.abs(scenes.clock-soon.from)<9);let took=0,before=scenes.clock,said=0
  await run(100,()=>{took+=.05;const step=scenes.clock-before;before=scenes.clock;assert.ok(step>=0&&step<700*.06,'the time runs evenly');if(!said&&read.some(w=>/^The (?:last|first) of the Sun$/.test(w.title)))said=scenes.clock;return scenes.clock>=soon.until-1})
  assert.ok(took>50&&took<80,took+' seconds');assert.ok(said>=soon.at&&said<soon.at+30);assert.match(text(),/Come back on .* and see it happen\.$/)
  // Then the clock counts seconds again, and one hour back is where this began.
  await run(2);assert.ok(scenes.clock<soon.until+4);scenes.key('BracketRight');await run(1);assert.ok(scenes.clock<soon.until+6,'nothing comes after it')
  const begins=()=>scenes.snapshot().goal===null
  scenes.key('BracketLeft');await run(6,begins);assert.ok(Math.abs(scenes.clock-soon.from)<900);await run(1);scenes.key('BracketLeft');await run(6,begins);assert.ok(Math.abs(scenes.clock-clockOf(Date.now()))<9)
  assert.ok(!scenes.story().today.done.includes('liftoff'));await turn('flag',6)
})
test('the printed map beside the museum opens at the spot and the second where somebody stands',async()=>{
  await out();await turn('flag');put(4,9);v.look(.9,-.1);await run(.4)
  const at=new URLSearchParams(scenes.place.map.slice(1)),[x,z,turned]=at.get('spot').split(',').map(Number),ahead=new m.T.Vector3();outside.eye.getWorldDirection(ahead)
  assert.ok(Math.abs(parse(at.get('at'))-scenes.clock)<1.1,at.get('at'));assert.ok(Math.hypot(x-gait.state.x,z-gait.state.z)<.02)
  assert.ok(Math.abs(Math.sin(turned*Math.PI/180)-ahead.x/Math.hypot(ahead.x,ahead.z))<.001&&Math.abs(Math.cos(turned*Math.PI/180)+ahead.z/Math.hypot(ahead.x,ahead.z))<.001)
  // It knows the walk alone: not the hours before and after it, and not our own time.
  for(const id of ['landed','before','now']){await turn(id,9);assert.equal(scenes.place.map,'',id)}
})
test('without motion no edge sweeps across the view by itself',async()=>{
  await out();await turn('inside');still=true;const place=views.places.find(p=>!p.pose.own&&!p.stand.ring&&p.pose.t<scenes.clock),edges=new Set(),fades=new Set()
  put(place.stand.p.x+.1,place.stand.p.z+.1);await run(.2);await run(3,()=>views.close);await run(.2);scenes.key('KeyE');await run(6,()=>{edges.add(scenes.snapshot().match?.edge??0);return false})
  assert.ok(edges.size>1&&edges.size<4,[...edges].join());still=false;scenes.key('KeyE');await run(2)
})
test('what the photographs know is explained for as long as it takes to read',async()=>{
  const lies=()=>/^Now one of the crew’s own photographs lies on the ground/.test(read.at(-1)?.line)
  await out();read.length=0;scenes.key('KeyP');await run(16,lies);const said=read.at(-1);assert.ok(lies(),said?.line)
  let t=0;await run(40,()=>{t+=.05;return line()!==said.line});assert.ok(t>said.line.length/18,t+' s for '+said.line.length+' letters');scenes.key('KeyP')
})
test('Eagle is boarded only by those who still want to, and what was open outside is closed there',async()=>{
  // Whoever turns the clock on while Eagle is still loading stays on the ground.
  await out();const late=outside.board();scenes.place.turn('flag');assert.equal(await late,false);assert.equal(outside.riding,'');await run(4)
  scenes.key('KeyP');await run(1);assert.equal(el('seen').lit,'true')
  assert.ok(await outside.board());await run(1);assert.ok(outside.riding);assert.equal(el('seen').lit,'false');assert.ok(el('seen').hidden)
  // A voice at home cannot turn the clock of a flight, or hang prints into its window.
  assert.equal(scenes.place.turn('flag'),false);assert.equal(scenes.place.step(1),false);await scenes.place.find('shadow');assert.deepEqual(scenes.seek.shown,[]);assert.ok(outside.riding)
  // Over the crater in the east, and from there out of the hatch. Nobody has run to it.
  const east=world.ground.craters.find(c=>c.name==='Little West');let at=CONTACT-4;while(flight(at).togo<east.x)at-=.5
  outside.ride.take(at);await run(.3);outside.draw(.05);await run(.1);assert.ok(Math.hypot(outside.eye.position.x-east.x,outside.eye.position.z-east.z)<east.d/2)
  scenes.key('BracketRight');await run(4);assert.equal(outside.riding,'');assert.ok(outside.active);assert.ok(!scenes.story().today.done.includes('crater'));assert.equal(el('seen').hidden,false)
  scenes.key('KeyP');await run(1);assert.equal(el('seen').lit,'true','one press is enough');scenes.key('KeyP')
})
test('when Eagle cannot be opened, the visitor reads it where they stand',async()=>{
  refuse='outside/ride';assert.equal(await outside.board(),false);assert.match(line(),/Eagle’s window could not be opened/);assert.equal(outside.riding,'');assert.equal(world.film.uniforms.fade.value,0)
  assert.deepEqual(issues,['Eagle could not be boarded.'])
})
test('the film of the walk waits while the museum pauses',async()=>{
  await out();await turn('flag',6);put(-9,-10);for(let i=0;i<3;i++){v.hold(['KeyW']);await run(8);v.look(3)}
  v.hold([]);outside.home();m.camera.position.set(2,1.64,2);const paint=async seconds=>{for(let t=0;t<seconds;t+=.05){await run(.05);outside.draw(.05)}}
  await paint(4);assert.ok(outside.airing);assert.equal(film.state,'recording');outside.rest();assert.equal(film.state,'paused');await paint(.5);assert.equal(film.state,'recording')
})
