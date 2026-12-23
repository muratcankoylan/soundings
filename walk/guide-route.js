import {landmarks} from './guide-map.js'

// World metres (x,z). A stop has a walking position and a viewing direction.
// Looking down the lens corresponds to yaw zero and negative Z.
const hub=[0,3.6],passage=[0,10.3],landing=[0,18.5]
// Same pitch and spacing as the six west mounts in descent.js. The original
// visitor height is 1.64 m and the eye stops on the centre line of the aisle.
const westWall=i=>({at:[0,-13.032-3.35*i],yaw:Math.PI/2,pitch:Math.atan2(3.385-1.64,4.73)})
const stops={
  shadow:      {at:hub,              yaw:.41,       pitch:.05},
  photographs: {at:[12,3.6],         yaw:-Math.PI/2,pitch:0},
  descent:     westWall(1), // S69-39600
  wall39601:   westWall(0),
  wall39817:   westWall(3),
  wall5396:    westWall(4),
  // Close enough for the photograph AS11-40-5903 to open, and clear of its kerb.
  outside:     {at:[4.38,-5.2],      yaw:0,         pitch:.12},
  step:        {at:[-9.9,3.6],       yaw:Math.PI/2, pitch:0},
  alarm:       {at:landing,          yaw:Math.PI,   pitch:.24},
  tapes:       {at:[16.6,18.5],      yaw:Math.PI,   pitch:.18},
  // Stop in front of the first picture, before anything has come out from
  // behind its edge. The visitor takes that step.
  overlap:     {at:[-13,18.5],       yaw:Math.PI,   pitch:.15}
}
const gap=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const heading=([x,z],[u,v])=>Math.atan2(x-u,z-v)
const distance=(p,path)=>path.reduce((n,q,i)=>n+gap(i?path[i-1]:p,q),0)

const mapped=new Set(Object.values(landmarks))
// Viewing positions in the clear strips between Shadow's four desks.
const shadowViews=new Map([
  [landmarks.portrait,[4.38,-3.55]],[landmarks.prints,[4.97,-.32]],
  [landmarks.papers,[-4.37,-2.05]],[landmarks.screen,[-2.16,-2.7]],
  [landmarks.deck,[2.36,2.94]],[landmarks.projector,[-4.35,1.78]],
  [landmarks.receiversEast,[4.47,5.8]],[landmarks.receiversWest,[-4.47,5.8]]
])
// The two sorting cabinets are turned towards whoever comes in. Read them from there.
const cabinetViews=new Map([[landmarks.directory,[0,-8.95]],[landmarks.directoryReturn,[0,-30.2]]])
const clockAngle=([x,z])=>Math.atan2(z-3.6,x+17.6)
const ring=a=>[-17.6+6.4*Math.cos(a),3.6+6.4*Math.sin(a)]
function viewFrom(p,point){
  const target=[point.x,point.z]
  return {yaw:heading(p,target),pitch:Math.atan2(point.y-1.64,Math.max(.1,gap(p,target)))}
}

// A mount is a sightline, never a walkable destination. Stand opposite it
// in the aisle. Portals keep their normal arrival on the far side.
function stopFor(name,point){
  if(!point)return stops[name]
  const {room,x,z}=point
  let at
  if(point.at)at=point.at
  else if(shadowViews.has(point))at=shadowViews.get(point)
  else if(name==='shadow')return stops.shadow
  else if(room==='The Photographs'){
    const endPrint=point===landmarks.earthPrint||point.index===1360
    at=[endPrint?x-2.5:x,3.6]
  }
  else if(room==='The First Step')at=ring(clockAngle([x,z]))
  else if(room==='The Descent')at=cabinetViews.get(point)??[0,Math.max(-31.3,z)]
  else return stops[name]
  return {at,point,...viewFrom(at,point)}
}

// The First Step is an annulus. Chords shorter than 30 degrees stay outside
// the 5.12 m instrument even on the side opposite the door.
function clockArc(from,to){
  const delta=wrap(to-from)
  const n=Math.max(1,Math.ceil(Math.abs(delta)/(Math.PI/6)))
  return Array.from({length:n+1},(_,i)=>ring(from+delta*i/n))
}

// Drop needless turns, but only when the actual floor allows the shortcut.
function connect(p,nodes,clear){
  const path=[]
  while(nodes.length){
    const i=nodes.findLastIndex(q=>clear(p,q))
    if(i<0)return null
    p=nodes[i]
    path.push(p)
    nodes.splice(0,i+1)
  }
  return path
}

