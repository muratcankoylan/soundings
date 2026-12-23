// Where everything at Tranquility Base stands: walk/moon/places.js against the survey made
// from the crew's 118 photographs, and the built things against the ground, against each
// other and against the clock.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {PLACES,stands} from '../walk/moon/places.js'
import {time,parse,print,GONE} from '../walk/moon/frame.js'
import {armstrong,aldrin} from '../walk/moon/crew.js'
import {footprints} from '../walk/moon/company.js'
import {toEagle} from '../walk/moon/lander.js'

const issues=[],m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:text=>issues.push(String(text))}),{world,T}=m,{ground,part}=world,height=ground.height
const apart=(a,b)=>Math.abs((a-b+540)%360-180),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const PARTS=['television','flag','solarwind','seismometer','reflector','tools'],DOOR=time(110,43,0)

// The survey: metres east and south of Eagle's middle, how far off that may be, and for some
// the way something points with its error. The reflector is the middle of its tray.
const SURVEY={
  flag:[-8.21,-6.49,.12,109.1,1],television:[-15.52,-18.39,.27],sheet:[-3.99,-7.54,.1,357.1,2],staff:[-3.68,-7.41,.25],
  seismometer:[-.04,28.3,.32,0,8],reflector:[-2.29,21.1,.24,263.8,1.5],bag:[-.99,2.08,.12],ring:[-3,2.55,.12],core:[-3.81,-6.89,.16]
}
test('every place in the table is the one that the photographs gave',()=>{
  assert.deepEqual(issues,[])
  for(const [name,[x,z,error,bearing,within]] of Object.entries(SURVEY)){
    const p=PLACES[name];assert.ok(far([p.x,p.z],[x,z])<=error,`${name} is ${far([p.x,p.z],[x,z]).toFixed(2)} m off`)
    if(bearing!==undefined)assert.ok(apart(p.bearing,bearing)<=within,`${name} points to ${p.bearing}`)
  }
  assert.ok(far([PLACES.camera[0].x,PLACES.camera[0].z],[11.51,5.03])<.1&&far([PLACES.camera[1].x,PLACES.camera[1].z],[.79,19.63])<.1)
  const {strip}=PLACES;assert.ok(Math.min(far([strip.x,strip.z],[1.24,22.65]),far(strip.tip,[1.24,22.65]))<strip.error)
  // Each says how sure it is and which photographs show it.
  for(const [name,all] of Object.entries(PLACES))for(const p of [all].flat())assert.ok(p.error>=.1&&p.error<=.6&&(p.seen||p.lying),name)
  // The distances that NASA published: 14.3 m from the camera to the flag, within half a metre.
  assert.ok(Math.abs(far([PLACES.flag.x,PLACES.flag.z],[PLACES.television.x,PLACES.television.z])-14.3)<.5)
})
test('what leans, leans as much as it is written and to that side',()=>{
  const way=(q,v)=>new T.Vector3(...v).applyQuaternion(q)
  for(const p of [PLACES.flag,PLACES.sheet,PLACES.staff,PLACES.core,PLACES.ring,{bearing:200},{bearing:33,lean:[20,310]}]){
    const up=way(stands(T,p),[0,1,0]),[deg,to]=p.lean??[0,0]
    assert.ok(Math.abs(Math.acos(Math.min(1,up.y))*180/Math.PI-deg)<1e-4)
    if(deg)assert.ok(apart(Math.atan2(up.x,-up.z)*180/Math.PI,to)<1e-3)
    else{const east=way(stands(T,p),[1,0,0]);assert.ok(apart(Math.atan2(east.x,-east.z)*180/Math.PI,p.bearing)<1e-3)}
  }
  // A thing that was drawn leaning comes out as it is measured, not leaning twice.
  const drawn={bearing:50,lean:[8,120]},q=stands(T,drawn),now=stands(T,PLACES.flag,drawn).multiply(q)
  assert.ok(now.angleTo(stands(T,PLACES.flag))<1e-6)
})

