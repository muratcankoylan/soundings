import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {answers,side,createSeek,MOST,FEELS} from '../walk/moon/seek.js'

const place=(id,x,z)=>({pose:{id},pin:[x,0,z]})
const film={uniforms:{meter:{value:null},key:{value:1},exposure:{value:1}}}
const drawn=[]
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})}

test('the surest photographs answer, and none that is unlikely',()=>{
  const places=Array.from({length:20},(_,i)=>place('p'+i,i*3,0)),p=i=>i/20
  const list=answers(places,{chance:id=>p(+id.slice(1))})
  assert.equal(list.length,MOST)
  assert.deepEqual(list.slice(0,2).map(a=>a.place.pose.id),['p19','p18'])
  assert.equal(answers(places,{chance:()=>.2}).length,0)
  // No picture can prove a feeling, so its best few come however weak they are.
  assert.equal(answers(places,{chance:()=>.05,feeling:true}).length,FEELS)
  assert.equal(answers(places,{chance:()=>NaN,feeling:true}).length,0)
})
test('a side is said the way a person would say it',()=>{
  assert.equal(side(.1),'ahead of you');assert.equal(side(1.2),'to your right');assert.equal(side(-1.2),'to your left');assert.equal(side(3),'behind you')
})
test('prints rise over their pins, face the visitor, and make room for whoever comes close',()=>{
  const parent=new T.Group(),seek=createSeek({T,parent,film})
  const list=[{place:place('as11-40-5875',0,-7.5),chance:1},{place:place('as11-40-5880',.3,-7.5),chance:1},{place:place('as11-40-5950',40,0),chance:.3}]
  seek.show(list,(pen,id)=>drawn.push(id))
  assert.deepEqual(drawn,['as11-40-5875','as11-40-5880','as11-40-5950'])
  assert.ok(seek.mesh.visible)
  for(let i=0;i<240;i++)seek.update(1/60,{x:0,z:0})
  const a=seek.mesh.geometry.attributes.position.array,v=n=>new T.Vector3().fromArray(a,n*3)
  const tall=v(3).distanceTo(v(0)),far=v(16+3).distanceTo(v(16))
  assert.ok(Math.abs(tall-.46)<.01,'height '+tall);assert.ok(far>1.7,'far ones are larger '+far)
  // It looks at the visitor, who stands along +z.
  const normal=v(1).sub(v(0)).cross(v(3).sub(v(0))).normalize();assert.ok(normal.z>.99,'normal '+normal.toArray())
  // Two cameras in one place do not cover one another.
  assert.ok(Math.abs(v(0).x+v(1).x-v(8).x-v(9).x)/2>.44)
  // Nobody has to look through one that is closer than an arm.
  for(let i=0;i<10;i++)seek.update(1/60,{x:0,z:-6});assert.ok(v(3).distanceTo(v(0))<.01)
  seek.clear();for(let i=0;i<120;i++)seek.update(1/60,{x:0,z:0})
  assert.equal(seek.mesh.visible,false);assert.deepEqual(seek.shown,[])
  seek.dispose();assert.equal(parent.children.length,0)
})
test('a sure one stands still, a doubtful one trembles, and nobody trembles where motion is reduced',()=>{
  for(const [reduced,chance,moves] of [[false,1,false],[false,.4,true],[true,.4,false]]){
    const seek=createSeek({T,parent:new T.Group(),film,reduced:()=>reduced})
    seek.show([{place:place('a',0,-8),chance}],()=>{})
    for(let i=0;i<300;i++)seek.update(1/60,{x:0,z:0})
    const a=seek.mesh.geometry.attributes.position.array,at=[];for(let i=0;i<60;i++){seek.update(1/60,{x:0,z:0});at.push(a[1])}
    const span=Math.max(...at)-Math.min(...at)
    assert.equal(span>1e-4,moves,`${reduced} ${chance} ${span}`)
  }
})
test('where motion is reduced a doubtful one leans to one side and stays so, and a sure one stands upright',()=>{
  const lean=(chance,reduced=true)=>{
    const seek=createSeek({T,parent:new T.Group(),film,reduced:()=>reduced});seek.show([{place:place('a',0,-8),chance}],()=>{});for(let i=0;i<40;i++)seek.update(1/20,{x:0,z:0})
    const a=seek.mesh.geometry.attributes.position.array;return Math.atan2(a[4]-a[1],a[3]-a[0])*180/Math.PI
  }
  assert.ok(Math.abs(lean(1))<1e-3&&Math.abs(lean(.9))<1e-3);for(const c of [.89,.6,.25])assert.ok(lean(c)<-6&&lean(c)>-14,c+' leans by '+lean(c))
  assert.ok(lean(.25)<lean(.8)-3,'the less sure, the farther');assert.ok(Math.abs(lean(.25,false))<2)
})
test('at home nothing moves the prints any more, so they go at once',()=>{
  const seek=createSeek({T,parent:new T.Group(),film});seek.show([{place:place('a',0,-8),chance:1}],()=>{});seek.update(1/60,{x:0,z:0})
  seek.clear(true);assert.equal(seek.mesh.visible,false);assert.deepEqual(seek.shown,[])
})
