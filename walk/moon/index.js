// Tranquility Base for a visitor of the museum. It is made while they walk
// about. Then the photograph opens, they step through it, and they come back.
import {createOutside} from './world.js'
import {createGait,EYE} from './gait.js'
import {setDown} from './solid.js'
import {doorway,opening,apply,invert} from './gate.js'
import {createPane,grown} from './pane.js'
import {createDust} from './carpet.js'
import {packTrail,unpackTrail,kinds} from './prints.js'
import {pieces,collect} from './make.js'
import {createScenes} from './scenes.js'
import {createBroadcast} from './broadcast.js'
import {createFilm} from './film.js'
import {portrait,azimuth,hung} from './poses.js'
import {clamp,smooth,MUSEUM,GONE} from './frame.js'

// The print in the museum's metres. Its kerb stops the eye at STOP, and only the
// middle of the opening lets a visitor through.
const PRINT={x:4.38,y:2.858,z:-6.36,width:4.69,height:4.904},STOP=-5.715,HALF=1.95
// Somebody stands in the opening. The way into The Descent lies as deep, further to the left.
const within=(x,z,spare=.004)=>z<STOP-spare&&Math.abs(x-PRINT.x)<=HALF+.001
// The museum's own camera waits at the kerb while its visitor is outside.
const PARK=-5.70
const STORE='soundings.prints'
// Where a visitor stands who has come down in Eagle and climbs out of it: in front
// of the ladder, a little to the north, with the sunlit side and the way home in view.
const ASHORE=[-12.5,-4.5]
// The shutter is closed while something is fetched. A line may hang, and nobody is kept in
// the dark for longer than this, in milliseconds. What arrives later is there next time.
const PATIENCE=8000
// Whoever steps out for the first time sees an empty plain: that is what the photograph shows
// without the man in it. Eagle stands five metres to the right, out of sight. Once they stand
// still, their head turns past the Sun to her: this fast, in radians in a second, and up to
// this height above level. Whoever lets go in the doorway itself goes on for ONWARD metres,
// or the way home would stand in front of her.
const SLOW=.25,RISE=.17,ONWARD=1.7
const soon=(work,limit=PATIENCE)=>new Promise((done,fail)=>{const late=setTimeout(()=>fail(Error('Not in time')),limit);work.then(done,fail).finally(()=>clearTimeout(late))})

// Some of the great names are also on small chips: in thin laptops, or a part of the processor.
const small=/\b(?:mx ?\d{3}|gt ?\d{3,4}|9[1-4]0mx?|[78][1-4]0m|nvs|quadro k\d{3,4}m?)\b|arc\(tm\) (?:graphics|1[34]0[tv])|vega \d+ graphics/i
export function choose({card='',drawn=false,coarse=false,memory=8}={}){
  if(coarse||memory<=4||drawn)return 'low'
  return !small.test(card)&&/nvidia|geforce|radeon (?:rx|pro)|apple m\d|\barc\b/i.test(card)?'high':'medium'
}
// The Moon is built in some hundred small steps, with a picture of the room after each, so that nobody who
// looks round feels it. For somebody who waits, those pictures were most of the wait. Then several steps share
// one: they go on for as long as the last picture took, so that half of the time goes into the Moon. 'hurry' is
// asked at every step, because the button may be pressed half way.
const shown=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve)))
export function breath({hurry=()=>false,now=()=>performance.now(),frame=shown}={}){
  let since=now(),took=0
  return async()=>{
    const at=now()
    if(hurry()&&at-since<Math.min(250,Math.max(8,took)))return
    await frame()
    since=now();took=since-at
  }
}
// The workers have done the sums: see moon-sums.js. What none of them has made is made here.
async function made({list=[],left=[undefined]}={},next){
  for(const group of left)for(const piece of pieces(group)){list.push(piece);await next()}
  return collect(list)
}
const mark=name=>performance.mark('moon/'+name)

