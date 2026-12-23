// The plans of the robot. Each gets the same tray: the place, its flood, its
// meshes, the paces, a seed and 'tell' for what is wrong. Each gives numbers back.
import {dice} from '../walk/moon/frame.js'
import {LIMITS,paces,visitor,watch,play,wish} from './robot-body.mjs'
import {clusters,flood as spreads,middle} from './robot-flood.mjs'
import {things} from './robot-things.mjs'

export const sight=place=>things(place.T,place.scene,{open:place.doorway,signs:place.signs,cut:place.cut,level:place.level})
// The tray for a place. 'found' fills up with what the plans tell.
export function tray(place,{grid,within=place.within,...more}={}){
  const found=[]
  return {place,pace:place.pace??paces(place),things:sight(place),
    flood:spreads(place,{grid,within}),seed:7,walkers:0,minutes:0,room:'',seen:new Map(),wanted:()=>true,found,tell:f=>found.push({where:place.name,...f}),...more}
}

export const heading=(dx,dz)=>Math.atan2(-dx,-dz)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const spread=(list,far)=>{
  // Every place has a kept neighbour within 'far', so none is left out.
  const kept=new Map(),out=[]
  for(const c of list){
    const i=Math.floor(c.x/far),j=Math.floor(c.z/far)
    let near=false
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of kept.get((i+a)+','+(j+b))??[])near||=Math.hypot(q.x-c.x,q.z-c.z)<far
    if(near)continue
    const k=i+','+j;kept.has(k)?kept.get(k).push(c):kept.set(k,[c]);out.push(c)
  }
  return out
}
// Rooms into which nobody gets at all. The place is the doorway that fails.
export function lost({place,flood,tell}){
  const there=new Set(flood.cells.map(q=>q.room))
  for(const room of place.rooms??[])if(!there.has(room)){
    const {min,max}=place.gates.find(g=>g.room===room||g.next===room).box
    tell({kind:'lost',text:`nobody gets into ${room}`,x:(min.x+max.x)/2,z:(min.z+max.z)/2,room,plan:'lost',item:{room}})
  }
}
export const sum=()=>({runs:0,hours:0,metres:0,snagged:0,leaning:0})
const add=(n,{state})=>{n.runs++;n.hours+=state.seconds/3600;n.metres+=state.metres;n.snagged+=state.snagged;n.leaning+=state.leaning}
// One visitor from start to end. 'item' is all that is needed to do it again.
export function send(c,plan,item,start,parts,numbers){
  const v=visitor(c.place,start)
  const w=play(v,c.place,typeof parts==='function'?parts(v):parts,{...c,tell:f=>c.tell({...f,plan,item,start})})
  add(numbers,w)
  const end=v.body.pose()
  v.dispose()
  return {w,end,home:c.place.home?.()??false}
}

