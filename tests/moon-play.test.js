// Somebody who presses everything, in any order. After every picture the same things have
// to be true: what is said, heard and seen belongs to the hour on the clock, nobody stands
// in a wall, and nothing that a visitor has done is lost or made up. The dice are fixed,
// so whatever breaks breaks again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {recorder} from './robot-recorder.mjs'
import {apply} from '../walk/moon/gate.js'
import {dice,print,LIFTOFF} from '../walk/moon/frame.js'

const SEEDS=[7,40,50],SECONDS=60,DT=1/20
globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
let blur=null
globalThis.addEventListener=(type,run)=>{if(type==='blur')blur=run}

// The crew's photographs for the ground, as small as they can be. They come late.
const LAID={box:[-28,-34,92,38],perMetre:1},table={...LAID,whole:{...LAID,file:'whole'},near:{...LAID,file:'near'},photographs:['as11-40-5854','as11-40-5943'],who:Array.from({length:72},(_,j)=>(j<34?'01':'02').repeat(120))}
let open=0
const flat={lean:false,table:async()=>table,async picture(){for(let i=0;i<90;i++)await new Promise(setImmediate);open++;return {width:120,height:72,close(){open--}}}}
const tape=recorder(),events=[],issues=[],kept=new Map()
const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:text=>issues.push(text),link:{quality:'low',flat,sound:()=>tape,tape:tape.tape,
  storage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>void kept.set(k,v),removeItem:k=>void kept.delete(k)},record:(what,value)=>events.push([what,value]),
  seek:async heard=>({heard,all:9,draw(){},chance:id=>id.endsWith(heard)?1:.01})}})
const {outside}=m,{scenes,gait,world}=outside,{views,list,labels}=scenes,v=visitor(m,{x:4,z:9,rate:1/DT}),el=id=>document.getElementById(id)
const east=world.ground.craters.find(c=>c.name==='Little West'),crew=views.places.filter(p=>!p.pose.own)
el('seen').setAttribute=(k,on)=>{el('seen').lit=on==='true'}
m.lively=true
// As index.html has them before anybody goes out.
const screen=['dispatch','act','aside','hours','finder'];for(const id of screen)el(id).hidden=true

