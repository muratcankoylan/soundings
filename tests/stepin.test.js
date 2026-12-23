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
test('a slip fits into the view of a phone that is held upright',()=>{
  const r=room();r.camera.fov=60
  for(const aspect of [1.6,.5,.4])for(const away of [.4,.5,.9,1.4]){
    r.camera.aspect=aspect;r.camera.updateProjectionMatrix();r.stand(-.514,away);r.step.update(.05,0)
    const [slip]=r.easel.children.filter(o=>o.visible&&/^Way into/.test(o.name)),ends=[-.4,.4].map(x=>slip.localToWorld(new T.Vector3(x,0,0)).project(r.camera).x)
    assert.ok(ends[0]>=-1.02&&ends[1]<=1.02,aspect+' '+away+' '+ends)
    if(aspect===1.6&&away>=.9)assert.equal(slip.scale.x,1)
  }
})
// The wall of an aisle stands at 31° to its prints. So whoever walked straight on toward one slid along the wall.
test('a wall in front of a way in holds whoever walks on toward it, and nobody else',()=>{
  const r=room({leads:['a','b']}),{easel}=r,step=(from,to,out)=>{
    const [last,wish,next]=[from,to,out].map(([x,z])=>easel.localToWorld(new T.Vector3(x,0,z))),{x,z}=wish;r.step.hold(next,last,x,z)
    const p=easel.worldToLocal(next);return [p.x,p.z].map(v=>+v.toFixed(6))
  }
  const here=[-.4,.5],on=[-.4,.47],slid=[-.42,.49]
  assert.deepEqual(step(here,on,slid),slid,'nobody stands before it yet')
  r.stand(-.4);r.step.update(.05,0)
  assert.deepEqual(step(here,on,slid),here,'straight on');assert.deepEqual(step(here,[-.42,.475],slid),here,'from the side')
  assert.deepEqual(step(here,on,on),on,'nothing is in the way');assert.deepEqual(step(here,[-.43,.49],slid),slid,'past it')
  assert.deepEqual(step(here,[-.43,.5],slid),slid,'sideways');assert.deepEqual(step(here,[-.4,.53],[-.41,.52]),[-.41,.52],'back')
  r.camera.rotateY(1);r.camera.updateMatrixWorld();r.step.update(.05,0);assert.deepEqual(step(here,on,slid),slid,'whoever looks away is free')
  // A place that is not ready holds nobody up.
  r.stand(-.4);r.outside.ready=false;r.step.update(.05,0);assert.deepEqual(step(here,on,slid),slid)
})
test('the console at the end of The Descent leads into the landing',async()=>{
  const r=room(),descent=new T.Group();descent.position.set(0,0,-7.7);descent.updateMatrixWorld(true)
  let state='cold';const log=[],outside={leads:()=>false,get ready(){return state==='ready'},call(){log.push('call')},board:async()=>{log.push('board');return true}}
  const step=stepIn({T,vault:{...r.vault,lifting:false},descent,outside,camera:r.camera,shutter:k=>log.push('shutter '+k),record:(...a)=>log.push(a.join(' '))})
  const slip=descent.children.find(o=>o.name==='Way into the landing'),stand=(x,z,turn=0)=>{r.camera.position.set(x,1.64,z-7.7);r.camera.rotation.set(0,turn,0);r.camera.updateMatrixWorld()}
  stand(0,-12);step.update(.05,0);assert.deepEqual(log,[],'nothing is loaded from afar');assert.equal(slip.visible,false)
  stand(0,-21);step.update(.05,0);assert.ok(log.includes('call'));state='ready';step.update(.05,0);assert.equal(slip.visible,true)
  for(let i=0;i<40;i++)step.update(.05,2);assert.ok(!log.includes('board'),'not from two metres away')
  stand(0,-24.05,Math.PI);for(let i=0;i<40;i++)step.update(.05,2);assert.ok(!log.includes('board'),'not with the back to it')
  stand(.1,-24.05);for(let i=0;i<40;i++)step.update(.05,i*.05);await new Promise(setImmediate)
  assert.deepEqual(log.filter(v=>v!=='call'),['shutter 1','board','outside/into eagle','shutter 0'])
  for(let i=0;i<60;i++)step.update(.05,3);assert.equal(log.filter(v=>v==='board').length,1)
  stand(0,-24.05-7);step.update(.05,0);assert.equal(slip.visible,false)
})
test('a photograph that does not come opens the view again, and is asked for once more only by a new push',async()=>{
  for(const how of ['throws','says no']){
    const r=room(),told=[];r.stand(-.4)
    const step=stepIn({T,vault:r.vault,camera:r.camera,issue:t=>told.push(t),shutter:k=>r.log.push('shutter '+k),outside:{...r.outside,leads:()=>true,async into(id){r.log.push('into '+id);if(how==='throws')throw Error('offline');return false}}})
    const push=async(seconds,from=0)=>{for(let i=0;i<seconds*20;i++){step.update(.05,from+i*.05);await new Promise(setImmediate)}},seen=()=>r.log.filter(v=>/^(?:into|shutter)/.test(v))
    await push(6);assert.deepEqual(seen(),['shutter 1','into a','shutter 0'],how+': it must not close again and again')
    await push(.3,-1);await push(3);assert.deepEqual(seen().slice(3),['shutter 1','into a','shutter 0'])
    assert.equal(told.length,how==='throws'?2:0)
  }
})
