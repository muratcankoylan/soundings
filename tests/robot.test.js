// A short visit by our own robot, for every change. The long one, with a map and
// a report, is: node tests/robot.mjs _site --out robot
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {body} from '../walk/body.js'
import {wallStops} from '../walk/room.js'
import {clearShades} from '../walk/shade-clearance.js'
import {installed} from './robot-museum.mjs'
import {both,moon} from './robot-moon.mjs'
import {doors,errands,look,lost,tray,wander} from './robot-plans.mjs'
import {doorway,far,frames,hours,landings,leaps,rides,visit} from './robot-outside.mjs'
import {line,sort} from './robot-report.mjs'

// The ten worst are enough to start with.
const site='_site',words=found=>sort(found).filter(f=>f.level==='fail').slice(0,10).map((f,i)=>line(f,i,{site,seed:7,out:'robot'}).split('  replay:')[0])
// What is only awkward is left to the long visit.
const grave=found=>found.filter(f=>!['snagged','head','legs','post','rate'].includes(f.kind)&&(f.kind!=='through'||['frames','rides'].includes(f.plan)))

// The floor of Shadow as the source has it, with its doors shut, and a box for
// everything that stands there.
const {layout}=JSON.parse(readFileSync(new URL('../museum/room/room.json',import.meta.url)))
function shadow(change=()=>{}){
  const boxes=layout.parts.filter(b=>b.solid).map(({p:[x,,z],d:[w,,d]})=>[x-w/2-.255,x+w/2+.255,z-d/2-.255,z+d/2+.255])
  const rule=clearShades(layout.parts,wallStops(boxes,{north:false,east:false,west:false})),scene=new T.Group(),grey=new T.MeshBasicMaterial()
  const add=(name,p,d)=>{const m=new T.Mesh(new T.BoxGeometry(...d),grey);m.name=name;m.position.set(...p);scene.add(m)}
  add('the floor',[0,-.1,0],[18,.2,18])
  for(const {name,p,d} of layout.parts)add(name,p,d)
  return {name:'Shadow',T,body,scene,entrances:[[1.25,4.11]],gates:[],landmarks:{},room:()=>'Shadow',
    step(next,last){rule(next,last);change(next,last)}}
}

// The museum and the Moon take a few seconds to load. A thread makes the ground,
// and the first test has its turn meanwhile.
// The rooms need the built museum. The Moon is always the one in walk/: what was built last
// may be older than what is tested.
const ready=installed(site),coming=(ready?both:moon)(site,{walk:new URL('../walk',import.meta.url).pathname})

test('the robot finds a post that nobody sees and a pocket that lets nobody out, and nothing in the real floor',()=>{
  const within=(x,z)=>x>-1&&x<5&&z>-4,plain=tray(shadow(),{within})
  look(plain)
  assert.ok(plain.flood.cells.length>400,`only ${plain.flood.cells.length} squares of Shadow can be reached`)
  assert.deepEqual(words(plain.found.filter(f=>['post','pocket','thrown'].includes(f.kind))),[])

  const post={x:.75,z:-2},pocket={x:2.9,z:5.2},off=(p,c)=>Math.hypot(p.x-c.x,p.z-c.z)
  const spoilt=tray(shadow((p,q)=>{
    // A post of twenty centimetres, and a ring that opens inwards only. No square of the
    // robot's grid lies so close outside the ring that it could be taken for one inside.
    const d=off(p,post)
    if(d<.35){p.x=post.x+(p.x-post.x)/d*.35;p.z=post.z+(p.z-post.z)/d*.35}
    const e=off(p,pocket)
    if(off(q,pocket)<.76&&e>=.76){p.x=pocket.x+(p.x-pocket.x)/e*.759;p.z=pocket.z+(p.z-pocket.z)/e*.759}
  }),{within})
  look(spoilt)
  for(const [kind,where] of [['post',post],['pocket',pocket]]){
    const here=spoilt.found.filter(f=>f.kind===kind)
    assert.equal(here.length,1,`${kind}: ${words(spoilt.found).join('\n')}`)
    assert.ok(off(here[0],where)<.3,`${kind} at ${here[0].x}, ${here[0].z}`)
  }
})

test('whoever looks for a way out for the walker leaves the walker’s head alone',()=>{
  // A place may lend its camera, as the museum does with its own.
  const c=tray({...shadow(),camera:new T.PerspectiveCamera(60,1.6,.035,105)},{within:(x,z)=>x>-1&&x<5&&z>-4})
  wander({...c,walkers:3,minutes:1})
  assert.deepEqual(words(c.found.filter(f=>f.kind==='thrown')),[])
})

const place=await coming
const outside=ready?place.beyond:place

test('every room can be reached, every door lets people through, and nobody gets stuck',{skip:ready?false:`${site} holds no installed museum. Build it with: npm run pages`},()=>{
  const c=tray(place),{flood,found}=c
  assert.deepEqual(flood.pockets.map(p=>p[0]),[])
  lost(c)
  assert.deepEqual(words(found),[])
  const n=doors({...c,wanted:({k,name,backwards})=>k%4===0&&(name==='hurry')!==backwards})
  assert.equal(n.passed,n.runs)
  let i=0
  errands({...c,wanted:()=>i++%19===0})
  wander({...c,walkers:8,minutes:2})
  assert.deepEqual(words(grave(found)),[])
})

test('out through the photographs and back, from every side, and on the ride with Eagle',{skip:ready?false:`${site} holds no installed museum. Build it with: npm run pages`},async()=>{
  const c=tray(place,{grid:.5,within:(x,z)=>Math.abs(x)<10&&Math.abs(z)<9}),n=doorway({...c,dawdlers:3,wanted:({k,name,side})=>name===undefined||k%2===0&&name!=='crouch'&&(side===0||k===0)})
  assert.ok(n.out>5&&n.back>5,JSON.stringify(n))
  await frames(c)
  await rides(c)
  assert.deepEqual(words(grave(c.found)),[])
})

test('on the Moon nobody is thrown, trapped or lost, however they leap and whatever the clock brings',async()=>{
  const c=tray(outside,{grid:.5,within:(x,z)=>x*x+z*z<7*7})
  assert.deepEqual(c.flood.pockets.map(p=>p[0]),[])
  leaps({...c,wanted:({k})=>k%9===0})
  landings({...c,apart:.2})
  await frames(c)
  far({...c,wanted:({k})=>k%12===0})
  hours({...c,apart:.3,only:['landings','under'],wanted:({k=0})=>k===0})
  visit({...c,visits:1})
  wander({...c,walkers:6,minutes:2})
  assert.deepEqual(words(grave(c.found)),[])
})
