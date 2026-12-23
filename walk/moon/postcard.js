// A visitor's own photograph as a link. The ground, the light and everything that
// stands here are worked out from the same numbers on every computer. So the picture
// itself need not travel. Twenty letters say where the camera stood, which way it
// looked and at which second. Whoever opens the link has the photograph made on
// their own machine, and can walk into it.
import {clamp,LANDING,LIFTOFF} from './frame.js'
import {OWN} from './magazine.js'

export const ID='for-you'
const SINCE=360000 // 100:00:00, before Eagle came down
const DONE=LIFTOFF+3600,LAST=4117e6 // an hour after the departure, and the end of the year 2099
const FAR=300,quarter=Math.PI/2
// Heading, tilt and roll of a camera that looks along -z. First it turns, then it tilts.
export function angles([x,y,z,w]){
  const down=clamp(2*(y*z-w*x),-1,1),tilt=-Math.asin(down)
  if(Math.abs(down)>.9999995)return [Math.atan2(-2*(x*z-w*y),1-2*(y*y+z*z)),tilt,0]
  return [Math.atan2(2*(x*z+w*y),1-2*(x*x+y*y)),tilt,Math.atan2(2*(x*y+w*z),1-2*(x*x+z*z))]
}
export function turned(yaw,tilt,roll){
  const [a,b,c]=[tilt,yaw,roll].map(v=>[Math.sin(v/2),Math.cos(v/2)])
  return [a[0]*b[1]*c[1]+a[1]*b[0]*c[0],a[1]*b[0]*c[1]-a[0]*b[1]*c[0],a[1]*b[1]*c[0]-a[0]*b[0]*c[1],a[1]*b[1]*c[1]+a[0]*b[0]*c[0]]
}
// Fifteen bytes: tenths of a second, centimetres east and south, millimetres over
// the ground, and three angles. A later museum may know the ground better, and the
// camera still stands on it. A picture of our own days has a clock too large for that.
// It takes one byte more, counts whole seconds, and makes twenty-two letters.
export function pack({clock,position:[x,y,z],quaternion},ground){
  const late=clock>DONE,view=new DataView(new ArrayBuffer(late?16:15)),o=late?4:3,[yaw,tilt,roll]=angles(quaternion)
  const t=clamp(Math.round((clock-SINCE)*10),0,0xffffff),whole=(v,most)=>clamp(Math.round(v),-most,most)
  if(late)view.setUint32(0,clamp(Math.round(clock),0,LAST))
  else{view.setUint8(0,t>>16);view.setUint16(1,t&0xffff)}
  view.setInt16(o,whole(x*100,32767));view.setInt16(o+2,whole(z*100,32767))
  view.setUint16(o+4,clamp(Math.round((y-ground(x,z))*1000),0,65535))
  view.setInt16(o+6,whole(yaw/Math.PI*32767,32767));view.setInt16(o+8,whole(tilt/quarter*32767,32767));view.setInt16(o+10,whole(roll/Math.PI*32767,32767))
  return btoa(String.fromCharCode(...new Uint8Array(view.buffer))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
// A link can name no place farther out than this. Nobody stops who walks on.
export const reaches=([x,,z])=>Math.max(Math.abs(x),Math.abs(z))<=FAR
// Where that camera stood, like one of the crew's in poses.js. Null for anything
// that is not as many such letters.
export function unpack(text,ground){
  if(!/^[\w-]{20}(?:[\w-]{2})?$/.test(text??''))return null
  const raw=atob(text.replace(/-/g,'+').replace(/_/g,'/')),view=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer),late=raw.length>15,o=late?4:3
  const x=clamp(view.getInt16(o)/100,-FAR,FAR),z=clamp(view.getInt16(o+2)/100,-FAR,FAR)
  const t=late?clamp(view.getUint32(0),DONE,LAST):clamp(SINCE+(view.getUint8(0)<<16|view.getUint16(1))/10,LANDING+60,DONE)
  return {id:ID,own:true,name:'FOR YOU',t,position:[x,ground(x,z)+clamp(view.getUint16(o+4)/1000,.3,5),z],
    quaternion:turned(view.getInt16(o+6)/32767*Math.PI,view.getInt16(o+8)/32767*quarter,view.getInt16(o+10)/32767*Math.PI),...OWN}
}
