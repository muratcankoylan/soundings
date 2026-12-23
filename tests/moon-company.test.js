import test from 'node:test'
import assert from 'node:assert/strict'
import {create as createCompany,footprints,PEOPLE,sure} from '../walk/moon/company.js'
import {whereabouts} from '../walk/moon/tracks.js'
import {time,print,HATCH,STEP,INSIDE} from '../walk/moon/frame.js'

const [neil,buzz]=PEOPLE
test('nobody leaves a print before he stood on the ground, or after he left it',()=>{
  const all=footprints(),of=id=>all.filter(p=>p.who===id).map(p=>p.time)
  assert.ok(all.length>2500&&all.length<6000,String(all.length))
  assert.ok(Math.min(...of('armstrong'))>=STEP-.5,print(Math.min(...of('armstrong'))))
  assert.ok(Math.min(...of('aldrin'))>=time(109,43,10)&&Math.max(...of('aldrin'))<=time(111,25,27))
  assert.ok(Math.max(...of('armstrong'))<=time(111,37,32))
  assert.deepEqual(footprints(),all,'the same for everybody')
})
test('nobody jumps from place to place: the path is one line at the pace of a man in a suit',()=>{
  for(const p of PEOPLE){
    let last=null
    for(let t=p.stops[0].t;t<=p.stops.at(-1).until;t+=.5){
      const w=whereabouts(p.stops,t);assert.ok(w,print(t))
      if(last&&!w.stop.off)assert.ok(Math.hypot(w.x-last.x,w.z-last.z)<=1.3*.5+.02,`${p.id} ${print(t)} ${Math.hypot(w.x-last.x,w.z-last.z)}`)
      last=w
    }
    assert.equal(whereabouts(p.stops,p.stops[0].t-1),null)
    p.stops.forEach((s,i)=>{
      assert.ok(s.until>=s.t&&(!i||s.t>=p.stops[i-1].until),print(s.t))
      assert.match(s.what,/^[A-Z0-9“].*\.$/,s.what);assert.ok(s.sure>0&&s.sure<=3)
    })
  }
  assert.ok(neil.stops[0].t>HATCH&&neil.stops.at(-1).until<=INSIDE+1)
})
test('what the archive says about a second is what the path says',()=>{
  const at=(p,h,m,s)=>whereabouts(p.stops,time(h,m,s)),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  // Both beside the flag for the call, and a photographer three metres from his subject.
  assert.ok(far(at(neil,110,17,0),at(buzz,110,17,0))<4)
  const d=far(at(neil,110,42,33),at(buzz,110,42,33));assert.ok(d>2&&d<5,'frame 5903 from '+d)
  assert.ok(Math.hypot(at(neil,111,12,20).x,at(neil,111,12,20).z)>50,'at the crater in the east')
})
function stand(){
  const kicks=[],crew=[],parts=[{name:'lander',solid:[{x:-4.19,z:.97,r:.5}]}]
  const c=createCompany({ground:{height:()=>0},prints:{crew:l=>crew.push(...l)},parts,part:n=>n==='dust'?{kick:e=>kicks.push(e)}:null})
  return {c,kicks,crew}
}
test('whoever looks at the place reads who stands there, and nobody is there who is inside',()=>{
  const {c,crew}=stand(),[a,b]=c.spots
  assert.ok(crew.length>2500&&crew.every((p,i)=>!i||p.time>=crew[i-1].time)&&!crew.some(p=>Math.hypot(p.x+4.19,p.z-.97)<.5),'no print under a footpad')
  c.time(time(109,23,31));assert.ok(a.from<0&&a.y>1.2,'on the ladder leg, above the ground');assert.equal(b.from,Infinity)
  c.time(time(111,15,0));assert.match(b.line(),/tube into the soil/);assert.match(b.source,/television, tape and photographs, known to/)
  c.time(time(111,30,0));assert.equal(b.from,Infinity,'he is inside');assert.ok(a.from<0)
  c.time(time(102,50,0));assert.equal(a.from,Infinity);assert.deepEqual(c.at(time(102,50,0)),[])
  assert.deepEqual(c.at(time(110,16,40)).map(p=>p.id),['armstrong','aldrin'])
  assert.equal(sure(.4),'known to about 40 centimetres');assert.equal(sure(2),'known to about 2 metres')
})
test('their boots throw dust while the clock runs, not while it is turned, and only close by',()=>{
  const {c,kicks}=stand(),here={x:-8,z:-8},run=(from,to,step,here)=>{for(let t=from;t<=to;t+=step)c.update(step,{clock:t,here})}
  run(time(110,13,0),time(110,14,0),1/20,here);const n=kicks.length
  assert.ok(n>20&&n<220,String(n));assert.ok(kicks.some(k=>Math.hypot(k.vx,k.vz)>.6),'he runs')
  c.update(1/20,{clock:time(111,0,0),here});assert.equal(kicks.length,n)
  run(time(110,13,0),time(110,14,0),1/20,{x:200,z:0});assert.equal(kicks.length,n)
  c.update(1/20,{clock:time(110,13,0),here:null});run(time(110,13,0),time(110,14,0),1/20,null);assert.equal(kicks.length,n)
})
