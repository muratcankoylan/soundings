import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDrying,ROW} from '../walk/drying.js'
import {stepIn} from '../walk/stepin.js'

globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
globalThis.Image??=class{decode(){return Promise.resolve()}}
const rest=()=>new Promise(r=>setTimeout(r,5))
const shot=i=>({clock:398580+i*60,position:[i,1.7,-9],quaternion:[0,0,0,1],image:'data:image/jpeg;base64,AA'+i})
async function wall(n,{settled=0}={}){
  const outside={prints:Array.from({length:n},(_,i)=>shot(i)),active:false,ready:true,leads:id=>outside.ready&&+id.slice(4)<outside.prints.length,asked:[],call(){this.asked.push('call')},async into(id){this.asked.push(id);return true}}
  const line=createDrying({T,outside});line.settle(outside.prints.slice(0,settled));line.update(0,{x:0,z:0});await rest()
  const camera=new T.PerspectiveCamera()
  // Before print i, as far away as anybody gets.
  const stand=(i,away=.6)=>{const y=[1.62,2.07][i/ROW|0];camera.position.set(7.43-away,1.64,.255+line.at(i));camera.lookAt(7.43,y-.02,.255+line.at(i));camera.updateMatrixWorld()}
  return {outside,line,camera,stand}
}
test('as many prints hang there as the visitor took, and nothing at all without one',async()=>{
  const none=await wall(0);assert.equal(none.line.group.visible,false);assert.equal(none.line.count,0)
  const {line,outside}=await wall(3),[prints,rig]=line.group.children
  assert.equal(line.group.visible,true);assert.equal(prints.geometry.drawRange.count,3*prints.geometry.attributes.position.count/12)
  const one=rig.geometry.drawRange.count
  outside.prints=Array.from({length:12},(_,i)=>shot(i));line.update(.1,{x:0,z:0});await rest()
  assert.equal(line.count,12);assert.equal(prints.geometry.drawRange.count,prints.geometry.attributes.position.count)
  assert.equal(rig.geometry.drawRange.count,rig.geometry.attributes.position.count,'both cords and every peg');assert.ok(one<rig.geometry.drawRange.count/2)
  outside.prints=[];line.update(.1,{x:0,z:0});await rest();assert.equal(line.group.visible,false,'they were smoothed out')
})
test('a new print comes up in front of the visitor, one of an earlier visit is dry',async()=>{
  const {line}=await wall(4,{settled:2}),come=line.group.children[0].material.uniforms.come.value
  assert.deepEqual(come.slice(0,4),[1,1,0,0])
  for(let i=0;i<100;i++)line.update(.1,{x:-6,z:5});assert.deepEqual(come.slice(2,4),[0,0],'nobody is there to see it')
  for(let i=0;i<100;i++)line.update(.1,{x:5,z:0});assert.deepEqual(come.slice(0,4),[1,1,1,1])
})
test('whoever looks at a print and walks on stands where they took it',async()=>{
  const {line,camera,stand,outside}=await wall(12)
  for(let i=0;i<12;i++){stand(i);assert.equal(line.facing(camera),i,'print '+i)}
  stand(4);camera.rotateY(2.4);camera.updateMatrixWorld();assert.equal(line.facing(camera),-1,'with the back to it')
  stand(4,2.4);assert.equal(line.facing(camera),-1,'from too far away')
  const easel=new T.Group(),step=stepIn({T,vault:{easel,lifting:false,stats:{}},outside,camera,shutter(){}});step.hang(line)
  const slip=line.group.children.find(o=>o.name==='Way into your own picture');assert.ok(slip)
  outside.ready=false;stand(7);step.update(.05,0);assert.equal(slip.visible,false);assert.deepEqual(outside.asked,['call'],'the Moon is loaded for them')
  outside.ready=true;step.update(.05,0);assert.equal(slip.visible,true);assert.ok(Math.abs(slip.position.x-line.at(7))<1e-9)
  for(let i=0;i<40;i++)step.update(.05,i*.05);await rest();assert.deepEqual(outside.asked,['call','own-7'])
})
test('nobody walks through the prints, and nobody is caught when they appear',async()=>{
  const {line}=await wall(2),p={x:7.2,z:.2};line.block(p,{x:6.7,z:.2});assert.ok(p.x<6.9&&p.x>6.7)
  const past={x:7.2,z:-1.2};line.block(past,{x:7.1,z:-1.3});assert.equal(past.x,7.2,'beside it the wall is free')
  const caught={x:7.25,z:.2};line.block(caught,{x:7.24,z:.2});assert.equal(caught.x,7.25,'who stood there already may leave in any direction')
})
