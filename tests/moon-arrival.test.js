// The first seconds outside. The photograph shows an empty plain without the man in it, and
// Eagle stands five metres to the right, where nobody looks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {EYE} from './robot-flood.mjs'
import {apply} from '../walk/moon/gate.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Somebody who has just walked through the large photograph for the first time.
async function arrival({still=false}={}){
  const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,link:{reduced:()=>still}}),{outside}=m,{words}=outside.scenes,read=[]
  const say=words.say.bind(words);words.say=(w,rank,seconds)=>{const ok=say(w,rank,seconds);if(ok)read.push(w.line);return ok}
  const v=visitor({...m,arrive:body=>m.wear(body)},{x:0,z:0,rate:30,yaw:m.turn})
  function out(){m.camera.position.set(m.print[0],EYE,m.print[1]-.01);outside.step(0);assert.ok(outside.active)}
  async function run(seconds,each=()=>{}){for(let t=0;t<seconds;t+=v.dt){v.step();outside.live(v.dt);each(t);await new Promise(setImmediate)}}
  // How far the eyes are from Eagle, to the left or right, and from the near post of the way home.
  const past=()=>{const {x,z}=m.gait.state;return wrap(Math.atan2(x,z)-v.body.pose().yaw)}
  const post=()=>{const {x,z}=m.gait.state;return Math.min(...[-1,1].map(s=>{const [a,,b]=apply(outside.door.outside,[s*2.35,0,0]);return Math.abs(wrap(Math.atan2(x-a,z-b)-v.body.pose().yaw))}))}
  out();return {m,v,read,run,out,past,post,outside,pose:()=>v.body.pose()}
}

test('whoever stands still after the first step is turned round to Eagle, slowly, past the Sun, and once',async()=>{
  const a=await arrival(),begin=a.past();assert.ok(begin<-1.2&&begin>-1.8,`Eagle stands to the right, ${begin}`)
  let last=a.pose(),fastest=0,moved=null;const {x,z}=a.m.gait.state
  const watch=t=>{const p=a.pose(),step=Math.hypot(wrap(p.yaw-last.yaw),p.pitch-last.pitch)/a.v.dt;fastest=Math.max(fastest,step);if(step>.01)moved??=t;last=p}
  await a.run(14,watch)
  // Nobody stops in the doorway itself: the step is finished first.
  const on=Math.hypot(a.m.gait.state.x-x,a.m.gait.state.z-z);assert.ok(on>1.5&&on<2.5,`${on} m onward`)
  assert.ok(moved>1.9&&moved<5,`it begins after ${moved} s`);assert.ok(fastest<.5,`at most ${(fastest*57.3).toFixed(0)} degrees in a second`)
  const beside=a.past();assert.ok(beside<-.15&&beside>-.55,`she is ${beside} beside the middle of the view`)
  assert.ok(a.post()>Math.atan(Math.tan(Math.PI/6)*1.6),`the way home stands ${a.post()} beside it, out of the picture`);assert.ok(a.pose().pitch>.1&&a.pose().pitch<.25)
  // From then on the head is their own.
  fastest=0;await a.run(4,watch);assert.equal(fastest,0);a.v.look(.6);await a.run(1);assert.ok(Math.abs(a.past()-beside+.6)<.05)
  assert.match(a.read[0],/Buzz Aldrin stood in front of you, and nobody stands in for him\. Eagle is to your right\./)
  assert.ok(a.read.some(line=>/^The ground is rebuilt .* makes a sound\.$/.test(line)))
  // Whoever comes out once more knows where she is.
  a.outside.home();await a.run(.5);a.out();const yaw=a.pose().yaw;await a.run(8);assert.equal(a.pose().yaw,yaw)
})
test('any hand takes the head back at once, and whoever looks round by themselves is left alone',async()=>{
  const a=await arrival(),from=a.pose().yaw;await a.run(6);assert.ok(from-a.pose().yaw>.1,`it has begun: ${from-a.pose().yaw}`)
  a.v.look(-.2);await a.run(.3);const yaw=a.pose().yaw;await a.run(6);assert.ok(Math.abs(wrap(a.pose().yaw-yaw))<.002,'and nothing turns any more')
  const b=await arrival();await b.run(.6);b.v.look(.5);const to=b.pose().yaw;await b.run(9);assert.ok(Math.abs(wrap(b.pose().yaw-to-.5))<.01||Math.abs(wrap(b.pose().yaw-to))<.01)
})
test('whoever walks on first is turned from where they stop, and nobody is who asked for less motion',async()=>{
  const a=await arrival();a.v.hold(['KeyW']);await a.run(3);const {x,z}=a.m.gait.state;a.v.hold([]);await a.run(14)
  assert.ok(Math.hypot(a.m.gait.state.x-x,a.m.gait.state.z-z)<.6,'nobody walks by themselves');assert.ok(Math.abs(a.past())<.61,String(a.past()))
  const b=await arrival({still:true}),yaw=b.pose().yaw;await b.run(9);assert.equal(b.pose().yaw,yaw);assert.match(b.read[0],/Eagle is to your right/)
  // Who wants to go back at once goes back at once.
  const c=await arrival();c.v.hold(['KeyS']);await c.run(3,()=>{});assert.equal(c.outside.active,false)
})
