import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {stepIn} from '../walk/stepin.js'

globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
function room({leads=['a'],ready=true}={}){
  const easel=new T.Group();easel.position.set(4,1.5,-9);easel.rotation.y=Math.PI/2;easel.updateMatrixWorld(true)
  const camera=new T.PerspectiveCamera(),log=[]
  const vault={easel,lifting:true,stats:{active:['a','b']}}
  const outside={leads:id=>outside.ready&&leads.includes(id),ready,wake:id=>log.push('wake '+id),into:async id=>{log.push('into '+id);return true}}
  const step=stepIn({T,vault,outside,camera,shutter:k=>log.push('shutter '+k),record:(...a)=>log.push(a.join(' '))})
  // Half a metre before the print, a little to its left or right.
  const stand=(side,away=.5)=>{easel.localToWorld(camera.position.set(side,.14,away));camera.lookAt(easel.localToWorld(new T.Vector3(side,.14,0)));camera.updateMatrixWorld()}
  return {step,stand,log,vault,outside,camera,easel}
}
test('walking on against a print with a place leads there, once',async()=>{
  const r=room();r.stand(-.4)
  for(let i=0;i<12;i++)r.step.update(.05,.2+i*.05)
  assert.deepEqual(r.log.filter(v=>/into/.test(v)),[],'too early')
  for(let i=0;i<30;i++)r.step.update(.05,.8+i*.05)
  await new Promise(setImmediate)
  assert.deepEqual(r.log.filter(v=>!/wake/.test(v)),['shutter 1','into a','outside/into a','shutter 0'])
  for(let i=0;i<60;i++)r.step.update(.05,3)
  assert.equal(r.log.filter(v=>v==='into a').length,1,'the same push must not lead out twice')
})
test('standing still, looking away, or the print beside it change nothing',()=>{
  const r=room();r.stand(-.4)
  for(let i=0;i<60;i++)r.step.update(.05,0)
  r.camera.rotateY(1.4);r.camera.updateMatrixWorld()
  for(let i=0;i<60;i++)r.step.update(.05,3)
  r.stand(.4)
  for(let i=0;i<60;i++)r.step.update(.05,3)
  r.stand(-.4,2.4)
  for(let i=0;i<60;i++)r.step.update(.05,3)
  assert.deepEqual(r.log.filter(v=>/into|shutter/.test(v)),[])
})
test('the slip is there only when the place is ready, and the place is asked for',()=>{
  const r=room({ready:false});r.stand(-.4);r.step.update(.05,0)
  const slips=r.easel.children.filter(o=>o.name==='Way into the photograph')
  assert.deepEqual(slips.map(o=>o.visible),[false,false]);assert.ok(r.log.includes('wake a'))
  r.outside.ready=true;r.step.update(.05,0);assert.deepEqual(slips.map(o=>o.visible),[true,false])
  r.vault.lifting=false;r.step.update(.05,0);assert.deepEqual(slips.map(o=>o.visible),[false,false])
})
