// The doorway between the museum and the Moon. No graphics, so that a test can
// walk through it. Matrices are column-major arrays of 16, as in WebGL. Both
// worlds are in metres. A doorway has its own frame: x right, y up and z toward
// the room, with the origin on the floor below the middle of the sheet.
// Closer than this, in metres, the near plane can cut the sheet.
export const BESIDE=.2
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
// Three.js keeps its matrices in plain arrays, which have no set().
function put(out,r){for(let i=0;i<16;i++)out[i]=r[i];return out}
export function multiply(a,b,out=new Float64Array(16)){
  const r=out===a||out===b?new Float64Array(16):out
  for(let c=0;c<4;c++)for(let i=0;i<4;i++)r[c*4+i]=a[i]*b[c*4]+a[i+4]*b[c*4+1]+a[i+8]*b[c*4+2]+a[i+12]*b[c*4+3]
  return r===out?out:put(out,r)
}
// Inverse of a matrix whose last row is 0 0 0 1.
export function invert(m,out=new Float64Array(16)){
  const [a,b,c,,d,e,f,,g,h,i,,x,y,z]=m
  const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,k=1/(a*A+b*B+c*C)
  const r=[A*k,(c*h-b*i)*k,(b*f-c*e)*k,0,B*k,(a*i-c*g)*k,(c*d-a*f)*k,0,C*k,(b*g-a*h)*k,(a*e-b*d)*k,0,0,0,0,1]
  for(let n=0;n<3;n++)r[12+n]=-(r[n]*x+r[4+n]*y+r[8+n]*z)
  return put(out,r)
}
export const apply=(m,[x,y,z],w=1)=>[0,1,2].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]*w)
export function compose([x,y,z],[a,b,c,d],out=new Float64Array(16)){
  return put(out,[1-2*(b*b+c*c),2*(a*b+c*d),2*(a*c-b*d),0,2*(a*b-c*d),1-2*(a*a+c*c),2*(b*c+a*d),0,2*(a*c+b*d),2*(b*c-a*d),1-2*(a*a+b*b),0,x,y,z,1])
}
function slerp(p,q,t){
  let d=p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+p[3]*q[3],s=1
  if(d<0){d=-d;s=-1}
  const w=Math.acos(Math.min(1,d)),k=Math.sin(w)
  const a=k<1e-6?1-t:Math.sin((1-t)*w)/k,b=s*(k<1e-6?t:Math.sin(t*w)/k)
  return p.map((v,i)=>v*a+q[i]*b)
}
const turn=yaw=>[0,Math.sin(yaw/2),0,Math.cos(yaw/2)]

