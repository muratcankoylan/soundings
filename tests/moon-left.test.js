// What the crew left behind: walk/moon/left.js, built here without a graphics card.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {create,LEFT,THROWN,DROPPED} from '../walk/moon/left.js'
import {time,INSIDE,LIFTOFF} from '../walk/moon/frame.js'
import {doorway,apply} from '../walk/moon/gate.js'
import {portrait,azimuth,hung,poses} from '../walk/moon/poses.js'
import {blocker,GIRTH} from '../walk/moon/solid.js'
import {create as createFlag} from '../walk/moon/flag.js'
import {PLACES} from '../walk/moon/places.js'
import {beside,toSite} from '../walk/moon/lander.js'
import {createFoils} from '../walk/moon/foil.js'
import {browser} from './robot-museum.mjs'

const NOW=(Date.now()-Date.UTC(1969,6,16,13,32))/1000,height=(x,z)=>.04*Math.sin(x*.7)+.03*Math.cos(z*.9)
async function stand(quality='medium'){
  const standing=new T.Group(),falls=[],touched=[],pieces=[],busy=()=>{const {user,system}=process.cpuUsage();return (user+system)/1000};let since=busy()
  // How much work each piece is, in milliseconds of the processor: other programs do not count.
  const next=async()=>{pieces.push(busy()-since);await null;since=busy()}
  const kit={T,quality,next,standing,bare:standing,ground:{height,normal:()=>[0,1,0]},sun:{direction:new T.Vector3(.93,.36,0),uniforms:{},touch:()=>touched.push(1)},patch:m=>m,
    matter:o=>{const m=new T.MeshStandardMaterial(o);m.defines={};m.customProgramCacheKey=()=>'';return m},part:n=>n==='seismometer'?{feel:(...f)=>falls.push(f)}:null}
  // Eagle stands first: see walk/moon/parts.js. The foils are painted then, in small steps of their own.
  for(const work=createFoils(kit).paint();!work.next().done;);
  since=busy();const part=await create(kit);await next()
  // What would be drawn at this second, as triangles in each mesh.
  const drawn=()=>{const list=[];standing.traverseVisible(o=>{if(!o.isMesh)return;const g=o.geometry,all=g.index?.count??g.attributes.position.count;list.push(Math.min(all,g.drawRange.count)/3)});return list}
  return {part,standing,falls,touched,drawn,pieces,spots:t=>part.spots.filter(s=>t>=s.from&&t<(s.until??Infinity)).map(s=>s.id)}
}
const all={};for(const q of ['low','medium','high'])all[q]=await stand(q)
const {part}=all.medium

