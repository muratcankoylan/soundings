// Plans that only make sense at Tranquility Base: leaping over what is low,
// climbing out of craters, walking far away, big stones, the things to look at,
// and the photograph that is the way there and back.
import {dice} from '../walk/moon/frame.js'
import {EYE,clusters,flood as spreads,middle} from './robot-flood.mjs'
import {LIMITS,visitor} from './robot-body.mjs'
import {heading,look,send,sight,stroll,sum,walls} from './robot-plans.mjs'

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const steps=s=>Math.max(1,Math.round(s*60))

// Runs at everything that stands there and leaps, so that the landing comes
// before it, on it and behind it. What has a 'top' gets most of the tries.
export function leaps(c){
  const {place,pace,seed}=c,n={...sum(),over:0}
  for(const [i,o] of place.solids().entries())for(let k=0;k<(o.top===undefined?8:c.tries??36);k++){
    const item={i,k}
    if(!c.wanted(item))continue
    const roll=dice(seed*7001+i*977+k),t=roll(),a=roll()*Math.PI*2,dx=Math.sin(a),dz=Math.cos(a)
    const x=o.x??o.from[0]+(o.to[0]-o.from[0])*t,z=o.z??o.from[1]+(o.to[1]-o.from[1])*t
    const off=(roll()-.5)*2*(o.r+.2),far=8.5+roll()*2,before=2+roll()*5.5,hold=roll()*.5
    const sx=x-dx*far+dz*off,sz=z-dz*far-dx*off
    // A start inside something else says nothing about this one.
    const [u,v]=place.world.block(sx,sz,[sx,sz,place.level(sx,sz)])
    if(Math.hypot(u-sx,v-sz)>1e-6)continue
    const {w,end}=send(c,'leaps',item,{x:sx,z:sz,yaw:heading(dx,dz)},[
      {n:steps(1+(far-before)/pace.hurry),keys:['KeyW','ShiftLeft']},{n:steps(hold),keys:['KeyW','ShiftLeft','Space']},
      {n:steps(4.5),keys:['KeyW','ShiftLeft']},{n:steps(1.5)}],n)
    if((end.x-x)*dx+(end.z-z)*dz>o.r+.3)n.over++
  }
  return n
}

// Somebody finds themselves at (x,z) and stands still for a second. How fast
// does that make them, and how far does the best of sixteen directions lead?
// This asks the gait alone, which is quick.
function settle({gait,stride},x,z){
  let fast=0,best=0
  gait.place(x,z)
  for(let k=0;k<60;k++){gait.update(1/60,{yaw:0,across:0,forward:0});fast=Math.max(fast,gait.state.speed)}
  for(let k=0;k<16&&best<.6;k++){const [u,v]=stride(x,z,k*Math.PI/8);best=Math.max(best,Math.hypot(u-x,v-z))}
  return [fast,best]
}
// Somebody has come down on something low. Are they thrown off it, and can they
// walk away? Each place on each thing has its turn, a hand apart.
export function landings(c){
  const {place,apart=.09}=c,solids=c.all??place.solids(),n={landings:0,fastest:0,held:0}
  for(const [i,o] of place.solids().entries()){
    const item={i}
    if(o.top===undefined||!c.wanted(item))continue
    const a=o.from??[o.x,o.z],b=o.to??a,r=o.r+.24,thrown=[],held=[]
    for(let x=Math.min(a[0],b[0])-r;x<=Math.max(a[0],b[0])+r;x+=apart)for(let z=Math.min(a[1],b[1])-r;z<=Math.max(a[1],b[1])+r;z+=apart){
      // Nobody comes down where something high stands as well.
      if(place.gap(o,x,z)>-.01||solids.some(q=>q.top===undefined&&place.gap(q,x,z)<0))continue
      const [fast,best]=settle(place,x,z)
      n.landings++;n.fastest=Math.max(n.fastest,fast)
      if(fast>place.pace.hurry*1.35+.3)thrown.push({x,z,fast})
      if(best<.4)held.push({x,z,best})
    }
    n.held+=held.length
    const tell=(kind,list,text)=>{if(list.length)c.tell({kind,text,x:list[0].x,z:list[0].z,room:place.room(),plan:'landings',item,cells:list.length})}
    thrown.sort((a,b)=>b.fast-a.fast)
    tell('thrown',thrown,`whoever comes down on this obstacle of "${o.part}" goes off at up to ${thrown[0]?.fast.toFixed(0)} m/s without touching a key, from ${thrown.length} places on it`)
    tell('trapped',held,`whoever comes down here, on an obstacle of "${o.part}", gets away in none of 16 directions, from ${held.length} places on it`)
  }
  return n
}

