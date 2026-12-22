import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {onPrint,pick} from '../walk/moon/ring.js'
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
