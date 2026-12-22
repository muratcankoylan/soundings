// Metres on the gallery floor. Distances use the visitor's feet, so
// a child or a seated visitor would reach the same hanging film frame.
export function shadowAt({x,z},held,receivers,frames){
  let best=null,score=Infinity
  function offer(id,dx,dz,range,kind){
    const d=Math.hypot(dx,dz)
    const same=held?.id===id
    if(d>range+(same?.18:0))return
    const cost=d-(same?.105:0)
    if(cost>=score)return
    score=cost
    best={id,distance:d,...kind}
  }
  // Keep the cross-aisle between the three doors clear. The deck is
  // reached from its printed side. Walking behind it reaches frame six.
  if(z>.81)offer('tape',x-2.36,z-1.61,1.63)
  if(z> -2.82)offer('compare',Math.max(0,Math.abs(x-4.97)-.74),z+1.52,1.81)
  if(z< -3.25)offer('portrait',x-4.38,z+6.36,3.08)
  if(z> -3.78){
    for(const side of [0,1])offer('paper'+side,x+4.37+(side?-.501:.501),z+3.36,1.59)
  }
  offer('projector',x+4.35,z-.15,1.69,{projector:true})
  if(z>5.46&&Math.abs(x)>1.5){
    for(const {key,position} of receivers)offer(key,x-position[0],z-position[2],1.72,{relay:true})
  }
  for(const frame of frames)offer(frame.id,x-frame.x,z-frame.z,.95,{printer:true})
  return best
}

// Commit only a sustained change of neighbour. Every accepted approach
// has exactly one departure, including a direct handoff to another room.
export function proximity({nearest,arrive,depart}){
  let active=null,owner=null,pending=null,elapsed=0
  const key=h=>h?.zone??h?.id??null
  function leave(){
    const old=active
    active=null
    if(old)depart(old)
  }
  function update(dt,room){
    if(room!==owner){if(!active?.passage?.includes(room))leave();pending=null;elapsed=0;owner=room}
    const next=nearest(room,active)
    const id=key(next)
    if(id===key(active)){
      pending=null
      elapsed=0
      return
    }
    if(id!==pending){pending=id;elapsed=0}
    elapsed+=Math.min(.075,Math.max(dt,0))
    // People walk under the hanging frames on their way to something else.
    const delay=next==null ? .32 : next.printer ? 1.4 : active ? .23 : .13
    if(elapsed<delay)return
    leave()
    elapsed=0
    pending=null
    if(next){active=next;arrive(next)}
  }
  return {update,reset(){leave();owner=pending=null;elapsed=0},
    get active(){return active},get pending(){return pending}}
}
