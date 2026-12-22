// The crew's footprints. The archive knows where the two of them were and when.
// Nobody has measured every print, so the prints between those places are made
// here, and the label on them says so. The same prints appear for everybody.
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
const long=points=>{let l=0;for(let i=1;i<points.length;i++)l+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);return l}

// 'stops' are places in the order of time: t in mission seconds, x and z, how
// far the work there spread (wide), and how fast and with what stride somebody
// came to it. Between two stops they walk, and at a stop they shuffle about.
export function tracks(stops,{seed=1,speed=.75,pace=.62,every=6.5,free=()=>true}={}){
  const roll=dice(seed),bell=()=>(roll()+roll()+roll())/1.5-1,out=[]
  let side=1
  const put=(x,z,yaw,time,deep=.45)=>{
    side=-side
    const c=Math.cos(yaw),n=Math.sin(yaw),wide=side*(.10+.025*bell())
    const p={x:x+c*wide,z:z-n*wide,yaw:yaw+.09*bell()-side*.10,side,deep:Math.max(.15,Math.min(1,deep+.16*bell())),kind:kinds.crew,time}
    if(free(p.x,p.z))out.push(p)
  }
  stops.forEach((stop,i)=>{
    const next=stops[i+1],points=next&&way([stop.x,stop.z],[next.x,next.z]),length=next?long(points):0
    const go=next?.speed??speed,leave=next?Math.max(stop.t,next.t-length/go):stop.until??stop.t+20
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
      put(px+(qx-px)*f+Math.cos(yaw)*sway,pz+(qz-pz)*f-Math.sin(yaw)*sway,yaw,leave+time*done/length,.42+.2*Math.max(0,(next.speed??speed)-.8))
      done+=stride*(1+.10*bell())
    }
  })
  return out.sort((a,b)=>a.time-b.time)
}
