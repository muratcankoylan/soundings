import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRide,jolt,hourly,LAND,BEGIN,END,NOTES,REST} from '../walk/moon/ride.js'
import {TAKEOVER,LIMITS} from '../walk/moon/pilot.js'
import {CONTACT,STOP,FEET,LAST} from '../walk/moon/landing.js'
import {createGround} from '../walk/moon/ground.js'
import {stonesOn} from '../walk/moon/stones.js'
import {pose as standing} from '../walk/moon/lander.js'
import {before} from '../walk/moon/scour.js'
import {AXIS} from '../walk/moon/approach.js'

// A visitor in Eagle, with everything that they see and read written down.
function board(more={}){
  const log=[],poses=[],told=[],view={on:0,fade(k){view.black=k},begin(){view.on++},end(){view.on--},pose(s){poses.push({...s})}}
  // How long the last words still stand, as words.js counts it.
  const words={left:0,say(w,rank,seconds){log.push(w);words.left=seconds;return true},stay(s){words.left=Math.max(words.left,s)},aside(t='',s,rank=1){if(t&&told.at(-1)!==t)told.push(t);if(rank<1)words.early=t},prompt(t=''){words.offer=t},hush(){words.left=0},offer:''}
  let gone=0
  const ride=createRide({view,words,names:{A:'Neil Armstrong',B:'Buzz Aldrin',H:'Houston',C:'Houston, among themselves'},height:()=>0,out(){gone++},...more})
  const run=(seconds,step=1/30)=>{for(let t=0;t<seconds;t+=step){words.left-=step;ride.update(step)}}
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
// The seconds of the scene are short on a slow computer: see frame() in walk.js.
test('on a slow computer it is black only until the ground is there, and says what it waits for',async()=>{
  let come;const v=board();v.view.ready=()=>new Promise(done=>{come=done});v.ride.begin()
  const picture=()=>v.ride.update(.075,1.5),ground='The ground is being made ready.'
  picture();assert.ok(v.told.includes(ground),'who draws one picture in a second and a half reads it at once');picture();assert.equal(v.ride.phase,'waiting');assert.ok(v.ride.blank)
  come();await new Promise(r=>setTimeout(r));picture();assert.equal(v.ride.phase,'waiting');assert.equal(v.ride.blank,false,'the first picture is drawn in the black')
  picture();assert.equal(v.ride.phase,'tape');picture();assert.equal(v.view.black,0);assert.ok(Math.abs(v.ride.clock-(BEGIN+1.5))<1.6,'and the tape has not begun long ago: '+v.ride.clock)
  // A quick one never reads that, and sees Eagle come from farther out while it reads the first words.
  const w=board();w.view.ready=async()=>{};w.ride.begin();await new Promise(r=>setTimeout(r));w.run(1.2,1/60);assert.equal(w.ride.phase,'tape');assert.equal(w.view.black,0);assert.ok(!w.told.includes(ground))
  assert.ok(w.poses.at(-1).height>330&&w.ride.clock<BEGIN-5);const first=w.log.length;w.run(6.6,1/60);assert.equal(w.log.length,first,'nobody speaks into them');w.run(.5,1/60);assert.equal(w.log.length,first+1)
  assert.ok(w.poses.every((s,i)=>!i||s.x<=w.poses[i-1].x),'no jump when the picture comes')
  // Whoever begins again has read them. A ground that never comes does not keep the landing from beginning.
  w.ride.key('BracketLeft');w.run(.5,1/60);await new Promise(r=>setTimeout(r));w.run(.1,1/60);assert.equal(w.ride.phase,'tape');assert.ok(w.ride.clock>=BEGIN)
  const x=board();x.view.ready=()=>new Promise(()=>{});x.ride.begin();x.run(2.9);assert.ok(!x.told.includes(ground));x.run(.3);assert.ok(x.told.includes(ground));x.run(25);assert.equal(x.ride.phase,'waiting');x.run(3);assert.equal(x.ride.phase,'tape')
})
test('the picture does not wait for the tape, and nobody wonders why nobody speaks',async()=>{
  const radio={clock:null,set:false,lost:false,heard:null,enable(){},update(){}},v=board({radio:()=>radio});v.ride.begin();await new Promise(r=>setTimeout(r));v.run(2)
  assert.equal(v.ride.phase,'tape');assert.equal(v.told.at(-1),'The tape is being threaded.');radio.lost=true;v.run(.1);assert.equal(v.told.at(-1),'The tape has not arrived yet. You can read what was said.')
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
// Whoever comes by a link has touched nothing yet, and there a browser holds the clock of its sound.
test('a browser that keeps quiet does not hold Eagle up, and the visitor reads what helps',async()=>{
  let t=null,anew=0;const radio={get clock(){return t},set:true,heard:null,enable(){},update(){},moved(){++anew;t=null}},v=board({radio:()=>radio}),help='Click once, and you will hear the voices.'
  v.ride.begin();await new Promise(r=>setTimeout(r));anew=0;v.run(8);t=LAND.at;const from=v.ride.clock;v.run(10)
  assert.ok(Math.abs(v.ride.clock-from-10)<1.2,'the clock goes on: '+(v.ride.clock-from));assert.ok(v.told.includes(help));assert.equal(anew,0)
  // Then somebody clicks, and the tape begins to run far behind. No voice at a time that is not its own.
  t+=.03;v.ride.update(1/30);assert.equal(anew,1);const now=v.ride.clock;v.run(1);assert.ok(Math.abs(v.ride.clock-now-1)<.05)
  t=v.ride.clock+.4;v.ride.update(1/30);assert.equal(v.ride.clock,t,'and leads the clock again')
  const still=board({radio:()=>radio,coarse:true});t=null;still.ride.begin();await new Promise(r=>setTimeout(r));still.run(8);t=LAND.at;still.run(30);assert.ok(still.told.some(s=>s.startsWith('Tap once')));assert.notEqual(still.told.at(-1),'Tap once, and you will hear the voices.','a machine without any sound shows the notes again')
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
test('one press is one click, and Space that is held goes on by itself, but not until Eagle hangs in the air',async()=>{
  const v=await flown(),s=v.ride.pilot.state,rate=()=>Math.round(s.rate/FEET),was=rate(),hold=(n,keys)=>{for(let i=0;i<n;i++){v.ride.steer(keys);v.ride.update(1/60)}}
  hold(20,{jump:true});assert.equal(rate(),was-1);v.ride.steer({});v.ride.steer({hurry:true});v.ride.steer({hurry:true});assert.equal(rate(),was)
  v.ride.key('KeyE');assert.equal(rate(),was+1);v.ride.steer({});assert.ok(was>=9)
  hold(90,{jump:true});assert.equal(was+1-rate(),5,'about three times a second');hold(600,{jump:true});assert.equal(rate(),5)
  for(const n of [4,3]){v.ride.steer({});hold(120,{jump:true});assert.equal(rate(),n,'below that each press is one click')}
  // A finger cannot hold a tap. It goes on tapping until it has read the number.
  const w=await flown({coarse:true}),q=w.ride.pilot.state;for(let i=0;i<60*20&&Math.round(w.ride.pilot.descent/FEET)>5;i++){w.ride.steer({jump:i%15<5});w.ride.update(1/60)}
  assert.ok(q.rate/FEET>3.5,'asked for '+q.rate/FEET)
})
test('what to do at the stick stands there before anybody takes it, and until they have used it for four seconds',async()=>{
  const help='Hold Space until you read “down 5”. Then hold S until you read “forward 0”.',v=board();v.ride.begin();await new Promise(r=>setTimeout(r));v.run(6.8);assert.equal(v.ride.phase,'tape')
  assert.equal(v.words.early,undefined,'nobody can take it yet');v.run(9.5);assert.equal(v.words.offer,'Fly it yourself');assert.equal(v.words.early,'At the stick: h'+help.slice(1))
  v.ride.key('KeyE');assert.deepEqual([v.log.at(-1).title,v.log.at(-1).line],['Eagle is yours',help])
  // A key that is still down from before says nothing. The words are there for whoever reads slowly.
  for(let i=0;i<300;i++){v.ride.steer({forward:1});v.run(.034)}assert.ok(v.words.left>3.8);assert.equal(v.log.at(-1).line,help)
  v.ride.steer({});v.run(5);assert.ok(v.words.left>3.8);v.ride.steer({jump:true});v.run(3.5);assert.ok(v.words.left>0&&v.words.left<.6,String(v.words.left));v.run(.8);assert.ok(v.words.left<0)
  // When Eagle sinks slowly already, Space would only cost time.
  const w=await flown({},LAND.at+70);assert.equal(w.log.at(-1).line,'Eagle sinks slowly enough. Hold S until you read “forward 0”.')
  const touch=await flown({coarse:true});assert.equal(touch.log.at(-1).line,'Tap until you read “down 5”. Then drag down on the left until you read “forward 0”.')
  // On a Dvorak keyboard other letters lie there, also for the brake and for the way to the right.
  const letters={KeyW:',',KeyA:'A',KeyS:'O',KeyD:'E'},own=await flown({keycap:code=>letters[code]});assert.equal(own.log.at(-1).line,help.replace('hold S','hold O'))
  while(own.ride.phase==='yours'){own.ride.steer({forward:own.ride.pilot.forward>.2?-1:0,across:-1});own.run(1/30)}own.run(1);assert.match(own.log.at(-1).line,/ Hold E until “left” is down to 0, and only then come down\.$/)
})
test('whoever does only what these words say, one key at a time, comes down whole',async()=>{
  const ground=createGround(),stones=stonesOn(ground);let good=0,all=0
  for(const from of [8,14,20,TAKEOVER-LAND.at,38,70])for(const slow of [.5,1.3]){
    const v=await flown({height:ground.height,stones:(x,z,r)=>stones.within(x,z,r,.5)},LAND.at+from),{ride}=v,line=()=>v.told.at(-1)??'',n=w=>+(new RegExp(w+' (\\d+)').exec(line())?.[1]??(line().includes(w)?0:99))
    // They read for eight seconds, and see each number a moment late.
    let step=/^Hold/.test(v.log.at(-1).line)?'sink':'stop',wait=8,seen=0
    for(let t=0;t<400&&ride.phase==='yours';t+=1/30){
      const done=step==='sink'?n('down')<=5:step==='stop'?/back|forward 0/.test(line()):step==='on'?!/fly on/.test(line()):/fly on/.test(line())
      seen=done?seen+1/30:0
      if(wait>0)wait-=1/30;else if(seen>slow){seen=0;wait=step==='sink'?1:0;step=step==='sink'||step==='on'?'stop':step==='stop'?'down':'on'}
      ride.steer(wait>0?{}:step==='sink'?{jump:true}:step==='stop'?{forward:-1}:step==='on'?{forward:1}:{});ride.update(1/30)
    }
    ++all;if(ride.result?.good)++good
  }
  assert.ok(good>=all-1,good+' of '+all)
})
test('a landing that breaks the legs is one hard jolt, then dark and still, and only then come the words',async()=>{
  const told=[],heard=[],v=await flown({landed:r=>told.push(r.good),ear:()=>({engine:k=>heard.push(k),step:e=>heard.push(e)})}),{ride}=v
  while(ride.phase==='yours'){ride.steer({forward:1});v.run(1/60,1/60)}
  const before=v.log.length;assert.equal(v.ride.hushed,false);assert.ok(heard.filter(e=>e.leap).length>1,'harder than a good landing')
  let dark=0;for(let t=0;t<2&&v.view.black<1;t+=1/60){assert.equal(v.log.length,before,'no word before it is dark');v.run(1/60,1/60);dark=t}
  assert.ok(dark>.25&&dark<.5,'dark after '+dark);assert.ok(ride.hushed);assert.equal(heard.at(-1),0);assert.deepEqual(told,[false])
  const w=v.log.at(-1);assert.equal(w.title,'Not like this');assert.match(w.line,/^Eagle still flew (\d+) kilometres an hour over the ground, and came down at (\d+)\. The legs were built for 4 over the ground, a walking pace, and for 11 down\. First hold Space until you read “down 5”, then hold S until you read “forward 0”\.$/)
  const [,over]=/flew (\d+)/.exec(w.line);assert.ok(Math.abs(over-ride.result.over*3.6)<=1&&over>4)
  assert.equal(v.words.offer,'');v.run(60);assert.ok(v.words.left>3,'they stay for as long as it is dark');assert.equal(v.view.black,1);assert.equal(v.words.offer,'Fly it again')
  // How it falls: at once, once, and not for whoever asked for less motion. It stays so.
  const s=v.poses.at(-1),lean=t=>jolt(t,s.fall).lean;assert.ok(s.wreck>50&&s.since===-1);assert.ok(lean(.12)<-.15&&Math.abs(lean(60)+.2)<1e-3,'over the leg in front')
  let turns=0;for(let t=.01;t<2;t+=.01)if((lean(t+.01)-lean(t))*(lean(t)-lean(t-.01))<0&&Math.abs(lean(t)+.2)>.01)++turns
  assert.ok(turns<=2,turns+' turns');for(const t of [0,.1,1])assert.deepEqual(Object.values(jolt(t,s.fall,true)).map(Math.abs),[0,0,0]);assert.deepEqual(Object.values(jolt(-1,s.fall)).map(Math.abs),[0,0,0])
  v.ride.key('KeyE');v.run(1.2);assert.equal(ride.phase,'yours');assert.equal(ride.hushed,false);assert.ok(v.view.black<.1);assert.equal(v.poses.at(-1).wreck,-1)
})
test('boulders, slopes, speed and time each have their own sentence',async()=>{
  // Slow enough both times, but over a boulder, and over a slope. And then it stops, and falls.
  for(const [more,words,rate=0] of [[{stones:()=>[{d:1.3,tall:.7,sunk:.2}]},/^Eagle was slow enough: \d+ kilometres an hour down and [0-4] over the ground\. But a boulder 1\.3 metres wide lay under it, and because of such boulders Armstrong flew on\. Where the ring is broken, hold W and fly on\.$/],
    [{height:x=>x*.4},/^Eagle was slow enough: \d+ kilometres an hour down and [0-4] over the ground\. But the ground tips by 22 degrees here, and 12 was the limit\. Where the ring is broken, hold W and fly on\.$/],
    [{},/^Eagle came down at 1[2-8] kilometres an hour, and flew [0-4] over the ground\. The legs were built for 11 down, like a jump from a chair on Earth\. Hold Space sooner, until you read “down 5”\.$/,12]]){
    const v=await flown(more,rate?LAND.at+70:CONTACT-8);for(let i=0;i<rate;i++)v.ride.key('KeyE')
    while(v.ride.phase==='yours'){v.ride.steer({forward:v.ride.pilot.forward>.2?-1:0,across:v.ride.pilot.right>.2?-1:0});v.ride.update(1/20)}
    v.run(1);assert.equal(v.log.at(-1).title,'Not like this');assert.match(v.log.at(-1).line,words)
  }
  // No number stands at its limit and is too much all the same.
  assert.deepEqual([[4.01,'over'],[3.99,'over'],[10.01,'down'],[9.99,'down'],[0,'down']].map(([feet,k])=>hourly(feet*FEET,LIMITS[k])),[5,4,12,11,0])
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
