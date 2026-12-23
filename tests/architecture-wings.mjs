// Run node tests/architecture-wings.mjs [_site] after the local Pages build.
// Build the installed meshes from verified archive data, without WebGL.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {root} from './installed-museum.mjs'
import * as T from 'three'

const {firststep,cut}=await import(new URL('firststep.js',root))
const {descent}=await import(new URL('descent.js',root))
const ray=new T.Raycaster()
const clock=await firststep(T,{surfaces:{metal:{}}})
clock.root.updateMatrixWorld(true)
let minClearance=Infinity
// Aim at the pilasters, using the movement constraint for the visitor's radius.
for(let i=4;i<52;i+=4){
  const a=i*2*Math.PI/52+Math.atan2(.498,8)
  const dir=new T.Vector3(Math.sin(a),0,Math.cos(a))
  const eye=new T.Vector3(0,1.64,-9.6).addScaledVector(dir,7)
  const limit=eye.clone().addScaledVector(dir,2)
  clock.constrain(limit,eye)
  ray.set(eye,dir)
  const hit=ray.intersectObject(clock.root,true)[0]
  const clearance=hit.distance-eye.distanceTo(limit)
  assert.ok(clearance>.1,`Pilaster ${i} clears the camera by ${clearance} m`)
  minClearance=Math.min(minClearance,clearance)
}
// The dark hand of every dial stands at the level that the archive has for the
// second in which its tape rests, and at zero where the archive has nothing.
const {channels}=JSON.parse(readFileSync(new URL('firststep.json',root))),{held}=await import(new URL('sentence.js',root))
const hands=clock.root.getObjectByName('Dial hands'),put=new T.Matrix4(),long=new T.Vector3()
let speaking=0
for(const [i,{marks,clips}] of channels.entries()){
  const a=(i-24)*Math.PI/26,from=Math.floor(4*(held(i)?.from??clips[0]?.start??0)+1e-6)
  const loud=Math.max(...marks.slice(from,from+4).map(Math.abs))
  hands.getMatrixAt(52+i,put);long.setFromMatrixColumn(put,1)
  const turn=(Math.atan2(long.x*Math.cos(a)-long.z*Math.sin(a),long.y)*180/Math.PI+360)%360
  assert.ok(Math.abs(turn-235-3.75*loud)<1,`Dial ${i} shows ${turn} degrees for a level of ${loud}`)
  if(!clips.length)assert.equal(loud,0)
  speaking+=loud>0
  // The tab below a dial names a cut for as long as the sentence runs there.
  for(const w of [held(i),held(i,true)])if(w&&!w.silent)
    for(let t=w.from;t<w.to;t+=.01)assert.ok(cut(clips,t,.45),`Dial ${i} says NO SAMPLE at ${t}`)
}
assert.equal(speaking,41)
clock.dispose()

const bank=await descent(T)
bank.root.updateMatrixWorld(true)
const ribs=bank.root.getObjectByName('Segmented iron arches')
const floor=bank.root.getObjectByName('Vault and steel aisle')
function hits(mesh,origin,dir){
  ray.set(origin,dir)
  return ray.intersectObject(mesh,false).map(h=>h.point)
}
let hangers=0,cleats=0
const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0)
for(const side of [-1,1]){
  for(let j=1;j<=7;j++)for(let k=0;k<4;k++){
    // The top of each rod must sit between the underside and the top of the rib.
    const start=new T.Vector3(side*(2.83+k*.159),6,-j*3.35)
    const [underside]=hits(ribs,start,up)
    const [top,rod]=hits(ribs,start.setY(8),down)
    assert.ok(rod?.y>underside?.y&&rod.y<top.y,`Detached hanger ${side*j}/${k}`)
    hangers++
  }
  const [line]=hits(floor,new T.Vector3(side*1.338,.2,-5),down)
  assert.ok(line.y>0&&line.y<.005,'Deck covers the aisle inlay')
}
// Where one piece lies on another, their faces stand apart. In one plane they flicker.
for(const [what,from,dir] of [['lintel',[0,3.3,-.16],up],['edge of the deck',[1.2,.042,-2],new T.Vector3(1,0,0)]]){
  const [a,b]=hits(floor,new T.Vector3(...from),dir)
  assert.ok(a.distanceTo(b)>.001,`Two faces share one place at the ${what}`)
}
// The outer socket of the angled reading stand must sit entirely on the deck.
const edgeX=-1.12-.39*Math.cos(.355)+.123
const [deck]=hits(floor,new T.Vector3(edgeX,.2,-24.74+.39*Math.sin(.355)),down)
assert.ok(Math.abs(deck.y-.051)<.001,'Reading stand foot overhangs deck')
bank.root.traverse(frame=>{
  if(frame.name!=='Suspended print mount')return
  for(const side of [-1,1])for(const y of [-.7,.7]){
    // Opposing rays in the shared depth of the frame and upright locate the
    // outside of the cleat and the inside of its neighbouring post.
    const dir=new T.Vector3(side,0,0).transformDirection(frame.matrixWorld)
    const start=new T.Vector3(0,y,-.13).applyMatrix4(frame.matrixWorld)
    const [post]=hits(ribs,start,dir)
    const outside=start.clone().addScaledVector(dir,2)
    const [end]=hits(frame,outside,dir.negate())
    assert.ok(end&&post&&start.distanceTo(end)>start.distanceTo(post),'Print mount stops short of its post')
    cleats++
  }
})
bank.dispose()
assert.equal(hangers,56)
assert.equal(cleats,48)
console.log('First Step and Descent geometry verified',{minClearance,speaking,hangers,cleats})
