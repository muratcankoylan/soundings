import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sight,createWitness,SIDE,CELLS,FIST} from '../walk/moon/witness.js'

const CELL=SIDE/CELLS,LENS={focal:1280,centre:[612,640],width:1224,height:1280}
const camera=(x,y,z,bearing,pitch=0,more={})=>{
  const q=new T.Quaternion().setFromEuler(new T.Euler(pitch*Math.PI/180,-bearing*Math.PI/180,0,'YXZ'))
  return {position:[x,y,z],quaternion:q.toArray(),...LENS,...more}
}
const seen=(pose,level=()=>0,more={})=>{
  const cells=new Set();for(const _ of sight(pose,level,c=>cells.add(c),more));
  return {size:cells.size,at:(x,z)=>cells.has((Math.floor(z/CELL)+CELLS/2)*CELLS+Math.floor(x/CELL)+CELLS/2)}
}
const rules=()=>({seenGround:{value:null},seenHow:{value:0}})

test('a photograph lights what lies in front of the lens and nothing behind it',()=>{
  const west=seen(camera(0,1.6,0,270,-8))
  assert.ok(west.at(-10,0)&&west.at(-40,3)&&west.at(-40,-3))
  assert.ok(!west.at(10,0)&&!west.at(0,-10)&&!west.at(0,10))
  // The lens has 51 degrees from side to side.
  assert.ok(west.at(-20,8)&&!west.at(-20,12)&&west.at(-20,-8)&&!west.at(-20,-12))
  // And its lower edge meets the ground at two and a half metres.
  assert.ok(!west.at(-1.2,0)&&west.at(-3,0))
  const north=seen(camera(5,1.6,-3,0,-8));assert.ok(north.at(5,-13)&&!north.at(5,7))
})
test('a hill hides what lies behind it',()=>{
  const hill=(x,z)=>Math.hypot(x+12,z)<2?2.4:0,west=seen(camera(0,1.6,0,270,-5),hill)
  assert.ok(west.at(-8,0));assert.ok(west.at(-11,0));assert.ok(!west.at(-20,0));assert.ok(west.at(-20,6))
})
test('far away a photograph shows a place, but does not know it',()=>{
  const all=seen(camera(0,1.6,0,270,-8)),well=seen(camera(0,1.6,0,270,-8),()=>0,{least:FIST})
  // 1,280 points for each metre at one metre, seen from 1.6 metres above.
  const far=Math.sqrt(1280*1.6/FIST);assert.ok(far>9&&far<11)
  assert.ok(all.at(-30,0)&&!well.at(-30,0));assert.ok(well.at(-far+.6,0)&&!well.at(-far-.6,0))
})
test('looking down past your boots there is ground all round',()=>{
  const down=seen(camera(4,1.6,4,0,-88))
  for(const [x,z] of [[4.3,4],[3.7,4],[4,4.4],[4,3.6]])assert.ok(down.at(x,z),`${x} ${z}`)
  assert.ok(!down.at(8,4)&&down.size<60)
})
test('the ground grows light in the order in which the pictures were taken',()=>{
  const uniforms=rules(),w=createWitness({T,level:()=>0,uniforms,poses:[{...camera(0,1.6,0,90,-8),t:200},{...camera(0,1.6,0,270,-8),t:100},{...camera(0,1.6,0,0,-8)}]})
  assert.equal(w.total,2,'a picture without a time has no place in this')
  while(!w.ready)w.work(50)
  const lit=(x,z)=>uniforms.seenGround.value.image.data[2*((Math.floor(z/CELL)+CELLS/2)*CELLS+Math.floor(x/CELL)+CELLS/2)]
  w.show(true)
  w.update(1,50);assert.equal(w.taken,0);assert.equal(w.share(),0);assert.equal(lit(-10,0),0);assert.equal(w.knows(-10,0),false)
  w.update(1,150);assert.equal(w.taken,1);assert.ok(lit(-6,0)>200&&lit(6,0)===0);assert.ok(w.knows(-6,0)&&!w.knows(6,0))
  const half=w.share(12);assert.ok(half>.05&&half<.15,String(half))
  w.update(1,250);assert.ok(lit(6,0)>200);assert.ok(w.share(12)>half*1.8)
  // And dark again when the clock is turned back.
  w.update(1,120);assert.equal(lit(6,0),0);assert.ok(lit(-6,0)>200)
  w.update(1,0);assert.ok(uniforms.seenGround.value.image.data.every(v=>v===0))
  assert.ok(uniforms.seenHow.value===1);w.show(false);w.update(9,0);assert.equal(uniforms.seenHow.value,0)
})
test('the visitor’s own picture counts only where no other one looked',()=>{
  const uniforms=rules(),w=createWitness({T,level:()=>0,uniforms,poses:[{...camera(0,1.6,0,270,-8),t:100}]})
  while(!w.ready)w.work(50)
  assert.ok(w.add(camera(0,1.6,0,270,-8))<1,'the same picture again shows next to nothing new')
  const m=w.add(camera(0,1.6,0,90,-8));assert.ok(m>25&&m<60,String(m))
  assert.equal(w.add(camera(0,1.6,0,90,-8)),0)
  const row=2*(CELLS/2*CELLS+Math.floor(6/CELL)+CELLS/2);assert.ok(uniforms.seenGround.value.image.data[row+1]>200&&uniforms.seenGround.value.image.data[row]===0)
})
test('the sums can be done in small helpings',()=>{
  const w=createWitness({T,level:()=>0,uniforms:rules(),poses:Array.from({length:20},(_,i)=>({...camera(i,1.6,0,i*18,-8),t:i}))})
  const busy=()=>{const {user,system}=process.cpuUsage();return (user+system)/1000}
  let n=0;while(!w.ready){const t=busy();w.work(1);n++;assert.ok(busy()-t<60);assert.ok(n<5000)}
  assert.ok(n>=1,String(n))
})
test('the light of pictures that were thrown away goes with them',()=>{
  const uniforms=rules(),w=createWitness({T,level:()=>0,uniforms,poses:[{...camera(0,1.6,0,270,-8),t:100}]})
  while(!w.ready)w.work(50)
  w.show(true);w.update(1,200);w.add(camera(0,1.6,0,90,-8));const lit=()=>uniforms.seenGround.value.image.data.filter((v,i)=>i&1&&v).length
  assert.ok(lit()>20);w.forget();assert.equal(lit(),0);assert.ok(uniforms.seenGround.value.image.data.some(v=>v>200),'that of the crew stays')
  assert.ok(w.add(camera(0,1.6,0,90,-8))>25,'and the next picture there counts again')
})
