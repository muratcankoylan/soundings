// Tranquility Base in metres. x points east, y up and z south. The origin is
// the ground under the centre of the lander. The museum has its own frame, and
// a doorway carries the visitor from one to the other.
export const GRAVITY=1.622
export const RADIUS=1737400
export const SITE={lat:.67416,lon:23.47314}
// The skyline as a visitor sees it from the middle of the site, in degrees over the
// level: see ground.js. In the east the plain falls away. In the west a ridge stands
// close by, and the Sun is gone behind it four hours before an almanac would say so.
export const SKYLINE={east:-.39,west:2.04}
// Ground elapsed time in seconds. The clock started at liftoff in Florida.
export const time=(h,m=0,s=0)=>h*3600+m*60+s
export const parse=text=>typeof text==='number'?text:text.split(':').reduce((a,v)=>a*60+Number(v),0)
export const print=t=>{
  const s=Math.floor(t),two=v=>String(v).padStart(2,'0')
  return `${s/3600|0}:${two((s/60|0)%60)}:${two(s%60)}`
}
export const LANDING=time(102,45,40),HATCH=time(109,7,33),STEP=time(109,24,15),INSIDE=time(111,39,13),LIFTOFF=time(124,22,1)
// From a day after the crew has gone, nobody has stood there. A visitor who comes in
// our own time leaves no trace: no print, no dust, and every stone stays where it is.
export const GONE=LIFTOFF+86400
// What the museum has put here is on a layer that only the visitor's own eyes see,
// and no camera.
export const MUSEUM=4
export const ours=what=>{what.traverse(o=>o.layers.set(MUSEUM));return what}

// Compass bearing in degrees to a direction on the ground, and back.
export const bearing=(x,z)=>(Math.atan2(x,-z)*180/Math.PI+360)%360
export const toward=deg=>[Math.sin(deg*Math.PI/180),-Math.cos(deg*Math.PI/180)]
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// The same stones lie in the same places for everybody.
export function dice(seed){
  let a=seed>>>0
  return ()=>{
    a=a+0x6D2B79F5|0
    let t=Math.imul(a^a>>>15,1|a)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