// What was wrong, once for each kind, with the last things that were done.
const faults=new Map(),done=[]
const fault=(kind,text)=>{if(!faults.has(kind))faults.set(kind,`${text}. Before that: ${done.slice(-4).join(', ')}`)}
// What the visitor has really done, by the names of the list.
let deeds=new Set(),was={},t=0
function deed(){
  const q=scenes.snapshot(),{x,z,leap}=gait.state,quake=world.part('seismometer')?.group
  const now={leap,match:q.match&&!/^own/.test(q.match.id),radio:tape.reel.playing||tape.player.stats.playing,label:labels.seen.size>=6,
    quake:quake?.visible&&Math.hypot(x-quake.position.x,z-quake.position.z)<13,crater:!outside.riding&&Math.hypot(x-east.x,z-east.z)<east.d/2+5.5,
    liftoff:Math.max(scenes.clock,q.goal??0)>LIFTOFF-620&&Math.min(scenes.clock,q.goal??Infinity)<LIFTOFF+7200}
  for(const k in now)if(now[k])deeds.add(k)
}
function look(){
  const q=scenes.snapshot(),{clock}=scenes,out=outside.active,flies=!!outside.riding,turns=q.goal!==null,{x,y,z,air,lift}=gait.state,eye=outside.eye.position,fade=world.film.uniforms.fade.value
  const line=el('dispatch').hidden?'':el('line').textContent
  if(![eye.x,eye.y,eye.z,x,y,z,clock,world.clock,fade,world.film.uniforms.exposure.value].every(Number.isFinite))fault('number','something is not a number at '+print(clock))
  if(flies!==was.flies||out!==was.out||turns)t=0;else t+=DT
  // For a second after a photograph is shut the eye goes back to where it was.
  was.shut=q.match?0:was.shut+DT
  if(fade&&!turns&&!flies&&t>1.2)fault('dark',`the picture is ${Math.round(fade*100)} % dark, and nothing turns`)
  // What sounds, and when it was said.
  const {reel}=tape,voice=reel.playing?reel.s.at+reel.seconds:null
  if(voice!==null&&(turns||!out||Math.abs(voice-(flies?outside.ride.clock:clock))>1.6)){if((was.wrong+=DT)>.2)fault('voice',`${reel.s.title}, said at ${print(voice)}, sounds at ${print(clock)}${turns?' while the clock turns':out?'':' in the museum'}`)}else was.wrong=0
  if(!out){
    if(t>.1)for(const id of screen)if(!el(id).hidden)fault('words at home','#'+id+' is still there: '+el(id).textContent)
    if(q.match||views.ring.on)fault('photograph at home','a photograph still lies open')
    if(el('seen').lit)fault('light at home','the button still says that the ground is lit')
    if(world.regolith.uniforms.seenHow.value)fault('photographs at home','the ground outside is still covered with photographs')
  }else if(!flies&&!turns){
    if(![print(clock),print(clock-.5)].includes(el('hour').textContent))fault('hour','the clock says '+el('hour').textContent+' at '+print(clock))
    if(t>.2&&Math.abs(world.clock-clock)>1.01)fault('place','the place stands at '+print(world.clock)+', and the clock at '+print(clock))
    if(!!el('seen').lit!==!!q.seen)fault('light',`the button says ${el('seen').lit}, and the ground is ${q.seen?'':'not '}lit`)
    if(was.shut>.2&&/Your eye is where|Look round: inside them/.test(line))fault('shut photograph','it is still said: '+line)
    // No photograph before its time, unless its print stands there and answers a word.
    const near=views.near
    if(was.shut>1.2&&near&&!near.stand.ring&&near.pose.t>clock+1&&!scenes.seek.shown.length)fault('early',`${near.pose.id} of ${print(near.pose.t)} hangs there at ${print(clock)}`)
    // Boots on the ground, and not in anything that stood there before they came.
    const off=y-world.ground.height(x,z),all=m.solids().length,deep=m.inside()(x,z)&&!m.niche(x,z)
    if(!air&&t>.3&&Math.abs(off)>.08)fault('boots',`${Math.round(off*100)} cm over the ground`)
    if(!air&&!lift&&!q.match&&!views.near&&t>1&&(eye.y-y<.75||eye.y-y>1.8))fault('eye',`${(eye.y-y).toFixed(2)} m over the boots`)
    if(deep&&was.free>.3&&was.all===all)fault('wall',`the visitor stands in something solid at ${x.toFixed(2)} ${z.toFixed(2)}`)
    was.free=deep?0:was.free+DT;was.all=all
  }
  // Nothing is lost, and nothing is ticked off that nobody did.
  if(list.done<was.done)fault('list',list.done+' things are done after '+was.done)
  if(outside.shots().length<was.shots)fault('pictures',outside.shots().length+' are there after '+was.shots)
  Object.assign(was,{done:list.done,shots:outside.shots().length,flies,out});deed()
  for(const [what,value] of events.splice(0)){
    if(what==='outside/throw'){if(!was.pressed)fault('throw','a stone flies, and nobody holds the key');deeds.add('stone')}
    if(what==='outside/word'&&value)deeds.add('word')
    if(what==='outside/leap'&&clock>=401078&&clock<=401241)deeds.add('wish')
    if(what==='outside/call'||what==='outside/picture')deeds.add(what.slice(8))
    if(what==='outside/done'&&!deeds.has(value))fault('made up: '+value,`“${value}” is ticked off at ${print(clock)}, and nobody did it`)
  }
}

