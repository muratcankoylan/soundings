import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLandfall,pack,unpack,line} from '../walk/moon/landfall.js'

const GOOD={x:-43.21,z:7.5,down:1.21,over:.4,left:17.4,good:true},BAD={x:12,z:3,down:4.1,over:.2,left:3,good:false}
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m}}
const make=(more={})=>{
  const parent=new T.Group(),mark=createLandfall({T,parent,ground:{height:(x,z)=>.01*x-.02*z},matter:o=>new T.MeshStandardMaterial(o),...more})
  return {parent,mark}
}
test('a landing by hand fits into a link and comes back the same',()=>{
  const r=unpack(pack(GOOD))
  assert.deepEqual(r,{x:-43.21,z:7.5,down:1.21,over:.4,left:17,good:true})
  for(const text of ['','1_2_3','a_b_c_d_e_1','1_2_3_4_5_7','9999999_0_0_0_0_1',null])assert.equal(unpack(text),null,String(text))
  assert.match(pack(GOOD),/^[\w-]{11,40}$/,'the form that outside.js takes from an address')
})
test('the ring lies on the ground, closed for a good landing and broken for a bad one',()=>{
  const strokes=r=>{const {parent,mark}=make();mark.note(r);const ring=parent.children[0].children[0].geometry,p=ring.attributes.position
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-(.01*p.getX(i)-.02*p.getZ(i))-.022)<1e-4)
    return ring.index.count}
  assert.ok(strokes(BAD)<strokes(GOOD)*.7)
})
test('a landing that stood is not given up for one that broke, and it is there next time',()=>{
  const storage=store(),{parent,mark}=make({storage})
  assert.equal(mark.note(BAD),true);assert.equal(mark.own.good,false)
  assert.equal(mark.note(GOOD),true);assert.equal(mark.note(BAD),false)
  assert.equal(parent.children.length,1,'one mark, not three')
  assert.equal(mark.part.spots.length,1);assert.equal(mark.part.spots[0].id,'landed')
  const again=make({storage,guest:pack(BAD)})
  assert.equal(again.mark.own.x,-43.21);assert.deepEqual(again.mark.part.spots.map(s=>s.id),['landed','guest-landed'])
  assert.match(again.mark.part.spots[1].line,/^Somebody who sent you here came down too hard/)
  again.mark.forget();assert.equal(storage.m.size,0);assert.equal(again.parent.children.length,1,'a guest’s mark stays')
})
test('the line says it in the words of the ride',()=>{
  assert.equal(line(unpack(pack(GOOD))),'You put Eagle down 44 metres from where Eagle stood: 4.0 feet a second down and 1.3 across, with 17 seconds to spare.')
  assert.match(line({...GOOD,x:2,z:1,left:1}),/right where Eagle stood.*with 1 second to spare/)
})
test('a link cannot claim a landing that nobody can fly',()=>{
  assert.ok(unpack('987654_0_900_11400_130_0'),'the worst that the stick can do')
  for(const text of ['0_0_9999_10_3_0','0_0_300_99999_3_0','0_0_300_40_999_0','0_0_400_40_3_1','0_0_100_200_3_1'])assert.equal(unpack(text),null,text)
  // The legs bear ten feet a second down and four across.
  assert.ok(unpack('0_0_305_122_3_1'))
})