test('nothing that was left behind is there before its second',()=>{
  for(const [quality,m] of Object.entries(all)){
    for(const t of [time(102,50,0),time(109,24,0),DROPPED-1]){m.part.time(t,t-1);assert.deepEqual(m.drawn(),[],quality+' '+t);assert.deepEqual(m.part.solid,[]);assert.deepEqual(m.spots(t),[])}
    let solid=0,seen=0
    for(const [t,...ids] of [[DROPPED,'packet'],[time(111,37,28),'packet'],[INSIDE,'packet'],[THROWN-1,'packet'],[THROWN,'packet','backpack','backpack-second','overshoes','air-filter','porch-piece'],
      [LIFTOFF,'packet','backpack','overshoes','air-filter','flag-fallen','bare-staff-fallen','torn-film','deck'],[NOW,'packet','backpack','overshoes','air-filter','flag-today','bare-staff-fallen','torn-film','deck']]){
      m.part.time(t,t-1);const drawn=m.drawn(),sum=drawn.reduce((a,b)=>a+b),there=m.spots(t)
      assert.ok(sum>=seen&&m.part.solid.length>=solid,quality+' '+t);seen=sum;solid=m.part.solid.length
      for(const id of ids)assert.ok(there.includes(id),id+' at '+t)
      assert.ok(drawn.length<=6&&sum<15000,`${quality} ${t}: ${drawn.length} calls, ${sum} triangles`)
    }
    assert.ok(!m.spots(LIFTOFF).includes('porch-piece'));assert.ok(!m.spots(NOW).includes('flag-fallen'))
    // Turned back, the clock takes everything away again.
    m.part.time(DROPPED-9,NOW);assert.deepEqual(m.drawn(),[]);assert.deepEqual(m.part.solid,[])
  }
})
test('no piece of the work holds up the page for long',async()=>{
  // Now and then the memory is cleaned up in between, so each piece counts with its best of four times.
  const times=[all.high.pieces];for(let i=0;i<3;i++)times.push((await stand('high')).pieces)
  const best=times[0].map((_,i)=>Math.min(...times.map(t=>t[i])));assert.ok(best.length>=12&&Math.max(...best)<25,best.map(v=>v.toFixed(1)).join(' '))
})
test('everything lies where the survey of the photographs puts it',()=>{
  const {flag,staff}=PLACES;part.time(LIFTOFF,LIFTOFF-1)
  assert.ok(Math.abs(Math.hypot(LEFT.flag[0]-flag.x,LEFT.flag[1]-flag.z)-1.88)<.01&&LEFT.staff[0]===staff.x&&LEFT.staff[1]===staff.z)
  // The deck and the piece on the porch hang on Eagle, which leans.
  for(const [id,p] of [['deck',[0,3.377,1.2]],['porch-piece',[-.13,3.05,2.8]]]){const s=part.spots.find(s=>s.id===id),q=toSite(...p);assert.ok(Math.hypot(s.x-q[0],s.y-q[1],s.z-q[2])<1e-6,id)}
  // Nothing was thrown farther aside than the foot of the ladder, and all of it lies beyond the pad.
  for(const id of ['packet','pack','second','bag','filter']){const [x,z]=LEFT[id];assert.ok(Math.hypot(x-beside(0,5.9)[0],z-beside(0,5.9)[1])<1.7,id)}
})
test('every label is short and plain, says how it is known, and names an address',()=>{
  const ids=new Set()
  for(const s of part.spots){
    ids.add(s.id)
    assert.ok([s.x,s.y,s.z,s.r].every(Number.isFinite)&&s.r>.1&&s.r<1.5,s.id)
    assert.ok(s.from>=DROPPED,s.id);assert.equal(s.kind,'reconstructed',s.id)
    assert.match(s.source,/https:\/\/\S+$/,s.id);assert.match(s.name,/^[A-Z].{3,40}[^.]$/)
    assert.match(s.line,/^[A-Z“].*[.”]$/);assert.doesNotMatch(s.line,/[!;–—]/,s.id)
    for(const sentence of s.line.split(/(?<=[.?]”?) /))assert.ok(sentence.split(' ').length<=20,sentence)
  }
  assert.ok(ids.size>=11,[...ids].join())
})
test('the cloth of the flag pales over the years, and nothing else does',()=>{
  const {part,standing}=all.high,flag=[];part.time(LIFTOFF,LIFTOFF-1)
  standing.traverse(o=>{if(o.isMesh&&o.material.side===T.DoubleSide&&o.geometry.attributes.color)flag.push(o)})
  assert.equal(flag.length,1);const {color,position}=flag[0].geometry.attributes,colours=()=>color.array.slice(),others=[]
  standing.traverse(o=>{const c=o!==flag[0]&&o.geometry?.attributes.color;if(c)others.push([c,c.array.slice()])});assert.equal(others.length,2)
  const fresh=colours();part.time(LIFTOFF+86400*30,LIFTOFF);assert.deepEqual(colours(),fresh,'a month changes nothing')
  // The upper face of the lander's lower half is in the same mesh, three metres up.
  part.time(NOW,LIFTOFF);const old=colours(),cloth=[];for(let i=0;i<fresh.length;i+=3)if(position.array[i+1]<2)cloth.push(i);else assert.equal(old[i],fresh[i])
  // How many times the strongest of its three colours is as bright as the weakest one.
  const deep=(c,i)=>Math.max(c[i],c[i+1],c[i+2])/Math.min(c[i],c[i+1],c[i+2]),most=c=>Math.max(...cloth.map(i=>deep(c,i)))
  assert.ok(most(fresh)>7&&most(old)<1.6,most(fresh)+' '+most(old));for(const [c,was] of others)assert.deepEqual(c.array,was)
  part.time(LIFTOFF+9,NOW);assert.deepEqual(colours(),fresh)
  // It lies on the ground, within reach of its own pole.
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)-height(position.getX(i),position.getZ(i)),z=position.getZ(i)
    if(y>2.5)continue
    assert.ok(y>-.01&&y<.3,`${y} over the ground`);assert.ok(Math.hypot(x-LEFT.flag[0],z-LEFT.flag[1])<2.1)
  }
})
test('one flag at a time, and it falls where it stood',()=>{
  browser();const standing=new T.Group(),{flag:[x,z]}=LEFT
  const foot=createFlag({T,quality:'low',standing,moving:standing,bare:standing,ground:{height,normal:()=>[0,1,0]},sun:{direction:new T.Vector3(.93,.36,0),touch(){}},patch:m=>m,matter:o=>new T.MeshStandardMaterial(o),reduced:()=>false}).spots.find(s=>s.id==='flag-pole')
  assert.ok(foot.until<=LIFTOFF);assert.ok(Math.hypot(foot.x-x,foot.z-z)<2.4)
})
test('the seismometer feels both backpacks when the clock runs, and nothing when it is turned',async()=>{
  const {part,falls}=await stand('low');part.time(THROWN-1,THROWN-2);part.time(THROWN,THROWN-1);assert.equal(falls.length,2)
  assert.ok(falls.every(([x,z,impact])=>Math.hypot(x-LEFT.pack[0],z-LEFT.pack[1])<1.8&&impact>.3&&impact<2))
  part.time(THROWN+1,THROWN);assert.equal(falls.length,2);part.time(INSIDE,THROWN+1);part.time(LIFTOFF,INSIDE);part.time(INSIDE,LIFTOFF);part.time(THROWN+50,INSIDE);assert.equal(falls.length,2)
})
// Boots go from the foot of the ladder to a place on a net of points, wherever the
// real rule for obstacles lets them stand.
function reach(solid,[x,z],[u,v]){
  const block=blocker(()=>solid,()=>0),step=.15,key=(i,j)=>i*1e4+j,seen=new Set([key(0,0)]),open=[[0,0]],gone=[Math.round((u-x)/step),Math.round((v-z)/step)]
  for(const [i,j] of open){
    if(i===gone[0]&&j===gone[1])return true
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const p=[x+(i+a)*step,z+(j+b)*step],k=key(i+a,j+b);if(seen.has(k)||Math.hypot(...p)>14)continue
      const [m,n]=block(...p,[x+i*step,z+j*step,0]);if(Math.hypot(m-p[0],n-p[1])<1e-6){seen.add(k);open.push([i+a,j+b])}
    }
  }
  return false
}
test('the way from the ladder to the frame that leads back stays free',()=>{
  const [px,pz]=beside(-.06,4.3),foot=beside(0,5),pad={x:px,z:pz,r:.38},eagle={x:0,z:0,r:3},walls=s=>({...s,top:undefined})
  // The frame stands where the big photograph was taken: that place as poses.js has
  // it, and the one that the study of the photographs came to.
  for(const [x,z,degrees] of [[portrait.position[0],portrait.position[2],azimuth(portrait)],[-3.2,-4,53.9]]){
    const {outside}=doorway({room:{x:0,z:0,yaw:0},sheet:{width:4.69,height:4.904,y:2.858},photo:{...portrait,...hung(portrait,4.69)},moon:{x,y:0,z,yaw:-degrees*Math.PI/180}})
    const place=a=>{const [u,,w]=apply(outside,a);return [u,w]},posts=[-1,1].map(s=>{const [u,w]=place([s*2.39,0,.01]);return {x:u,z:w,r:.07}})
    for(const t of [THROWN,LIFTOFF,NOW])for(const front of [1,-1]){
      part.time(t,t-1)
      assert.ok(reach([...part.solid.map(walls),pad,eagle,...posts],foot,place([0,0,front*.9])),`${t}: no way to (${x},${z}) from its side ${front}`)
    }
  }
  part.time(NOW,NOW-1)
  const gap=(s,x,z)=>{const a=s.from??[s.x,s.z],b=s.to??a,l=(b[0]-a[0])**2+(b[1]-a[1])**2,k=l?Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l)):0;return Math.hypot(x-a[0]-k*(b[0]-a[0]),z-a[1]-k*(b[1]-a[1]))-s.r}
  for(const s of part.solid){
    // One can stand at the foot of the ladder, and where the crew took their pictures.
    for(const [x,z] of [foot,...poses.filter(p=>!p.ring).map(p=>[p.position[0],p.position[2]])])assert.ok(gap(s,x,z)>GIRTH,`${x},${z} is taken`)
    assert.ok(s.top>0&&s.top<=.5,'and one can leap over all of it')
  }
})
test('what is taken down leaves nothing behind',async()=>{
  const {part,standing}=await stand('low');let gone=0,cloth=0;standing.traverse(o=>o.geometry?.addEventListener('dispose',()=>++gone))
  standing.getObjectByName('Left behind').children[0].material.normalMap.addEventListener('dispose',()=>++cloth)
  part.dispose();assert.equal(standing.children.length,0);assert.equal(gone,6);assert.equal(cloth,1)
})
