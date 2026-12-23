import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {body} from '../walk/body.js'
import {adapter} from '../walk/firststep.js'
import {createRoute} from '../walk/guide-route.js'
import {createAtlas} from '../walk/guide-atlas.js'
import {landmarks} from '../walk/guide-map.js'
import {boundary} from '../walk/museum.js'
import {wallStops} from '../walk/room.js'
import {clearShades} from '../walk/shade-clearance.js'
import {opening} from '../walk/moon/gate.js'
import {PLACES} from '../walk/opening.js'

// Use the reviewed Shadow floor, real First Step annulus and annex doorway.
// The two long wings have narrow test aisles in place of the textured exhibits.
const {layout}=JSON.parse(readFileSync(new URL('../museum/room/room.json',import.meta.url)))
const boxes=layout.parts.filter(b=>b.solid).map(({p:[x,,z],d:[w,,d]})=>
  [x-w/2-.255,x+w/2+.255,z-d/2-.255,z+d/2+.255])
const shadow=clearShades(layout.parts,wallStops(boxes,{north:true,east:true,west:true}))
const root=new T.Group()
root.position.set(-8,0,3.6)
root.rotation.y=Math.PI/2
const step=adapter(T,root).constrain
const floor=boundary((p,q)=>{
  if(q.x < -8)return step(p,q)
  if(q.x>8)p.z=Math.max(2.7,Math.min(4.5,p.z))
  else if(q.z < -8)p.x=Math.max(-.9,Math.min(.9,p.x))
  else shadow(p,q)
})

function visit(x=1.25,z=4.11,constrain=floor,atlas,own){
  const camera=new T.PerspectiveCamera()
  camera.position.set(x,1.64,z)
  const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget()
  const pad={connected:true,mapping:'standard',buttons:[],axes:[0,0,0,0]}
  win.matchMedia=()=>({matches:false})
  win.navigator={getGamepads:()=>[pad]}
  Object.assign(doc,{defaultView:win,hasFocus:()=>true})
  Object.assign(canvas,{ownerDocument:doc,style:{},setPointerCapture(){},hasPointerCapture:()=>false,
    getBoundingClientRect:()=>({left:0,top:0,width:800})})
  const walker=body(T,camera,canvas,{constrain,reduced:false})
  const route=createRoute({body:walker,atlas,own})
  function tick(dt=1/60){
    route.update(dt)
    walker.update(dt)
    return route.snapshot()
  }
  const send=(name,data={})=>(name.startsWith('pointer')?canvas:win).dispatchEvent(
    Object.assign(new Event(name),data))
  return {route,walker,tick,pad,camera,send}
}

function walk(v,name,dt=1/30,point=null){
  const {route,walker,tick}=v
  assert.ok(route.lead(name,'walk',point),name)
  for(let i=0;i<100/dt;i++){
    const p=walker.pose()
    const s=tick(dt)
    const q=walker.pose()
    assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<=1.68*Math.min(dt,1/15)+1e-6)
    assert.ok(Math.abs(q.yaw-p.yaw)<=Math.PI/4*dt+1e-6)
    if(s.state==='arrived')return q
    assert.equal(s.state,'moving',JSON.stringify({p,s}))
  }
  assert.fail(JSON.stringify({name,at:walker.pose(),route:route.snapshot()}))
}

test('walk through Shadow to every stop without pose jumps and face the corresponding prints',()=>{
  const v=visit()
  for(const [name,x,z] of [['photographs',12,3.6],['descent',0,-16.382],
    ['wall39601',0,-13.032],['wall39817',0,-23.082],['wall5396',0,-26.432],['alarm',0,18.5],
    ['tapes',16.6,18.5],['overlap',-13,18.5],['step',-9.9,3.6],['shadow',0,3.6]]){
    const p=walk(v,name)
    assert.ok(Math.hypot(p.x-x,p.z-z)<.1)
    if(name==='descent'||name.startsWith('wall')){
      const sight=v.camera.getWorldDirection(new T.Vector3())
      const mount=new T.Vector3(-4.73,3.385,z).sub(v.camera.position)
      assert.ok(sight.angleTo(mount)<.035)
    }
    assert.equal(v.route.snapshot().waypoint,null)
  }
})

