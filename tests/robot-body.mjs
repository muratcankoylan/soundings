// A visitor made of key presses. The real body.js moves the feet, so whatever
// happens to this visitor can happen to a person.
import {feet,EYE} from './robot-flood.mjs'

export const LIMITS={
  crawl:.30,      // below this share of what the floor allows somebody is snagged
  stand:.25,      // metres in two windows. Less is standing still
  free:.50,       // metres in one second that count as getting away
  jump:.30,       // metres in one step
  jerk:.10,       // metres in one step beyond what the walk explains
  boots:.03,      // metres over or under the ground
  apart:.15,      // metres between the ends of the same minute at three frame rates
  nose:.05,       // metres from the eye. Closer than that the picture cuts a hole
  sight:1.75      // metres ahead in which something has to be seen, if it stops somebody
}
const mouse=.0026 // radians for one pixel, the default of body.js
// A page that stutters. Two pictures can also carry the same time.
const uneven=[1/60,1/60,0,1/30,1/144,1/15,1/60]

// 'rate' is a number of pictures a second. At 45 they come at uneven times.
export function visitor(place,{x,z,yaw=0,pitch=0,rate=60,reduced=false,stick=false}){
  const {T}=place,win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget()
  const pad={connected:true,mapping:'standard',buttons:Array.from({length:12},()=>({pressed:false})),axes:[0,0,0,0]},pads=[pad]
  win.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}})
  win.navigator={getGamepads:()=>pads}
  Object.assign(doc,{defaultView:win,hidden:false,hasFocus:()=>true,pointerLockElement:canvas,exitPointerLock(){}})
  Object.assign(canvas,{ownerDocument:doc,style:{},focus(){},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>false,
    getBoundingClientRect:()=>({left:0,top:0,width:1280,height:800})})
  const camera=place.camera??new T.PerspectiveCamera(60,1.6,.035,105)
  camera.position.set(x,EYE,z)
  camera.rotation.set(pitch,yaw-(place.turn??0),0,'YXZ')
  const body=place.body(T,camera,canvas,{constrain:place.step,reduced,gamepad:stick})
  let dt=1/rate,beat=0
  place.arrive?.(body,{x,z})
  const send=(type,code)=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}))
  let held=[]
  return {body,rate,reduced,stick,pad,
    get held(){return held},get dt(){return dt},
    // Presses what is new and lets go of the rest.
    hold(keys,axes=[0,0]){
      for(const k of held)if(!keys.includes(k))send('keyup',k)
      for(const k of keys)if(!held.includes(k))send('keydown',k)
      held=keys
      pad.axes[0]=axes[0];pad.axes[1]=axes[1]
    },
    // The mouse, in radians to the left and up.
    look(left,up=0){
      if(left||up)doc.dispatchEvent(Object.assign(new Event('mousemove'),{movementX:-left/mouse*(body.camera??camera).zoom,movementY:-up/mouse*(body.camera??camera).zoom}))
    },
    step(){if(rate===45)dt=uneven[beat++%7];body.update(dt);place.after?.(dt)},
    dispose:body.dispose}
}

// How fast each pair of keys really goes, measured on an endless empty floor.
// Nothing about speed is copied, so a change in body.js is followed at once.
export function paces(place){
  const out={},empty=place.empty?.()??{...place,step:()=>{}}
  for(const [name,keys] of Object.entries({walk:[],hurry:['ShiftLeft'],crouch:['KeyC'],inspect:[place.closer??'Space']})){
    const v=visitor(empty,{x:0,z:0})
    v.hold(['KeyW',...keys])
    let from
    for(let i=0;i<360;i++){v.step();if(i===239)from=v.body.pose()}
    const to=v.body.pose()
    out[name]=Math.hypot(to.x-from.x,to.z-from.z)/2
    v.dispose()
  }
  return out
}
// What the keys and the stick ask for, in metres a second along x and z. The
// robot leans a stick all the way or not at all, because its answer is a curve.
export function wish(v,pace){
  const {held,pad:{axes:[ax,az]}}=v,down=k=>held.includes(k)?1:0,{yaw}=v.body.pose()
  const across=down('KeyD')-down('KeyA')+ax,forward=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')-az
  if(!across&&!forward)return [0,0]
  const fast=v.body.inspecting?pace.inspect:down('KeyC')?pace.crouch:down('ShiftLeft')?pace.hurry:pace.walk
  const share=fast/Math.max(1,Math.hypot(across,forward)),c=Math.cos(yaw),s=Math.sin(yaw)
  return [(across*c-forward*s)*share,(-across*s-forward*c)*share]
}

