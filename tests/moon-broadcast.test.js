import test from 'node:test'
import assert from 'node:assert/strict'
import {createTape,choose,RATE,KEEP,CUT} from '../walk/moon/broadcast.js'

const lens={position:{x:-15.45,y:1.2,z:-19.37},direction:{x:Math.sin(145.3*Math.PI/180),y:-.04,z:-Math.cos(145.3*Math.PI/180)},fov:21.4,aspect:28.3/21.4}
const state=(x,z,more={})=>({x,y:0,z,yaw:0,stride:0,speed:1.1,lift:0,bend:0,side:1,air:false,leap:false,...more})
// Along the line of sight, so many metres from the lens and to its right.
const at=(d,right=0)=>{const a=145.3*Math.PI/180;return [lens.position.x+Math.sin(a)*d+Math.cos(a)*right,lens.position.z-Math.cos(a)*d+Math.sin(a)*right]}
test('the tape keeps the last five minutes at ten notes a second',()=>{
  const tape=createTape()
  for(let i=0;i<60*400;i++)tape.note(state(i/60,0,{leap:i%600<20}),398580+i/60,1/60)
  assert.equal(tape.to,4000);assert.equal(tape.to-tape.from,KEEP)
  const s=tape.read(tape.to-1);assert.ok(Math.abs(s.x-399.9)<.15&&Math.abs(s.clock-398979.9)<.2&&s.leap===false)
  assert.equal(tape.read(3600).leap,true)
  tape.clear();assert.equal(tape.to,0)
})
test('the best part is the one in front of the camera, with the leap in it',()=>{
  const tape=createTape(),dt=1/RATE
  for(let i=0;i<600;i++)tape.note(state(40,40),0,dt) // far off to the side
  for(let i=0;i<300;i++){const [x,z]=at(11+i*.01,(i%40-20)*.05);tape.note(state(x,z,{leap:i>=140&&i<160}),0,dt)}
  for(let i=0;i<600;i++)tape.note(state(-30,-40),0,dt)
  const cut=choose(tape,lens)
  assert.equal(cut.turned,false);assert.equal(cut.to-cut.from,CUT)
  assert.ok(cut.from>=590&&cut.from<=740&&cut.to>=760,JSON.stringify(cut))
})
test('whoever was never in front of it is shown by a camera that was turned',()=>{
  const tape=createTape()
  for(let i=0;i<400;i++)tape.note(state(-50+i*.01,20),0,1/RATE)
  for(let i=0;i<300;i++)tape.note(state(-26+i*.004,-30),0,1/RATE)
  const cut=choose(tape,lens);assert.equal(cut.turned,true)
  // Toward the south-west corner, where the visitor was close.
  assert.ok(Math.abs(Math.atan2(Math.sin(cut.aim-Math.atan2(-10.5,10.6)),Math.cos(cut.aim-Math.atan2(-10.5,10.6))))<.25,String(cut.aim))
})
test('a short look round makes no programme',()=>{
  const tape=createTape();for(let i=0;i<30;i++)tape.note(state(-4,3),0,1/RATE)
  assert.equal(choose(tape,lens),null);assert.equal(choose(tape,null),null)
})
