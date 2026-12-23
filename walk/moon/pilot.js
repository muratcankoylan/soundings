// Eagle in the visitor's own hands. The rules are those of the program with which
// Armstrong landed (P66): one click of a switch changes the descent by one foot a
// second, and the computer sets the engine so that the descent stays as asked. The
// stick is easier than his: the ship comes back upright when it is let go. His kept
// the lean that it had (Don Eyles, Tales from the Lunar Module Guidance Computer).
// Leaning is the only way to gain speed over the ground, and the only way to lose
// it. The numbers of the start are those of the second at which he took over.
import {GRAVITY as G,clamp,smooth,toward} from './frame.js'
import {flight,FEET,LAST,CONTACT,STOP} from './landing.js'
import {before} from './scour.js'
import {HEADING} from './lander.js'

export const TAKEOVER=369806.6 // 'At 400 feet, down at 9.'
const FEELERS=1.73             // metres from the feet to the ends of the probes
const LEG=4.7                  // metres from the middle to each foot
const TILT=15*Math.PI/180,TURN=9*Math.PI/180 // farthest lean, and how fast
// What the legs were built for: ten feet a second straight down and four to the
// side (Thomas J. Kelly, who led the design, NASA oral history, 19 September 2000,
// https://www.nasa.gov/wp-content/uploads/2025/08/kellytj-9-19-00.pdf), on ground that
// slopes no more than twelve degrees (NASA, 'Apollo 11 Lunar Module Touchdown
// Dynamics', https://ntrs.nasa.gov/citations/20260000331). Kelly also names boulders
// two feet high. Eagle itself came down at 0.55 metres a second, and 0.67 sideways.
export const LIMITS={down:10*FEET,over:4*FEET,slope:12}
// How far the middle of Eagle came down below the plane through the ground at its four
// feet. The legs gave way, and the feet sank in.
const GIVE=.17
// The rim of the engine bell: how far above that plane it hangs, and how wide it is. The
// bell was made so thin that it would crumple on a boulder or a rise of the ground and not
// tip the ship (https://enginehistory.org/Rockets/RPE09.42/RPE09.42.shtml).
const RIM={over:.592-GIVE,wide:.75}

// The way over the ground, as it was. Height and speed are what Aldrin read out loud
// (landing.js). Three more things are known. ‘Drifting to the right a little’, he said a
// quarter of a minute before the first probe touched. The trench of that probe shows that
// Eagle then slid .53 metres to the east and 2.65 to the south (scour.js). And in the
// photographs it stands 14.6 degrees to the left of its way (lander.js). When it turned,
// nobody wrote down. So the curves between these numbers are rebuilt.
const SIDE=369915,BACK=369903,WEST=270,END=STOP+.3
// From rest to a place p and a speed v in L seconds, without a jolt: place, speed and
// what changes the speed.
const bend=(p,v,L)=>t=>{
  const u=clamp(t/L,0,1),a=10*p-4*v*L,b=7*v*L-15*p,c=6*p-3*v*L
  return [u**3*(a+u*(b+u*c)),u*u*(3*a+u*(4*b+u*5*c))/L,u<1?u*(6*a+u*(12*b+u*20*c))/L/L:0]
}
const slide=before.map(v=>-v/(STOP-CONTACT)),there=flight(CONTACT)
const east=bend(before[0]-there.togo,slide[0]+there.forward,CONTACT-BACK),south=bend(before[1],slide[1],CONTACT-SIDE)
// The table of landing.js has a corner every two seconds. No ship leans in corners.
const easy=t=>{let sum=0;for(let i=-3;i<4;i++)sum+=Math.tan(flight(t+i*.12).lean);return sum/7}
// Where Eagle was at a second of the mission. x is east and z south of the place where it
// stands now, with their speeds. Its one engine moves it, so it leans as the speeds ask.
export function course(t){
  const f=flight(t),heading=WEST+(HEADING-WEST)*bend(1,0,CONTACT-SIDE)(t-SIDE)[0],[fx,fz]=toward(heading),[rx,rz]=toward(heading+90)
  let x,z,vx,vz,ax=easy(t),az=0
  if(t<CONTACT){
    const [e,ve,ae]=east(t-BACK),[s,vs,as]=south(t-SIDE)
    x=f.togo+e;z=s;vx=ve-f.forward;vz=vs;ax+=ae/G;az=as/G
  }else{
    // The feet stop it within half a second.
    const u=clamp((t-END+.6)/.6,0,1),left=t<END-.6?END-.3-t:.6*(.5-u+u**3-u**4/2),go=1-smooth(0,1,u)
    x=-slide[0]*left;z=-slide[1]*left;vx=slide[0]*go;vz=slide[1]*go
  }
  return {x,z,vx,vz,height:f.height,down:f.down,heading,forward:vx*fx+vz*fz,right:vx*rx+vz*rz,lean:Math.atan(-ax*fx-az*fz),roll:Math.atan(ax*rx+az*rz)}
}

