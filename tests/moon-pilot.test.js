import test from 'node:test'
import assert from 'node:assert/strict'
import {createPilot,course,TAKEOVER,LIMITS} from '../walk/moon/pilot.js'
import {flight,FEET,LAST,CONTACT,STOP} from '../walk/moon/landing.js'
import {before} from '../walk/moon/scour.js'
import {HEADING} from '../walk/moon/lander.js'
import {createGround,west} from '../walk/moon/ground.js'

const flat=()=>0
// Somebody who flies on to a chosen place, brakes in time and comes down there.
function fly(pilot,goal,{down=[[60,6],[25,4],[10,3],[0,2]],most=200}={}){
  let last=0
  for(let t=0;t<most&&!pilot.state.down&&!pilot.spent;t+=1/30){
    const s=pilot.state,togo=s.x-goal.x,side=s.z-goal.z,want=Math.min(16,Math.sqrt(2*.28*Math.max(0,togo)))*(togo>0?1:0),v=-s.vx
    const fore=Math.max(-1,Math.min(1,(want-v)*.5)),right=Math.max(-1,Math.min(1,(side*.12+s.vz*1.0)))
    pilot.update(1/30,{fore,right})
    const h=pilot.height,near=togo<60,rate=near?down.find(([a])=>h>=a)[1]:h>45?5:0
    if(t-last>.35&&Math.abs(s.rate/FEET-rate)>=.9){pilot.click(s.rate/FEET>rate?1:-1);last=t}
  }
  return pilot
}
test('the visitor takes over at the second at which Armstrong did',()=>{
  const p=createPilot({height:flat}),f=flight(TAKEOVER)
  assert.ok(Math.abs(p.height/FEET-400)<12&&Math.abs(p.forward-f.forward)<1e-9&&Math.abs(p.state.rate/FEET-9)<3)
  assert.ok(Math.abs(p.state.left-(LAST-TAKEOVER))<1e-9&&p.state.left>150&&p.state.left<160)
  assert.ok(p.state.x>650&&p.state.x<850,'still to go '+p.state.x)
})
test('the way over the ground goes through everything that is known of it',()=>{
  const at=s=>course(LAND+s),LAND=369780,D=180/Math.PI;let last=null
  for(let t=TAKEOVER;t<STOP+2;t+=1/60){
    const c=course(t),f=flight(t)
    assert.ok(Math.abs(c.height-f.height)<1e-9&&Math.abs(c.roll*D)<6.5&&Math.abs(c.forward-f.forward)<.45,'at '+t)
    // Place and speed belong together, or the picture would slip.
    if(last)assert.ok(Math.abs(c.x-last.x-c.vx/60)<1e-3&&Math.abs(c.z-last.z-c.vz/60)<1e-3,'a jump at '+t)
    // From half a second after the end on it lies on its feet: see settle() in ride.js.
    if(last&&t<STOP+.6)assert.ok(Math.abs(c.lean-last.lean)*D<.25&&Math.abs(c.roll-last.roll)*D<.1&&Math.abs(c.lean-f.lean)*D<4,'it leans as the speeds ask, at '+t)
    last=c
  }
  assert.ok(at(147).right/FEET>1&&at(147).right/FEET<3,'‘Drifting to the right a little’')
  const c=course(CONTACT);assert.ok(Math.hypot(c.x-before[0],c.z-before[1])<1e-6);assert.ok(Math.abs(c.heading-HEADING)<1e-6)
  // NASA has 2.2 feet a second across, most of it to the left.
  assert.ok(Math.abs(Math.hypot(c.vx,c.vz)/FEET-2.2)<.2&&c.right<0,c.right/FEET+' feet a second')
  const end=course(STOP+2);assert.ok(!end.x&&!end.z&&!end.vx&&!end.vz)
})
test('whoever takes over late goes on from there, turned as Eagle is',()=>{
  const t=CONTACT-6,p=createPilot({height:flat,takeover:t}),c=course(t)
  assert.ok(Math.abs(p.forward-c.forward)<1e-9&&Math.abs(p.right-c.right)<1e-9&&p.state.heading<260)
  const [on,off]=[1,-1].map(fore=>{const q=createPilot({height:()=>-50,takeover:t});for(let i=0;i<150;i++)q.update(1/60,{fore});return q})
  assert.ok(on.forward>off.forward+.8&&Math.abs(on.right-off.right)<.05,'forward is where the window looks')
})
test('leaning gives speed, letting go keeps it, and the descent stays as asked',()=>{
  const p=createPilot({height:flat});let v=p.forward
  for(let i=0;i<120;i++)p.update(1/60,{fore:-1})
  assert.ok(p.forward<v-.2&&p.state.lean>.1,'it brakes')
  for(let i=0;i<180;i++)p.update(1/60,{})
  v=p.forward;for(let i=0;i<120;i++)p.update(1/60,{})
  assert.ok(Math.abs(p.forward-v)<.05&&Math.abs(p.state.lean)<.01,'nothing slows it down')
  p.click(1);p.click(1);const asked=p.state.rate
  for(let i=0;i<400;i++)p.update(1/60,{})
  assert.ok(Math.abs(p.descent-asked)<.03)
})
test('a careful visitor lands softly near Eagle, with seconds to spare',()=>{
  const ground=createGround(),p=fly(createPilot({height:ground.height}),{x:4,z:2}),r=p.result
  assert.ok(r,'no landing: '+JSON.stringify(p.state));assert.ok(r.good,JSON.stringify(r))
  assert.ok(r.far<25&&r.left>8&&r.down<LIMITS.down&&r.over<LIMITS.over,JSON.stringify(r))
  assert.ok(p.track.length>100&&p.track.length<500)
})
test('soil that stands up into the engine bell is told, and breaks nothing',()=>{
  // A low heap in the middle, and a slope that is as steep as the plane through the feet.
  const heap=(x,z)=>.55*Math.exp(-((x-4)**2+(z-2)**2)/3),down=(height,stones)=>{
    const p=createPilot({height,stones});Object.assign(p.state,{x:4,z:2,y:height(4,2)-height(0,0)+3,vx:0,vz:0,vy:-.6,rate:.6})
    for(let i=0;i<900&&!p.result;i++)p.update(1/60)
    return p.result
  }
  const on=down(heap),even=down((x,z)=>.05*x),stone=down(flat,()=>[{x:4,z:2,d:1,tall:.55,sunk:.05}])
  assert.ok(on.good&&on.bell>.03&&on.bell<.14,JSON.stringify(on))
  assert.ok(even.good&&even.bell===0,JSON.stringify(even));assert.ok(stone.good&&stone.bell>.03,JSON.stringify(stone))
})
test('whoever does nothing comes down in the wrong place or too fast, and whoever waits runs out of time',()=>{
  const ground=createGround(),stones=(x,z)=>Math.hypot(x-west.x,z-west.z)<west.d*.8?[{d:1.6,tall:.6,sunk:.3}]:[]
  const idle=createPilot({height:ground.height,stones});for(let i=0;i<9000&&!idle.result;i++)idle.update(1/60)
  assert.ok(idle.result&&!idle.result.good,JSON.stringify(idle.result))
  const slow=createPilot({height:flat});for(let i=0;i<12;i++)slow.click(1)
  for(let i=0;i<60*170&&!slow.spent;i++)slow.update(1/60)
  assert.ok(slow.spent&&!slow.result)
})
test('the same hands give the same flight, whatever the frame rate',()=>{
  const run=step=>{const p=createPilot({height:flat});for(let i=0;i<Math.round(20/step);i++)p.update(step,{fore:-.5,right:.3});return p.state}
  const a=run(1/60),b=run(1/20);assert.ok(Math.abs(a.x-b.x)<.4&&Math.abs(a.vz-b.vz)<.03)
})