// Whoever walks on against a framed photograph comes out where its camera stood.
// Is that place free at every hour, and can they walk off? And with the museum
// round it: does the real way in lead there, and does the button that leads home
// from anywhere set them down where they can go on? They have walked against the
// print to get in, so the key is still down. Others go home at once, with the
// photograph still before their eyes, and then they try it again.
export async function frames(c){
  const {place}=c,beyond=place.beyond??place,{outside,clocks,level}=beyond,now=beyond.clock,views=outside.scenes?.views,n={frames:0,hours:0,in:0,home:0}
  for(const {pose:{id},p:{x,y,z},yaw} of views?.places??[]){
    const item={id},tell=(kind,text,more)=>c.tell({kind,text:`"${id}": ${text}`,x,z,room:beyond.room(),plan:'frames',item,...more})
    if(!c.wanted(item))continue
    n.frames++
    if(place===beyond){
      for(const t of clocks){
        beyond.time(t)
        const [fast,best]=settle(beyond,x,z),hour=`${Math.floor(t/3600)}:${String(Math.floor(t/60)%60).padStart(2,'0')}`,wall=beyond.solids().find(o=>beyond.gap(o,x,z)<-.02)
        n.hours++
        if(fast>beyond.pace.hurry*1.35+.3)tell('thrown',`at ${hour} whoever comes in here goes off at up to ${fast.toFixed(0)} m/s without touching a key`)
        if(best<.4)tell('trapped',`at ${hour} whoever comes in here gets away in none of 16 directions`)
        else if(wall)tell('through',`at ${hour} whoever comes in here stands ${(-beyond.gap(wall,x,z)*100).toFixed(0)} cm inside an obstacle of "${wall.part}"`)
      }
      beyond.time(now)
      const tall=y-level(x,z)
      if(tall<.9||tall>2.1)tell('step',`the camera stood ${tall.toFixed(2)} m over this ground, and the eyes of a visitor are at ${EYE} m`)
      continue
    }
    beyond.lively=true
    for(const hasty of [false,true]){
      const q=c.flood.cells[c.flood.cells.length>>1],v=visitor(place,{x:q.x,z:q.z,yaw:1}),pose=()=>v.body.pose()
      const go=(steps,keys=[])=>{const a=pose();let far=0;v.hold([]);v.hold(keys);for(let k=0;k<steps;k++){v.step();const b=pose();far=Math.max(far,Math.hypot(b.x-a.x,b.z-a.z))}return far}
      go(1,['KeyW'])
      if(!await outside.into(id)||!outside.active)tell('door','the photograph does not lead there')
      else{
        const off=Math.hypot(pose().x-x,pose().z-z),turned=Math.abs(wrap(pose().yaw-yaw))
        if(off>.05||turned>.05)tell('thrown',`one comes out ${off.toFixed(2)} m beside its place, turned by ${(turned*180/Math.PI).toFixed(0)}°`)
        else n.in++
        if(hasty)go(30)
        else{
          // Three and a half seconds are what it takes to see where one is.
          let k=0
          while(k<210&&outside.active){v.step();k++}
          if(!outside.active)tell('door',`the key that led in is still down, and ${(k/60).toFixed(1)} s later it has led home again, through the frame of the way back`)
        }
        if(outside.active)outside.home()
        const at=pose(),there={x:at.x,z:at.z,room:place.room(at.x,at.z),where:'both'}
        // They face the room, so the way is ahead of them.
        if(outside.active||!c.flood.known(at.x,at.z))tell('through','the way home ends where the museum has no floor',there)
        else if(go(150,['KeyW'])<1.5)tell('trapped','whoever is brought home cannot walk on into the room',there)
        else n.home++
        if(hasty&&!await outside.into(id))tell('door','whoever comes home while the photograph still covers the view finds all of them shut from then on',there)
      }
      // The next one begins afresh.
      if(outside.active)outside.home()
      if(views.match)views.act()
      v.dispose()
    }
    beyond.lively=false
  }
  return n
}