// Without a visitor: what does the floor allow, and what does the eye say?
export function look(c){
  const {place,flood,things}=c,tell=(kind,text,group,more)=>{
    const [x,z]=middle(group)
    c.tell({kind,text,x,z,room:group[0].room??place.room(x,z),plan:'look',item:{x,z},cells:group.length,...more})
  }
  const numbers={cells:flood.cells.length,area:flood.cells.length*flood.grid**2,pockets:flood.pockets.length,asked:flood.walk.stats.asked}
  const area=group=>(group.length*flood.grid**2).toFixed(1)+' m²'
  const size=group=>['x','z'].map(k=>(Math.max(...group.map(s=>s[k]))-Math.min(...group.map(s=>s[k]))).toFixed(1)).join(' × ')+' m'
  const level=place.level??(()=>0)
  for(const group of flood.pockets){
    const {x,z}=group[0].from??group[0]
    tell('pocket',`${area(group)} can be entered but not left. The way in is at (${x.toFixed(2)}, ${z.toFixed(2)})`,group)
  }
  for(const t of flood.walk.stats.thrown)tell('thrown',`the floor moves somebody from here to (${t.to.map(v=>v.toFixed(2)).join(', ')}) for a step of ${Math.hypot(t.dx,t.dz).toFixed(3)} m`,[t])
  if(!things)return numbers
  // Is there a floor, and is it at the feet?
  if(!place.level){
    const holes=[],steps=[]
    for(const s of flood.cells){
      const y=things.ground(s.x,s.z)
      if(y===null)holes.push(s)
      else if(Math.abs(y)>LIMITS.boots)steps.push({...s,y})
    }
    for(const group of clusters(holes,flood.grid*1.6))tell('hole',`${area(group)} of floor without anything drawn below the feet`,group)
    for(const group of clusters(steps,flood.grid*1.6)){
      const [y]=group.map(s=>s.y).sort((a,b)=>Math.abs(b)-Math.abs(a))
      tell('step',`${area(group)} of floor is drawn ${Math.abs(y*100).toFixed(0)} cm ${y>0?'above':'below'} the feet`,group)
    }
    numbers.holes=holes.length
  }
  // How close can an eye, or a pair of legs, come to something solid?
  const closest={}
  for(const [kind,low,high,limit] of [['head',1.12,1.70,LIMITS.nose],['legs',.35,1.10,.02],['boots',.12,.34,.02]]){
    const touched=[]
    things.footprint({low,high,part:place.part}).each(s=>{
      let gap=9,room=''
      for(const q of flood.beside(s.x,s.z).slice(0,3)){
        if(Math.hypot(q.x-s.x,q.z-s.z)>flood.grid*1.5)break
        const d=flood.walk.toward(q.x,q.z,s.x,s.z)[2]
        if(d<gap){gap=d;room=q.room}
      }
      if(gap===9)return
      const k=kind+' '+room;closest[k]=Math.min(closest[k]??9,gap)
      if(gap<limit)touched.push({...s,gap,room})
    })
    // A single square is a screw or the end of a wire.
    for(const group of clusters(touched,place.level?.7:4.5)){
      if(group.length<3)continue
      const gap=Math.min(...group.map(s=>s.gap)),name=group[0].name
      tell(kind,(kind==='head'?`the eye comes as close as ${(gap*100).toFixed(0)} cm to "${name}"`:`${kind} go through "${name}"`)+
        ` over ${size(group)}, ${Math.min(...group.map(s=>s.low)).toFixed(2)} to ${Math.max(...group.map(s=>s.high)).toFixed(2)} m above the floor`,group)
    }
  }
  numbers.closest=Object.fromEntries(Object.entries(closest).map(([k,v])=>[k,+v.toFixed(3)]))
  // Between two squares that a visitor walks between, and where the floor says no.
  const through=[],unseen=[]
  for(const q of flood.cells){
    const h=level(q.x,q.z)
    for(const [a,b] of [[1,0],[0,1],[1,1],[-1,1]]){
      const d=flood.near((q.i+a)*flood.grid,(q.j+b)*flood.grid)
      if(!d||flood.walk.toward(q.x,q.z,d.x,d.z)[2]>.001)continue
      for(const y of [.45,.95,1.64]){
        const hit=things.hit(q.x,h+y,q.z,d.x,level(d.x,d.z)+y,d.z)
        if(hit){through.push({...hit,room:q.room});break}
      }
    }
    // Only beside squares that nobody reaches does the floor say no.
    let edge=false
    for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)edge||=!flood.near((q.i+a)*flood.grid,(q.j+b)*flood.grid)
    if(edge)for(let k=0;k<16;k++){
      const no=flood.walk.refuses(q.x,q.z,Math.sin(k*Math.PI/8),-Math.cos(k*Math.PI/8))
      if(no&&flood.covers(no.x+no.dx,no.z+no.dz)&&!things.shown(no.x,no.z,no.dx,no.dz,LIMITS.sight))unseen.push({x:no.x,z:no.z,k,room:q.room})
    }
  }
  // An island in the floor with nothing on it is a post that nobody sees. At
  // the rim of a room it is only a barrier that one may wonder about.
  for(const list of flood.islands()){
    const [x,z]=middle(list),far=Math.max(...list.map(s=>Math.hypot(s.x-x,s.z-z)))+.3
    let seen=false
    for(let k=0;k<16&&!seen;k++){
      const dx=Math.sin(k*Math.PI/8),dz=Math.cos(k*Math.PI/8)
      // Unless there is ground all round, it belongs to a wall.
      seen=!flood.near(x-dx*far,z-dz*far)||things.shown(x-dx*far,z-dz*far,dx,dz,far*2)
    }
    if(!seen)tell('post',`something that cannot be seen stands here, about ${size(list)}`,list)
  }
  for(const group of clusters(through,.4))tell('through',`the floor lets somebody walk through "${group[0].name}", ${group[0].y.toFixed(2)} m above the floor`,group)
  for(const group of clusters(unseen,.6))if(group.length>2)tell('unseen',`the floor stops somebody where nothing can be seen within ${LIMITS.sight} m, over ${size(group)}, on a bearing of ${group[0].k*22.5}°`,group)
  return numbers
}