const keys=new Map()
async function run(seconds){
  for(let s=0;s<seconds;s+=DT){
    for(const [k,left] of keys)if(left<=0)keys.delete(k);else keys.set(k,left-DT)
    if(keys.has('KeyE'))was.pressed=true
    v.hold([...keys.keys()]);tape.now+=DT
    v.step();outside.draw(DT);await new Promise(setImmediate);look()
  }
}
// Round the frame of the way back, and not through it.
function put(x,z){const [a,,b]=apply(outside.door.outside,[6,0,1]);for(const p of [[a,b],[x,z]]){gait.place(...p);outside.step(0)}was.free=0}
// Beside something, on the first side where there is room.
function beside({x,z},d){
  const inside=m.inside();for(let k=0;k<12;k++){const u=x+Math.sin(k)*d,w=z+Math.cos(k)*d;if(!inside(u,w)){put(u,w);return face(x,z,-.4)}}
}
const face=(x,z,up=0)=>{const p=v.body.pose();v.look(Math.atan2(gait.state.x-x,gait.state.z-z)-p.yaw,up-p.pitch)}

// What somebody does next. The numbers say how often.
const deal=r=>{
  const at=list=>list[r()*list.length|0],b=(lo,hi)=>lo+(hi-lo)*r(),press=(code,seconds=.1)=>()=>void keys.set(code,seconds)
  const hours=['landed','step','camera','flag','ways','washington','door','instruments','wish','inside','before','now']
  const any=[[6,'clock on',press('BracketRight')],[5,'clock back',press('BracketLeft')],[1.5,'another window',()=>{keys.clear();blur?.();was.pressed=false}],
    [1,'a pause',()=>{keys.clear();outside.rest();was.pressed=false}]]
  const outdoors=[[10,'E',press('KeyE',at([.1,.1,.4,1]))],[7,'a walk',()=>{for(const k of at([['KeyW'],['KeyW','ShiftLeft'],['KeyW','KeyA'],['KeyS'],['KeyD']]))keys.set(k,b(.3,4))}],[5,'space',press('Space',b(.1,.6))],
    [5,'a look round',()=>v.look(b(-3,3),b(-.4,.4))],[4,'the camera',press('KeyF',b(.4,3))],[3,'the list',press('KeyQ')],[3,'P',press('KeyP')],[2,'a word',()=>void scenes.place.find(at(crew).pose.id.slice(-4))],
    [2,'the voice at home turns the clock',()=>void scenes.place.turn(at(hours))],[6,'a pin',()=>{const p=at(crew),s=p.stand.p;put(s.x+b(-.3,.3),s.z+b(-.3,.3));v.look(p.yaw-v.body.pose().yaw)}],
    [3,'something to look at',()=>{beside(at(m.spots()),1.3)}],[3,'a stone',()=>{const s=world.stones.within(gait.state.x,gait.state.z,6,.05).find(s=>s.d<.14);if(s)beside(s,.7)}],
    [1,'the crater',()=>put(55,9)],[2,'the way home',()=>outside.home()],[1.2,'Eagle',()=>void outside.board()]]
  const aloft=[[4,'E',press('KeyE')],[4,'space',press('Space')],[3,'P',press('KeyP')],[3,'the list',press('KeyQ')],[2,'a word',()=>void scenes.place.find('5903')],[2,'the voice at home turns the clock',()=>void scenes.place.turn(at(hours))],[2,'the way home',()=>outside.home()]]
  const indoors=[[8,'a photograph',()=>void outside.into(at(crew).pose.id)],[1,'Eagle',()=>void outside.board()]]
  const all=!outside.active?indoors:[...any,...outside.riding?aloft:outdoors]
  let n=r()*all.reduce((sum,[k])=>sum+k,0)
  const [,name,run]=all.find(([k])=>(n-=k)<=0)??all[0];return [name,run,r()<.4?b(.05,.5):b(.5,5)]
}
for(const seed of SEEDS)test(`${SECONDS} seconds of everything at once, with dice number ${seed}`,async()=>{
  const r=dice(seed);keys.clear();faults.clear();done.length=0;issues.length=0;outside.home();outside.forget();outside.fresh();deeds=new Set();was={wrong:0,shut:0,free:0};await run(.5)
  for(const end=tape.now+SECONDS;tape.now<end;){const [name,act,wait]=deal(r);done.push(name);act();await run(wait)}
  keys.clear();await run(2);assert.deepEqual([...faults],[]);assert.deepEqual(issues,[])
})
