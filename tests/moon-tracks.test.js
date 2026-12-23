import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,way,RING} from '../walk/moon/tracks.js'
import {kinds} from '../walk/moon/prints.js'

const around=(points,most)=>{
  // The closest that the way comes to the middle of the lander.
  let least=Infinity
  for(let i=1;i<points.length;i++)for(let k=0;k<=1;k+=.05){
    const x=points[i-1][0]+(points[i][0]-points[i-1][0])*k,z=points[i-1][1]+(points[i][1]-points[i-1][1])*k
    least=Math.min(least,Math.hypot(x,z))
  }
  return least>most
}
test('nobody walks under the lander',()=>{
  assert.deepEqual(way([-9,2],[-9,-8]),[[-9,2],[-9,-8]])
  for(const [a,b] of [[[-9,2],[9,-1]],[[0,12],[1,-12]],[[-30,1],[30,2]],[[8,8],[-8,-8]]]){
    const points=way(a,b);assert.deepEqual(points[0],a);assert.deepEqual(points.at(-1),b)
    assert.ok(around(points,RING-.05),JSON.stringify(points.slice(0,3)))
    // The short way round is never much longer than straight on.
    let l=0;for(let i=1;i<points.length;i++)l+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
    assert.ok(l<Math.hypot(a[0]-b[0],a[1]-b[1])+RING*1.3)
  }
  // From the foot of the ladder one steps out to the ring first.
  const out=way([-4.5,0],[9,0]);assert.ok(Math.hypot(...out[1])>RING-.01&&around(out,4.4))
})
test('the crew come to each place when the record says so, and leave the same prints for everybody',()=>{
  const stops=[{t:1000,x:-5,z:.5,wide:.5},{t:1300,x:-10,z:-9},{t:1900,x:8,z:14,wide:1.2},{t:2200,x:60,z:4,speed:1.6,pace:1.1,until:2230}]
  const list=tracks(stops,{seed:3}),again=tracks(stops,{seed:3})
  assert.deepEqual(list,again);assert.notDeepEqual(list,tracks(stops,{seed:4}))
  assert.ok(list.length>150&&list.length<900,String(list.length))
  for(let i=1;i<list.length;i++)assert.ok(list[i].time>=list[i-1].time)
  assert.ok(list.every(p=>p.kind===kinds.crew&&p.time>=1000&&p.time<=2230&&p.deep>0&&p.deep<=1))
  for(const s of stops.slice(1)){
    const then=list.filter(p=>Math.abs(p.time-s.t)<4);assert.ok(then.length&&then.some(p=>Math.hypot(p.x-s.x,p.z-s.z)<2),JSON.stringify(s))
  }
  // Boots change sides, and a run has the longer stride.
  const run=list.filter(p=>p.time>2160&&p.time<2200),steps=run.slice(1).map((p,i)=>Math.hypot(p.x-run[i].x,p.z-run[i].z)).sort((a,b)=>a-b)
  assert.ok(steps[steps.length>>1]>.9,String(steps[steps.length>>1]))
  assert.ok(run.slice(1).every((p,i)=>p.side!==run[i].side))
})
