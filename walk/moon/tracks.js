// The crew's footprints. The archive knows where the two of them were and when.
// Only the prints that a photograph shows could be measured (bootprints.js). Those
// between them are made here, and the label on them says so. The same prints
// appear for everybody.
import {dice} from './frame.js'
import {kinds} from './prints.js'

// Nobody walked under the lander: whoever wanted to reach the other side went
// round its feet.
export const RING=5.6
const whole=Math.PI*2

// The way from one place to another as a list of points.
export function way([ax,az],[bx,bz],ring=RING){
  const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),ra=Math.hypot(ax,az),rb=Math.hypot(bx,bz)
  if(l<.01)return [[ax,az]]
  const k=-(ax*dx+az*dz)/(l*l)
  if(k<=0||k>=1||Math.hypot(ax+dx*k,az+dz*k)>=ring)return [[ax,az],[bx,bz]]
  // Along a tangent to the ring, round it the short way, and off it again.
  const a=Math.atan2(az,ax),turn=((Math.atan2(bz,bx)-a)%whole+whole*1.5)%whole-Math.PI,s=turn<0?-1:1
  const off=r=>r>ring?Math.acos(ring/r):0
  const from=a+s*off(ra),sweep=Math.abs(turn)-off(ra)-off(rb)
  if(sweep<=0)return [[ax,az],[bx,bz]]
  const n=Math.ceil(sweep/.22),round=Array.from({length:n+1},(_,i)=>[Math.cos(from+s*sweep*i/n)*ring,Math.sin(from+s*sweep*i/n)*ring])
  return [[ax,az],...round,[bx,bz]]
}
// Where the corners of a way are known, it has these and no others.
const route=(a,b)=>b.via?[[a.x,a.z],...b.via,[b.x,b.z]]:way([a.x,a.z],[b.x,b.z])
const long=points=>{let l=0;for(let i=1;i<points.length;i++)l+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);return l}
// When somebody left a place: as it is known, or as late as their pace allows.
const leaves=(stop,next,length,speed)=>next?Math.max(stop.t,stop.until!==undefined?Math.min(stop.until,next.t):next.t-length/(next.speed??speed)):stop.until??stop.t+20

// Where somebody was at one second, which of the stops that belongs to, and
// whether they were on their way to it. Null before the first and after the last.
export function whereabouts(stops,time,{speed=.75}={}){
  const i=stops.findLastIndex(s=>s.t<=time);if(i<0)return null
  const stop=stops[i],next=stops[i+1]
  if(!next)return time<=leaves(stop)?{x:stop.x,z:stop.z,stop,moving:false}:null
  const points=route(stop,next),length=long(points),leave=leaves(stop,next,length,speed)
  if(time<=leave||length<.01)return {x:stop.x,z:stop.z,stop,moving:false}
  let left=length*(time-leave)/(next.t-leave)
  for(let j=1;j<points.length;j++){
    const [px,pz]=points[j-1],[qx,qz]=points[j],part=Math.hypot(qx-px,qz-pz)
    if(left<=part||j===points.length-1){const f=part?Math.min(1,left/part):1;return {x:px+(qx-px)*f,z:pz+(qz-pz)*f,stop:next,moving:true}}
    left-=part
  }
}

// Who sees a stone sets his foot beside it: so far across his way and along it.
const BESIDE=[[0,.08],[0,-.08],[.07,0],[-.07,0],[0,.16],[0,-.16],[.07,.12],[-.07,.12],[.07,-.12],[-.07,-.12]]

// 'stops' are places in the order of time: t in mission seconds, x and z, how
// far the work there spread (wide), and how fast and with what stride somebody
// came to it. Between two stops they walk, and at a stop they shuffle about.
// 'free' says whether anybody can have stepped there at that second, and 'even'
// whether a sole finds no stone there.
export function tracks(stops,{seed=1,speed=.75,pace=.62,every=6.5,free=()=>true,even=()=>true}={}){
  const roll=dice(seed),bell=()=>(roll()+roll()+roll())/1.5-1,out=[]
  let side=1
  const put=(x,z,yaw,time,deep=.45,going=0)=>{
    side=-side
    const c=Math.cos(yaw),n=Math.sin(yaw),wide=side*(.10+.025*bell())
    const p={x:x+c*wide,z:z-n*wide,yaw:yaw+.09*bell()-side*.10,side,deep:Math.max(.15,Math.min(1,deep+.16*bell())),kind:kinds.crew,time,going}
    const foot=even(p)?p:BESIDE.map(([a,b])=>({...p,x:p.x+c*a-n*b,z:p.z-n*a-c*b})).find(even)
    if(foot&&free(foot))out.push(foot)
  }
  stops.forEach((stop,i)=>{
    const next=stops[i+1],points=next&&route(stop,next),length=next?long(points):0
    const leave=leaves(stop,next,length,speed)
    // At work: small steps round the place, seldom far from it.
    const wide=stop.wide??.7,busy=leave-stop.t,n=Math.min(stop.most??160,Math.floor(busy/every))
    for(let j=0;j<n;j++){
      const r=Math.abs(bell())*wide*1.5,a=roll()*whole,x=stop.x+Math.cos(a)*r,z=stop.z+Math.sin(a)*r
      // Mostly they face what they are working on.
      const yaw=roll()<.7?Math.atan2(x-stop.x,z-stop.z):roll()*whole
      put(x,z,yaw,stop.t+busy*(j+roll())/n)
    }
    if(!next||length<.4)return
    const stride=next.pace??pace,time=next.t-leave
    let done=stride*.5,i0=1,gone=0
    while(done<length){
      let [px,pz]=points[i0-1],[qx,qz]=points[i0],part=Math.hypot(qx-px,qz-pz)
      while(done-gone>part&&i0<points.length-1){gone+=part;i0++;[px,pz]=points[i0-1];[qx,qz]=points[i0];part=Math.hypot(qx-px,qz-pz)}
      const f=(done-gone)/part,sway=.07*bell()
      const yaw=Math.atan2(px-qx,pz-qz)
      put(px+(qx-px)*f+Math.cos(yaw)*sway,pz+(qz-pz)*f-Math.sin(yaw)*sway,yaw,leave+time*done/length,.42+.2*Math.max(0,(next.speed??speed)-.8),length/time)
      done+=stride*(1+.10*bell())
    }
  })
  return out.sort((a,b)=>a.time-b.time)
}