// room   {x,z,yaw}              origin of the doorway in the museum, on the floor
// sheet  {width,height,y}       the print, y is the height of its middle
// photo  {position,quaternion,distance,centre:[x,y]}  the camera that took it, in
//        Moon metres. 'distance' is the focal length at the size of this print.
//        'centre' is the principal point from the middle of the sheet, y up.
// moon   {x,y,z,yaw}            where the doorway stands outside, y is the ground
export function doorway({room,sheet,photo,moon}){
  const inside=compose([room.x,room.floor??0,room.z],turn(room.yaw??0))
  const outside=compose([moon.x,moon.y,moon.z],turn(moon.yaw))
  const enter=multiply(outside,invert(inside)),leave=invert(enter),local=invert(inside)
  const yaw=moon.yaw-(room.yaw??0)
  // The sheet as it hung in front of the lens.
  const middle=[-photo.centre[0],-photo.centre[1],-photo.distance]
  const held=compose(photo.position,photo.quaternion)
  const first=apply(held,middle),last=apply(outside,[0,sheet.y,0])
  const viewpoint=[photo.centre[0],photo.centre[1],photo.distance]
  const cut=new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),place=new Float64Array(16),toEye=new Float64Array(16)
  // world and projection of the visitor's camera in the museum, 'open' 0..1.
  // Returns a rigid camera for the lights and a projection that carries the rest.
  function view(world,projection,open,out={world:new Float64Array(16),projection:new Float64Array(16)}){
    if(open>=1){
      multiply(enter,world,out.world);put(out.projection,projection)
      return out
    }
    const [ex,ey,ez]=apply(local,[world[12],world[13],world[14]]),lift=ey-sheet.y
    // While the print fades, up to .18, the ground hardly turns, or both would be seen side by
    // side. Then it is levelled, and the eye let go.
    const level=ease(.1,.92,open),free=ease(.1,1,open)
    const q=slerp(photo.quaternion,turn(moon.yaw),level)
    compose(first.map((v,i)=>mix(v,last[i],level)),q,place)
    const s=[mix(viewpoint[0],ex,free),mix(viewpoint[1],lift,free),mix(viewpoint[2],ez,free)]
    // Slide depth along the sight lines so that the sheet itself stays put.
    cut[8]=(s[0]-ex)/ez;cut[9]=(s[1]-lift)/ez;cut[10]=s[2]/ez
    const eye=apply(place,s)
    // Turn the camera with the sheet. Its axes stay square, so lights stay true.
    const around=multiply(local,world);around[12]=around[13]=around[14]=0
    multiply(place,around,out.world);out.world[12]=eye[0];out.world[13]=eye[1];out.world[14]=eye[2]
    // clip = projection · view · doorway · cut⁻¹ · place⁻¹ · camera
    const sheetView=multiply(invert(world),multiply(inside,compose([0,sheet.y,0],[0,0,0,1])))
    multiply(multiply(sheetView,invert(cut)),multiply(invert(place),out.world,toEye),toEye)
    multiply(projection,toEye,out.projection)
    return out
  }
  // Screen box of the opening in pixels from the lower left, or null. An eye
  // this close may look along the sheet, and then the whole picture is needed.
  function box(world,projection,width,height,area=[-sheet.width/2,sheet.y-sheet.height/2,sheet.width/2,sheet.y+sheet.height/2],pad=2){
    if(Math.abs(apply(local,[world[12],world[13],world[14]])[2])<BESIDE)return [0,0,width,height]
    const clip=multiply(multiply(projection,invert(world)),inside)
    let poly=[[area[0],area[1]],[area[2],area[1]],[area[2],area[3]],[area[0],area[3]]]
      .map(([x,y])=>[0,1,3].map(i=>clip[i]*x+clip[4+i]*y+clip[12+i]))
    const cutAt=.02,kept=[]
    poly.forEach((p,i)=>{
      const n=poly[(i+1)%4],a=p[2]-cutAt,b=n[2]-cutAt
      if(a>=0)kept.push(p)
      if(a*b<0)kept.push(p.map((v,k)=>v+(n[k]-v)*a/(a-b)))
    })
    if(!kept.length)return null
    const x=kept.map(p=>p[0]/p[2]),y=kept.map(p=>p[1]/p[2])
    const l=Math.max(0,Math.floor((Math.min(...x)+1)/2*width)-pad),r=Math.min(width,Math.ceil((Math.max(...x)+1)/2*width)+pad)
    const b=Math.max(0,Math.floor((Math.min(...y)+1)/2*height)-pad),t=Math.min(height,Math.ceil((Math.max(...y)+1)/2*height)+pad)
    return r>l&&t>b?[l,b,r-l,t-b]:null
  }
  // +1 when a step in the museum goes out, −1 when one comes in, otherwise 0.
  function crossed(from,to){
    const a=apply(local,from)[2],b=apply(local,to)[2]
    return a>0&&b<=0?1:a<=0&&b>0?-1:0
  }
  return {enter,leave,local,outside,yaw,view,box,crossed}
}

// Move the near plane of a projection onto a plane given in the camera's own
// frame, a·x + b·y + c·z + d = 0 with the kept side positive. It cuts away the
// wall behind a doorway without another shader. (Lengyel, 2005)
export function oblique(projection,[a,b,c,d],out=new Float64Array(16)){
  put(out,projection)
  const q=[(Math.sign(a)+projection[8])/projection[0],(Math.sign(b)+projection[9])/projection[5],-1,(1+projection[10])/projection[14]]
  const k=2/(a*q[0]+b*q[1]+c*q[2]+d*q[3])
  out[2]=a*k;out[6]=b*k;out[10]=c*k+1;out[14]=d*k
  return out
}

// How far the window stands open. Distance asks, time limits.
export function opening({from=2.4,to=1.3,seconds=1.6}={}){
  let value=0
  return {get value(){return value},set value(v){value=clamp(v,0,1)},
    update(dt,distance,allowed=true,reduced=false){
      const goal=allowed?1-ease(to,from,distance):0
      const step=reduced?1:dt/seconds
      return value+=clamp(goal-value,-step,step)
    }}
}
