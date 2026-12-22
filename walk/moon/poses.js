// Where photographs were taken: the place of the lens, its direction and its
// focal length, solved from what can be seen in each frame. See docs/tranquility.md.
//
// position is in the Moon's metres, quaternion turns a camera that looks along
// -z. focal and centre are in pixels of the scan, which is 1224 by 1280.
export const portrait={id:'as11-40-5903',t:398553,by:'A',position:[-4,1.5,3],quaternion:[0,0,0,1],focal:1255.4,centre:[587.6,637.6],width:1224,height:1280}
{
  // Provisional: twenty degrees down, six and a half to the side, bearing 250.
  const y=-250*Math.PI/360,x=-20.2*Math.PI/360,z=-6.6*Math.PI/360
  const [cx,sx,cy,sy,cz,sz]=[Math.cos(x),Math.sin(x),Math.cos(y),Math.sin(y),Math.cos(z),Math.sin(z)]
  portrait.quaternion=[sx*cy*cz+cx*sy*sz,cx*sy*cz-sx*cy*sz,cx*cy*sz-sx*sy*cz,cx*cy*cz+sx*sy*sz]
}
// Bearing of the middle of the picture in degrees.
export const azimuth=({quaternion:[x,y,z,w]})=>(Math.atan2(-2*(x*z+w*y),1-2*(x*x+y*y))*180/Math.PI+360)%360
// What a print of that photograph needs to become a window: how far from the
// eye it has the angles of the scene, and where the lens looked straight at it.
export const hung=({focal,centre:[cx,cy],width:w,height:h},wide)=>({distance:focal*wide/w,centre:[(cx-w/2)*wide/w,(h/2-cy)*wide/w]})

// How far in front of the visitor a photograph hangs in the air, in metres.
export const REACH=2.6
// The sheet that, seen from the lens, covers exactly what the photograph shows.
export function sheet({position:[px,py,pz],quaternion:[x,y,z,w],focal,centre:[cx,cy],width,height},distance=REACH){
  const k=distance/focal,a=(width/2-cx)*k,b=(cy-height/2)*k,c=-distance
  const u=2*(y*c-z*b),v=2*(z*a-x*c),s=2*(x*b-y*a)
  return {width:width*k,height:height*k,middle:[px+a+w*u+y*s-z*v,py+b+w*v+z*u-x*s,pz+c+w*s+x*v-y*u]}
}
// The crew's picture that was taken closest to one of the visitor's own.
export function nearest(list,{position:[x,y,z],quaternion:[a,b,c,d]}){
  let best=null
  for(const pose of list){
    const metres=Math.hypot(pose.position[0]-x,pose.position[2]-z),q=pose.quaternion
    const degrees=2*Math.acos(Math.min(1,Math.abs(q[0]*a+q[1]*b+q[2]*c+q[3]*d)))*180/Math.PI
    // A step aside changes a picture about as much as ten degrees do.
    const far=metres+degrees/10
    if(!best||far<best.far)best={pose,metres,degrees,far}
  }
  return best
}
// The second of the mission in which it was taken, and by whom: A is Neil
// Armstrong, B is Buzz Aldrin.
const shot=(id,t,by,position,quaternion,ring)=>({id,t,by,ring,position,quaternion,focal:1279.67,centre:[588,646],width:1224,height:1280})
export const poses=[
  shot('as11-40-5862',394795,'A',[-5.4997,1.6617,2.1125],[0.167099,-0.502816,0.094212,0.842839]),
  shot('as11-40-5863',394825,'A',[-5.2039,1.6862,4.3384],[0.164071,-0.281866,0.045803,0.944211]),
  shot('as11-40-5866',394915,'A',[-6.7449,1.5762,4.3128],[0.117898,-0.355692,0.03561,0.926453]),
  shot('as11-40-5869',394992,'A',[-5.8768,1.456,5.1272],[-0.02631,-0.158886,-0.054291,0.985452]),
  shot('as11-40-5872',396212,'A',[-10.9858,1.6959,-12.9691],[0.013115,0.903042,0.034387,-0.427972]),
  shot('as11-40-5894',398410,'B',[-2.7918,1.6508,4.5012],[0.101761,-0.143113,-0.018508,0.984287]),
  shot('as11-40-5914',398699,'B',[-1.1576,1.1637,-11.3267],[0.024788,0.968505,0.039305,-0.244621]),
  shot('as11-40-5915',398703,'B',[-0.7142,1.0371,-11.478],[0.00012,0.997739,0.0301,-0.060089]),
  shot('as11-40-5922',398913,'B',[1.9373,1.4413,-5.5768],[0.035818,0.971148,-0.206203,0.114323]),
  shot('as11-40-5923',398940,'B',[6.2052,1.6016,-1.2897],[0.279911,0.635726,-0.200881,0.69076]),
  shot('as11-40-5924',398995,'B',[5.5133,1.5772,-0.412],[0.279194,0.641601,-0.182452,0.690732]),
  shot('as11-40-5927',399225,'A',[11.795,1.6153,6.1878],[-0.001952,0.51745,-0.006105,0.855689]),
  shot('as11-40-5929',399241,'A',[11.8629,1.6133,6.1955],[-0.02173,0.437818,0.017876,0.898623]),
  shot('as11-40-5931',399337,'A',[16.7983,1.9143,10.1293],[-0.083778,0.466031,0.06595,0.87832])
]
