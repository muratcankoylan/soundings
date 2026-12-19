import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {body} from '../walk/body.js'
import {adapter} from '../walk/firststep.js'
import {createRoute} from '../walk/guide-route.js'
import {boundary} from '../walk/museum.js'
import {wallStops} from '../walk/room.js'
import {clearShades} from '../walk/shade-clearance.js'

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

function visit(x=1.4,z=4.69,constrain=floor){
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
  const route=createRoute({body:walker})
  function tick(dt=1/60){
    route.update(dt)
    walker.update(dt)
    return route.snapshot()
  }
  const send=(name,data={})=>(name.startsWith('pointer')?canvas:win).dispatchEvent(
    Object.assign(new Event(name),data))
  return {route,walker,tick,pad,camera,send}
}

function walk(v,name,dt=1/30){
  const {route,walker,tick}=v
  assert.ok(route.lead(name,'walk'),name)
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
    ['tapes',11.8,18.5],['overlap',-14,18.5],['step',-11.62,3.6],['shadow',0,3.6]]){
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

test('approach the door from behind an instrument, behind a desk or deep in an aisle',()=>{
  for(const [x,z] of [[-24,3.6],[-17.6,10],[-4,-5.2],[5,-3.5],[49,3.2],[.76,-29],[15,19]]){
    const p=walk(visit(x,z),'shadow',1/12)
    assert.ok(Math.hypot(p.x,p.z-3.6)<.1)
  }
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
