// A photograph of the crew laid flat on the chart. The lens drew the ground as it saw it, so
// the way back is one matrix: from a point of the picture along its line of sight down to the
// ground. That is taken as even here, in the slope which fits best under what the picture
// shows nearby. Whatever stands up falls away from the camera, as shadows do from a lamp.
const RAD=Math.PI/180
// What the scan holds beside the photograph is not laid.
const FRAME=[47,101,1121,1185]

// The three rows of the matrix from a point of the picture to metres east and south.
// 'plane' is how high the lens is over the even ground, and how much that rises for each
// metre to the east and to the south.
export function onGround({east,south,heading,tilt,roll,focal,centre:[u,v]},[high,toEast,toSouth]){
  const h=heading*RAD,t=tilt*RAD,o=roll*RAD,c=Math.cos(o),s=Math.sin(o)
  const ahead=[Math.sin(h)*Math.cos(t),Math.sin(t),-Math.cos(h)*Math.cos(t)],level=[Math.cos(h),0,Math.sin(h)]
  const over=[-Math.sin(h)*Math.sin(t),Math.cos(t),Math.cos(h)*Math.sin(t)]
  const right=level.map((a,i)=>a*c+over[i]*s),up=over.map((a,i)=>a*c-level[i]*s)
  const line=ahead.map((a,i)=>[right[i]/focal,-up[i]/focal,a-right[i]*u/focal+up[i]*v/focal])
  const w=[0,1,2].map(i=>(toEast*line[0][i]-line[1][i]+toSouth*line[2][i])/high)
  return [w.map((a,i)=>east*a+line[0][i]),w.map((a,i)=>south*a+line[2][i]),w]
}
export const fall=([a,b,w],u,v)=>{const k=w[0]*u+w[1]*v+w[2];return k>0?[(a[0]*u+a[1]*v+a[2])/k,(b[0]*u+b[1]*v+b[2])/k]:null}

// How far from the lens the picture still shows three centimetres of the ground in one point.
export const reach=({focal},[high])=>Math.min(16,Math.sqrt(.03*high*focal))
const away=(photo,m,u,v)=>{const p=fall(m,u,v);return p?Math.hypot(p[0]-photo.east,p[1]-photo.south):Infinity}
export const nearest=(photo,plane)=>away(photo,onGround(photo,plane),(FRAME[0]+FRAME[2])/2,FRAME[3])
// The part of the picture that is laid: from its lower edge to that distance. Null if it
// shows no ground as near as that.
export function part(photo,plane,far=reach(photo,plane)){
  const m=onGround(photo,plane),[l,t,r,b]=FRAME,off=(u,v)=>away(photo,m,u,v),top=[]
  for(let i=0;i<=24;i++){
    const u=l+(r-l)*i/24;if(off(u,b)>far)continue
    let near=b,beyond=t
    if(off(u,t)<=far)near=t
    else for(let k=0;k<20;k++){const v=(near+beyond)/2;if(off(u,v)>far)beyond=v;else near=v}
    top.push([u,near])
  }
  return top.length<2?null:[...top,[top.at(-1)[0],b],[top[0][0],b]]
}
// Whether that is enough to be worth a look.
export const enough=(photo,plane)=>{const p=part(photo,plane);return !!p&&p.length>14&&FRAME[3]-Math.min(...p.map(q=>q[1]))>=160}

// As the style wants it, for a chart that shows metre x, z at its corner with k pixels to the metre.
// What is seen must keep a last coordinate above nought, so only the size of the numbers is changed.
export function css([a,b,w],{k=1,x=0,z=0}={}){
  const p=a.map((n,i)=>(n-x*w[i])*k),q=b.map((n,i)=>(n-z*w[i])*k),d=Math.abs(w[2])||1,n=v=>+(v/d).toPrecision(9)
  return `matrix3d(${[p[0],q[0],0,w[0],p[1],q[1],0,w[1],0,0,d,0,p[2],q[2],0,w[2]].map(n).join()})`
}
