import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {packPrints,unpackPrints,packTrail,unpackTrail,createPrints,LONGEST} from '../walk/moon/prints.js'
import {carried} from '../walk/outside.js'
import {dice} from '../walk/moon/frame.js'

function wander(n,seed=7){
  const roll=dice(seed),list=[];let x=-4,z=3,yaw=4.3
  for(let i=0;i<n;i++){
    yaw+=(roll()-.5)*.5;const s=.55+roll()*.5
    x-=Math.sin(yaw)*s;z-=Math.cos(yaw)*s
    if(Math.hypot(x,z)>80)yaw+=Math.PI/3
    list.push({x,z,yaw:((yaw%(2*Math.PI))+2*Math.PI)%(2*Math.PI),side:i%2?1:-1,deep:roll(),kind:i%9?0:1})
  }
  return list
}
test('prints survive a visit within a centimetre',()=>{
  const list=wander(900),back=unpackPrints(packPrints(list))
  assert.equal(back.length,900)
  back.forEach((p,i)=>{
    const q=list[i];assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.0072);assert.equal(p.side,q.side);assert.equal(p.kind,q.kind)
    assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw-q.yaw),Math.cos(p.yaw-q.yaw)))<.0125&&Math.abs(p.deep-q.deep)<.0021)
  })
})
test('a trail fits into a link and comes out where it was walked',()=>{
  const list=wander(1200),text=packTrail(list),back=unpackTrail(text)
  assert.match(text,/^[\w-]+$/);assert.ok(text.length<1200*2.8,String(text.length));assert.equal(back.length,1200)
  // The small errors do not add up along the way.
  back.forEach((p,i)=>assert.ok(Math.hypot(p.x-list[i].x,p.z-list[i].z)<.03,i+''))
  // Boots point the way they went.
  let along=0;for(let i=1;i<back.length;i++){const dx=back[i].x-back[i-1].x,dz=back[i].z-back[i-1].z;if(-Math.sin(back[i].yaw)*dx-Math.cos(back[i].yaw)*dz>.3)along++}
  assert.ok(along>1190);assert.notEqual(back[4].side,back[5].side)
})
test('two walks in one trail stay apart, and a very long one keeps its end',()=>{
  const a=wander(20,3),b=wander(20,5).map(p=>({...p,x:p.x+60})),back=unpackTrail(packTrail([...a,...b]))
  assert.equal(back.length,40);assert.ok(Math.hypot(back[20].x-b[0].x,back[20].z-b[0].z)<.03)
  const long=wander(LONGEST+500,9),kept=unpackTrail(packTrail(long))
  assert.equal(kept.length,LONGEST);assert.ok(Math.hypot(kept.at(-1).x-long.at(-1).x,kept.at(-1).z-long.at(-1).z)<.03)
})
test('a damaged link does no harm',()=>{
  for(const text of ['',undefined,'%%%','AAAA','gA','____________','-'.repeat(5000)]){
    const list=unpackTrail(text)
    assert.ok(Array.isArray(list)&&list.length<=LONGEST&&list.every(p=>Math.abs(p.x)<130&&Math.abs(p.z)<130&&Number.isFinite(p.yaw)))
  }
  assert.deepEqual(unpackPrints('not base64 !'),[])
})
test('however far somebody leaps, the trail stays short enough for the museum that opens it',()=>{
  // Two leaps in a row land farther apart than one step of the trail can say.
  const leaps=Array.from({length:LONGEST},(_,i)=>({x:i%2*7-3,z:Math.sin(i)*60,yaw:0,side:1,deep:.9,kind:1})),text=packTrail(leaps),back=unpackTrail(text)
  assert.ok(text.length<=9000,String(text.length));assert.deepEqual(carried('#walk='+text),{walk:text})
  assert.ok(back.length>900);assert.ok(Math.hypot(back.at(-1).x-leaps.at(-1).x,back.at(-1).z-leaps.at(-1).z)<.03,'its end is kept')
})
test('footprints from another window are added once, before the newer ones',()=>{
  const quiet=new Proxy({},{get:(o,k)=>o[k]??(k==='getClearAlpha'?()=>1:k==='getRenderTarget'?()=>null:()=>{}),set:(o,k,v)=>(o[k]=v,true)})
  const make=()=>createPrints({T,renderer:quiet,regolith:{uniforms:{trails:{value:null},trailsAt:{value:new T.Vector4()}}},quality:'low'})
  const list=wander(30),a=make(),b=make();for(const p of list.slice(0,20))a.add(p);b.load(a.save());for(const p of list.slice(20))b.add(p)
  a.add({...list[0],x:9.5});a.join(b.save());assert.equal(a.count,31);assert.ok(Math.abs(a.list.at(-1).x-9.5)<1e-9)
  a.join(b.save());a.join('damaged !');assert.equal(a.count,31)
})