function routeFrom(p,goal,clear){
  if(clear(p,goal))return [goal]
  const [x,z]=p
  // The western study in Investigations also lies west of x=-8.
  const toClock=goal[0]<-8&&goal[1]<13.52
  if(toClock&&x< -8&&z<13.52){
    return connect(p,[...clockArc(clockAngle(p),clockAngle(goal)),goal],clear)
  }
  const inward=toClock?[...clockArc(0,clockAngle(goal)),goal]:
    goal[1]===18.5?[passage,landing,goal]:
    goal!==hub&&Math.abs(goal[0])<8&&Math.abs(goal[1])<8?[[0,goal[1]],goal]:[goal]
  let outward
  if(z>13.52)outward=[landing,passage]
  else if(z>7.26&&Math.abs(x)<=1.26)outward=[]
  else if(x>8)outward=[[x,3.6]]
  else if(x< -8)outward=clockArc(clockAngle(p),0)
  else if(z< -8)outward=[[0,z]]
  else{
    // From between Shadow's desks, try the central aisle and the two
    // outside aisles. Verify the whole connector before moving a foot.
    const paths=[[],[[x,3.6]],[[0,z]]]
    for(const side of [-6.85,6.85])paths.push([[side,z],[side,3.6]])
    for(const row of [-5.25,-1.8,0]){
      paths.push([[x,row],[0,row]])
      for(const side of [-6.85,6.85])paths.push([[x,row],[side,row],[side,3.6]])
    }
    outward=paths.sort((a,b)=>distance(p,[...a,hub])-distance(p,[...b,hub]))
      .find(path=>[...path,hub].every((q,i)=>clear(i?path[i-1]:p,q)))
    if(!outward)return null
  }
  return connect(p,[...outward,hub,...inward],clear)
}