// How far the lowest point of something is over the ground right under it.
const v=new T.Vector3()
function lowest(o,near=()=>true){
  let least=Infinity;o.updateWorldMatrix(true,true)
  o.traverseVisible(k=>{
    const p=k.isMesh&&k.geometry.attributes.position
    for(let i=0;p&&i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(k.matrixWorld);if(near(v.x,v.z))least=Math.min(least,v.y-height(v.x,v.z))}
  })
  return least
}
const named=name=>{let found=null;world.standing.traverse(o=>{if(o.name===name)found=o});assert.ok(found,name);return found}
test('everything stands on the ground that slopes under it, and nothing hangs over it',()=>{
  world.time(time(111,6,0))
  for(const name of ['tripod','seismometer','reflector','sampler ring','stereo camera','boom','strip']){
    // The legs of the reflector go seven centimetres into the soil, and it stands on a slope.
    const y=lowest(named(name)),deep=name==='reflector'?-.11:-.09;assert.ok(y<=.02&&y>=deep,`${name} is ${(y*100).toFixed(1)} cm over the ground`)
  }
  // The bag lay in a hollow, and its top is as high as in the photographs.
  const bag=lowest(named('jettison bag'));assert.ok(bag<=.02&&bag>=-.2,`the bag is ${(bag*100).toFixed(1)} cm over the ground`)
  // Pushed or hammered into the soil.
  for(const name of ['flag','solar wind sheet']){const y=lowest(named(name));assert.ok(y<-.1,name)}
  world.time(time(111,15,20));assert.ok(lowest(named('core tube'))<-.1)
  world.time(time(111,6,0))
  for(const name of ['television','seismometer','reflector'])for(const [x,z,y] of part(name).feet){
    const over=y-height(x,z);assert.ok(over<=.02&&over>=-.06,`${name}: a foot ${(over*100).toFixed(1)} cm over the ground`)
  }
  // What only lies there touches the slope with both ends.
  for(const [name,o] of [['boom',PLACES.boom],['strip',PLACES.strip]])for(const [x,z] of [[o.x,o.z],o.tip]){
    const y=lowest(named(name),(a,b)=>Math.hypot(a-x,b-z)<.09);assert.ok(y<.02&&y>-.04,`${name}: an end ${(y*100).toFixed(1)} cm over the ground`)
  }
})
test('the cable lies on the ground from Eagle to the tripod, before it was pulled aside and after',()=>{
  const seen=[]
  for(const t of [PLACES.cable.moved-5,PLACES.cable.moved]){
    world.time(t);const line=part('television').cable,over=line.map(p=>p.y-height(p.x,p.z)),lying=line.map((p,i)=>i).filter(i=>line[i].distanceTo(line[0])>1.6&&line[i].distanceTo(line.at(-1))>1.6)
    // It is a cord of nine millimetres. Where it shows, it springs out of the dust a little.
    for(const i of lying)assert.ok(over[i]>-.005&&over[i]<.15,`${(over[i]*100).toFixed(1)} cm over the ground at ${line[i].x.toFixed(1)}, ${line[i].z.toFixed(1)}`)
    assert.ok(lying.filter(i=>over[i]<.02).length>.7*lying.length,'most of it lies')
    // It comes out of Eagle beside the table, and ends in the camera.
    const [left,up,out]=toEagle(...line[0].toArray());assert.ok(left<-1.5&&left>-2.2&&up>.6&&out>1.5&&out<2.5,[left,up,out].join())
    assert.ok(line.at(-1).distanceTo(part('television').lens().position)<.4)
    for(let i=1;i<line.length;i++)assert.ok(line[i].distanceTo(line[i-1])<.3)
    seen.push(line)
    // Nobody and nothing stands on it.
    for(const name of ['flag','solarwind'])for(const s of part(name).solid.filter(s=>!s.from))assert.ok(line.every(p=>Math.hypot(p.x-s.x,p.z-s.z)>s.r+.05),name)
    for(const [x,z] of part('television').feet)assert.ok(lying.every(i=>Math.hypot(line[i].x-x,line[i].z-z)>.03))
  }
  assert.notEqual(seen[0],seen[1]);assert.deepEqual(seen[0].at(-1).toArray(),seen[1].at(-1).toArray())
})