// Each door at nine angles and three speeds, forwards and backwards.
export function doors(c){
  const {place,flood,pace}=c,n={...sum(),passed:0}
  for(const [g,{room,next,box:{min,max}}] of place.gates.entries()){
    const mx=(min.x+max.x)/2,mz=(min.z+max.z)/2,deep=max.x-min.x<max.z-min.z?[1,0]:[0,1],half=Math.min(max.x-min.x,max.z-min.z)/2
    for(const way of [1,-1])for(let k=-4;k<=4;k++)for(const [name,keys] of [['crouch',['KeyC']],['walk',[]],['hurry',['ShiftLeft']]])for(const backwards of [false,true]){
      const item={g,way,k,name,backwards}
      if(!c.wanted(item))continue
      const a=k*Math.PI/12,nx=deep[0]*way,nz=deep[1]*way,dx=nx*Math.cos(a)-nz*Math.sin(a),dz=nx*Math.sin(a)+nz*Math.cos(a)
      // As far back as the room allows, on a spot that the feet really reach.
      let far=0,at=null
      for(const d of [2.2,1.8,1.4,1.1,.8]){
        const x=mx-dx*d,z=mz-dz*d,q=flood.near(x,z),[u,v,off]=q?flood.walk.toward(q.x,q.z,x,z):[0,0,9]
        if(off<.02){far=d;at=[u,v];break}
      }
      if(!far)continue
      const yaw=heading(dx,dz)+(backwards?Math.PI:0),seconds=(far+half+1)/(pace[name]*Math.cos(a))*1.5+1.5
      const {end}=send(c,'doors',item,{x:at[0],z:at[1],yaw},[{n:Math.ceil(seconds*60),keys:[backwards?'KeyS':'KeyW',...keys]}],n)
      const beyond=(end.x-mx)*nx+(end.z-mz)*nz
      if(beyond>Math.min(half,.6))n.passed++
      else c.tell({kind:'door',text:`from ${place.room(...at)} to ${[room,next].find(r=>r!==place.room(...at))} at ${k*15}°, ${name}${backwards?' backwards':''}: after ${seconds.toFixed(1)} s still ${(-beyond).toFixed(2)} m before the middle`,x:end.x,z:end.z,room:place.room(end.x,end.z),second:seconds,plan:'doors',item})
    }
  }
  return n
}