// In and out of every crater nearby, eight ways, walking and hurrying.
export function slopes(c){
  const {place,pace}=c,{craters,normal}=place.world.ground,n={...sum(),craters:0,steepest:0}
  let worst={deg:0}
  for(const [i,o] of craters.entries()){
    if(o.d<3||o.depth<.35||Math.hypot(o.x,o.z)>90)continue
    n.craters++
    for(let k=0;k<8;k++)for(const keys of [['KeyW'],['KeyW','ShiftLeft']]){
      const item={i,k,fast:keys.length>1}
      if(!c.wanted(item))continue
      const a=k*Math.PI/4,seconds=o.d*1.5/(item.fast?pace.hurry:pace.walk)+2
      send(c,'slopes',item,{x:o.x,z:o.z,yaw:a},[{n:steps(seconds),keys},{n:steps(.6)},{n:steps(seconds),keys:[keys.length>1?'ShiftLeft':'',"KeyS"].filter(Boolean)}],n)
    }
    for(let r=0;r<=o.d*.75;r+=.25)for(let k=0;k<24;k++){
      const x=o.x+Math.sin(k*Math.PI/12)*r,z=o.z+Math.cos(k*Math.PI/12)*r,deg=Math.acos(normal(x,z,[0,1,0],.3)[1])*180/Math.PI
      if(deg>worst.deg)worst={deg,x,z,name:o.name,d:o.d}
    }
  }
  n.steepest=worst.deg
  // Loose soil on the Moon lies at 35 degrees at most. Nobody walks up that.
  if(worst.deg>33)c.tell({kind:'slope',text:`the ground rises at ${worst.deg.toFixed(0)}° here, and one walks straight up it. The crater is ${worst.d.toFixed(1)} m wide`,x:worst.x,z:worst.z,room:place.room(),plan:'slopes',item:{}})
  return n
}

// Straight on in thirty-six directions. The near relief gives way to the far one
// after about a hundred metres, and the far one ends after four kilometres.
export function far(c){
  const {place}=c,n=sum()
  for(let k=0;k<36;k++)for(const [from,seconds] of [[92,40],[3990,90]]){
    const item={k,from}
    if(!c.wanted(item))continue
    const a=k*Math.PI/18,x=Math.sin(a)*from,z=Math.cos(a)*from
    send(c,'far',item,{x,z,yaw:heading(x,z)},[{n:steps(seconds),keys:['KeyW','ShiftLeft']}],n)
  }
  return n
}

// Stones that reach to the knee or higher, and that a visitor walks through.
export function stones(c){
  const {place,flood}=c,{stones:all,ground}=place.world,through=[],n={stones:0,through:0}
  for(const s of all.within(0,0,()=>45,.3)){
    const high=all.top(s)-ground.height(s.x,s.z)
    if(high<.3)continue
    n.stones++
    // From one side to the other, straight over the middle of it.
    const [x,z]=flood.walk.push(s.x-s.d*.5-.4,s.z,s.d*.5+.4,0)
    if(Math.hypot(x-s.x,z-s.z)<.05)through.push({s,high})
  }
  n.through=through.length
  through.sort((a,b)=>b.high-a.high)
  if(through.length){
    const {s,high}=through[0]
    c.tell({kind:'stone',text:`a stone ${s.d.toFixed(2)} m wide that stands ${high.toFixed(2)} m out of the soil does not stop anybody. Within 45 m there are ${through.length} that reach over the knee`,x:s.x,z:s.z,room:place.room(),plan:'stones',item:{}})
  }
  return n
}