const emptyPath=Object.freeze([])
// 'own' is a stop that is on no map, because it came with the visitor: the easel in Shadow
// with the photograph that somebody sent. It knows itself where to stand.
export function createRoute({body,atlas,own=()=>null}){
  const trusted=point=>mapped.has(point)||!!point&&(own()===point||atlas?.byId(point.id)===point)
  let aim,stop
  let destination=null,state='idle',path=[],bearing=0,remaining=0
  let waypoints=emptyPath
  let anchor,checked,progress,elapsed=0,retried=false
  function snapshot(){
    // The floor asks for this as well, while the way is still being looked for.
    const active=(state==='moving'||state==='pointing')&&!!path?.length
    return {destination,state,bearing,distance:remaining,
      waypoint:active?[...path[0]]:null,waypoints:active?waypoints:emptyPath}
  }
  function end(next){
    body.assist(null)
    state=next
    if(next!=='blocked')remaining=bearing=0
  }
  function cancel(){
    if(state!=='idle')end('cancelled')
  }
  // Only the local map can supply a point. Use the same turn limit and
  // immediate manual takeover as a walk, with zero forward input.
  function face(point){
    if(!trusted(point)||body.pose().reduced)return false
    body.assist(null)
    aim=point
    state='turning';destination=null;remaining=0
    update(0)
    return true
  }
  // The large photograph has opened. Whoever only touches goes through it as if on foot,
  // until 'done' says that they are outside, or that it has closed again.
  let through=null
  function pass(done){
    if(body.pose().reduced)return false
    body.assist(null)
    through=done
    state='passing';destination=null;remaining=0
    update(0)
    return true
  }
  function plan(p,yaw){
    anchor=p
    checked=null
    elapsed=0
    const goal=stop.at
    path=routeFrom(p,goal,body.passable)
    if(path){
      // The scene can reuse this snapshot between turns without ever holding
      // a mutable reference to the route or to a shared stop.
      waypoints=Object.freeze(path.map(p=>Object.freeze([...p])))
      return true
    }
    remaining=gap(p,goal)
    bearing=wrap(yaw-heading(p,goal))
    end('blocked')
    return false
  }
  // Where the way ends, for whoever wants no moving view. The guide sets them down there.
  function land(){
    if(state!=='pointing')return null
    const {at,point}=stop,{yaw,pitch}=point?viewFrom(at,point):stop
    end('arrived')
    return {x:at[0],z:at[1],yaw,pitch}
  }
  // Whoever stands there already need not go round in a circle: the head turns, and that is all.
  // Half a step before the visitor's own easel is not there yet. It opens from REACH, 1.5 m: see stepin.js.
  function near(name,point){
    const {x,z}=body.pose(),p=[x,z],{at}=stopFor(name,point)
    return gap(p,at)<.5&&!(point&&own()===point&&gap(p,[point.x,point.z])>1.4)&&body.passable(p,at)
  }
  function spaceForPrints(){
    const {x,z,yaw,pitch}=body.pose()
    return x>=9.5&&Math.abs(pitch)<1&&body.passable([x,z],[x-.45*Math.sin(yaw),z-.45*Math.cos(yaw)])
  }
  function lead(name,mode,point=null,makeSpace=false){
    if(typeof name!=='string'||!Object.hasOwn(stops,name)||!['walk','point'].includes(mode))return false
    if(point!==null&&(!trusted(point)||point.stop!==name))return false
    const {x,z,yaw,reduced}=body.pose()
    const next=mode==='point'||reduced?'pointing':'moving'
    if(destination===name&&state===next&&aim===point)return true
    body.assist(null)
    destination=name
    aim=point
    if(makeSpace&&name==='photographs'&&!point){
      const aisle=Math.max(10,Math.min(53,x))
      stop={at:[aisle,3.6],yaw:aisle>51?Math.PI/2:-Math.PI/2,pitch:0}
    }else stop=stopFor(name,point)
    state=next
    retried=false
    if(!plan([x,z],yaw))return false
    update(0)
    return true
  }
  function update(dt){
    if(state==='passing'){
      if(through())return end('arrived')
      const {x,z}=body.pose(),on=heading([x,z],[stops.outside.at[0],-9])
      body.assist({heading:on,yaw:on,pace:.8,pitch:.05,cancel})
      return
    }
    if(state==='turning'){
      const {x,z,yaw,pitch,reduced}=body.pose()
      if(reduced)return cancel()
      const {yaw:direction,pitch:tilt}=viewFrom([x,z],aim)
      bearing=wrap(yaw-direction)
      if(Math.abs(bearing)<.02&&Math.abs(pitch-tilt)<.02)return end('arrived')
      body.assist({heading:direction,yaw:direction,pace:0,pitch:tilt,cancel})
      return
    }
    if(state!=='moving'&&state!=='pointing')return
    const {x,z,yaw,pitch,reduced}=body.pose(),p=[x,z]
    if(reduced&&state==='moving'){
      body.assist(null)
      state='pointing'
    }
    const walking=state==='moving'
    if(!checked||checked[0]!==x||checked[1]!==z){
      // A small sidestep can put a desk across the pointing line. Check
      // only when the feet move, and keep even a short leg around a corner
      // until the next leg clears the actual floor from this position.
      if(!walking&&checked&&(gap(anchor,p)>.65||!body.passable(p,path[0]))&&!plan(p,yaw))return
      while(path.length>1&&gap(p,path[0])<(walking?.12:.65)&&body.passable(p,path[1])){
        path.shift()
        waypoints=Object.freeze(waypoints.slice(1))
        elapsed=0
      }
      checked=p
    }
    const next=path[0],d=gap(p,next)
    const there=path.length===1&&d<=(walking?.07:.75)&&body.passable(p,next)
    // The walker brakes within 7 cm. Recompute the final bearing at the
    // actual eye position so that a neighbouring dial can't take the focus.
    const view=there&&stop.point?viewFrom(p,stop.point):stop
    const forward=there?view.yaw:heading(p,next)
    remaining=distance(p,path)
    bearing=wrap(yaw-forward)
    if(there&&(!walking||Math.abs(bearing)<.015&&Math.abs(pitch-view.pitch)<.015)){
      end('arrived')
      return
    }
    if(!walking)return
    // Look into the turn before reaching it. Keep the feet on the tested
    // segment and slow down when looking across or away from the path.
    const tangent=path.length>1?heading(next,path[1]):stop.yaw
    // At the end of the way they look at the thing itself. A few centimetres beside the stop
    // its direction is another one, and half a turn towards that one would never come to an end.
    const turn=there?0:wrap(tangent-forward)*.5*Math.max(0,1-d/1.6)
    const facing=Math.max(0,Math.cos(bearing))
    const pace=there?0:Math.min(1,d/.48)*facing
    if(!there&&facing>.25){
      if(!elapsed)progress=p
      elapsed+=dt
      if(elapsed>=1.5){
        elapsed=0
        if(gap(progress,p)<.1){
          if(retried)return end('blocked')
          retried=true
          body.assist(null)
          plan(p,yaw)
          return
        }
      }
    }else elapsed=0
    body.assist({heading:forward,yaw:forward+turn,pace,
      pitch:path.length===1&&d<1.6?view.pitch:0,cancel})
  }
  return {lead,face,near,pass,cancel,update,land,snapshot,spaceForPrints}
}
