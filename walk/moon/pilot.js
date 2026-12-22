// Eagle in the visitor's own hands. The rules are those of the program with which
// Armstrong landed (P66): one click of a switch changes the descent by one foot a
// second, and the computer sets the engine so that the descent stays as asked. The
// stick is easier than his: the ship comes back upright when it is let go. His kept
// the lean that it had (Don Eyles, Tales from the Lunar Module Guidance Computer).
// Leaning is the only way to gain speed over the ground, and the only way to lose
// it. The numbers of the start are those of the second at which he took over.
import {GRAVITY as G,clamp} from './frame.js'
import {flight,FEET,LAST} from './landing.js'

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

// 'height' gives the ground at x, z. 'stones' lists what lies within reach.
export function createPilot({height,stones=()=>[],takeover=TAKEOVER,last=LAST}){
  const from=flight(takeover),floor=height(0,0)
  // x: metres east of the place where Eagle landed. y: metres of the feet above it.
  const s={x:from.togo,z:0,y:from.height,vx:-from.forward,vz:0,vy:-from.down,lean:from.lean,roll:0,wl:0,wr:0,
    rate:Math.round(from.down/FEET)*FEET,left:last-takeover,seconds:0,thrust:1,contact:false,stopped:false,down:false,since:0}
  const track=[[s.x,s.z,s.y]]
  let result=null,noted=0
  const ground=()=>height(s.x,s.z)-floor
  // The four feet, west and east, north and south.
  const feet=(X=s.x,Z=s.z)=>[[-LEG,0],[LEG,0],[0,-LEG],[0,LEG]].map(([x,z])=>height(X+x,Z+z)-floor)
  // What the legs would find at a place: how far the plain under them tips, in
  // degrees, and the largest boulder among them, in metres.
  function site(x,z){
    const [w,e,n,o]=feet(x,z),slope=Math.atan(Math.hypot(e-w,o-n)/(2*LEG))*180/Math.PI
    // The legs could stand on a stone two feet high (Kelly, see docs/tranquility.md).
    const boulder=stones(x,z,LEG+.6).reduce((most,q)=>q.d*q.tall*(1-q.sunk)>2*FEET?Math.max(most,q.d):most,0)
    return {slope,boulder,fit:slope<=LIMITS.slope&&!boulder}
  }
  function touch(){
    const over=Math.hypot(s.vx,s.vz),down=-s.vy,here=site(s.x,s.z)
    // The blue lamp was the sign to stop the engine. At the ground it is done for you.
    s.down=s.stopped=true;s.thrust=0
    result={x:s.x,z:s.z,far:Math.hypot(s.x,s.z),down,over,slope:here.slope,boulder:here.boulder,left:Math.max(0,s.left),seconds:s.seconds,
      good:down<=LIMITS.down&&over<=LIMITS.over&&here.fit}
    s.vx=s.vy=s.vz=0
  }
  // One sixtieth of a second. fore and right: -1 to 1. Forward is west.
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
      s.vx+=push*Math.sin(s.lean)*STEP;s.vz-=push*Math.sin(s.roll)*STEP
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
    get forward(){return -s.vx},get right(){return -s.vz},get descent(){return -s.vy},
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