// Pushes against everything that stops somebody, from thirty-six bearings, for
// five seconds each. Half of them hurry.
export function walls(c){
  const {place,flood}=c,n={...sum(),places:0}
  const edge=flood.cells.filter(q=>[[1,0],[0,1],[-1,0],[0,-1]].some(([a,b])=>!flood.near((q.i+a)*flood.grid,(q.j+b)*flood.grid)&&flood.covers((q.i+a)*flood.grid,(q.j+b)*flood.grid)))
  for(const [i,q] of spread(edge,c.apart??place.apart??.8).entries()){
    if(c.room&&q.room!==c.room)continue
    n.places++
    for(let k=0;k<36;k++){
      const item={i,k}
      if(!c.wanted(item))continue
      const yaw=k*Math.PI/18,dx=-Math.sin(yaw),dz=-Math.cos(yaw),[x,z]=flood.walk.push(q.x,q.z,dx*.5,dz*.5)
      if((x-q.x)*dx+(z-q.z)*dz>.45)continue
      send(c,'walls',item,{x:q.x,z:q.z,yaw},[{n:300,keys:k%2?['KeyW','ShiftLeft']:['KeyW']}],n)
    }
  }
  return n
}

// To every landmark and every stop with the museum's own route, and home again
// with the keys. Then a few tours from stop to stop, in any order.
export function errands(c){
  const {place,flood,things,seed}=c,n={...sum(),arrived:0,home:0,hidden:0},[ex,ez]=place.entrances[0]
  const stops=[...new Set(Object.values(place.landmarks).map(p=>p.stop))]
  // The keys are not touched while the route leads.
  function guided(v,w,route,stop,point){
    let state=route.lead(stop,'walk',point)?'moving':'blocked'
    for(let i=0;i<v.rate*150&&state==='moving';i++){
      route.update(v.dt);v.step();w.step([0,0]);state=route.snapshot().state
    }
    return state
  }
  function visit(item,run){
    if(!c.wanted(item))return
    const start={x:ex,z:ez,yaw:.26},v=visitor(place,start),w=watch(v,place,{...c,tell:f=>c.tell({...f,plan:'errands',item,start})})
    run(v,w,place.createRoute({body:v.body}),text=>w.report('errand',text))
    add(n,w);v.dispose()
  }
  const all=[...Object.entries(place.landmarks).map(([id,point])=>[{id},point.stop,point,point.name]),...stops.map(stop=>[{stop},stop,null,`the stop "${stop}"`])]
  for(const [item,stop,point,name] of all)visit(item,(v,w,route,fail)=>{
    const state=guided(v,w,route,stop,point),p=v.body.pose()
    if(state!=='arrived')return fail(`the way to ${name} ends ${state} after ${w.second.toFixed(0)} s`)
    n.arrived++
    // Is it to be seen from there? Only where the route turned to face it.
    const dx=point?point.x-p.x:0,dy=point?point.y-p.y:0,dz=point?point.z-p.z:0,l=Math.hypot(dx,dy,dz)
    if(things&&l>.3&&Math.abs(wrap(heading(dx,dz)-p.yaw))<.05){
      const hit=things.hit(p.x,p.y,p.z,point.x,point.y,point.z)
      if(hit&&(1-hit.at)*l>.5){n.hidden++;w.report('hidden',`${name} is behind "${hit.name}", which is ${(hit.at*l).toFixed(1)} m away of ${l.toFixed(1)} m`)}
    }
    route.cancel()
    const near=flood.beside(p.x,p.z)[0]
    if(near&&homeward(c,v,w,flood.way(near).reverse()))n.home++
    else{const q=v.body.pose();fail(`no way back from ${name} with the keys. It ends at (${q.x.toFixed(2)}, ${q.z.toFixed(2)})`)}
  })
  for(let k=0;k<(c.tours??6);k++)visit({tour:k},(v,w,route,fail)=>{
    const roll=dice(seed*271+k)
    let last='the entrance'
    for(const stop of stops.map(s=>[roll(),s]).sort((a,b)=>a[0]-b[0]).map(p=>p[1])){
      const state=guided(v,w,route,stop,null)
      if(state!=='arrived')return fail(`the way from ${last} to ${stop} ends ${state}`)
      last=stop
    }
  })
  return n
}
// Follows a way of the flood by turning the head and holding W.
function homeward(c,v,w,way){
  let i=0
  for(let t=0;t<v.rate*180;t++){
    const p=v.body.pose()
    // Aim at the farthest point that can be walked to in a straight line.
    if(t%12===0)for(let k=Math.min(way.length-1,i+60);k>i;k-=Math.max(1,(k-i)>>2))if(v.body.passable([p.x,p.z],[way[k].x,way[k].z])){i=k;break}
    const q=way[i],d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<.25){if(i===way.length-1){v.hold([]);return true}i++;continue}
    const off=wrap(heading(q.x-p.x,q.z-p.z)-p.yaw)
    v.hold(Math.abs(off)<.6?['KeyW']:[])
    v.look(Math.max(-.12,Math.min(.12,off)))
    v.step()
    if(w.step(wish(v,c.pace))==='end')return false
  }
  return false
}

