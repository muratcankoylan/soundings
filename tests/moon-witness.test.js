import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {sight,createWitness,stayCode,SIDE,CELLS,FIST} from '../walk/moon/witness.js'

const CELL=SIDE/CELLS,LENS={focal:1280,centre:[612,640],width:1224,height:1280}
const camera=(x,y,z,bearing,pitch=0,more={})=>{
  const q=new T.Quaternion().setFromEuler(new T.Euler(pitch*Math.PI/180,-bearing*Math.PI/180,0,'YXZ'))
  return {position:[x,y,z],quaternion:q.toArray(),...LENS,...more}
}
const seen=(pose,level=()=>0,more={})=>{
  const cells=new Set();for(const _ of sight(pose,level,c=>cells.add(c),more));
  return {size:cells.size,at:(x,z)=>cells.has((Math.floor(z/CELL)+CELLS/2)*CELLS+Math.floor(x/CELL)+CELLS/2)}
}
const rules=()=>({seenGround:{value:null},seenHow:{value:0},seenLaid:{value:0}})
// The picture of the ground has four numbers to a square: whether the crew's photographs know it, whether the
// visitor's own do, and how much of a photograph lies there.
const CREW=0,OWN=1,FLAT=2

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
  const lit=(x,z)=>uniforms.seenGround.value.image.data[4*((Math.floor(z/CELL)+CELLS/2)*CELLS+Math.floor(x/CELL)+CELLS/2)+CREW]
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
  const cell=4*(CELLS/2*CELLS+Math.floor(6/CELL)+CELLS/2),{data}=uniforms.seenGround.value.image;assert.ok(data[cell+OWN]>200&&data[cell+CREW]===0)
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
  w.show(true);w.update(1,200);w.add(camera(0,1.6,0,90,-8));const lit=()=>uniforms.seenGround.value.image.data.filter((v,i)=>i%4===OWN&&v).length
  assert.ok(lit()>20);w.forget();assert.equal(lit(),0);assert.ok(uniforms.seenGround.value.image.data.some(v=>v>200),'that of the crew stays')
  assert.ok(w.add(camera(0,1.6,0,90,-8))>25,'and the next picture there counts again')
})
// Two photographs lie on eight squares of a metre, one in the west and one in the east.
const TABLE={box:[-8,-1,8,1],perMetre:1,photographs:['east','west','unknown'],who:['02020202020202000001010101010101','02020202020202000003010101010101']}
const laying=()=>{
  const uniforms=rules(),w=createWitness({T,level:()=>0,uniforms,poses:[{...camera(0,1.6,0,90,-8),id:'east',t:200},{...camera(0,1.6,0,270,-8),id:'west',t:100}]})
  while(!w.ready)w.work(50)
  return {w,uniforms,flat:(x,z)=>uniforms.seenGround.value.image.data[4*((Math.floor(z/CELL)+CELLS/2)*CELLS+Math.floor(x/CELL)+CELLS/2)+FLAT]}
}
test('a photograph comes to lie on the ground in the second in which it was taken, and goes when the clock is turned back',()=>{
  const {w,uniforms,flat}=laying()
  w.show(true);w.update(1,250);assert.equal(uniforms.seenLaid.value,0,'the table is not there yet');assert.equal(w.lying,0);assert.equal(w.lies(-5,0),null)
  w.lay(TABLE);assert.ok(flat(-5,0)===255&&flat(5,0)===255);assert.equal(w.lying,2)
  w.update(9,99);w.update(9,99);assert.equal(uniforms.seenLaid.value,1);assert.ok(flat(-5,0)===0&&flat(5,0)===0);assert.equal(w.lying,0);assert.equal(w.lies(-5,0),null)
  // It fades in, and it is all there after little more than a second.
  w.update(.3,100);const first=flat(-5,0);assert.ok(first>20&&first<120,first+'');assert.equal(flat(5,0),0)
  for(let i=0;i<4;i++)w.update(.3,100);assert.equal(flat(-5,0),255);assert.equal(w.lying,1);assert.equal(w.lies(-5,0).id,'west');assert.equal(w.lies(5,0),null)
  w.update(9,201);w.update(9,201);assert.ok(flat(-5,0)===255&&flat(5,0)===255);assert.equal(w.lies(5,0).id,'east')
  w.update(9,150);w.update(9,150);assert.ok(flat(-5,0)===255&&flat(5,0)===0)
  // Nobody watches a clock that was turned while P was off: the pieces are right at once.
  w.show(false);w.update(9,150);w.show(true);w.update(.01,250);assert.equal(flat(5,0),255)
})
test('where no photograph lies the ground stays ours, and the edge between the two is soft',()=>{
  const {w,flat}=laying();w.show(true);w.update(1,250);w.lay(TABLE)
  // A square between the two belongs to nobody, and one to a photograph that has no known place.
  assert.equal(w.lies(.4,-.5),null);assert.equal(w.lies(1.5,.5),null);assert.equal(w.lies(0,30),null);assert.equal(w.lies(999,0),null);assert.equal(flat(0,30),0)
  // One piece fades into the next, and away from the last there is no light of a photograph that is not there.
  const across=[];for(let x=-3;x<3;x+=CELL)across.push(flat(x,-.6));assert.ok(across.some(v=>v===255));assert.ok(across.every(v=>v===0||v===255),across+'')
  w.update(9,150);w.update(9,150)
  const edge=[];for(let x=-3;x<5;x+=CELL)edge.push(flat(x,-.6));assert.ok(edge.every((v,i)=>!i||v<=edge[i-1]),edge+'');assert.equal(edge.at(-1),0)
  // Where two of them meet and only one lies there by now, it fades out towards the place of the other.
  const near=laying(),who='02'.repeat(8)+'01'.repeat(8);near.w.show(true);near.w.update(1,150);near.w.lay({...TABLE,who:[who,who]})
  const fade=[];for(let x=-3;x<3;x+=CELL)fade.push(near.flat(x,-.6));assert.ok(fade[0]===255&&fade.at(-1)===0&&fade.some(v=>v>0&&v<255),fade+'')
  // And nothing of the other shines through before it was taken.
  assert.ok(near.flat(-CELL/2,-.6)>0);for(let x=CELL/2;x<3;x+=CELL)assert.equal(near.flat(x,-.6),0,`${x} m into a photograph that is still to come`)
})
test('a stone that would stop a boot can be seen, also where a photograph lies',()=>{
  const world=readFileSync(new URL('../walk/moon/world.js',import.meta.url),'utf8')
  assert.equal(/wide<([\d.]+)/.exec(stayCode)[1],/boulders=.*stones\.within\(x,z,\(\)=>6,([\d.]+)\)/.exec(world)[1])
})