// Stands beside a visitor and says what is wrong. Called after every step.
// 'seen' remembers for a whole run in how many directions one gets away, and
// 'ways' keeps where the first few visitors went, a point for each second.
export function watch(v,place,{flood,pace,things,tell,seen=new Map(),ways}){
  const walk=feet(place),span=place.window??1,top=Math.max(...Object.values(pace))*1.35+.3
  let last=v.body.pose(),second=0,clock=0,asked=0,path=0,n=0,quiet=0,fast=0,flying=0,wrong=0,held=0,why=null,late=null
  let start=last,before=null,cell=''
  const way=ways&&ways.length<36?[[last.x,last.z]]:null
  if(way)ways.push(way)
  const line=new Float64Array(2*Math.ceil(span*150)),state={leaning:0,snagged:0,metres:0,seconds:0,least:9}
  const report=(kind,text,more)=>tell({kind,text,x:last.x,z:last.z,room:place.room(last.x,last.z),second,...more})
  // The same wishes, one after another, on the floor alone: how far does that
  // lead, and how long is the way? It ends where it would lead into an obstacle.
  function glide(p,wishes){
    const inside=place.inside?.()
    let {x,z}=p,along=0
    for(let i=0;i<wishes.length;i+=2){
      const [u,w]=walk.push(x,z,wishes[i],wishes[i+1])
      if(inside?.(u,w))break
      along+=Math.hypot(u-x,w-z);x=u;z=w
    }
    return [along,Math.hypot(x-p.x,z-p.z)]
  }
  function hidden(want){
    const no=walk.refuses(last.x,last.z,...want)
    return !!no&&!things.shown(no.x,no.z,no.dx,no.dz,LIMITS.sight)
  }
  // Eight ways out, one second each, by the real body from a stand.
  function exits(){
    const key=Math.round(last.x*10)+','+Math.round(last.z*10)
    if(!seen.has(key)){
      let free=0
      for(let k=0;k<8;k++){
        let {x,z}=last
        if(place.stride)[x,z]=place.stride(x,z,k*Math.PI/4)
        else if(place.alone)[x,z]=walk.push(x,z,-Math.sin(k*Math.PI/4)*pace.walk,-Math.cos(k*Math.PI/4)*pace.walk)
        else{
          // A scout brings its own head, whatever camera the place lends the walker.
          const probe=visitor({...place,camera:undefined},{x,z,yaw:k*Math.PI/4})
          probe.hold(['KeyW'])
          for(let i=0;i<60;i++)probe.step()
          ;({x,z}=probe.body.pose())
          probe.dispose()
        }
        if(Math.hypot(x-last.x,z-last.z)>=LIMITS.free)free++
      }
      seen.set(key,free)
    }
    return seen.get(key)
  }
  const rest=p=>{clock=asked=path=n=0;late=null;start=p}
  return {state,report,
    get second(){return second},
    // 'want' is what the keys asked for during this step.
    step(want){
      const {dt}=v,p=v.body.pose(),moved=Math.hypot(p.x-last.x,p.z-last.z),should=Math.hypot(want[0],want[1])*dt
      second+=dt
      if(!Number.isFinite(p.x+(p.y??EYE)+p.z+p.yaw)){report('nan','a number of the pose is not a number');return 'end'}
      last=p
      state.metres+=moved;state.seconds+=dt
      if(way&&second>=way.length)way.push([p.x,p.z])
      // Being thrown is reported once, when it begins.
      flying-=dt
      const jump=moved>LIMITS.jump||moved>Math.max(should,quiet*dt)+LIMITS.jerk
      fast=moved>top*dt?fast+dt:0
      if(jump||fast>.2){
        if(flying<0)report('thrown',jump?`moved ${moved.toFixed(2)} m in one step of ${(dt*1000).toFixed(0)} ms, the keys asked for ${should.toFixed(3)} m`:
          `goes on at ${(moved/dt).toFixed(1)} m/s, and nobody can walk faster than ${pace.hurry.toFixed(2)} m/s`,{worst:moved/(dt||1)})
        flying=2
      }
      if(dt)quiet=moved/dt
      // Whoever flies over something is allowed to be there.
      const square=Math.round(p.x*4)+','+Math.round(p.z*4)
      if(square!==cell&&!place.busy?.()){
        cell=square
        const c=flood?.near(p.x,p.z)
        if(c)c.trod=(c.trod??0)+1
        else if(flood&&!flood.known(p.x,p.z)&&flood.covers(p.x,p.z)&&!place.niche?.(p.x,p.z))report('through','stands where the flood never got to')
      }
      // What follows from being thrown is not a fault of its own.
      why=flying>0?null:place.boots?.(p)??null
      wrong=why?wrong+dt:0
      if(wrong>.2){wrong=-3;report(...why)}
      if(place.busy?.()||!want[0]&&!want[1]){rest(p);before=null;held=0;return}
      line[n*2]=want[0]*dt;line[n*2+1]=want[1]*dt
      n=Math.min(n+1,line.length/2-1);clock+=dt;asked+=should;path+=moved
      if(clock>=span*.75)late??={path,asked}
      if(clock<span)return
      let slow=null
      if(path<LIMITS.crawl*asked){
        // Held up, although the floor lets the same wishes through, and would also
        // let one go on from here. Whoever has got going again by now was only led
        // round something.
        const back=place.keep?.(),[floor]=glide(start,line.subarray(0,n*2)),[,on]=glide(p,Array.from({length:20},(q,i)=>want[i&1]*.05))
        back?.()
        if(Math.min(floor/asked,on*2/Math.hypot(...want))>.35&&path<LIMITS.crawl*floor
          &&(path-late.path)*asked<LIMITS.crawl*1.5*floor*(asked-late.asked))slow=floor
      }
      // On the Moon it takes some seconds to slide round a pole that one has met
      // head-on. That is weight, and only what lasts longer is a snag.
      held=slow===null?0:held+1
      if(held>=(place.patience??1)){
        state.snagged++
        report('snagged',`crawls at ${(path/clock).toFixed(2)} m/s where the floor alone allows ${(slow/clock).toFixed(2)} m/s`,{speed:path/clock,allowed:slow/clock})
      }
      const both=before&&before.path+path
      if(before&&asked>LIMITS.stand*2&&both<LIMITS.stand*2&&Math.hypot(p.x-before.p.x,p.z-before.p.z)<LIMITS.stand){
        state.leaning++
        const back=place.keep?.(),free=exits(),blind=free&&things&&hidden(want)
        back?.()
        if(!free)report('trapped','8 of 8 bearings blocked')
        else if(blind)report('stuck',`cannot go on, and nothing is to be seen within ${LIMITS.sight} m ahead. ${free} of 8 bearings are free`)
        before=null
      }else before={p:start,path}
      rest(p)
    }}
}