// What people do with their hands: go, look about, sidestep, stop, turn round.
// A stroll reads the pose only to head for something, so a seed repeats it.
export function* stroll(v,roll,{minutes,goals=[],closer='Space',leaps=false}){
  const some=(a,b)=>a+(b-a)*roll(),n=s=>Math.max(1,Math.round(s*v.rate)),pose=()=>v.body.pose()
  const lean=axes=>v.stick?{axes}:{keys:[axes[1]<0?'KeyW':axes[1]>0?'KeyS':'',axes[0]<0?'KeyA':axes[0]>0?'KeyD':''].filter(Boolean)}
  const total=minutes*60*v.rate
  let done=0
  const part=function*(p){done+=p.n;yield p}
  while(done<total){
    const kind=roll(),fast=roll()<.35?['ShiftLeft']:roll()<.12?['KeyC']:[]
    const go=(axes,more=[])=>{const l=lean(axes);return {axes:l.axes,keys:[...l.keys??[],...more]}}
    if(kind<.34&&goals.length){
      // Towards something that caught the eye.
      const g=goals[Math.floor(roll()*goals.length)],p=pose(),off=wrap(heading(g.x-p.x,g.z-p.z)-p.yaw),turn=n(.15+Math.abs(off)/some(2,5))
      yield* part({n:turn,left:off/turn,...(roll()<.5?go([0,-1]):{})})
      yield* part({n:n(Math.min(9,Math.hypot(g.x-p.x,g.z-p.z)/1.5+some(0,2))),...go([0,-1],fast)})
    }else if(kind<.58){
      const turn=n(some(.15,.7))
      yield* part({n:turn,left:some(-2.2,2.2)/turn,up:some(-.15,.15)/turn,...go([0,-1],fast)})
      yield* part({n:n(some(.4,5)),...go([0,-1],fast)})
    }else if(kind<.72)yield* part({n:n(some(.3,3)),...go([roll()<.5?-1:1,roll()<.6?-1:0],fast)})
    else if(kind<.79)yield* part({n:n(some(.3,2)),...go([roll()<.3?1:0,1],fast)})
    else if(kind<.85)yield* part({n:n(some(.4,2.5)),...go([0,-1]),keys:[...go([0,-1]).keys,roll()<.5?'ArrowLeft':'ArrowRight']})
    else if(kind<.91)yield* part({n:n(some(.4,2)),...go([0,roll()<.5?-1:0],[closer])})
    else if(kind<.96||!leaps){
      const turn=n(some(.2,2.5))
      yield* part({n:turn,left:some(-1.5,1.5)/turn})
    }
    if(leaps&&roll()<.16){
      yield* part({n:n(some(.02,.6)),...go([0,roll()<.8?-1:0],['Space',...fast])})
      yield* part({n:n(some(.5,3.4)),...go([0,-1],fast)})
    }
  }
}