// At every hour of the mission: what has come since is walked round, leapt at
// and looked at. Then somebody stands right where it comes down while the clock
// turns. What stands at the hour of the photograph has had its turn before.
export function hours(c){
  const {place}=c,n={...sum(),clocks:0,things:0,under:0},now=place.clock,done=new Set()
  const name=o=>[o.part,o.id,...[o.x,o.z,...o.from?.length?o.from:[],...o.to??[]].map(v=>v?.toFixed(2))].join(),fresh=list=>list.filter(o=>!done.has(name(o)))
  const add=m=>{for(const k in m)if(typeof m[k]==='number')n[k]=(n[k]??0)+m[k]}
  for(const o of [...place.solids(),...place.spots()])done.add(name(o))
  let before=now
  try{
    for(const [h,t] of place.clocks.entries()){
      place.time(t)
      const solids=fresh(place.solids()),notes=fresh(place.spots()),all=[...solids,...notes].map(o=>({o,x:place.where(o)[0],z:place.where(o)[1]}))
      for(const o of [...solids,...notes])done.add(name(o))
      n.clocks++;n.things+=solids.length
      const inner=(g,sub,more)=>({...c,...more,tell:f=>c.tell({...f,plan:'hours',item:sub==='look'?{h,g,sub}:{h,g,sub,of:f.item}}),wanted:of=>c.wanted({h,g,sub,of})})
      if(all.length){
        const things=sight(place)
        for(const [g,group] of clusters(all,3).entries()){
          const [x,z]=middle(group),wide=Math.max(...group.map(p=>Math.hypot(p.x-x,p.z-z)+(p.o.r??0)))+2.2,within=(u,v)=>Math.hypot(u-x,v-z)<wide
          const here={...place,part:[x-wide,z-wide,x+wide,z+wide],within,solids:()=>solids.filter(o=>group.some(p=>p.o===o)),spots:()=>notes.filter(o=>group.some(p=>p.o===o))}
          // People come in from where the most room is.
          const all=place.solids(),room=([u,v])=>Math.min(...all.map(o=>place.gap(o,u,v)))
          here.entrances=[Array.from({length:24},(q,k)=>[x+Math.sin(k*Math.PI/12)*(wide-.4),z+Math.cos(k*Math.PI/12)*(wide-.4)]).sort((a,b)=>room(b)-room(a))[0]]
          const flood=spreads(here,{grid:c.flood.grid,within}),more={place:here,flood,things}
          add(spots(inner(g,'spots',more)))
          if(!here.solids().length)continue
          if(c.wanted({h,g,sub:'look'}))look(inner(g,'look',more))
          add(walls(inner(g,'walls',{...more,apart:.8})));add(leaps(inner(g,'leaps',{...more,tries:12})));add(landings(inner(g,'landings',{...more,all})))
          for(const [i,o] of here.solids().entries())for(let k=0;k<4;k++){
            const item={h,g,sub:'under',i,k},[u,v]=place.where(o)
            if(!c.wanted(item))continue
            n.under++
            place.time(before)
            send({...c,flood:null,things},'hours',item,{x:u+(k%2)*.1,z:v+(k>>1)*.1,yaw:k*1.7+.4},[{n:60},{n:90,clock:t},{n:240,keys:['KeyW']}],n)
            place.time(t)
          }
        }
      }
      before=t
    }
  }finally{place.time(now)}
  return n
}