// Plays a list of inputs and watches every step. A part is {n,keys,axes,left,up}:
// so many steps with these keys down, while the mouse moves by so much in each.
// One with a 'clock' first turns the mission clock.
// Whatever goes wrong gets the inputs of its last ten seconds as a replay.
export function play(v,place,parts,{pace,tell,...eyes}){
  const tape=[]
  const w=watch(v,place,{...eyes,pace,tell:fault=>{
    let first=tape.length,steps=0
    while(first>0&&steps<10*v.rate)steps+=tape[--first].n
    tell({...fault,tape:{rate:v.rate,reduced:v.reduced,stick:v.stick,...tape[first]?.at,parts:tape.slice(first).map(({at,...p})=>({...p}))}})
  }})
  for(const {n,keys=[],axes=[0,0],left=0,up=0,clock} of parts){
    const {x,z,yaw,pitch}=v.body.pose(),mark={at:{x,z,yaw,pitch,clock:place.clock},n:0,keys,axes,left,up,clock}
    tape.push(mark)
    if(clock!==undefined)place.time(clock)
    v.hold(keys,axes)
    for(let i=0;i<n;i++){
      mark.n++
      v.look(left,up)
      try{v.step()}catch(error){w.report('exception',String(error.stack??error).split('\n').slice(0,3).join(' | '));return w}
      if(place.home?.()||w.step(wish(v,pace))==='end')return w
    }
  }
  return w
}