test('the way outside ends where the photograph opens, from every room and at any frame rate',()=>{
  for(const [x,z,dt] of [[1.25,4.11,1/60],[-24,3.6,1/24],[49,3.2,1/24],[.76,-29,1/12],[15,19,1/15],[4.38,-3.55,1/60],[6.9,5,1/30],[-5,-2,1/10],[4.4,-1,1/20]]){
    const p=walk(visit(x,z),'outside',dt)
    // See 'step' in walk/moon/index.js: the print hangs at (4.38,-6.36).
    const door=opening(),far=Math.hypot(p.z+6.36,Math.max(0,Math.abs(p.x-4.38)-1.3)*1.4)
    for(let i=0;i<120;i++)door.update(1/60,far)
    assert.ok(door.value>=.98,`from ${x},${z}: ${far.toFixed(2)} m away it opens to ${door.value.toFixed(3)}`)
    assert.ok(p.z>-5.6,'clear of the kerb')
    assert.ok(Math.abs(Math.sin(p.yaw))<.02&&Math.cos(p.yaw)>0,'facing it')
  }
})

test('approach the door from behind an instrument, behind a desk or deep in an aisle',()=>{
  for(const [x,z] of [[-24,3.6],[-17.6,10],[-4,-5.2],[5,-3.5],[49,3.2],[.76,-29],[15,19]]){
    const p=walk(visit(x,z),'shadow',1/12)
    assert.ok(Math.hypot(p.x,p.z-3.6)<.1)
  }
})

test('keep a short first leg if rounding the corner early would cross a wall light',()=>{
  for(const mode of ['point','walk']){
    const v=visit(6.93,-2.2)
    assert.ok(v.route.lead('photographs',mode))
    let p=[6.93,-2.2]
    for(const q of v.route.snapshot().waypoints){
      assert.ok(v.walker.passable(p,q),JSON.stringify({mode,p,q}))
      p=q
    }
    if(mode==='walk')walk(v,'photographs')
  }
})

test('half a step before the easel with somebody’s photograph is not there yet: the next touch goes on to where it opens',()=>{
  const reach=+readFileSync(new URL('../walk/stepin.js',import.meta.url),'utf8').match(/REACH=([\d.]+)/)[1]
  for(const {at:[u,,v],easel:[x,y,z]} of Object.values(PLACES)){
    // As letter.js has it.
    const a=Math.atan2(u-x,v-z),on=far=>[x+far*Math.sin(a),z+far*Math.cos(a)],own=Object.freeze({room:'Shadow',stop:'shadow',name:'the photograph on the easel',x,y,z,at:Object.freeze(on(1.3))})
    for(let far=1.45;far<2;far+=.05)assert.ok(far<reach||!visit(...on(far),floor,null,()=>own).route.near('shadow',own),far+' m')
    for(const far of [.9,1.1,1.3])assert.ok(visit(...on(far),floor,null,()=>own).route.near('shadow',own),'nobody is led back from '+far+' m')
    const w=visit(...on(1.76),floor,null,()=>own),p=walk(w,'shadow',1/30,own);assert.ok(Math.hypot(p.x-x,p.z-z)<reach-.1);assert.ok(w.route.near('shadow',own))
  }
})

test('the floor may ask where the guide goes while the way is still being looked for',()=>{
  // walk.js does: a print that lets people in holds back nobody whom the guide leads past it.
  for(const mode of ['walk','point']){
    let shut=false;const seen=new Set();let v=null;v=visit(1.25,4.11,(p,q)=>{seen.add(v?.route.snapshot().state);if(shut)[p.x,p.z]=[q.x,q.z];else floor(p,q)})
    assert.ok(v.route.lead('descent',mode));assert.ok(seen.has(mode==='walk'?'moving':'pointing'));assert.ok(v.tick().waypoint)
    // And once more after a way that could not be found.
    shut=true;assert.equal(v.route.lead('photographs',mode),false);assert.equal(v.route.snapshot().waypoint,null);shut=false;assert.ok(v.route.lead('photographs',mode));assert.ok(v.route.snapshot().waypoint)
  }
})

