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
  step:        {at:[-11.62,3.6],     yaw:Math.PI/2, pitch:0},
  alarm:       {at:landing,          yaw:Math.PI,   pitch:.24},
  tapes:       {at:[11.8,18.5],      yaw:Math.PI,   pitch:.18},
  // In the photo study x = +1 local exposes the rings on the registered scans.
  overlap:     {at:[-14,18.5],       yaw:Math.PI+.17,pitch:.15}
}
const gap=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const heading=([x,z],[u,v])=>Math.atan2(x-u,z-v)
const distance=(p,path)=>path.reduce((n,q,i)=>n+gap(i?path[i-1]:p,q),0)

// The First Step is an annulus. Chords shorter than 30 degrees stay outside
// the 5.12 m instrument even on the side opposite the door.
function clockExit(x,z){
  const a=Math.atan2(z-3.6,x+17.6)
  const n=Math.ceil(Math.abs(a)/(Math.PI/6))
  return Array.from({length:n+1},(_,i)=>{
    const t=n?a*(1-i/n):0
    return [-17.6+6.4*Math.cos(t),3.6+6.4*Math.sin(t)]
  })
}

function routeFrom(p,goal,clear){
  if(clear(p,goal))return [goal]
  const [x,z]=p
  const inward=goal[1]===18.5?[passage,landing,goal]:[goal]
  let outward
  if(z>13.52)outward=[landing,passage]
  else if(z>7.26&&Math.abs(x)<=1.26)outward=[]
  else if(x>8)outward=[[x,3.6]]
  else if(x< -8)outward=clockExit(x,z)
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
  const nodes=[...outward,hub,...inward],path=[]
  // Drop needless turns, but only when the actual floor also allows the shortcut.
  while(nodes.length){
    const i=nodes.findLastIndex(q=>clear(p,q))
    if(i<0)return null
    p=nodes[i]
    path.push(p)
    nodes.splice(0,i+1)
  }
  return path
}

export function createRoute({body}){
  let destination=null,state='idle',path=[],bearing=0,remaining=0
  let anchor,progress,elapsed=0,retried=false
  const snapshot=()=>({destination,state,bearing,distance:remaining,
    waypoint:state==='moving'||state==='pointing'?[...path[0]]:null})
  function end(next){
    body.assist(null)
    state=next
    if(next!=='blocked')remaining=bearing=0
  }
  function cancel(){
    if(state!=='idle')end('cancelled')
  }
  function plan(p,yaw){
    anchor=p
    elapsed=0
    const goal=stops[destination].at
    path=routeFrom(p,goal,body.passable)
    if(path)return true
    remaining=gap(p,goal)
    bearing=wrap(yaw-heading(p,goal))
    end('blocked')
    return false
  }
  function lead(name,mode){
    if(typeof name!=='string'||!Object.hasOwn(stops,name)||!['walk','point'].includes(mode))return false
    const {x,z,yaw,reduced}=body.pose()
    const next=mode==='point'||reduced?'pointing':'moving'
    if(destination===name&&state===next)return true
    body.assist(null)
    destination=name
    state=next
    retried=false
    if(!plan([x,z],yaw))return false
    update(0)
    return true
  }
  function update(dt){
    if(state!=='moving'&&state!=='pointing')return
    const {x,z,yaw,pitch,reduced}=body.pose(),p=[x,z]
    const stop=stops[destination]
    if(reduced&&state==='moving'){
      body.assist(null)
      state='pointing'
    }
    const walking=state==='moving'
    if(!walking&&gap(anchor,p)>.65&&!plan(p,yaw))return
    while(path.length>1&&gap(p,path[0])<(walking?.12:.65)){
      path.shift()
      elapsed=0
    }
    const next=path[0],d=gap(p,next)
    const there=path.length===1&&d<=(walking?.07:.75)&&body.passable(p,next)
    const forward=there?stop.yaw:heading(p,next)
    remaining=distance(p,path)
    bearing=wrap(yaw-forward)
    if(there&&(!walking||Math.abs(bearing)<.015&&Math.abs(pitch-stop.pitch)<.015)){
      end('arrived')
      return
    }
    if(!walking)return
    // Look into the turn before reaching it. Keep the feet on the tested
    // segment and slow down when looking across or away from the path.
    const tangent=path.length>1?heading(next,path[1]):stop.yaw
    const turn=wrap(tangent-forward)*.5*Math.max(0,1-d/1.6)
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
      pitch:path.length===1&&d<1.6?stop.pitch:0,cancel})
  }
  return {lead,cancel,update,snapshot}
}
