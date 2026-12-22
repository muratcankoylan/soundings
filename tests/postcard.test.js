// A photograph that travels as twenty letters, or twenty-two.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {pack,unpack,angles,turned,ID} from '../walk/moon/postcard.js'
import {LANDING,LIFTOFF} from '../walk/moon/frame.js'
import {carried} from '../walk/outside.js'

const ground=(x,z)=>.3*Math.sin(x*.2)+.2*Math.cos(z*.3)
const dice=seed=>()=>(seed=seed*16807%2147483647)/2147483647

test('heading, tilt and roll are three’s own, and lead back to the same camera',()=>{
  const roll=dice(7)
  for(let i=0;i<400;i++){
    const e=new T.Euler((roll()-.5)*3.1,(roll()-.5)*6.28,(roll()-.5)*(i%3?.2:6.2),'YXZ'),q=new T.Quaternion().setFromEuler(e)
    const [yaw,tilt,turn]=angles(q.toArray());assert.ok(Math.abs(tilt-e.x)<1e-6&&Math.abs(yaw-e.y)<1e-6&&Math.abs(turn-e.z)<1e-6)
    assert.ok(Math.abs(q.dot(new T.Quaternion(...turned(yaw,tilt,turn))))>1-1e-12)
  }
  // Straight up and straight down have no heading of their own.
  for(const x of [Math.PI/2,-Math.PI/2]){
    const q=new T.Quaternion().setFromEuler(new T.Euler(x,1.2,0,'YXZ'))
    assert.ok(Math.abs(q.dot(new T.Quaternion(...turned(...angles(q.toArray())))))>1-1e-9)
  }
})
test('twenty letters bring the camera back to a centimetre, a hundredth of a degree and a tenth of a second',()=>{
  const roll=dice(3)
  for(let i=0;i<400;i++){
    const x=(roll()-.5)*200,z=(roll()-.5)*200,up=1.2+roll()*2,clock=LANDING+80+roll()*(LIFTOFF-LANDING-100)
    const q=new T.Quaternion().setFromEuler(new T.Euler((roll()-.5)*3,(roll()-.5)*6.28,(roll()-.5)*.3,'YXZ'))
    const text=pack({clock,position:[x,ground(x,z)+up,z],quaternion:q.toArray()},ground);assert.match(text,/^[\w-]{20}$/)
    const p=unpack(text,ground)
    assert.ok(Math.abs(p.t-clock)<.06&&Math.hypot(p.position[0]-x,p.position[2]-z)<.0075&&Math.abs(p.position[1]-ground(p.position[0],p.position[2])-up)<.0006)
    assert.ok(q.angleTo(new T.Quaternion(...p.quaternion))*180/Math.PI<.01);assert.equal(p.id,ID);assert.ok(p.own)
  }
})
test('a photograph of our own days needs two letters more, and keeps its second',()=>{
  const roll=dice(5)
  for(let i=0;i<400;i++){
    const x=(roll()-.5)*200,z=(roll()-.5)*200,up=1.2+roll()*2,clock=1.8e9+roll()*2.2e9
    const q=new T.Quaternion().setFromEuler(new T.Euler((roll()-.5)*3,(roll()-.5)*6.28,(roll()-.5)*.3,'YXZ'))
    const text=pack({clock,position:[x,ground(x,z)+up,z],quaternion:q.toArray()},ground);assert.match(text,/^[\w-]{22}$/)
    const p=unpack(text,ground)
    assert.ok(Math.abs(p.t-clock)<=.5&&Math.hypot(p.position[0]-x,p.position[2]-z)<.0075&&Math.abs(p.position[1]-ground(p.position[0],p.position[2])-up)<.0006)
    assert.ok(q.angleTo(new T.Quaternion(...p.quaternion))*180/Math.PI<.01);assert.deepEqual(carried('#photo='+text),{photo:text})
  }
  // The last hour of the mission still fits the short one.
  assert.equal(pack({clock:LIFTOFF+3600,position:[0,2,0],quaternion:[0,0,0,1]},ground).length,20)
})
test('whatever somebody writes into a link, the camera stands on the Moon at an hour that the museum knows',()=>{
  for(const bad of [undefined,null,'','abc','A'.repeat(19),'A'.repeat(21),'A'.repeat(23),'A'.repeat(19)+'!','<script>alert(1)</sc','<script>alert(1)</scri'])assert.equal(unpack(bad,ground),null)
  const roll=dice(11),letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  for(let i=0;i<1000;i++){
    const late=i%2,p=unpack(Array.from({length:late?22:20},()=>letters[roll()*64|0]).join(''),ground),[x,y,z]=p.position
    assert.ok(late?p.t>=LIFTOFF+3600&&p.t<=4117e6:p.t>=LANDING+60&&p.t<=LIFTOFF+3600);assert.ok(Math.abs(x)<=300&&Math.abs(z)<=300)
    const up=y-ground(x,z);assert.ok(up>=.299&&up<=5.001);assert.ok(Math.abs(Math.hypot(...p.quaternion)-1)<1e-9)
  }
})
test('a link says only what it is asked for',()=>{
  const walk='AbC_-9123',eagle='-1234_567_123_45_31_1',photo='A'.repeat(20)
  assert.deepEqual(carried('#walk='+walk),{walk});assert.deepEqual(carried(`#walk=${walk}&eagle=${eagle}`),{walk,eagle})
  assert.deepEqual(carried(`#photo=${photo}&walk=${walk}&eagle=${eagle}`),{photo,walk,eagle});assert.deepEqual(carried('#photo='+photo),{photo})
  // The plan of the place sends a photograph of the crew's, or a view that somebody chose.
  assert.deepEqual(carried('#frame=as11-40-5874&from=plan'),{frame:'as11-40-5874',from:'plan'});assert.deepEqual(carried(`#photo=${photo}&from=plan`),{photo,from:'plan'})
  for(const bad of ['#frame=as11-44-6550','#frame=as11-40-5874x','#frame=5874','#from=elsewhere','','#','#example','#constructor=aaaaaaaaaa','#__proto__=aaaaaaaaaaaa','#photo=%3Cb%3E','#photo='+photo+'A','#walk=ab','#walk='+'a'.repeat(9001)])assert.deepEqual(carried(bad),{})
})