export async function openMoon(kit){
  const {T,renderer,picture,camera,scene,walker,wings,room,record,issue}=kit
  // Without a canvas for real light the rooms are drawn as they always were (develop.js). Out here everything would be black.
  if(!['EXT_color_buffer_float','EXT_color_buffer_half_float'].some(name=>renderer.extensions.has(name)))throw Error('This graphics card cannot keep the light of the Moon.')
  const next=breath({hurry:kit.hurry})
  const quality=kit.quality??choose(kit.device)
  const site=await made(await kit.site,next)
  const world=await createOutside({T,renderer,shared:picture.target,site,quality,next,reduced:kit.reduced,issue})
  mark('built')
  await next()

  const [px,,pz]=portrait.position,sheet={width:PRINT.width,height:PRINT.height,y:PRINT.y}
  const stand={x:px,y:world.ground.height(px,pz),z:pz,yaw:-azimuth(portrait)*Math.PI/180}
  const door=doorway({room:{x:PRINT.x,z:PRINT.z,yaw:0},sheet,photo:{...portrait,...hung(portrait,PRINT.width)},moon:stand})
  const inward=invert(door.outside),near=(x,z)=>apply(inward,[x,stand.y,z])
  const way=opening(),print=room.objects.portrait
  const pane=createPane({T,renderer,print:print.mesh,sheet,door,matter:world.matter,parent:world.bare,finished:picture.finished})
  const trail=createDust({T,parent:scene})
  const broadcast=createBroadcast({T,renderer,world,sheet,over:print.mesh,reduced:kit.reduced,film:()=>createFilm({T,renderer,quality:quality==='low'?'low':'high'}),
    keeps:quality!=='low',address:location.host+location.pathname.replace(/\/$/,'')})
  // eye is outside, lens is what it would see without the doorway's own
  // mathematics, and glance looks back into the museum.
  const eye=new T.PerspectiveCamera(60,1,.06,9000),lens=new T.PerspectiveCamera(60,1,.06,9000),glance=new T.PerspectiveCamera()
  eye.layers.enable(MUSEUM)
  const out={world:new Float64Array(16),projection:new Float64Array(16)},scale=new T.Vector3(),size=new T.Vector2()
  let ride=null,seat=null,boarding=null
  let active=false,blend=0,warm=1,since=9,saved=0,steps=0,came=0,trips=0,pressed=false,scenes=null,waiting=false,aired=false
  const here={},beside=[0,0,0]

  // What this window has read or written last. Somebody may walk in another one as well.
  let known=''
  try{world.prints.load(known=window.localStorage.getItem(STORE)??'')}catch{}
  if(kit.guest)world.prints.guest(unpackTrail(kit.guest))
  function keep(){
    saved=steps
    try{
      const there=window.localStorage.getItem(STORE)??'';if(there!==known)world.prints.join(there)
      window.localStorage.setItem(STORE,known=world.prints.save())
    }catch{}
  }

  // The posts of the frame stand in the way like everything else. From behind,
  // the whole of it is a board.
  world.parts.push({name:'way back',solid:[-1,1].map(s=>{
    const [x,,z]=apply(door.outside,[s*(PRINT.width/2+.045),0,.01])
    return {x,z,r:.07}
  })})
  function block(x,z,last){
    const free=world.block(x,z,last),a=near(last[0],last[1])
    if(a[2]<=0)return free
    const b=near(...free),keep=Math.min(a[2],.32)
    if(b[2]>=keep||Math.abs(b[0])>PRINT.width/2)return free
    b[2]=keep
    const [wx,,wz]=apply(door.outside,b)
    return [wx,wz]
  }
  const gait=createGait({height:world.ground.height,block,
    step(e){
      ++steps
      world.prints.add({x:e.x,z:e.z,yaw:e.yaw,side:e.side,deep:clamp(.34+e.impact*.42,0,1),kind:kinds[e.kind]??0})
      const boot={...e,y:world.ground.height(e.x,e.z),leap:e.kind==='leap'}
      if(world.clock<GONE){
        world.part('dust')?.kick?.(boot);broadcast.boot(boot)
        world.part('seismometer')?.feel?.(e.x,e.z,e.impact)
      }
      scenes.step({x:e.x,z:e.z,impact:e.impact,leap:e.kind==='leap'})
    },
    land(e){if(e.leap){record('outside/leap',Math.round(e.seconds*10)/10);scenes.landed(e.seconds)}}
  })
  const ground={
    get keys(){return scenes.keys},get magnify(){return scenes.magnify},get flying(){return !!ride?.on},
    key:code=>scenes.key(code),up:(code,lost)=>scenes.up(code,lost),tap:kind=>scenes.tap(kind),read:(x,y,open)=>scenes.read(x,y,open),
    place:(x,z,o)=>gait.place(x,z,o),
    update(dt,input){
      // In Eagle the hands fly, and the feet stand still.
      if(ride?.on){
        ride.steer(input);pressed=input.jump
        return Object.assign(here,{x:eye.position.x,y:eye.position.y,z:eye.position.z,eye:0,roll:0,vx:0,vz:0,speed:0,air:false,leap:false,yaw:input.yaw,pitch:input.pitch,inspecting:false})
      }
      // With the camera up, the key that jumps releases the shutter.
      if(input.slow){if(input.jump&&!pressed)scenes.shutter();pressed=input.jump;input={...input,jump:false}}else pressed=false
      const on=welcome&&!welcome.turn&&welcome.t<4&&!input.forward&&!input.across&&!input.slow&&near(gait.state.x,gait.state.z)[2]>-ONWARD
      const s=gait.update(dt,on?{...input,yaw:door.yaw,forward:1,hurry:false}:input);Object.assign(here,s,{yaw:input.yaw,pitch:input.pitch,inspecting:input.slow});return s
    }
  }
  // Where the boots of somebody go who is taken to (x,z): beside whatever stands there at
  // this hour, and a step before the way back. That stands where the camera of its own
  // photograph did, and from its opening one step in the wrong direction leads home.
  const wide=PRINT.width/2+.3
  function foothold(x,z,y=world.ground.height(x,z)){
    const [a,,b]=near(x,z)
    if(Math.abs(a)<wide&&b>-.75&&b<.4)[x,,z]=apply(door.outside,[a,0,b<.01?-.75:.4])
    return setDown(world.block,x,z,y)
  }
  // Whether the way back stands between somebody close to it and a place.
  function between(from,to){
    const [a,,b]=near(from.x,from.z),[c,,d]=near(to.x,to.z)
    return b*d<0&&Math.abs(b)<8&&Math.abs(a+(c-a)*b/(b-d))<wide
  }
  // Whether it stands before an eye that looks along 'd', in the size that it has for that eye:
  // see behind().
  function screens(e,d){
    const [a,b,c]=apply(inward,[e.x,e.y,e.z]),[u,v,w]=apply(inward,[d.x,d.y,d.z],0),far=-c/w,size=grown(Math.hypot(Math.max(0,Math.abs(a)-PRINT.width/2),c))
    return far>0&&Math.abs(a+far*u)<wide*size&&b+far*v<(PRINT.y+PRINT.height/2+.3)*size
  }
  scenes=createScenes({T,renderer,world,gait,eye,kit:{...kit,quality,behind:(camera,to)=>behind(camera,near(camera.position.x,camera.position.z),to.width,to.height,to),height:()=>renderer.domElement.clientHeight,board,lead,carry,home:wayHome,foothold,between,screens,ride:()=>ride,gate:apply(door.outside,[0,0,0])}})

  // A key that is let go in another window is never heard here. The arm comes down, and
  // the stone stays in the hand.
  const lower=()=>scenes.up('KeyE',true)
  window.addEventListener?.('blur',lower)
  // Where the visitor is just now, they read it.
  const tell=(title,line)=>{active?scenes.words.say({title,line},3):kit.tell?.(line)}
  // To the left window of Eagle, on the way down. Loaded when somebody asks for it.
  async function board(limit){
    if(ride?.on||!kit.running())return false
    const was=active,turn=scenes.turns
    try{
      const m=await soon(boarding??=import('./ride.js'),limit)
      seat??=m.createSeat({T,renderer,world,camera:eye,quality,reduced:kit.reduced})
      ride??=m.createRide({view:seat,words:scenes.words,names:scenes.names,radio:()=>scenes.radio,ear:()=>scenes.helmet,height:world.ground.height,
        stones:(x,z,r)=>world.stones.within(x,z,r,.5),record,captions:()=>kit.el('notes').checked,coarse:!!kit.device?.coarse,keycap:kit.keycap,landed:r=>scenes.eagle(r),out:ashore})
      // Whoever has turned the clock on in the meantime wants to be there.
      if(ride.on||!kit.running()||active!==was||scenes.turns!==turn)return false
      if(active)walker.cross({camera:eye,ground,x:ASHORE[0],y:world.ground.height(...ASHORE),z:ASHORE[1],turn:m.WEST+.17-walker.pose().yaw,tilt:-.36,still:true})
      else goOut(null,m.WEST+.17)
      scenes.views.shut();ride.begin();return true
    }catch(error){
      boarding=null;ride?.leave();issue('Eagle could not be boarded.');console.warn('Soundings: no ride.',error)
      tell('The last minutes','Eagle’s window could not be opened. Check the connection, and try once more. If that does not help, reload the museum.');return false
    }
  }
  // Out of the hatch, the easy way: the clock goes on to the first hour on the ground.
  function ashore(){
    const [x,z]=ASHORE
    walker.cross({camera:eye,ground,x,y:world.ground.height(x,z),z,turn:Math.atan2(x,z)-walker.pose().yaw,tilt:.02,still:true})
    // The feet are on the ground now, and no longer where Eagle flew.
    Object.assign(here,gait.state)
    // The film of the walk before the flight does not go on after it.
    broadcast.clear();scenes.place.turn('landed');scenes.ashore()
  }

  const tilt=({q})=>Math.asin(clamp(new T.Vector3(0,0,-1).applyQuaternion(q).y,-1,1))
  // The crew took some of their pictures from a foot pad or with an arm against a strut,
  // and a link may name a place inside something that stands there at its hour. The boots
  // are set down beside it. The eye stays with the camera until the picture is drawn aside.
  function down({p:{x,z}}){
    const [a,b]=foothold(x,z,gait.state.y)
    if(a!==x||b!==z)Object.assign(here,gait.place(a,b))
    beside.splice(0,3,...near(a,b))
  }
  // To a place of a walk that somebody laid out, through its picture: see stops.js. One of
  // the crew's is fetched while the visitor still looks about. Any other is made here, and
  // behind the closed shutter nobody sees how. Without it they are taken there all the same.
  async function lead(id){
    const out=active,made=!!scenes.mine(id),shutter=on=>kit.el('shutter').classList.toggle('closed',on),gone=()=>active!==out||!kit.running()
    const dark=()=>{shutter(true);return new Promise(done=>setTimeout(done,120))}
    let there=false
    try{
      if(!out||made)await dark()
      if(gone())return false
      scenes.views.shut()
      const come=await soon(scenes.views.bring(id)).catch(()=>null),place=come??scenes.views.places.find(p=>p.pose.id===id)
      if(out&&!made&&!gone())await dark()
      if(!place||gone())return false
      if(out){
        ride?.leave()
        const {x,z}=place.p;walker.cross({camera:eye,ground,x,y:world.ground.height(x,z),z,turn:place.yaw-walker.pose().yaw,tilt:tilt(place),still:true})
        Object.assign(here,gait.state,{yaw:walker.pose().yaw});broadcast.clear();scenes.enter(place,!come);down(place)
      }else goOut(place,null,!come)
      if(!come)tell('Photograph','The photograph of this place has not arrived. You stand where its camera was.')
      return there=true
    }finally{if(!there)scenes.views.shut();shutter(false)}
  }

  // To a place that no photograph leads to, behind the closed shutter: see missions.js.
  let carried=false
  async function carry(x,z,yaw,up=0){
    if(!active||carried||ride?.on)return false
    const shutter=on=>kit.el('shutter').classList.toggle('closed',on)
    carried=true;shutter(true);await new Promise(done=>setTimeout(done,120))
    try{
      if(!active||!kit.running()||ride?.on)return false
      scenes.views.shut()
      const [a,b]=foothold(x,z),turn=wrap(yaw-walker.pose().yaw)
      walker.cross({camera:eye,ground,x:a,y:world.ground.height(a,b),z:b,turn,tilt:up,still:true})
      Object.assign(here,gait.state,{yaw:walker.pose().yaw});welcome=null;broadcast.clear();beside.splice(0,3,...near(a,b))
      return true
    }finally{carried=false;shutter(false)}
  }

  // Through the photograph on the wall, or straight to the place where another
  // one was taken. The way back is always the same.
  // 'called' is somebody who pressed the button for it, in whichever room. They come out of the
  // middle of the photograph, and look at Eagle at once.
  let through=false
  function goOut(place=null,flown=null,bare=false,called=false){
    through=false
    const {x,y,z}=called?{x:PRINT.x,y:EYE,z:PRINT.z-.05}:camera.position,[mx,my,mz]=flown!==null?[ASHORE[0],world.ground.height(...ASHORE)+EYE,ASHORE[1]]:place?[place.p.x,world.ground.height(place.p.x,place.p.z)+EYE,place.p.z]:apply(door.enter,[x,y,z])
    kit.out()
    broadcast.clear();world.time(scenes.clock)
    since=0;fit()
    const far=place||flown!==null||called
    walker.cross({camera:eye,ground,x:mx,y:my-EYE,z:mz,turn:flown!==null?flown-walker.pose().yaw:place?place.yaw-walker.pose().yaw:called?door.yaw+toEagle(mx,mz,door.yaw)-walker.pose().yaw:door.yaw,tilt:flown!==null?-.36:called?RISE:place&&tilt(place),still:!!far})
    camera.position.set(far?PRINT.x:x,EYE,PARK);camera.rotation.z=0
    if(far)camera.rotation.set(0,0,0)
    active=true;came=steps;welcome=far||trips||kit.reduced()?null:{t:0,rest:0,turn:0,from:walker.pose().yaw,yaw:0,pitch:0}
    beside.splice(0,3,...near(mx,mz))
    Object.assign(here,gait.state,{yaw:walker.pose().yaw})
    print.withdraw(1)
    scenes.enter(place,bare)
    if(place)down(place)
    if(flown===null)record('outside/step',place?.pose.id??portrait.id)
  }
  // Any key, finger or mouse has the head back at once, and whoever looks round by themselves,
  // or walks on, is left alone.
  let welcome=null
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),post=[-1,1].map(s=>apply(door.outside,[s*(PRINT.width/2+.1),0,0])).sort((a,b)=>Math.hypot(a[0],a[2])-Math.hypot(b[0],b[2]))[0]
  // How far the head turns until Eagle is in view, for somebody at (x,z) who looks along 'yaw'.
  // It ends a little before her middle, where the Sun is still in a wide picture, and before
  // the near post of the way home comes into it.
  function toEagle(x,z,yaw){
    const far=wrap(Math.atan2(x,z)-yaw),side=Math.sign(far);if(Math.abs(far)<.5)return 0
    const half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect),[a,,b]=post,reach=side*wrap(Math.atan2(x-a,z-b)-yaw)
    return side*Math.min(Math.abs(far)-.17*clamp(camera.aspect/1.6,0,1),reach>0?Math.max(Math.abs(far)-.6,reach-half-.02):9)
  }
  function greet(dt){
    const {yaw,pitch}=walker.pose(),w=welcome,{x,z,speed}=gait.state
    if(!w.turn){
      const still=speed<.05&&Math.hypot(yaw-w.yaw,pitch-w.pitch)<.002
      w.yaw=yaw;w.pitch=pitch;w.rest=still?w.rest+dt:0
      if((w.t+=dt)>15||kit.reduced()||Math.abs(yaw-w.from)>.3||Math.hypot(x,z)<3.6)return void (welcome=null)
      if(w.t<2.2||w.rest<1.2)return
      if(!(w.turn=toEagle(x,z,yaw)))return void (welcome=null)
      w.from=yaw;w.up=pitch;w.t=0
    }
    const k=smooth(0,Math.max(2,Math.abs(w.turn)/SLOW),w.t+=dt)
    if(k<1)walker.assist?.({yaw:w.from+w.turn*k,pitch:w.up+(RISE-w.up)*k,heading:yaw,pace:0,cancel(){welcome=null}})
    else{welcome=null;walker.assist?.(null)}
  }
  // From anywhere outside straight back to the kerb, facing the room.
  function wayHome(){if(active)comeIn(PRINT.x,STOP+.35,Math.PI-walker.pose().yaw,true)}
  function comeIn(x,z,turn,still=false){
    const s=gait.state
    walker.cross({x,y:still?EYE:s.y+s.eye-stand.y,z,turn,still})
    active=false;welcome=null;since=0;way.value=1;blend=1;++trips
    scenes.leave()
    // Whoever never left Eagle has no dust on their boots.
    if(steps>came)trail.begin()
    keep();waiting=true
    kit.back()
    record('outside/back',portrait.id)
  }
  // The museum's camera, carried through the doorway as far as it stands open.
  function look(){
    lens.fov=camera.fov;lens.aspect=camera.aspect;lens.zoom=camera.zoom;lens.updateProjectionMatrix()
    camera.updateMatrixWorld()
    door.view(camera.matrixWorld.elements,lens.projectionMatrix.elements,way.value,out)
    eye.matrixWorld.fromArray(out.world);eye.matrixWorld.decompose(eye.position,eye.quaternion,scale)
    eye.projectionMatrix.fromArray(out.projection);eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  }
  function fit(){
    if(eye.aspect===camera.aspect&&eye.fov===camera.fov&&eye.near===.06&&since>0)return
    eye.fov=camera.fov;eye.aspect=camera.aspect;eye.updateProjectionMatrix()
  }
  // The room behind the way back, for any camera out there, on the screen or on 'to'.
  // True when some of it can be seen. 'gone' takes the door out of the way, from 0 to 1, for
  // whoever compares a photograph. In a visitor's own picture it does not hide what stood there.
  function behind(from,[wide,,away],w,h,to=null,gone=0){
    let size=grown(Math.hypot(Math.max(0,Math.abs(wide)-PRINT.width/2),away))
    if(to&&scenes.covers(from.position,apply(door.outside,[0,PRINT.y*size,0]),PRINT.width/2*size))gone=1
    size*=1-smooth(0,1,gone);pane.outside(away,Math.max(.02,size))
    if(size<.02){pane.frame.visible=false;return false}
    const box=away<=0&&away>-60?door.box(pane.museum(from,glance,camera).matrixWorld.elements,from.projectionMatrix.elements,w,h,pane.area):null
    if(!box)return false
    wings.show(glance,'Shadow')
    picture.render(scene,glance,{box,still:kit.reduced(),to})
    return true
  }

  look();renderer.getDrawingBufferSize(size);pane.resize(size.x,size.y)
  pane.frame.visible=true
  const compile=o=>picture.prime(o,camera,scene)
  for(const o of [pane.glass,pane.recess,trail.mesh])await compile(o)
  await broadcast.prime(compile)
  await world.prime(eye,pane.target)
  mark('programs')
  // One picture out of sight tells more about this computer than the name of its
  // card does. Where the processor draws, the answer is known.
  if(kit.device?.drawn)kit.heavy?.(99)
  else if(kit.heavy){
    const one=new Uint8Array(4)
    kit.heavy(await quickest(()=>world.render(eye,pane.target),()=>renderer.readRenderTargetPixels(pane.target,0,0,1,1,one),shown))
  }
  pane.frame.visible=false
  // A photograph that came as a link is made here, before anybody goes out.
  await next()
  let letter=null
  const places=new Set(scenes.views.places.map(p=>p.pose.id))
  // For the easel in the museum: see letter.js.
  function develop(){
    try{letter=scenes.develop();scenes.stops?.develop()}catch(error){issue('The photograph from the link could not be made.');console.warn('Soundings: no picture from the link.',error)}
  }
  develop()

  return {
    world,gait,door,eye,scenes,ground,foothold,place:scenes.place,get ride(){return ride},
    story:()=>({trips,prints:world.prints.count,...scenes.story()}),
    get active(){return active},get open(){return way.value},get trips(){return trips},
    // The photograph is showing the visitor's own walk.
    get airing(){return broadcast.playing},
    // After the visitor's own step. Opens and closes the photograph, and
    // carries a visitor who has passed through it to the other side.
    step(dt,real=dt){
      since+=dt
      if(active){
        fit()
        if(ride?.on)return void (welcome=null)
        if(welcome)greet(dt)
        const now=near(gait.state.x,gait.state.z)
        if(beside[2]<=0&&now[2]>0&&Math.abs(now[0])<PRINT.width/2){
          const [x,,z]=apply(door.leave,[gait.state.x,stand.y,gait.state.z])
          comeIn(clamp(x,PRINT.x-HALF,PRINT.x+HALF),Math.max(z,PRINT.z+.001),-door.yaw)
        }else beside.splice(0,3,...now)
        return
      }
      const {x,z}=camera.position,deep=within(x,z)
      const aside=Math.max(0,Math.abs(x-PRINT.x)-1.3)
      // Nobody is shut in the wall: once somebody stands in it, it stays open.
      const was=way.value
      way.update(real,Math.hypot(z-PRINT.z,aside*1.4),deep||kit.allowed(),kit.reduced())
      const goal=smooth(0,.18,way.value)
      blend+=clamp(goal-blend,-real/.3,real/.3)
      if(!was&&way.value){kit.opening();record('outside/open',portrait.id)}
      if(was||way.value)print.withdraw(smooth(0,.25,way.value))
      if(deep&&z<=PRINT.z)goOut()
    },
    // What goes on outside while somebody is there, or looks in. 'real' is how long that somebody
    // waits for the next picture, and 'dt' how far things move until then.
    live(dt,real=dt){
      if(active){const down=!ride?.on;world.update(dt,{camera:eye,here:down?here:null});if(down&&world.clock<GONE)broadcast.note(here,world.clock,dt)}
      else if(way.value>0)world.update(dt,{camera:eye,here:null})
      scenes.update(dt,{here,open:way.value,active,real})
      if(active&&steps>saved+40&&!here.air)keep()
    },
    // True when it has drawn the whole picture.
    draw(dt){
      renderer.getDrawingBufferSize(size)
      if(warm){
        // Once, under a frame of the museum that is about to be drawn over it.
        --warm;look();pane.outside(1);world.render(eye,null,{hole:true,settle:true});pane.inside(0,9)
        renderer.setRenderTarget(null)
      }
      if(active&&ride?.on){
        // In the black nobody sees a picture of the ground, and each would keep it from getting ready.
        if(ride.blank){seat.black();return true}
        seat.hold(eye,walker.pose());eye.updateMatrixWorld()
        world.render(eye,null,{seconds:dt})
        return true
      }
      if(active){
        scenes.hold(eye);eye.updateMatrixWorld()
        const room=behind(eye,beside,size.x,size.y,null,scenes.views.held),picture=scenes.views.behind(renderer,eye,room)
        world.render(eye,null,{seconds:dt,hole:room||picture})
        return true
      }
      const shut=way.value<=0&&blend<=0
      // Home again, with the photograph closed behind them: it shows their walk.
      if(shut&&waiting){waiting=false;develop();if(aired=broadcast.ready())record('outside/broadcast',broadcast.cut.turned?'turned':'as it stood')}
      // The broadcast has its own hour. Who looks out again sees theirs.
      if(!shut&&aired){aired=false;broadcast.stop();world.time(scenes.clock)}
      broadcast.update(dt,shut&&kit.inside())
      if(shut){pane.inside(0,9);return false}
      look()
      const box=door.box(camera.matrixWorld.elements,lens.projectionMatrix.elements,size.x,size.y)
      if(box){pane.resize(size.x,size.y);world.render(eye,pane.target,{seconds:dt,box})}
      pane.inside(blend,camera.position.z-PRINT.z)
      return false
    },
    // Whoever stands in front of the open print may pass its kerb.
    constrain(next,last){
      const deep=within(last.x,last.z)
      if(!deep&&(way.value<.98||blend<1||next.z>=STOP||Math.abs(last.x-PRINT.x)>HALF)){
        // Whoever stands in the kerb by a hair is put before it. The room's own rule would
        // put them at its far end.
        if(within(last.x,last.z,0))last.z=STOP
        return false
      }
      next.z=Math.max(next.z,PRINT.z-.05)
      next.x=clamp(next.x,PRINT.x-HALF,PRINT.x+HALF)
      return true
    },
    trod:(p,side,yaw)=>trail.step(p,side,yaw),
    ask:()=>scenes.ask(),
    // The frames that have a place out there, the visitor's own among them, and the
    // way in through one of them.
    places,leads:id=>places.has(id)||!!scenes.mine(id),
    async into(id){
      const place=!active&&await soon(scenes.views.bring(id)).catch(()=>void tell('Photograph','This photograph is still on its way. Walk on against it once more.'))
      if(!place||active||!kit.running())return false
      goOut(place);through=true;return true
    },
    get through(){return through},
    // Out through the photograph from any room, for whoever pressed the button for it.
    out(){if(active||!kit.running())return false;goOut(null,null,false,true);return true},
    // Down with Eagle, from wherever the visitor stands.
    board,get riding(){return ride?.on?ride.phase:''},
    home:wayHome,
    // The museum pauses, and the film of the walk with it.
    rest(){lower();scenes.missions.shut(true);broadcast.wait();if(steps>saved)keep()},
    // The visitor's own trail, short enough for a link, and where they landed by hand.
    trail:()=>packTrail(world.prints.list),landed:()=>scenes.landfall.link(),
    // The visitor's pictures on one sheet, or null.
    sheet:()=>scenes.magazine.shots.length?scenes.magazine.sheet():null,
    // Each of them, and what a link needs to lead into it. The other way round,
    // the photograph that a link brought.
    shots:()=>scenes.magazine.shots,fresh(){scenes.fresh()},card:i=>scenes.card(i),get letter(){return scenes.stops?scenes.stops.letter:letter},
    // The walk that somebody laid out for this visitor: how far they are, to any place of
    // it, and away from it.
    get tour(){return scenes.stops?.state??null},stop:i=>scenes.stops?.to(i)??Promise.resolve(false),unfollow(){scenes.stops?.end()},
    // The visitor's television film, when it has run once.
    film:()=>broadcast.kept,
    // What has been done out there, in a sentence.
    done:()=>scenes.list.done?scenes.list.sentence():'',
    forget(){scenes.forget();scenes.landfall.forget();broadcast.clear();world.prints.clear();steps=saved=0;known='';try{window.localStorage.removeItem(STORE)}catch{}},
    snapshot:()=>({open:way.value,blend,active,quality,
      pose:active?eye.position.toArray():null,yaw:active?here.yaw:null,air:!!gait.state.air,clock:world.clock,
      stats:{...world.stats},prints:world.prints.count,parts:world.parts.map(p=>p.name),airing:broadcast.playing,scenes:scenes.snapshot(),
      ride:ride?.on?{phase:ride.phase,clock:ride.clock,above:ride.state.above,x:ride.state.x,z:ride.state.z,result:ride.result}:null}),
    dispose(){window.removeEventListener?.('blur',lower);seat?.dispose();scenes.dispose();broadcast.dispose();pane.dispose();trail.dispose();world.dispose()}
  }
}
// How long a picture takes, in milliseconds. A card that rests may need a few of them to wake up. So the
// best of three counts, each in a picture of the room. The first that is quick enough is enough: see 'heavy' in walk.js.
export async function quickest(draw,wait,next,enough=13){
  let best=Infinity
  for(let i=0;i<3&&best>enough;i++){
    await next();wait()
    const from=performance.now();draw();wait()
    best=Math.min(best,performance.now()-from)
  }
  return best
}