test('whoever wants no moving view is set down where the way ends, facing the same thing',()=>{
  const points=[['shadow',landmarks.portrait],['descent',landmarks.eastTapes0],['step',null],['photographs',landmarks.earthPrint]]
  for(const [name,point] of [...['photographs','descent','alarm','tapes','overlap','outside','shadow'].map(n=>[n,null]),...points.filter(([,p])=>p===null||p)]){
    const v=visit(),walked=visit();v.walker.setReduced(true)
    assert.equal(v.route.land(),null,'nowhere to go yet')
    assert.ok(v.route.lead(name,'point',point),name);assert.equal(v.tick().state,'pointing')
    const before=v.walker.pose(),p=v.route.land();assert.deepEqual(v.walker.pose(),before,'the way itself moves nobody');assert.equal(v.route.snapshot().state,'arrived')
    // guide.js does this with the camera and the body.
    v.camera.position.set(p.x,v.camera.position.y,p.z);v.camera.rotation.set(p.pitch,p.yaw,0,'YXZ');v.walker.reset()
    const there=v.walker.pose(),q=walk(walked,name,1/30,point),off=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
    assert.ok(Math.hypot(there.x-q.x,there.z-q.z)<.1&&off(there.yaw,q.yaw)<.04&&off(there.pitch,q.pitch)<.04,`${name}: as somebody who was walked there`)
    for(let i=0;i<30;i++)v.tick();const still=v.walker.pose();assert.ok(Math.hypot(still.x-there.x,still.z-there.z)<1e-9&&off(still.yaw,there.yaw)<1e-9&&off(still.pitch,there.pitch)<1e-9,'and stands there')
    assert.equal(v.route.land(),null,'one time only')
  }
})

test('a short manual sidestep can put the tape desk across the pointing line',()=>{
  const v=visit(0,2.08)
  assert.ok(v.route.lead('photographs','point'))
  const direct=v.route.snapshot().waypoint
  assert.deepEqual(direct,[12,3.6])
  v.send('keydown',{code:'KeyW'})
  for(let i=0;i<15;i++)v.tick()
  v.send('keyup',{code:'KeyW'})
  const {x,z}=v.walker.pose()
  const {waypoint,state}=v.tick(0)
  assert.equal(state,'pointing')
  assert.ok(2.08-z<.65)
  assert.equal(v.walker.passable([x,z],direct),false)
  assert.ok(v.walker.passable([x,z],waypoint))
})

test('pointing gives a relative bearing without moving or redirecting the visitor',()=>{
  const {route,walker,tick,send}=visit(0,3.6)
  tick()
  const start=walker.pose()
  assert.ok(route.lead('photographs','point'))
  assert.equal(tick().bearing,Math.PI/2)
  assert.deepEqual(walker.pose(),start)
  walker.setReduced(true)
  assert.ok(route.lead('step','walk'))
  assert.equal(tick().state,'pointing')
  assert.equal(tick().bearing,-Math.PI/2)
  send('keydown',{code:'KeyA'})
  for(let i=0;i<420;i++)tick()
  assert.equal(route.snapshot().state,'arrived')
})

test('a new destination replaces the route and an unrefreshed intent cannot keep walking',()=>{
  const v=visit(0,3.6)
  v.route.lead('photographs','walk')
  for(let i=0;i<140;i++)v.tick()
  assert.ok(v.walker.pose().x>1)
  assert.ok(v.route.lead('photographs','walk'))
  assert.equal(v.tick().destination,'photographs')
  const p=walk(v,'alarm')
  assert.ok(Math.hypot(p.x,p.z-18.5)<.1)
  v.route.lead('tapes','walk')
  for(let i=0;i<140;i++)v.tick()
  const x=v.walker.pose().x
  v.walker.update(1/60)
  assert.equal(v.route.snapshot().state,'cancelled')
  assert.equal(v.walker.pose().x,x)
})

test('stop, manual controls and loss of focus cancel assistance in the same tick',()=>{
  for(const interrupt of [
    v=>v.route.cancel(),v=>v.send('blur'),v=>v.send('keydown',{code:'Space'}),
    v=>v.send('keydown',{code:'KeyW'}),v=>{v.pad.axes[3]=.9},
    v=>{
      v.send('pointerdown',{button:0,pointerId:1,pointerType:'touch',clientX:80,clientY:240})
      v.send('pointermove',{pointerId:1,clientX:80,clientY:190})
    }
  ]){
    const v=visit(0,3.6)
    v.route.lead('photographs','walk')
    for(let i=0;i<180;i++)v.tick()
    const x=v.walker.pose().x
    assert.ok(x>1)
    interrupt(v)
    assert.equal(v.tick().state,'cancelled')
    assert.ok(Math.abs(v.walker.pose().x-x)<.003)
    assert.equal(v.tick().state,'cancelled')
  }
})

