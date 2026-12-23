// Where people have walked in Shadow, and where the dust was left alone. Metres.
// The field lies in a part of the baked light's alpha that nothing else uses.
// Four squares to a metre are enough for a way without an edge.
const PER=4,COUNT=65,COLUMN=112
// From here to there, half as wide as this, and how much it is used.
const lanes=[
  [0,7.9,0,-7.9,.72,.95],[-7.9,3.6,7.9,3.6,.6,.85],
  // From the start to the projector and on to the film and the pages.
  [1.25,4.1,-1.2,2.4,.5,.6],[-1.2,2.4,-3.3,1.4,.5,.65],[-3.3,1.4,-3.1,-1.5,.42,.5],[-3.1,-1.5,-4.1,-2.6,.45,.6],
  [0,-2.3,-3.8,-2.6,.48,.6],[0,-4.9,-2.4,-5.2,.42,.4],
  // To the tape, the two prints, and the kerb of the big photograph.
  [0,3,2.2,2.6,.5,.7],[3.5,2.7,3.7,-.2,.4,.5],[0,-.6,4.4,-.7,.45,.6],[3,-.8,3,-4.7,.4,.5],[0,-4.7,4.2,-5.1,.55,.8],
  [0,6.6,5.6,6.8,.4,.5],[0,6.6,-5.6,6.8,.4,.5]]
// Where they stop: middle, half the size, and use.
const stops=[
  [-4.37,-2.72,1,.36,1],[2.36,2.44,.8,.36,1],[4.97,-.76,1.2,.36,.95],[4.38,-5.4,1.6,.42,1],
  [-4.35,1.36,.6,.36,.85],[-3.6,.1,.3,.5,.5],[1.25,4.11,.5,.5,.55],
  [-7.7,3.6,.6,1,.9],[7.7,3.6,.6,1,.9],[0,-7,1,.8,.95],[0,7.5,1,.7,.95]]
// Under furniture nobody walks and nobody sweeps: middle and half the size.
const shelters=[[2.36,1.36,.6,.4],[4.97,-1.84,1.16,.42],[-4.37,-3.72,1.04,.4],[-4.35,.15,.3,.4]]
// 1 where it is closer than nothing, 0 a little way off.
const close=(gap,reach)=>{const t=gap<0?0:gap>reach?1:gap/reach;return 1-t*t*(3-2*t)}

// From -1, where grit collects, to 1, where the varnish is gone. Row by row, z grows.
export function field(){
  const free=new Float32Array(COUNT*COUNT).fill(1)
  function tread(a,b,c,d,wide,deep,use){
    const u=c-a,v=d-b,all=u*u+v*v||1,far=2.6*wide,high=2.6*deep
    // What is farther off does not feel it.
    const left=Math.max(0,Math.ceil((Math.min(a,c)-far+8)*PER)),right=Math.min(COUNT-1,(Math.max(a,c)+far+8)*PER)
    const from=Math.max(0,Math.ceil((Math.min(b,d)-high+8)*PER)),to=Math.min(COUNT-1,(Math.max(b,d)+high+8)*PER)
    for(let j=from;j<=to;j++)for(let i=left;i<=right;i++){
      const x=i/PER-8-a,z=j/PER-8-b,t=Math.max(0,Math.min(1,(x*u+z*v)/all))
      const p=(x-u*t)/wide,q=(z-v*t)/deep
      free[j*COUNT+i]*=1-use*Math.exp(-p*p-q*q)
    }
  }
  for(const [a,b,c,d,wide,use] of lanes)tread(a,b,c,d,wide,wide,use)
  for(const [a,b,wide,deep,use] of stops)tread(a,b,a,b,wide,deep,use)
  for(let j=0,k=0;j<COUNT;j++)for(let i=0;i<COUNT;i++,k++){
    const x=i/PER-8,z=j/PER-8,side=Math.abs(x)
    const wall=close(7.7-side,.9),south=side<1.6?0:close(7.4-z,.75),kerb=side<1.45?0:close(z+5.95,.5)
    let left=Math.max(.14,wall,south,.8*kerb)
    if(wall+kerb>1.2||wall+south>1.2)left=1
    for(let n=0;n<4;n++){
      const s=shelters[n],p=Math.abs(x-s[0])-s[2],q=Math.abs(z-s[1])-s[3]
      if(p<.22&&q<.22)left=Math.max(left,close(p+.12,.34)*close(q+.12,.34))
    }
    free[k]=1-free[k]-left*free[k]*free[k]
  }
  return free
}

export function ways(texture){
  const {data,width}=texture.image,used=field()
  for(let j=0,k=0;j<COUNT;j++)for(let i=0;i<COUNT;i++,k++)
    data[4*(j*width+COLUMN+i)+3]=127.5*(1+used[k])
  texture.needsUpdate=true
}
export const waysAt=`texture2D(bounceLight,(clamp(world.xz+8.,0.,16.)*${PER}.+vec2(${COLUMN}.5,.5))/1024.).a*2.-1.`