// Eagle's body is left out: it hangs over a metre up, and the white bag lies under it.
test('no two things stand in each other',()=>{
  const ends=o=>o.from?[o.from,o.to]:[[o.x,o.z],[o.x,o.z]],mix=([a,b],k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
  for(const t of [DOOR,time(111,6,0),time(111,15,20),time(111,30,0)]){
    world.time(t);const all=m.solids().filter(o=>PARTS.includes(o.part)||o.part==='lander'&&!o.from&&o.r<1.3||o.part==='left')
    all.forEach((a,i)=>all.slice(i+1).forEach(b=>{
      if(a.part===b.part||a.r<0||b.r<0)return
      let least=Infinity;for(let j=0;j<=12;j++)for(let k=0;k<=12;k++)least=Math.min(least,far(mix(ends(a),j/12),mix(ends(b),k/12)))
      assert.ok(least>a.r+b.r,`${a.part} and ${b.part} at ${print(t)}: ${ends(a)[0].map(v=>v.toFixed(2))}`)
    }))
  }
})
test('no invented stone lies where something or somebody stood',()=>{
  const clear=world.parts.flatMap(p=>(p.clear??[]).map(c=>({...c,part:p.name})))
  for(const name of [...PARTS,'company'])assert.ok(clear.some(c=>c.part===name),name)
  for(const c of clear)for(const s of world.stones.within(c.x,c.z,()=>c.r+1))
    if(!s.id.startsWith('photographed'))assert.ok(Math.hypot(s.x-c.x,s.z-c.z)>=c.r+s.d/2,`${s.id} at the place of ${c.part}`)
  for(let u=-2.3;u<=2.3;u+=.1){const [[x,,z]]=[m.door.outside].map(d=>[d[0]*u+d[12],0,d[2]*u+d[14]]);assert.ok(world.stones.within(x,z,()=>.2).every(s=>s.id.startsWith('photographed')||Math.hypot(s.x-x,s.z-z)>s.d/2),'in the frame')}
})
test('nobody of the crew stands in a thing, and no print lies in one',()=>{
  for(const [name,stops] of Object.entries({armstrong,aldrin}))for(const s of stops)if(!s.off){
    world.time(s.t)
    for(const p of PARTS)for(const o of part(p)?.solid??[])if(!o.from)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>o.r,`${name} in ${p} at ${print(s.t)}`)
  }
  const clear=PARTS.flatMap(p=>part(p).clear.map(c=>({...c,part:p}))).filter(c=>c.r>.05),all=footprints([],clear)
  assert.ok(all.length>2500,String(all.length))
  // Under the wings of the seismometer lie five that the photographs show. Four were made before the wings came out. The fifth lies
  // at the corner of the eastern one, and 5947, taken just before, shows the soil there without it.
  const under=[]
  for(const p of all)for(const c of clear)if(p.time<(c.until??Infinity)&&Math.hypot(p.x-c.x,p.z-c.z)<c.r){assert.ok(p.measured&&c.part==='seismometer',`a print in ${c.part} at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);under.push(p)}
  assert.ok(under.length<=5&&under.filter(p=>p.time>=time(111,6,22)).length<=1,under.map(p=>print(p.time)).join())
})
test('everything is there only in its time',()=>{
  const there=(name,t)=>{world.time(t);let o=named(name),seen=true;for(;o;o=o.parent)seen&&=o.visible;return seen}
  for(const [name,from,until] of [['tripod',time(109,58,2),GONE],['seismometer',time(111,0,0),GONE],['reflector',time(111,0,30),GONE],['jettison bag',PLACES.bag.from,GONE],['sampler ring',PLACES.ring.from,GONE],
    ['boom',PLACES.boom.from,GONE],['strip',PLACES.strip.from,GONE],['core tube',PLACES.core.from,PLACES.core.until]]){
    assert.ok(!there(name,from-60),`${name} is there too early`);assert.ok(there(name,from+30),`${name} is missing`)
    if(until!==GONE)assert.ok(!there(name,until+1),`${name} is there too late`)
  }
  // One camera on a stick, four places.
  for(const p of PLACES.camera){world.time((p.from+p.until)/2);const o=named('stereo camera');assert.ok(o.visible&&far([o.position.x,o.position.z],[p.x,p.z])<1e-6,print(p.from))}
  world.time(parse('110:59:00'));assert.ok(!named('stereo camera').visible,'he carried it')
  // The sheet comes down, and the bare staff goes into the soil beside the hole.
  for(const [t,p] of [[time(110,43,0),PLACES.sheet],[time(111,27,0),PLACES.staff]]){world.time(t);const o=named('solar wind sheet');assert.ok(far([o.position.x,o.position.z],[p.x,p.z])<1e-6)}
})