// Can everything that has something to say be reached, or at least be seen?
export function spots(c){
  const {place,flood,things,seed}=c,n={spots:0,reached:0,seen:0,outside:0},{cells}=flood,roll=dice(seed*31)
  const views=Array.from({length:500},()=>cells[Math.floor(roll()*cells.length)])
  for(const o of place.spots()){
    n.spots++
    if(!flood.covers(o.x,o.z)){n.outside++;continue}
    const say=(kind,text)=>c.tell({kind,text:`"${o.name??o.id}" of ${o.part} ${text}`,x:o.x,z:o.z,room:place.room(),plan:'spots',item:{id:o.id}})
    const near=cells.map(q=>[Math.hypot(q.x-o.x,q.z-o.z),q]).sort((a,b)=>a[0]-b[0]).slice(0,60),y=o.y??place.level(o.x,o.z)
    // From here the eye gets to it, or to within its own radius.
    const seen=q=>{
      const h=place.level(q.x,q.z)+EYE,hit=things.hit(q.x,h,q.z,o.x,y,o.z)
      return !hit||(1-hit.at)*Math.hypot(o.x-q.x,y-h,o.z-q.z)<Math.max(.25,o.r??0)
    }
    if(near[0][0]<2.6||near[0][0]<(o.r??0)+1.6)n.reached++
    else say('errand',`is out of reach. Nobody gets closer than ${near[0][0].toFixed(1)} m`)
    if(near.some(([,q])=>seen(q))||views.some(seen))n.seen++
    else say('hidden',`is hidden from ${views.length} places all round and from the ${near.length} nearest`)
  }
  return n
}

