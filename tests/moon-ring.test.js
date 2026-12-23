import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {onPrint,pick,createRing} from '../walk/moon/ring.js'
import {spots,named} from '../walk/moon/views.js'

const camera=(id,x,z,bearing,pitch=0,more={})=>({id:'as11-40-'+id,position:[x,1.6,z],focal:1280,centre:[588,646],width:1224,height:1280,t:393000+ +id,
  quaternion:new T.Quaternion().setFromEuler(new T.Euler(pitch*Math.PI/180,-bearing*Math.PI/180,0,'YXZ')).toArray(),...more})
const into=(p,ray)=>new T.Vector3(...ray).applyQuaternion(new T.Quaternion(...p.quaternion).invert()).toArray()
const look=(bearing,pitch=0)=>new T.Vector3(0,0,-1).applyEuler(new T.Euler(pitch*Math.PI/180,-bearing*Math.PI/180,0,'YXZ')).toArray()

test('a look along the lens falls on the middle of its glass, and none behind it falls on the print',()=>{
  const p=camera('5905',0,0,232,-13),[u,v]=onPrint(p,into(p,look(232,-13)))
  assert.ok(Math.abs(u-588/1224)<1e-9&&Math.abs(v-(1-646/1280))<1e-9)
  assert.equal(onPrint(p,into(p,look(52,13))),null)
  // To the right is to the right, and up is up.
  assert.ok(onPrint(p,into(p,look(240,-13)))[0]>u);assert.ok(onPrint(p,into(p,look(232,-5)))[1]>v)
})
test('where two prints overlap, the one whose middle is nearer is on top',()=>{
  const a=camera('5905',0,0,200),b=camera('5906',0,0,230)
  assert.equal(pick([a,b],look(204),into).print,a);assert.equal(pick([a,b],look(226),into).print,b)
  assert.equal(pick([b,a],look(204),into).print,a,'whatever their order')
  assert.equal(pick([a,b],look(300),into),null);assert.equal(pick([a,b],look(20),into),null)
  // The join lies half way.
  assert.ok(Math.abs(pick([a,b],look(215),into).far-15/22.96)<.06)
})
test('photographs from one spot share a pin, in the order in which they were taken',()=>{
  const list=spots([camera('5903',-2.9,-3.8,45),camera('5963',-2.7,-3.6,342),camera('5872',-11,-13,100),
    ...[0,1,2,3,4].map(i=>camera(String(5905+i),-1.5+Math.cos(i*1.2),-11.8+Math.sin(i*1.2),i*36,-12,{ring:3}))])
  assert.deepEqual(list.map(named),['5872','5903 +1','5905–09'])
  assert.deepEqual(list.map(s=>s.t),[398872,398903,398905]);assert.equal(list[2].poses.length,5)
  assert.ok(list[2].ring&&!list[0].ring)
  // Three prints are not all round.
  assert.equal(spots([1,2,3].map(i=>camera('592'+i,0,0,i*20,0,{ring:9})))[0].ring,0)
})
test('a photograph from the window has no pin on the ground',()=>{
  assert.deepEqual(spots([camera('5847',1,1,30,0,{t:375250}),camera('5850',4,1,30,0,{t:394300})]).map(named),['5850'])
})
// Nine prints of one panorama. 'photo' brings them, or does not.
function rig(photo){
  const places=Array.from({length:9},(_,i)=>camera(String(5905+i),0,0,i*40,0,{ring:3})).map(pose=>({pose,q:new T.Quaternion(...pose.quaternion)})),missing=[]
  const ring=createRing({T,renderer:{autoClear:true,setRenderTarget(){},render(){}},parent:new T.Group(),layer:new T.Scene(),photo,quality:'low'})
  ring.open({places,p:new T.Vector3()},{onTrouble:p=>missing.push(p.pose.id)})
  return {ring,missing,async run(seconds,more){for(let t=0;t<seconds;t+=.05){ring.update(.05,more);await new Promise(setImmediate)}}}
}
test('one print that never comes leaves a gap, and does not hold up the others',async()=>{
  let late=null,thrown=0
  const r=rig(id=>id==='as11-40-5906'?new Promise(done=>{late=done}):Promise.resolve(new T.Texture()))
  await r.run(10);assert.ok(r.ring.up<=1);await r.run(16);assert.ok(r.ring.full);assert.deepEqual(r.missing,['as11-40-5906'])
  // What comes after all has no place any more.
  const t=new T.Texture();t.addEventListener('dispose',()=>{++thrown});late(t);await r.run(.2);assert.equal(thrown,1)
})
test('without motion a slow line shows what has arrived, and nobody waits before an empty sky',async()=>{
  const r=rig(id=>+id.slice(-4)<5908?Promise.resolve(new T.Texture()):new Promise(()=>{}))
  await r.run(1,{still:true});assert.equal(r.ring.up,0);await r.run(1.5,{still:true});assert.equal(r.ring.up,3)
  const all=rig(()=>Promise.resolve(new T.Texture()));await all.run(.6,{still:true});assert.ok(all.ring.full,'and all of them together when they are there')
})