// 'height' gives the ground at x, z. 'stones' lists what lies within reach.
export function createPilot({height,stones=()=>[],takeover=TAKEOVER,last=LAST}){
  const from=course(takeover),floor=height(0,0),[fx,fz]=toward(from.heading),[rx,rz]=toward(from.heading+90)
  // x: metres east of the place where Eagle landed. y: metres of the feet above it. The
  // ship goes on looking where it looked: west, or a little to the left of it.
  const s={x:from.x,z:from.z,y:from.height,vx:from.vx,vz:from.vz,vy:-from.down,heading:from.heading,lean:from.lean,roll:from.roll,wl:0,wr:0,
    rate:Math.round(from.down/FEET)*FEET,left:last-takeover,seconds:0,thrust:1,contact:false,stopped:false,down:false,since:0}
  const track=[[s.x,s.z,s.y]]
  let result=null,noted=0
  const ground=(x=s.x,z=s.z)=>height(x,z)-floor
  // The four feet: in front, behind, on the right and on the left.
  const feet=(X=s.x,Z=s.z)=>[[fx,fz],[-fx,-fz],[rx,rz],[-rx,-rz]].map(([x,z])=>height(X+x*LEG,Z+z*LEG)-floor)
  // What the legs would find at a place: how far the plain under them tips, in
  // degrees, and the largest boulder among them, in metres.
  function site(x,z){
    const [f,b,r,l]=feet(x,z),slope=Math.atan(Math.hypot(b-f,l-r)/(2*LEG))*180/Math.PI
    // The legs could stand on a stone two feet high (Kelly, see docs/tranquility.md).
    const boulder=stones(x,z,LEG+.6).reduce((most,q)=>q.d*q.tall*(1-q.sunk)>2*FEET?Math.max(most,q.d):most,0)
    return {slope,boulder,fit:slope<=LIMITS.slope&&!boulder}
  }
  // How far the ground, or a stone on it, stands up into the engine bell of a ship at rest.
  function bell(x,z){
    const [f,b,r,l]=feet(x,z),mean=(f+b+r+l)/4,over=(X,Z,y)=>{
      const dx=X-x,dz=Z-z;return y-mean-(dx*fx+dz*fz)*(f-b)/(2*LEG)-(dx*rx+dz*rz)*(r-l)/(2*LEG)-RIM.over
    }
    let most=over(x,z,ground(x,z))
    for(let i=0;i<8;i++){const X=x+RIM.wide*Math.cos(i*Math.PI/4),Z=z+RIM.wide*Math.sin(i*Math.PI/4);most=Math.max(most,over(X,Z,ground(X,Z)))}
    for(const q of stones(x,z,RIM.wide))if(Math.hypot(q.x-x,q.z-z)<RIM.wide)most=Math.max(most,over(q.x,q.z,ground(q.x,q.z)+q.d*q.tall*(1-q.sunk)))
    return Math.max(0,most)
  }
  function touch(){
    const over=Math.hypot(s.vx,s.vz),down=-s.vy,here=site(s.x,s.z),[f,b,r,l]=feet()
    // It comes to rest on the plane through its four feet.
    s.stand={lean:Math.atan((f-b)/(2*LEG)),roll:Math.atan((l-r)/(2*LEG)),height:(f+b+r+l)/4-GIVE}
    // The blue lamp was the sign to stop the engine. At the ground it is done for you.
    s.down=s.stopped=true;s.thrust=0
    result={x:s.x,z:s.z,far:Math.hypot(s.x,s.z),down,over,slope:here.slope,boulder:here.boulder,bell:bell(s.x,s.z),left:Math.max(0,s.left),seconds:s.seconds,
      good:down<=LIMITS.down&&over<=LIMITS.over&&here.fit}
    s.vx=s.vy=s.vz=0
  }
  // One sixtieth of a second. fore and right: -1 to 1.
  const STEP=1/60
  function tick(fore,right){
    s.seconds+=STEP;++s.since
    if(s.down)return
    // Sixteen little rockets turn the ship. It takes a moment to start and to stop.
    const lean=-fore*TILT,roll=right*TILT
    const chase=(now,rate,want)=>{const pull=clamp((want-now)*2.2,-TURN,TURN);return rate+(pull-rate)*Math.min(1,STEP*5)}
    s.wl=chase(s.lean,s.wl,s.stopped?s.lean:lean);s.wr=chase(s.roll,s.wr,s.stopped?s.roll:roll)
    s.lean+=s.wl*STEP;s.roll+=s.wr*STEP
    if(!s.stopped){
      const lift=G+clamp((-s.rate-s.vy)*1.1,-1.1,1.5),push=Math.min(lift/Math.cos(s.lean)/Math.cos(s.roll),G*2.1)
      s.thrust=push/G
      s.vy+=(push*Math.cos(s.lean)*Math.cos(s.roll)-G)*STEP
      const back=push*Math.sin(s.lean)*STEP,side=push*Math.sin(s.roll)*STEP
      s.vx+=rx*side-fx*back;s.vz+=rz*side-fz*back
      // The control room counted the seconds by how hard the engine worked.
      s.left-=STEP*s.thrust
    }else{s.thrust=0;s.vy-=G*STEP}
    s.x+=s.vx*STEP;s.y+=s.vy*STEP;s.z+=s.vz*STEP
    const low=Math.max(ground(),...feet())
    if(!s.contact&&s.y-low<=FEELERS){s.contact=true;s.since=0}
    if(s.y<=low){s.y=low;touch()}
    if(s.seconds-noted>.5){noted=s.seconds;track.push([+s.x.toFixed(1),+s.z.toFixed(1),+s.y.toFixed(1)])}
  }
  let rest=0
  return {
    state:s,track,
    get result(){return result},
    // Metres of the feet above the ground right below.
    get height(){return s.y-ground()},
    get forward(){return s.vx*fx+s.vz*fz},get right(){return s.vx*rx+s.vz*rz},get descent(){return -s.vy},
    get spent(){return s.left<=0&&!s.contact},
    // One click of the switch: up slows the descent, down makes it faster.
    click(n){if(!s.contact&&!(n<0&&s.rate>=16*FEET))s.rate=clamp(s.rate-n*FEET,-6*FEET,16*FEET);return s.rate/FEET},
    stop(){if(s.contact)s.stopped=true},
    // Where the ship would come down if nothing were changed, and whether it could
    // stand there. Null while it does not sink.
    ahead(){
      const h=s.y-ground(),t=-s.vy>.15?Math.min(60,h/-s.vy):null;if(t===null)return null
      const x=s.x+s.vx*t,z=s.z+s.vz*t;return {x,z,seconds:t,...site(x,z)}
    },
    update(dt,{fore=0,right=0}={}){
      rest=Math.min(rest+dt,.25)
      while(rest>=STEP-1e-9){rest-=STEP;tick(clamp(fore,-1,1),clamp(right,-1,1))}
      return s
    }
  }
}