test('restart the walk to a specific bay after the visitor steps aside in The Photographs',()=>{
  for(const touch of [false,true]){
    const v=visit(12,3.6),point=landmarks.bay16
    assert.ok(v.route.lead('photographs','walk',point))
    for(let i=0;i<240;i++)v.tick()
    const initial=v.walker.pose()
    assert.ok(initial.x>14)
    if(touch){
      v.send('pointerdown',{button:0,pointerId:1,pointerType:'touch',clientX:80,clientY:240})
      v.send('pointermove',{pointerId:1,clientX:148,clientY:240})
    }else v.send('keydown',{code:'KeyD'})
    for(let i=0;i<36;i++)assert.equal(v.tick().state,'cancelled')
    if(touch)v.send('pointercancel',{pointerId:1})
    else v.send('keyup',{code:'KeyD'})
    const moved=v.walker.pose()
    assert.ok(moved.z-initial.z>.6)
    assert.ok(v.route.lead('photographs','walk',point))
    assert.deepEqual(v.walker.pose(),moved)
    assert.equal(v.route.snapshot().distance,Math.hypot(moved.x-point.x,moved.z-3.6))
    const arrived=walk(v,'photographs',1/24,point)
    assert.ok(Math.abs(arrived.x-point.x)<.1)
    checkSight(v,point)
    walk(v,'shadow')
  }
})

test('an unreachable route, unknown command and obstruction during travel fail closed',()=>{
  let jammed=false
  const v=visit(0,3.6,(p,q)=>jammed?p.copy(q):floor(p,q))
  assert.equal(v.route.lead('__proto__','walk'),false)
  assert.equal(v.route.lead('step','fly'),false)
  assert.equal(v.tick().state,'idle')
  assert.ok(v.route.lead('photographs','walk'))
  for(let i=0;i<180;i++)v.tick()
  jammed=true
  for(let i=0;i<200;i++)v.tick()
  assert.equal(v.route.snapshot().state,'blocked')
  assert.equal(v.route.lead('shadow','walk'),false)
  assert.equal(v.tick().state,'blocked')
})

function checkSight(v,point){
  const sight=v.camera.getWorldDirection(new T.Vector3())
  const target=new T.Vector3(point.x,point.y,point.z).sub(v.camera.position)
  assert.ok(sight.angleTo(target)<.03,point.name)
}

test('approach both sides of Shadow around the desks, including the portrait',()=>{
  const v=visit()
  for(const key of ['portrait','screen','prints','papers','deck','projector','receiversEast','receiversWest']){
    const point=landmarks[key]
    const p=walk(v,'shadow',1/24,point)
    assert.ok(Math.hypot(p.x-point.x,p.z-point.z)<4.4,key)
    checkSight(v,point)
  }
})

test('walk to every gallery bay, the end print and all twelve descent mounts, with correct sightlines',()=>{
  const v=visit()
  for(let i=1;i<=34;i++){
    const point=landmarks['bay'+i]
    const p=walk(v,point.stop,1/24,point)
    assert.ok(Math.hypot(p.x-point.x,p.z-3.6)<.1,point.name)
    checkSight(v,point)
  }
  const earth=walk(v,'photographs',1/24,landmarks.earthPrint)
  assert.ok(earth.x>52&&earth.x<54)
  checkSight(v,landmarks.earthPrint)
  for(const [id,point] of Object.entries(landmarks)){
    if(!id.startsWith('wall'))continue
    const p=walk(v,point.stop,1/24,point)
    assert.ok(Math.hypot(p.x,p.z-point.z)<.1,id)
    checkSight(v,point)
  }
  const door=walk(v,'shadow',1/24,landmarks.fromDescent)
  assert.ok(Math.hypot(door.x,door.z-3.6)<.1)
})

test('read both sorting cabinets from the side they are printed on',()=>{
  const v=visit()
  for(const [id,yaw] of [['directory',.434],['directoryReturn',-.855]]){
    const point=landmarks[id],p=walk(v,point.stop,1/24,point)
    const across=Math.atan2(p.x-point.x,p.z-point.z)-yaw
    assert.ok(Math.abs(across)<.62,id)
    checkSight(v,point)
  }
})

test('enter at the rear dial from the western study and follow either side of the annulus',()=>{
  const v=visit(-14,18.5)
  for(const i of [50,24,0,48,2,25,23,51,1]){
    const point=landmarks['dial'+i]
    const {x,z}=walk(v,'step',1/15,point)
    assert.ok(Math.abs(Math.hypot(x+17.6,z-3.6)-6.4)<.1,point.name)
    assert.ok(Math.hypot(x-point.x,z-point.z)<1.7,point.name)
    checkSight(v,point)
  }
  const p=walk(v,'shadow',1/15,landmarks.fromStep)
  assert.ok(Math.hypot(p.x,p.z-3.6)<.1)
})

