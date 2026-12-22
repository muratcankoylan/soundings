import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

const calls=[]
const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{calls.push([k,...a])},set:(o,k,v)=>{o[k]=v;return true}})
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>pen})}
const {createDrum,paper}=await import('../walk/moon/drum.js')

test('the chart paper comes up near the seismometer and goes again',()=>{
  const parent=new T.Group(),group=new T.Group();group.position.set(.2,0,28.3)
  let drawn=0
  const part={group,draw(){drawn++}},drum=createDrum({T,parent,part:()=>part,ground:{height:()=>0}})
  drum.update(.1,{x:0,z:0});assert.equal(drum.sheet.visible,false,'nobody is near')
  for(let i=0;i<20;i++)drum.update(.05,{x:0,z:22})
  assert.equal(drum.sheet.visible,true);assert.equal(drum.up,1)
  assert.ok(drawn>=8&&drawn<=20,'it is not drawn afresh in every frame: '+drawn)
  // It faces the visitor.
  const way=new T.Vector3(0,0,1).applyQuaternion(drum.sheet.quaternion);assert.ok(way.z<-.9)
  group.visible=false;drum.update(.05,{x:0,z:22});assert.equal(drum.sheet.visible,false,'nothing before it was set up')
  group.visible=true
  for(let i=0;i<20;i++)drum.update(.05,{x:0,z:22})
  for(let i=0;i<20;i++)drum.update(.05,{x:0,z:2})
  assert.equal(drum.sheet.visible,false)
  drum.dispose();assert.equal(parent.children.length,0)
})
test('without the instrument there is no paper',()=>{
  const drum=createDrum({T,parent:new T.Group(),part:()=>undefined,ground:{height:()=>0}})
  drum.update(.1,{x:0,z:28});assert.equal(drum.sheet.visible,false)
})
test('the paper says that nothing on it was recorded',()=>{
  calls.length=0;paper(pen,{draw(){}},{seconds:30,shift:4.2})
  const words=calls.filter(c=>c[0]==='fillText').map(c=>c[1])
  assert.ok(words.some(w=>/not recorded/.test(w)));assert.ok(words.some(w=>/YOU/.test(w)))
})