// Through the photograph and back, on the museum's own floor: nine angles, three
// speeds, the middle and both sides. Then a few who dawdle about in front of it.
// The museum may be older than the Moon behind it.
export function doorway(c){
  const {place,pace,seed,flood:ground}=c,{outside,door,beyond}=place,[px,pz]=place.print,n={runs:0,out:0,back:0,crossed:0,hours:0,worst:0}
  const top=Math.max(pace.hurry,beyond.pace.hurry)*1.35+.3
  // Watches one visitor on both sides. The threshold gives a place another
  // name, but nobody may move by it.
  function walk(item,start,words){
    const v=visitor(place,start)
    let last=v.body.pose(),t=0,fast=0,off=false
    const tell=(kind,text,p=last)=>{
      off=true
      const on=outside.active
      c.tell({kind,text:`${text} (${words})`,x:p.x,z:p.z,room:on?beyond.room():place.room(p.x,p.z),where:on?'moon':'both',second:t,plan:'doorway',item})
    }
    return {v,tell,get pose(){return last},get wrong(){return off},end(){n.hours+=t/3600;v.dispose()},
      go(steps,keys,until=()=>false,left=0,up=0,axes){
        v.hold(keys,axes)
        for(let i=0;i<steps&&!off;i++){
          const out=outside.active
          v.look(left,up);v.step();t+=v.dt
          const p=v.body.pose(),crossed=out!==outside.active,at=crossed?carry(out?door.leave:door.enter,last):last,moved=Math.hypot(p.x-at.x,p.z-at.z)
          if(!Number.isFinite(p.x+p.y+p.z)){tell('nan','a number of the pose is not a number');break}
          n.worst=Math.max(n.worst,moved);n.crossed+=crossed
          fast=moved>top*v.dt?fast+v.dt:0
          if(moved>LIMITS.jump)tell('thrown',`moved ${moved.toFixed(2)} m in one step${crossed?' over the threshold':''}, to (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`)
          else if(fast>.2)tell('thrown',`goes on at ${(moved/v.dt).toFixed(1)} m/s after the threshold`,p)
          last=p
          if(!off&&!outside.active&&!place.niche(p.x,p.z)&&!ground.known(p.x,p.z))tell('through','stands where the museum has no floor')
          if(until())return true
        }
        return !off&&until()
      }}
  }
  const facing=(p,to)=>wrap(heading(to.x-p.x,to.z-p.z)-p.yaw)
  for(let k=-4;k<=4;k++)for(const [name,keys] of [['crouch',['KeyC']],['walk',[]],['hurry',['ShiftLeft']]])for(const side of [0,-1.7,1.7]){
    const item={k,name,side}
    if(!c.wanted(item))continue
    const a=k*Math.PI/12,x=px+side,q=ground.near(x-Math.sin(a)*3.2,pz+Math.cos(a)*3.2+.64)
    if(!q)continue
    n.runs++
    const w=walk(item,{x:q.x,z:q.z,yaw:heading(x-q.x,pz-q.z)},`${k*15}°, ${name}, ${side} m beside the middle`),slow=name==='crouch'?2.4:1
    if(w.go(660*slow,['KeyW',...keys],()=>outside.active)){
      n.out++
      w.go(150,['KeyW',...keys])
      // Turn round on the spot and walk back into the frame.
      const back=carry(door.enter,{x,z:pz})
      for(let i=0;i<2;i++)w.go(60,[],undefined,facing(w.pose,back)/60)
      if(w.go(720*slow,['KeyW',...keys],()=>!outside.active)){w.go(90*slow,['KeyW',...keys]);if(!w.wrong)n.back++}
      else if(!w.wrong)w.tell('door','there is no way back through the frame')
    // Whoever slides along the wall is past the print before it has opened.
    }else if(!w.wrong&&Math.abs(w.pose.x-px)<1.9)w.tell('door',`still in the museum, although the photograph is ${(outside.open*100).toFixed(0)} % open`)
    w.end()
  }
  for(let k=0;k<(c.dawdlers??12);k++){
    const item={k}
    if(!c.wanted(item))continue
    const roll=dice(seed*517+k),goals=[],q=ground.near(px-1+roll()*2,pz+1.5+roll())??ground.cells[0]
    const w=walk(item,{x:q.x,z:q.z,yaw:roll()*6.28},'dawdling about')
    for(const p of stroll(w.v,roll,{minutes:3,goals,closer:'KeyF'})){
      // Whatever they do, the frame draws them on.
      goals.splice(0,9,...[-1.8,-.9,0,.9,1.8].map(s=>outside.active?carry(door.enter,{x:px+s,z:pz+.6}):{x:px+s,z:pz-.6}))
      w.go(p.n,p.keys??[],undefined,p.left,p.up,p.axes)
      if(w.wrong)break
    }
    n.runs++
    w.end()
  }
  return n
}
const carry=(m,{x,y=0,z})=>({x:m[0]*x+m[4]*y+m[8]*z+m[12],z:m[2]*x+m[6]*y+m[10]*z+m[14]})

// A few visitors with everything switched on: parts, words, radio and all keys.
// What breaks in there reaches the console of a visitor, or worse. Each begins
// at the first hour, with the key that turns the clock back.
export function visit(c){
  const {place,flood,seed}=c,n=sum(),now=place.clock
  place.lively=true
  try{
    for(let k=0;k<(c.visits??4);k++){
      const item={k}
      if(!c.wanted(item))continue
      const roll=dice(seed*131+k),q=flood.cells[Math.floor(roll()*flood.cells.length)],parts=[]
      for(let i=0;i<9;i++)parts.push({n:2,keys:['BracketLeft']},{n:2})
      parts.push({n:130})
      for(let i=0;i<70;i++)parts.push({n:steps(.3+roll()*3),keys:[['KeyW'],['KeyW','ShiftLeft'],['KeyF'],['KeyE'],['BracketRight'],['BracketRight'],['BracketLeft'],['KeyQ'],['KeyW','Space'],['KeyF','Space'],['KeyA'],[]][Math.floor(roll()*12)],left:(roll()-.5)*.03,up:(roll()-.5)*.006})
      send(c,'visit',item,{x:q.x,z:q.z,yaw:roll()*6},parts,n)
    }
  }finally{place.lively=false;place.time(now)}
  return n
}
