// Tranquility Base, put together from the real modules without a graphics card.
// The doorway, the gait, the relief, the stones and every part are the ones that
// a visitor meets. Only the renderer is a stand-in that draws nothing.
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Worker as Thread} from 'node:worker_threads'
import {browser,museum} from './robot-museum.mjs'
import {EYE} from './robot-flood.mjs'
import {LIMITS,paces} from './robot-body.mjs'

function silent(T){
  const o={coordinateSystem:T.WebGLCoordinateSystem,capabilities:{isWebGL2:true,maxTextureSize:8192,maxTextures:16,maxSamples:4,getMaxAnisotropy:()=>8},
    extensions:{has:()=>true,get:()=>({})},info:{render:{},memory:{},programs:[]},shadowMap:{},properties:{get:()=>({})},autoClear:true,
    getContext:()=>new Proxy({},{get:()=>()=>0}),getPixelRatio:()=>1,getClearAlpha:()=>1,getScissorTest:()=>false,compileAsync:async()=>{},readRenderTargetPixelsAsync:async()=>{},
    getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,getClearColor:c=>c,getViewport:v=>v,getScissor:v=>v,
    getDrawingBufferSize:v=>v.set(1280,720),getSize:v=>v.set(1280,720),domElement:{clientWidth:1280,clientHeight:720,focus(){}}}
  return new Proxy(o,{get:(o,k)=>k in o?o[k]:k==='then'?undefined:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
}
// In a browser a worker makes the ground, and the page goes on meanwhile. Here a
// thread of Node plays that part, with the museum's own worker.js in it.
function Hand(url){
  const thread=new Thread(new URL('data:text/javascript,'+encodeURIComponent(`import {parentPort} from 'node:worker_threads'
globalThis.onmessage=null
globalThis.postMessage=(data,list)=>parentPort.postMessage(data,list)
await import(${JSON.stringify(String(url))})
parentPort.on('message',data=>globalThis.onmessage({data}))`)))
  const hand={postMessage:data=>thread.postMessage(data),terminate:()=>void thread.terminate()}
  thread.on('message',data=>hand.onmessage({data})).on('error',error=>hand.onerror(error))
  return hand
}
// While the lander has no list of its own, this short one stands in for it. The
// four pads are 0.94 m wide and stand 4.25 m from the middle, on the headings of
// the landed Eagle. The struts come down to them, and the descent stage hangs
// 1.2 m over the soil, too low to walk under. (NASA, LM Handbook LMA790-3-LM.)
const standins=[255.4,345.4,75.4,165.4].flatMap(deg=>{
  const x=Math.sin(deg*Math.PI/180),z=-Math.cos(deg*Math.PI/180)
  return [{x:x*4.25,z:z*4.25,r:.47,top:.25},{from:[x*4.1,z*4.1],to:[x*3,z*3],r:.1}]
}).concat({x:0,z:0,r:2.1})

// The installed Moon when the site has one, otherwise the one in walk/, or the
// one in another copy of that folder.
// 'link' is what the address of the museum has brought along: see walk/outside.js.
// A test may put anything else of the museum in there as well.
export async function moon(site='_site',{issue=()=>{},walk='',link={}}={}){
  const built=!walk&&existsSync(resolve(site,'museum','moon','index.js')),home=built?resolve(site,'museum'):walk?resolve(walk):fileURLToPath(new URL('../walk',import.meta.url))
  const from=file=>import(pathToFileURL(resolve(home,file)))
  browser()
  globalThis.window??=globalThis
  globalThis.requestAnimationFrame??=run=>setImmediate(run)
  if(!Object.getOwnPropertyDescriptor(globalThis,'localStorage')?.value)Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{getItem:()=>null,setItem(){},removeItem(){}}})
  const vendor=resolve(site,'vendor','three.module.js'),T=existsSync(vendor)?await import(pathToFileURL(vendor)):await import('three')
  const [{openMoon},{createGait},{apply,invert},{body},{parts},{hours},{LIFTOFF},{GIRTH},{sums}]=await Promise.all(['moon/index.js','moon/gait.js','moon/gate.js','body.js','moon/parts.js','moon/hours.js','moon/frame.js','moon/solid.js','moon-sums.js'].map(from))
  // A part that is finished but not on the list yet is walked round as well.
  const early=[]
  for(const file of readdirSync(resolve(home,'moon'))){
    const name=file.slice(0,-3)
    if(!file.endsWith('.js')||parts.some(([n])=>n===name)||!/export (?:async )?function create\(/.test(readFileSync(resolve(home,'moon',file),'utf8')))continue
    try{parts.push([name,(await from('moon/'+file)).create]);early.push(name)}catch(error){issue(`${file} does not load: ${error.message}`)}
  }
  const camera=new T.PerspectiveCamera(60,1.6,.035,105),scene=new T.Scene(),wall=new T.Group()
  const print=new T.Mesh(new T.PlaneGeometry(4.69,4.904),new T.MeshBasicMaterial())
  wall.add(print);scene.add(wall)
  let feet=null,calm=9,lively=false,hour=0
  // What walk.js hands over. Whatever is asked for beyond that gets an answer
  // that does no harm.
  const kit={T,renderer:silent(T),camera,scene,quality:'low',device:{},issue,wings:{show(){}},room:{objects:{portrait:{mesh:print,withdraw(){}}}},
    picture:{target:null,info:{},lean:false,render(){},prime:async()=>{}},
    walker:{cross:way=>feet.cross(way),pose:()=>feet.pose(),assist:intent=>feet.assist(intent),setEnabled:on=>feet.setEnabled(on),get inspecting(){return feet.inspecting}},
    running:()=>true,inside:()=>true,calm:()=>true,allowed:()=>true,plain:()=>false,reduced:()=>feet?.pose().reduced??false,sound:()=>null,storage:null,guest:'',landed:'',card:'',
    el:id=>document.getElementById(id),title:id=>({label:id}),photo:async()=>new T.Texture(),flat:null,tape:()=>({}),read:async()=>new ArrayBuffer(0),out(){},back(){},opening(){},record(){},...link}
  const nothing=new Proxy(()=>nothing,{get:(o,k)=>k==='then'?undefined:k===Symbol.toPrimitive?()=>0:nothing})
  globalThis.Worker=Hand
  kit.site??=sums();kit.hurry??=()=>true
  const outside=await openMoon(new Proxy(kit,{get:(o,k)=>k in o||typeof k==='symbol'?o[k]:nothing}))
  delete globalThis.Worker
  const {world,gait,door}=outside,height=world.ground.height,s=gait.state
  // Nine tenths of the robot's time would go into asking about obstacles that are
  // far away. So the real rule says once, for a net of points fifteen centimetres
  // apart, where one can stand. An obstacle within reach of a step covers one of the
  // points within half a metre. With all of them free, a step ends where it wants to.
  const rule=world.block,nets=new Map(),spare=.53
  world.block=Object.assign((x,z,last)=>lively||Math.abs(x-last[0])+Math.abs(z-last[1])>.1||!clear(last[0],last[1])?rule(x,z,last):[x,z],{depth:rule.depth})
  function clear(x,z){
    const net=nets.get(world.clock)??nets.set(world.clock,{stand:new Map(),clear:new Map()}).get(world.clock)
    const i=Math.round(x/.3),j=Math.round(z/.3),k=i*1e5+j
    let all=net.clear.get(k)
    if(all===undefined){
      all=true
      for(let a=2*i-4;a<=2*i+4&&all;a++)for(let b=2*j-4;b<=2*j+4&&all;b++){
        const u=a*.15,v=b*.15,q=a*1e5+b
        if(Math.hypot(u-i*.3,v-j*.3)>spare)continue
        if(!net.stand.has(q)){const [m,n]=rule(u,v,[u,v,height(u,v)]);net.stand.set(q,m===u&&n===v)}
        all=net.stand.get(q)
      }
      net.clear.set(k,all)
    }
    return all
  }
  if(!world.part('lander')?.solid?.length)world.parts.push({name:'stand-ins',solid:standins})
  const beyond=apply(door.outside,[6,0,1]),[px,,pz]=apply(invert(door.local),[0,0,0]),[sx,,sz]=apply(door.outside,[0,0,-1.2]),local=invert(door.outside)
  // On level ground without a stone, to measure how fast the keys go.
  const empty=()=>({T,body,window:2,patience:2,step(){},room:()=>'open ground',arrive(body,{x,z}){
    body.cross({camera:new T.PerspectiveCamera(),ground:createGait({height:()=>0}),x,y:0,z})
  }})
  const pace=paces({empty,closer:'KeyF'})
  const list=key=>world.parts.flatMap(p=>(p[key]??[]).map(o=>({...o,part:p.name}))),solids=()=>list('solid')
  const where=o=>[o.x??(o.from[0]+o.to[0])/2,o.z??(o.from[1]+o.to[1])/2]
  // How far boots at (x,z) are from an obstacle. Less than nothing is inside.
  const gap=(o,x,z)=>{
    const a=o.from??[o.x,o.z],b=o.to??a,ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz,k=l?Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/l)):0
    return Math.hypot(x-a[0]-ux*k,z-a[1]-uz*k)-o.r-GIRTH
  }
  const spots=()=>list('spots').filter(o=>Number.isFinite(o.x+o.z)&&world.clock>=(o.from??0)&&world.clock<(o.until??Infinity))
  // The mission clock brings things and takes them away. Whoever stays past the
  // last of the hours also sees the ground without the upper half of the lander.
  const now=world.clock,clocks=[...hours.map(h=>h.t),LIFTOFF+60],goals=[],ever=new Map(),same=o=>[o.part,...where(o),o.r].join()
  for(const t of clocks){world.time(t);for(const o of solids())ever.set(same(o),o);goals.push(...[...solids(),...spots()].map(o=>[...where(o),o.r??0]))}
  world.time(hour=now)
  // The flood covers the ground round the lander, and a lane to whatever stands
  // or can be looked at farther out at any hour, with room to walk round it.
  const far=9,lanes=[...new Map(goals.filter(o=>Math.hypot(o[0],o[1])+o[2]+2.6>far&&Math.hypot(o[0],o[1])<60).map(o=>[o.map(v=>v.toFixed(1)).join(),o])).values()]
  const within=(x,z)=>x*x+z*z<far*far||lanes.some(([u,v,r])=>{
    if(Math.hypot(x-u,z-v)<r+2.6)return true
    const k=Math.max(0,Math.min(1,(x*u+z*v)/(u*u+v*v)))
    return Math.hypot(x-u*k,z-v*k)<1
  })
  const groups=[world.standing,world.moving,world.bare]
  // From outside the frame of the way back is there to be seen.
  for(const g of groups)g.traverse(o=>{if(o.name==='The way back')o.visible=true})
  return {name:'moon',T,body,camera,renderer:kit.renderer,outside,world,gait,door,pace,built,early,solids,where,empty,far,turn:door.yaw,window:2,patience:2,apart:.3,most:pace.hurry/120,alone:true,closer:'KeyF',leaps:true,
    print:[px,pz],entrances:[[sx,sz]],level:height,within,room:()=>'Tranquility Base',
    // Thin rods that mark where a camera stood. Nothing on the Moon, and nobody
    // is held up by them.
    signs:/^Pins where a camera stood/,cut:/^The way back/,
    parts:world.parts.map(p=>p.name),spots,clocks,time:t=>world.time(hour=t),get clock(){return world.clock},
    targets:()=>solids().map(o=>{const [x,z]=where(o);return {x,z}}),
    scene:{updateMatrixWorld(force){for(const g of groups)g.updateMatrixWorld(force)},traverseVisible(run){for(const g of groups)g.traverseVisible(run)}},
    rings:()=>world.ground.craters.filter(c=>c.d>2.5&&Math.hypot(c.x,c.z)<60).map(c=>({x:c.x,z:c.z,r:c.d/2})),
    names:()=>[{name:'Eagle',x:0,z:.3},{name:'the way back',x:sx-2.2,z:sz+.6}],
    lines:[{from:apply(door.outside,[-2.35,0,.04]).filter((v,i)=>i!==1),to:apply(door.outside,[2.35,0,.04]).filter((v,i)=>i!==1),r:.03}],
    // One small move of the real gait from a stand, in a single tick, so that
    // whatever stops the boots stops the flood too.
    step(next,last){
      const dx=next.x-last.x,dz=next.z-last.z
      if(!(Math.hypot(dx,dz)>1e-12))return
      gait.place(last.x,last.z,{vx:dx*121,vz:dz*121})
      gait.update(1/121,{yaw:Math.atan2(-dx,-dz),across:0,forward:1,hurry:true})
      next.x=s.x;next.z=s.z
    },
    // Where the real gait gets to from a stand, in a second and a half. With a leap
    // first it takes four.
    stride(x,z,yaw,leap=false){
      gait.place(x,z)
      for(let i=0;i<(leap?240:90);i++)gait.update(1/60,{yaw,across:0,forward:1,jump:leap&&i<40})
      return [s.x,s.z]
    },
    gap,
    // Is somebody at (x,z) inside an obstacle, by more than a hair?
    inside(){const list=solids();return (x,z)=>list.some(o=>gap(o,x,z)<-.015)},
    // Whoever has leapt onto something low is allowed to be there. So is whoever walks
    // where something stands at another hour, like the bag beside Eagle's belly.
    niche(x,z){
      const list=solids(),here=new Set(list.map(same))
      return list.some(o=>o.top!==undefined&&gap(o,x,z)<0)||[...ever].some(([k,o])=>!here.has(k)&&gap(o,x,z)<0)
    },
    // There is one gait. Whoever asks it a question puts the visitor back.
    keep(){const {x,y,z,vx,vz}=s;return ()=>gait.place(x,z,{y,vx,vz})},
    // Whose feet are they? The doorway carries this body from side to side.
    wear(body){feet=body},
    // Out through the photograph like everybody else, and then set down at (x,z).
    arrive(body,{x,z}){
      if(outside.active)outside.home()
      feet=body;calm=9
      camera.position.set(px,EYE,pz-.01)
      outside.step(0)
      // Round the frame, not through it, or they would be back at once.
      for(const [u,v] of [[beyond[0],beyond[2]],[x,z]]){gait.place(u,v);outside.step(0)}
      outside.eye.position.set(x,s.y+s.eye,z)
      // Whoever steps out finds the hour that they left. The robot has its own.
      if(world.clock!==hour)world.time(hour)
    },
    after(dt){outside.step(dt);if(lively)outside.live(dt);calm=s.leap?0:calm+dt},
    set lively(on){lively=on},
    busy:()=>calm<.7,
    home:()=>!outside.active,
    boots(p){
      const under=height(s.x,s.z),off=s.y-under,eye=p.y-s.y
      // Boots that stay on the ground follow it with a delay of 0.05 s. At a run
      // up the steepest slope that makes 6 cm, and nobody sees it.
      if(off<-LIMITS.boots*2.4)return ['sunk',`boots ${(-off*100).toFixed(0)} cm under the ground${s.air?' in flight':''}`]
      if(off>LIMITS.boots*2.4&&!s.air)return ['floating',`boots ${(off*100).toFixed(0)} cm over the ground without a jump`]
      return eye>.9&&eye<1.75?null:['eye',`the eye is ${eye.toFixed(2)} m above the boots`]
    },
    // The way back is a hole in a frame, although a mesh is drawn there.
    doorway(x,y,z){const p=apply(local,[x,y,z]);return Math.abs(p[2])<.35&&Math.abs(p[0])<2.36}
  }
}

