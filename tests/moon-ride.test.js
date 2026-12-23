import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRide,LAND,BEGIN,END,NOTES,REST} from '../walk/moon/ride.js'
import {TAKEOVER} from '../walk/moon/pilot.js'
import {CONTACT,STOP,FEET,LAST} from '../walk/moon/landing.js'
import {createGround} from '../walk/moon/ground.js'
import {pose as standing} from '../walk/moon/lander.js'
import {before} from '../walk/moon/scour.js'
import {AXIS} from '../walk/moon/approach.js'

// A visitor in Eagle, with everything that they see and read written down.
function board(more={}){
  const log=[],poses=[],told=[],view={on:0,fade(k){view.black=k},begin(){view.on++},end(){view.on--},pose(s){poses.push({...s})}}
  const words={say(w){log.push(w);return true},aside(t=''){if(t&&told.at(-1)!==t)told.push(t)},prompt(t=''){words.offer=t},hush(){},offer:''}
  let gone=0
  const ride=createRide({view,words,names:{A:'Neil Armstrong',B:'Buzz Aldrin',H:'Houston',C:'Houston, among themselves'},height:()=>0,out(){gone++},...more})
  const run=(seconds,step=1/30)=>{for(let t=0;t<seconds;t+=step)ride.update(step)}
  return {ride,view,words,log,poses,told,run,get gone(){return gone}}
}
test('without sound the landing runs by its own clock, and every printed word is shown at its second',()=>{
  const v=board();v.ride.begin();v.run(3)
  assert.equal(v.ride.phase,'waiting','it waits for its shaders, which never come here');return Promise.resolve().then(async()=>{
    await new Promise(r=>setTimeout(r));v.run(3.7);assert.equal(v.ride.phase,'tape')
    const at=new Map();let n=v.log.length
    while(v.ride.phase==='tape'){v.ride.update(1/20);for(;n<v.log.length;n++)at.set(v.log[n].line,v.ride.clock)}
    for(const [t,who,page,text] of LAND.words){
      if(who==='C'){assert.ok(v.told.some(q=>q.includes(text)),text);continue}
      const seen=at.get('“'+text+'”');assert.ok(seen!==undefined&&Math.abs(seen-LAND.at-t)<.3,text+' '+seen)
      assert.ok(v.log.some(w=>w.line.includes(text)&&w.source.endsWith('page '+page)))
    }
    assert.ok(v.ride.clock>=END&&v.ride.phase==='over'&&v.words.offer==='Fly it yourself')
    const p=v.poses,down=p.findIndex(s=>s.contact)
    assert.ok(p.every((s,i)=>!i||s.height<=p[i-1].height+.6),'it comes down')
    assert.ok(p[down].height<1.8&&p[down].x<2,'contact at '+p[down].height)
    assert.ok(Math.abs(p.at(-1).height-REST.up)<1e-9&&p.at(-1).above===0&&p.at(-1).dust===0&&p.at(-1).thrust===0)
    for(const [,line] of NOTES)if(line)assert.ok(v.told.includes(line),line)
  })
})
test('the tape leads the clock, and a slow computer cannot pull the two apart',()=>{
  let t=null;const radio={get clock(){return t},set:true,on:null,enable(f){radio.on=f},update(){}}
  const v=board({radio:()=>radio});v.ride.begin();assert.equal(radio.on,true)
  return new Promise(r=>setTimeout(r)).then(()=>{
    v.run(6.7);t=LAND.at+30;v.run(.1);assert.ok(Math.abs(v.ride.clock-t)<.3,'follows the tape')
    t=LAND.at+31;v.ride.update(1/60);assert.equal(v.ride.clock,LAND.at+31)
    v.ride.key('KeyE');assert.equal(v.ride.phase,'yours');assert.equal(radio.on,false,'no voice at a time that is not its own')
  })
})
const flown=async(more={},t=TAKEOVER)=>{const v=board(more);v.ride.begin();await new Promise(r=>setTimeout(r));v.run(7);v.ride.take(t);return v}
test('whoever takes the stick flies on from the same place, and comes down softly',async()=>{
  const ground=createGround(),v=await flown({height:ground.height}),{ride}=v,s=ride.pilot.state
  let last=0
  for(let t=0;t<200&&ride.phase==='yours';t+=1/30){
    const togo=s.x-4,want=Math.min(16,Math.sqrt(.56*Math.max(0,togo)))*(togo>0?1:0),h=ride.pilot.height,rate=togo<60?h>=60?6:h>=25?4:h>=10?3:2:h>45?5:0
    const tap=t-last>.4&&Math.abs(s.rate/FEET-rate)>=.9;if(tap)last=t
    ride.steer({forward:Math.max(-1,Math.min(1,(want+s.vx)*.5)),across:Math.max(-1,Math.min(1,s.z*.12+s.vz)),jump:tap&&s.rate/FEET>rate,crouch:tap&&s.rate/FEET<rate})
    ride.update(1/30)
  }
  assert.equal(ride.phase,'down',JSON.stringify(s));assert.ok(ride.result.good,JSON.stringify(ride.result))
  const w=v.log.at(-1);assert.equal(w.title,'You are down');assert.match(w.line,/feet a second down and .* across.*to spare/)
  v.run(.2);assert.equal(v.words.offer,'','a hand that still stops the engine starts no new flight');v.ride.key('KeyE');v.run(1);assert.equal(ride.phase,'down')
  v.run(3);assert.equal(v.words.offer,'Fly it again')
  assert.ok(v.told.some(t=>/^\d+ feet · down \d+ · forward \d+ .*seconds$/.test(t)),v.told.at(-1))
  assert.ok(v.poses.some(p=>p.ahead&&typeof p.ahead.fit==='boolean'))
  v.ride.key('KeyE');v.run(1);assert.equal(ride.phase,'yours');assert.ok(Math.abs(ride.clock-TAKEOVER)<2,'and may try again')
})
// Where the ship is and how it lies, as approach.js draws it, and the same for the ship
// that stands outside. The ship flies along -z, and the lander's ladder points along +z.
const ship=(s,floor)=>{const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(s.lean,-s.heading*Math.PI/180,-s.roll,'YXZ'));return m.setPosition(s.x,floor+s.height+AXIS,s.z)}
const stands=standing(T).multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(0,AXIS,0))
const apart=(a,b)=>{const [p,q]=[a,b].map(m=>{const v=new T.Vector3(),r=new T.Quaternion();m.decompose(v,r,new T.Vector3());return {v,r}});return {metres:p.v.distanceTo(q.v),degrees:p.r.angleTo(q.r)*180/Math.PI}}
test('Eagle turns, slides and tips over into the pose of the photographs, without a jump',async()=>{
  const ground=createGround(),floor=ground.height(0,0),v=board({height:ground.height});v.ride.begin();await new Promise(r=>setTimeout(r));v.run(7)
  let last=null,turned=270,most={metres:0,degrees:0},rate=null,jolt=0,low=9
  while(v.ride.phase==='tape'){
    v.ride.update(1/60);const s=v.ride.state,m=ship(s,floor),t=v.ride.clock
    assert.ok(s.heading<=turned+2e-3,'it turns one way only');turned=s.heading
    if(last){
      const d=apart(m,last);if(t>CONTACT-30)for(const k in most)most[k]=Math.max(most[k],d[k])
      if(rate!==null&&t>CONTACT-30)jolt=Math.max(jolt,Math.abs(d.degrees-rate));rate=d.degrees
    }
    last=m
    if(Math.abs(t-CONTACT)<1/60)assert.ok(Math.hypot(s.x-before[0],s.z-before[1])<.03,'where the probe first touched: '+s.x+' '+s.z)
    // The feet hang .1 metres lower in flight than they stand. None may go deep into the ground.
    if(t>CONTACT)for(const [x,z] of [[0,4.27],[0,-4.27],[4.27,0],[-4.27,0]]){const p=new T.Vector3(x,-AXIS,z).applyMatrix4(m);low=Math.min(low,p.y-ground.height(p.x,p.z))}
  }
  const end=apart(last,stands);assert.ok(end.metres<1e-3&&end.degrees<.01,JSON.stringify(end))
  assert.ok(most.metres*60<2.2&&most.degrees*60<8,'faster than a ship turns: '+JSON.stringify(most));assert.ok(jolt*60<2,'a jolt: '+jolt*60)
  assert.ok(low>-.27,'a foot '+low+' m under the ground')
})
test('a ship that comes down on a slope lies on it with all four feet',async()=>{
  const slope=(x,z)=>x*-.09+z*.05,v=await flown({height:slope}),{ride}=v,s=ride.pilot.state;let last=null,most=0,down=0
  for(let t=0;t<400&&down<3;t+=1/60){
    const togo=s.x-300,want=Math.min(14,Math.sqrt(.5*Math.max(0,togo)))*(togo>0?1:0),slow=s.rate/FEET>(ride.pilot.height>40?6:3)
    ride.steer({forward:Math.max(-1,Math.min(1,(want+s.vx)*.5)),across:0,jump:slow&&Math.round(t*60)%20===0,crouch:s.rate<0&&Math.round(t*60)%20===10})
    ride.update(1/60);const m=ship(ride.state,0)
    if(ride.phase==='down'){if(last&&down)most=Math.max(most,apart(m,last).degrees);down+=1/60}
    last=m
  }
  assert.equal(ride.phase,'down');const heights=[[0,4.7],[0,-4.7],[4.7,0],[-4.7,0]].map(([x,z])=>{const p=new T.Vector3(x,-AXIS,z).applyMatrix4(last);return p.y-slope(p.x,p.z)})
  assert.ok(Math.max(...heights)-Math.min(...heights)<.05&&Math.abs(heights[0]+.17)<.06,heights.join(' '));assert.ok(most*60<16,'tips over at '+most*60)
})
test('one press is one click, however long the key is held',async()=>{
  const v=await flown(),s=v.ride.pilot.state,rate=()=>Math.round(s.rate/FEET),was=rate()
  for(let i=0;i<20;i++){v.ride.steer({jump:true});v.ride.update(1/60)}
  assert.equal(rate(),was-1);v.ride.steer({});v.ride.steer({hurry:true});v.ride.steer({hurry:true});assert.equal(rate(),was)
  v.ride.key('KeyE');assert.equal(rate(),was+1)
})
test('boulders, slopes, speed and time each have their own sentence',async()=>{
  const rocks=await flown({stones:()=>[{d:1.3,tall:.7,sunk:.2}]});while(rocks.ride.phase==='yours')rocks.ride.update(1/20)
  assert.equal(rocks.log.at(-1).title,'Not like this')
  const slow=await flown();for(let i=0;i<14;i++){slow.ride.steer({jump:true});slow.ride.steer({})}
  for(let i=0;i<60*400&&slow.ride.phase==='yours';i++)slow.ride.update(1/30)
  assert.equal(slow.ride.phase,'over');assert.equal(slow.log.at(-1).title,'Called off');assert.ok(slow.view.black>=.5||(slow.run(1),slow.view.black===1))
  const said=slow.log.map(w=>w.title).filter(t=>/seconds$|count/.test(t));assert.deepEqual(said,['60 seconds','30 seconds','The count is over'])
  const late=await flown({},CONTACT-20);assert.ok(late.ride.pilot.state.left<45);late.run(12)
  assert.ok(!late.log.some(w=>w.title==='60 seconds'),'no call that lies in the past')
})
test('the keys of the clock lead back to the beginning and out onto the ground',async()=>{
  const v=await flown();v.ride.key('BracketLeft');v.run(.6);await new Promise(r=>setTimeout(r))
  assert.equal(v.ride.phase==='waiting'||v.ride.phase==='tape',true);assert.equal(v.ride.clock>=BEGIN&&v.ride.clock<BEGIN+2,true)
  v.run(1.5);v.ride.key('BracketRight');v.run(.5)
  assert.equal(v.ride.on,false);assert.equal(v.gone,1);assert.equal(v.view.on,0,'nothing of Eagle is left in the picture')
  v.run(2);assert.equal(v.view.black,0,'and the black is gone')
})
test('the facts that the museum adds agree with the numbers it uses',()=>{
  assert.equal(Math.round(LAST-CONTACT),22);assert.ok(STOP>CONTACT)
  const hatch=109*3600+7*60+33,landed=102*3600+45*60+40;assert.equal(Math.floor((hatch-landed)/3600),6);assert.equal(Math.floor((hatch-landed)%3600/60),21)
  assert.ok(Math.abs(.55/FEET-1.8)<.05&&Math.abs(.67/FEET-2.2)<.05)
})