// Many visitors with nothing to do. Everyone starts somewhere else. Whoever
// finds the way home early is set down again, until the time is up.
export function wander(c){
  const {place,flood,seed,walkers,minutes}=c,n={...sum(),walkers:0,home:0}
  const rooms=place.rooms??[place.room(...place.entrances[0])]
  const cells=new Map(rooms.map(r=>[r,flood.cells.filter(q=>q.room===r)]))
  for(let k=c.first??0;k<(c.first??0)+walkers;k++){
    const room=rooms[k%rooms.length],own=cells.get(room)
    if(!own.length||c.room&&room!==c.room)continue
    n.walkers++
    for(let leg=0,left=minutes*60;leg<25&&left>5;leg++){
      const item={k,leg}
      if(!c.wanted(item))continue
      const roll=dice(seed*100003+k*25+leg),q=own[Math.floor(roll()*own.length)]
      const start={x:q.x,z:q.z,yaw:roll()*Math.PI*2,rate:[60,60,60,30,144,20,45][Math.floor(roll()*7)],reduced:roll()<.15,stick:roll()<.15}
      // Around doors, exhibits and corners there is more to go wrong.
      // Every other walker comes at another hour. The flood was made at this one,
      // and so was the list of what there is to be seen.
      const now=place.clock,late=k%2&&place.clocks?place.clocks[(k>>1)%place.clocks.length]:now
      if(late!==now)place.time(late)
      const goals=Array.from({length:14},()=>own[Math.floor(roll()*own.length)]).concat(place.targets?.(room)??[])
      const {w,home}=send(late===now?c:{...c,flood:null,things:null,seen:new Map()},'wander',item,start,v=>stroll(v,roll,{minutes:left/60,goals,closer:place.closer,leaps:!!place.leaps}),n)
      if(late!==now)place.time(now)
      if(!home)break
      n.home++;left-=w.state.seconds
    }
  }
  n.trod=flood.cells.filter(q=>q.trod).length/flood.cells.length
  return n
}

// The same minute of keys at three frame rates has to end at the same place. A
// key is noticed one step late at most, which makes some centimetres.
export function rate(c){
  const {place,flood,seed}=c,n={...sum(),worst:0,open:0}
  for(let k=0;k<(c.pairs??16);k++){
    const item={k}
    if(!c.wanted(item))continue
    for(const open of [true,false]){
      const roll=dice(seed*7919+k),q=flood.cells[Math.floor(roll()*flood.cells.length)],ends=[]
      const list=Array.from({length:40},()=>({s:(1+Math.floor(roll()*16))/6,keys:[['KeyW'],['KeyW'],['KeyW','KeyA'],['KeyW','ShiftLeft'],['KeyW','ArrowLeft'],['KeyW','ArrowRight'],['KeyS'],[]][Math.floor(roll()*8)]}))
      for(const hertz of [30,60,144]){
        const start={x:q.x,z:q.z,yaw:roll.first??=roll()*6.28,rate:hertz}
        let left=60
        const parts=list.map(p=>{const s=Math.min(left,p.s);left-=s;return {n:Math.round(s*hertz),keys:p.keys}}).filter(p=>p.n)
        const on=open?place.empty?.()??{...place,step:()=>{}}:place
        ends.push(send({...c,place:on,flood:open?null:flood,things:open?null:c.things,tell:open?()=>{}:c.tell},'rate',{...item,hertz},start,parts,n).end)
      }
      const off=Math.max(...ends.map(e=>Math.hypot(e.x-ends[1].x,e.z-ends[1].z)))
      if(open)n.open=Math.max(n.open,off);else n.worst=Math.max(n.worst,off)
      if(open&&off>LIMITS.apart)c.tell({kind:'rate',text:`on open ground the same minute of keys ends ${(off*100).toFixed(0)} cm apart at 30, 60 and 144 frames a second`,x:q.x,z:q.z,room:q.room,plan:'rate',item})
    }
  }
  return n
}