test('a new reference in the same room replaces the old stop, forged coordinates never start a route',()=>{
  const v=visit(12,3.6)
  const point=landmarks.bay12
  assert.equal(v.route.lead('photographs','walk',{...point}),false)
  assert.equal(v.route.lead('step','walk',point),false)
  assert.equal(v.route.face({x:1,z:0,y:3}),false)
  assert.equal(v.tick().state,'idle')
  assert.ok(v.route.lead('photographs','walk',point))
  for(let i=0;i<150;i++)v.tick()
  const p=walk(v,'photographs',1/30,landmarks.bay3)
  assert.ok(Math.abs(p.x-landmarks.bay3.x)<.1)
  checkSight(v,landmarks.bay3)
  v.route.lead('photographs','walk',point)
  v.send('keydown',{code:'KeyD'})
  assert.equal(v.tick().state,'cancelled')
})

test('a face request rotates in place, yields immediately to manual control and respects reduced motion',()=>{
  const v=visit(0,3.6)
  assert.ok(v.route.face(landmarks.doorStep))
  for(let i=0;i<300&&v.route.snapshot().state==='turning';i++){
    const start=v.walker.pose()
    v.tick()
    const end=v.walker.pose()
    assert.ok(Math.abs(end.yaw-start.yaw)<=Math.PI/240+1e-6)
    assert.equal(end.x,0)
    assert.equal(end.z,3.6)
  }
  assert.equal(v.route.snapshot().state,'arrived')
  checkSight(v,landmarks.doorStep)
  assert.ok(v.route.face(landmarks.portrait))
  v.send('blur')
  assert.equal(v.tick().state,'cancelled')
  assert.ok(v.route.face(landmarks.doorPhotos))
  v.walker.setReduced(true)
  assert.equal(v.tick().state,'cancelled')
  const start=v.walker.pose()
  assert.equal(v.route.face(landmarks.portrait),false)
  assert.ok(v.route.lead('step','walk',landmarks.dial50))
  assert.equal(v.tick().state,'pointing')
  assert.ok(v.route.snapshot().distance>20)
  assert.deepEqual(v.walker.pose(),start)
})

test('a route can only use points from its own atlas and faces the correct row across both walls',()=>{
  const projection=JSON.parse(readFileSync(new URL('../site/projection.json',import.meta.url)))
  const rows=projection.map(([frame])=>({frame,id:'print-'+frame,label:frame}))
  const vault={asked:{rows},point(i){
    const [,,,,x,y,z]=projection[i]
    return {id:rows[i].id,point:{x,y,z}}
  }}
  const atlas=createAtlas(vault),v=visit(0,3.6,floor,atlas)
  const fake={...atlas.find(5930),x:9}
  for(const point of [fake,createAtlas(vault).find(5930)]){
    assert.equal(v.route.lead('photographs','walk',point),false)
    assert.equal(v.route.face(point),false)
  }
  for(const i of [0,7,8,106,657,680,687,1358,1360]){
    const point=atlas.find(rows[i].frame)
    const p=walk(v,'photographs',1/24,point)
    const stopX=point.x-(i===1360?2.5:0)
    assert.ok(Math.hypot(p.x-stopX,p.z-3.6)<.1)
    checkSight(v,point)
  }
  assert.ok(v.route.face(atlas.find('USN-A11-SPLASH')))
  assert.equal(v.tick().state,'turning')
  v.route.cancel()
  assert.deepEqual(v.route.snapshot().waypoints,[])
})

test('route drawings receive immutable copies that advance only at a waypoint',()=>{
  const v=visit(0,3.6)
  assert.ok(v.route.lead('step','point',landmarks.dial50))
  const original=v.route.snapshot().waypoints
  assert.ok(original.length>1)
  assert.deepEqual(v.tick().waypoint,original[0])
  assert.equal(v.tick().waypoints,original)
  assert.throws(()=>{original[0][0]=50},TypeError)
  assert.throws(()=>original.shift(),TypeError)
  assert.ok(v.route.lead('step','walk',landmarks.dial50))
  const moving=v.tick().waypoints
  for(let i=0;i<700&&v.route.snapshot().waypoints===moving;i++)v.tick()
  assert.deepEqual(v.route.snapshot().waypoints,moving.slice(1))
  assert.deepEqual(moving,original)
  v.route.cancel()
  assert.deepEqual(v.route.snapshot().waypoints,[])
})