// Somebody follows a walk that came as a link, to its end: see walk/moon/stops.js. On foot
// they go from sign to sign, and round whatever stands in the way. Otherwise they press the
// one key whenever the screen has something for it. Resolves to what they met.
export async function follow(place,v,{feet=true,patience=300}={}){
  const {outside,world,gap,lines}=place,{scenes,gait:{state:s}}=outside,met=[],now=()=>scenes.snapshot(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const text=id=>{const o=document.getElementById(id);return o.hidden?'':o.textContent},button=()=>document.getElementById('stop-on').lastElementChild.textContent
  let seconds=0,walked=0,keys=0,side=0,way=0
  place.lively=true
  async function beat(){const {x,z}=s;v.step();seconds+=v.dt;walked+=Math.min(.5,Math.hypot(s.x-x,s.z-z));await new Promise(setImmediate)}
  async function wait(most,done){for(let t=0;t<most&&!done();t+=v.dt)await beat()}
  async function press(){++keys;v.hold(['KeyE']);await beat();v.hold([]);await wait(.3,()=>false)}
  // Straight on, or the first bearing beside it that is free for two metres. Whoever has
  // begun to go round something stays on that side.
  function course([x,z]){
    const aim=Math.atan2(s.x-x,s.z-z),far=Math.min(2,Math.hypot(s.x-x,s.z-z)-.3)
    const free=yaw=>{
      for(let d=.2,u=s.x,w=s.z;d<=far;d+=.2){
        const a=u-Math.sin(yaw)*.2,b=w-Math.cos(yaw)*.2,[p,q]=world.block(a,b,[u,w,s.y])
        if(Math.hypot(p-a,q-b)>.02||lines.some(o=>gap(o,a,b)<.1))return false
        u=a;w=b
      }
      return true
    }
    if(free(aim)){side=0;return aim}
    for(let a=.2;a<3;a+=.2)for(const k of side?[side]:[1,-1])if(free(aim+a*k)){side=k;return aim+a*k}
    side=0;return aim
  }
  for(;;){
    const from=seconds,start=walked,before=keys,{n}=now().stops
    for(let i=0;now().stops.shown!=='here';i++){
      const {at,phase}=now().stops
      if(phase==='off'||!outside.active)throw Error(`Place ${n}: the walk is lost`)
      if(seconds-from>patience)throw Error(`Place ${n} is not reached. ${feet?'On foot':'With the key'} they are at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, and it is at ${at.map(v=>v.toFixed(1))}`)
      if(feet&&phase==='way'){if(i%4===0)way=course(at);v.look(wrap(way-v.body.pose().yaw));v.hold(['KeyW','ShiftLeft'])}
      else if(!feet&&now().stops.key){await press();continue}
      await beat()
    }
    v.hold([]);const {at:[x,z]}=now().stops,{t}=outside.tour.places[now().stops.n-1]
    met.push({n:now().stops.n,count:text('stop-count'),title:text('stop-title'),words:text('stop-words'),by:text('stop-by'),seconds:seconds-from,walked:walked-start,keys:keys-before,off:Math.hypot(s.x-x,s.z-z),yaw:v.body.pose().yaw})
    // The clock goes to the second that was meant, and whoever has read goes on.
    await wait(6,()=>now().goal===null);const here=met.at(-1);here.late=now().clock-t
    for(let i=0;now().stops.phase==='here'&&now().stops.n===here.n;i++){
      if(i>9)throw Error(`Place ${n}: the key does not go on. It says ${now().prompt||button()}`)
      await wait(1.2,()=>false);if(now().stops.key){here.on=button()}else (here.also??=[]).push(now().prompt)
      await press()
    }
    if(now().stops.phase==='off')return {met,seconds,walked,end:[text('chapter'),text('line')]}
  }
}

// The museum with the Moon behind its photograph, wired up as walk.js does it.
// The rooms keep their own floor, and the photograph has its say before them.
export async function both(site='_site',options){
  const [beyond,inner]=await Promise.all([moon(site,options),museum(site)]),{outside,camera,door,print}=beyond,rule=inner.step
  return {...inner,name:'both',beyond,outside,camera,door,print,body:beyond.body,alone:true,empty:()=>({...inner,body:beyond.body,step(){}}),
    step(next,last){if(!outside.constrain(next,last))rule(next,last)},
    // The hole that opens in the wall behind the photograph. A flood that began
    // with the photograph closed does not know it.
    niche:(x,z)=>outside.open>0&&Math.abs(x-print[0])<2&&z<-5.6&&z>print[1]-.06,
    // Everybody starts with the photograph closed.
    arrive(body,{x,z}){
      if(outside.active)outside.home()
      camera.position.set(0,EYE,3.6)
      for(let i=0;i<40&&outside.open>0;i++)outside.step(.1)
      camera.position.set(x,EYE,z)
      beyond.wear(body)
    },
    after:beyond.after,
    home:()=>outside.active}
}
