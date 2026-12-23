// The shape of the ground, without graphics, so that a visitor, a stone and a
// test can stand on the same Moon. Round Eagle it is the real one, measured in
// the crew's own photographs (land.js). Where they show nothing it is carried on
// calmly, and nothing made up stands above their line between ground and sky.
// Three grids lie inside each other: the site, the land around it with West
// crater, and the plain as far as the horizon. Everything smaller than a stride
// is in the tiles.
import {clamp,dice,smooth,RADIUS} from './frame.js'
import {fine,middle,coarse,agreed,ring,pits,hollows,spots} from './land.js'

export const SPAN=256,CELLS=1024 // metres and samples of the near field
export const WIDE=2048,WIDECELLS=1024
export const FAR=8192,FARCELLS=512

// Height across a crater of radius 1. A fresh one is deep, with a sharp rim.
// Age fills it and rounds it off.
export function bowl(r,depth,rim){
  if(r>=2.6)return 0
  if(r<1){
    const u=r*r
    return -depth*(1-u)*(1-.18*u)+rim*smooth(.55,1,r)
  }
  const fade=smooth(2.6,1,r)
  return rim*fade/(r*r*r)
}

// The same for a small one: new ones have a sharp rim, old ones are a soft dish.
export function relief(r,depth,fresh,high=.22){
  const rim=high*depth,sharp=r<1?depth*(r*r-1)+rim:rim*r**-3.2
  const soft=-depth*Math.exp(-((r/.72)**2.2))+.10*depth*Math.exp(-(((r-1.15)/.38)**2))
  return fresh*sharp+(1-fresh)*soft
}
// No rim is higher than a twenty-eighth of the width: with the Sun at 14 degrees not
// one of the photographs shows the outside of a rim in the shade.
const crest=(d,depth)=>Math.min(.22,.036*d/depth)
// The same again for the graphics card. Craters too small for the grid are pressed into
// the soil round the visitor like the pits of stones (prints.js, field.js). A negative
// depth tells them apart: metres, with the freshness in eighths before the point.
export const dishCode=pits=>`
#define pit hole
${pits}
#undef pit
vec3 dish(vec2 at,float told,float wide,float seed,float texel){
  float depth=fract(told),fresh=floor(told)/8.,rim=min(.22*depth,.072*wide),soft=max(.12,texel/wide);
  // Clods are left out where the samples lie too far apart for them. In a shallow dish they lie low, and
  // beside the hole they are as low as anywhere.
  float near=smoothstep(.02,.01,texel),low=min(1.,9.*depth);
  float lump=crumbs(at*11.+seed*31.)-.5,clod=near*(crumbs(mat2(.8,.6,-.6,.8)*at*46.+seed*7.)-.5);
  // Its edge goes in and out, clods break it, and one side has slid down.
  float r=length(at)/wide*(1.+.24*(crumbs(at/wide*1.6+seed*19.)-.5)+.16*(crumbs(at/wide*3.3+seed*23.)-.5)+.08*(crumbs(at/wide*7.1+seed*29.)-.5))+.04*lump+.04*clod;
  float lean=max(0.,dot(at,vec2(cos(seed*40.),sin(seed*40.)))/max(length(at),.001))*smoothstep(.3,.7,r);fresh*=1.-.75*lean*lean;
  float sharp=mix(depth*(min(r*r,1.)-1.)+rim,rim*pow(max(r,1.),-3.2),smoothstep(1.-soft,1.+soft,r));
  float old=.10*depth*exp(-pow(abs(r-1.15)/.38,2.))-depth*exp(-pow(max(r,0.)/.72,2.2));
  // It ends soon, so that the soil around keeps its own small relief.
  return vec3(mix(old,sharp,fresh)+low*(.007*lump+.006*clod)*mix(1.,.3,smoothstep(.7,1.2,r)),0.,1.-smoothstep(1.2,1.9,r));
}
vec3 pit(vec2 at,float deep,float wide,float seed,float texel){
  return deep<0.?dish(at,-deep,wide,seed,texel):hole(at,deep,wide,seed,texel);
}`

const lattice=(x,z,seed)=>{
  let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(seed,2246822519)|0
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/4294967296
}
export function noise(x,z,seed=0){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  const a=u*u*u*(u*(u*6-15)+10),b=v*v*v*(v*(v*6-15)+10)
  const p=lattice(i,j,seed),q=lattice(i+1,j,seed),r=lattice(i,j+1,seed),s=lattice(i+1,j+1,seed)
  return (p+(q-p)*a+(r-p)*b+(p-q-r+s)*a*b)*2-1
}
export function fbm(x,z,octaves,seed){
  let sum=0,gain=.5
  for(let i=0;i<octaves;i++){
    sum+=gain*noise(x,z,seed+i)
    x=x*2.03+17.1;z=z*2.03-9.7;gain*=.5
  }
  return sum
}

// In land.js one letter is a number from 0 to 63.
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
export function words(text,n){
  const out=[]
  for(let i=0;i<text.length;i+=n)out.push(Array.from(text.slice(i,i+n),c=>letters.indexOf(c)))
  return out
}
// Several letters together are one number with a sign.
export const whole=(...d)=>d.reduce((a,v)=>a*64+v,0)-64**d.length/2
// A square of heights. A letter says how far a height lies from the one that its
// three neighbours lead to expect. The last letter stands before a larger step.
function square({from,step,size,unit,text}){
  const h=new Float32Array(size*size)
  let q=0
  const next=()=>letters.indexOf(text[q++])
  for(let k=0;k<h.length;k++){
    const i=k%size,j=k>=size,v=next()
    h[k]=(v<63?v-31:whole(next(),next()))+(i?h[k-1]:0)+(j?h[k-size]:0)-(i&&j?h[k-size-1]:0)
  }
  return {from,step,size,h:h.map(v=>v*unit)}
}
// Between the numbers of a table: a cubic B-spline, which has no corners that a
// low Sun could find.
const four=f=>{const o=1-f;return [o*o*o/6,(4-6*f*f+3*f*f*f)/6,(4-6*o*o+3*o*o*o)/6,f*f*f/6]}

// Where land and sky meet, seen from the lander. For 120 bearings: the slope of
// that line, how far away the ridge is that makes it, and how deep under the
// line the land lies where the measured part ends.
const EYE=1.6,EDGE=-coarse.from,rim=[
  words(ring.up,2).map(d=>Math.tan(whole(...d)/100*Math.PI/180)),
  words(ring.far,1).map(([d])=>EDGE*1.05**d),
  words(ring.under,1).map(([d])=>d/10)
]
// The same line without its small steps: near Eagle the land does not know them.
rim.push(rim[0].map((_,i)=>{let sum=0;for(let k=-7;k<8;k++)sum+=rim[0][(i+k+120)%120]*(8-Math.abs(k))/64;return sum}))
const found=[0,0,0,0]
function bearing(x,z,n=4){
  const u=(Math.atan2(x,-z)/(Math.PI*2)+1)*120,i=Math.floor(u),w=four(u-i)
  for(let t=0;t<n;t++){found[t]=0;for(let k=0;k<4;k++)found[t]+=w[k]*rim[t][(i+k+119)%120]}
  return found
}
const line=(r,up)=>EYE+r*up+r*r/(2*RADIUS)
export const sight=(x,z)=>line(Math.hypot(x,z),bearing(x,z,1)[0])

// The great crater that the computer was steering for. Eagle flew over it.
export const west={x:550,z:0,d:190,depth:28,rim:4,name:'West crater'}
// The land that nobody measured. It lies under that line, touches it at the ridge
// and sinks behind it to the level of the plain. Its waves are a part of the
// depth, so they never reach the line either.
export function beyond(x,z){
  const r=Math.hypot(x,z),[exact,far,under,broad]=bearing(x,z),u=clamp((r-EDGE)/(far-EDGE),0,1),past=Math.max(0,r-far)
  const wave=smooth(120,300,Math.hypot(x-west.x,z-west.z))*(fbm(x/140+3.1,z/140-1.7,3,5)*.5+fbm(x/900+8,z/900+2,4,41)*.6)
  const deep=under*(1-u)**2+Math.min(4.5,.003*(far-EDGE))*smooth(0,.16,u)*(1-smooth(.35,1,u))+past*past*(Math.max(0,broad)/240+1/40000)
  const plain=Math.min(1,line(1500,broad)-5,line(3300,broad)-3.5)+4*wave,k=smooth(60,700,past)
  return (line(r,broad+(exact-broad)*smooth(.3,.9,u))-deep*(1-clamp(wave,-.6,.6)))*(1-k)+plain*k
}
// The smooth land under the craters: a height every eight metres, measured near
// Eagle and made up beyond.
let made=null
function land(){
  if(made)return made
  const known=square(coarse),from=-WIDE/2-8,size=WIDE/8+3,h=new Float32Array(size*size)
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k++){
    const x=from+i*8,z=from+j*8
    h[k]=Math.max(Math.abs(x),Math.abs(z))<=EDGE?known.h[(z+EDGE)/8*known.size+(x+EDGE)/8]:beyond(x,z)
  }
  return made={from,step:8,size,h}
}
function level(x,z){
  const {from,step,size,h}=land(),u=(x-from)/step,v=(z-from)/step,i=Math.floor(u),j=Math.floor(v)
  if(i<1||j<1||i>size-3||j>size-3)return beyond(x,z)
  const p=four(u-i),q=four(v-j)
  let sum=0
  for(let b=0;b<4;b++)for(let a=0;a<4;a++)sum+=p[a]*q[b]*h[(j-1+b)*size+i-1+a]
  return sum
}

const RAG=[.05,.12,.03,.1]
// No narrower crater fits into the near grid.
export const SMALLEST=.8
// The craters that the photographs show.
const names=['Little West','the double crater, west half','the double crater, east half']
const measured=words(pits,12).map((d,i)=>{
  const c={x:whole(d[0],d[1],d[2])/100,z:whole(d[3],d[4],d[5])/100,d:(d[6]*64+d[7])/100,depth:whole(d[8],d[9])/250,fresh:d[10]/63,oval:Math.exp((d[11]-32)/64)}
  if(names[i])c.name=names[i]
  if(!i)Object.assign(c,{rim:.55,wild:.25,soft:.06}) // its edge rolls over within two metres
  // The photographs give the place, the width and the depth. Nothing in them is round like a bowl from a
  // lathe: the edge goes in and out, one side has slid down, and clods lie on the wall and on the floor.
  else if(c.d>SMALLEST&&c.depth>0){
    const roll=dice(i*7919+31),small=smooth(6,2.5,c.d)
    Object.assign(c,{ragged:RAG[0]+RAG[1]*small,slid:(.25+.75*roll())*small,turn:roll()*6.28,lumps:small*Math.min(RAG[2],RAG[3]*c.depth)})
  }
  return c
})
// Those of the far land have six letters each: x and z in thirteenths of a metre, the width, then how deep it is for that and
// how fresh.
export const breadth=v=>.1*30**(v/63)
const distant=words(hollows,6).map(v=>{const d=3*breadth(v[4]);return {x:whole(v[0],v[1])/13,z:whole(v[2],v[3])/13,d,depth:d*(.02+.02*(v[5]&7)),fresh:(v[5]>>3)/7,distant:true}})
export const mapped=[...measured.filter(c=>c.depth>0),...distant]
// One with a negative depth is a heap: ground that stands higher than the bowls say.
const heaps=measured.filter(c=>c.depth<0)
// On the floor of Little West lies a mound of broken rock. The photographs from the rim
// show its outline, and its top is just high enough for the Sun to reach it. Its humps
// and the low ridge before it are made up. u runs along its front, v away from that.
const mound={reach:8,at:(u,v)=>[mapped[0].x+2.5+.6*u+.8*v,mapped[0].z-.3+.8*u-.6*v],high(x,z){
  const a=x-mapped[0].x-2.5,b=z-mapped[0].z+.3,u=.6*a+.8*b,v=.8*a-.6*b+.35*u+.7*noise(u*.7,3,71)
  const top=smooth(-2.6,-1.4,v)*smooth(3.6,1.6,v)*smooth(-4.8,-3,u)*smooth(5.6,3.6,u),ridge=Math.exp(-(((v+3.9)/.6)**2))*smooth(-6,-4.5,u)*smooth(4.5,2.5,u)
  return top*(.68+.03*u+.1*noise(x*.9,z*.9,72))+ridge*(.17+.15*noise(x*1.3,z*1.3,74))+smooth(7,4.5,Math.hypot(u,v*1.2))*.1*noise(x*1.9,z*1.9,73)
}}
// A place on it, or among the large blocks before its front.
export const heaped=roll=>{const a=roll()*Math.PI*2,r=Math.sqrt(roll()),[p,q,n,m]=roll()<.7?[4.6,2.2,0,.1]:[3.4,1.2,1,-3.4],u=p*r*Math.cos(a)+n,[x,z]=mound.at(u,q*r*Math.sin(a)+m-.35*u);return {x,z}}
// Where photographs from places that lie apart agree on the height of the far land: 1 there, 0 where nobody could tell.
const known=words(agreed,1).flatMap(([d])=>[32,16,8,4,2,1].map(b=>d&b?1:0))
export function sighted(x,z){
  const n=coarse.size,u=(x+EDGE)/coarse.step,v=(z+EDGE)/coarse.step
  if(!(u>=0&&v>=0&&u<n-1&&v<n-1))return 0
  const i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i
  return (known[k]*(1-a)+known[k+1]*a)*(1-b)+(known[k+n]*(1-a)+known[k+n+1]*a)*b
}
// How far it is to the nearest place where a photograph was taken.
const cameras=words(spots,4).map(d=>[whole(d[0],d[1])/20,whole(d[2],d[3])/20])
export const watched=(x,z)=>cameras.reduce((q,[a,b])=>Math.min(q,Math.hypot(x-a,z-b)),Infinity)
// How much there is on the ground between 40 and 130 metres from Eagle, from north by east in steps of 30 degrees:
// stones, clods and small fresh craters. Counted in the photographs as bright and dark points; 1 is what is usual on a mare.
const lots=[1.1,1.4,1.3,1.35,1.6,1.5,1.1,.75,.34,.17,.22,.42]
export const lively=(x,z)=>{const u=(Math.atan2(x,-z)/(Math.PI*2)+1)*12,i=Math.floor(u),f=smooth(0,1,u-i);return lots[i%12]*(1-f)+lots[(i+1)%12]*f}
// The other craters follow the counts from orbit: a tenth of the size, a hundred
// times as many. Nearly all are old and shallow. One is made up only where it
// covers less than three lines of any photograph: none of them could show it.
// 'young': small ones far from Eagle, of which one in four still holds a shadow when the Sun is low.
function strewn({seed,span,keep=0,least,most,density=.079,young=false}){
  const roll=dice(seed),out=[],count=Math.round(density*span*span*(least**-2-most**-2))
  for(let i=0;i<count;i++){
    const u=roll(),d=(least**-2-u*(least**-2-most**-2))**-.5,x=(roll()-.5)*span,z=(roll()-.5)*span,fresh=roll()**2.4,turn=roll()*6.28,sway=.04+.07*roll()
    const r=Math.hypot(x,z),c={x,z,d,depth:d*(.021+.08*fresh),fresh:fresh*.55*Math.min(1,25/d),turn,sway}
    if(young){const f=roll()**1.5*Math.min(1,.35+.65*lively(x,z));c.depth=d*(.03+(.11)*f);c.fresh=.7*f;c.quick=true}
    if(r<30+d||Math.max(Math.abs(x),Math.abs(z))<keep/2+d*.9||d>watched(x,z)**2/680||Math.hypot(x-west.x,z-west.z)<west.d*.62+d*.6)continue
    if(mapped.some(m=>Math.hypot(x-m.x,z-m.z)<m.d*.5+d))continue
    // Its rim may not break the line between ground and sky.
    const high=c.depth*(.10+.12*c.fresh),low=(a,b)=>level(x+a,z+b)+high<sight(x+a,z+b)+.0004*r
    if(high<.0002*r||low(0,0)&&low(d*.6,0)&&low(-d*.6,0)&&low(0,d*.6)&&low(0,-d*.6))out.push(c)
  }
  return out
}
export const scatter=({seed=1969,least=1.6,most=24,density}={})=>[...mapped.map(c=>({...c})),...strewn({seed,span:SPAN,least,most,density}),...strewn({seed:seed+3,span:SPAN*.8,least:least*.6,most:least*2.4,density:.085,young:true})]

// A great crater is no turned bowl. Its rim wanders in and out, the wall has slid
// down in places, and broken rock lies on its floor and around its edge. 'wild' says
// how much of that is made up: little where the crater was measured.
function ragged(u,v,d,wild){
  const w=Math.atan2(v,u),q=d*.37
  return 1+wild*(.050*Math.sin(2*w+q)+.034*Math.sin(3*w+q*2.1)+.022*Math.sin(5*w+q*3.7)+.05*fbm(Math.cos(w)*2.2+q,Math.sin(w)*2.2,3,61))
}
function rubble(u,v,r,d,depth){
  const w=Math.atan2(v,u),wall=smooth(.25,.6,r)*(1-smooth(.85,1.1,r)),around=smooth(.7,1.05,r)*(1-smooth(1.3,2.3,r)),floor=1-smooth(.25,.55,r)
  const slide=fbm(w*7+d,r*2.2,3,62)*.055*wall+fbm(w*19-d,r*5,2,63)*.012*wall
  return depth*(slide+fbm(u/d*13,v/d*13,3,64)*(.055*around+.035*floor)+fbm(u/d*37,v/d*37,2,65)*(.022*around+.022*floor+.012*wall))
}
// Presses a crater into a square grid. Its shape comes from a table, because it is
// asked for millions of times. The smallest craters are taken at nine points of each
// cell, so that it does not matter where the samples happen to fall.
// Even a new rim is rounded a little.
const [young,bare,old]=[[1,.22],[1,0],[0,0]].map(how=>Float32Array.from({length:1026},(_,i)=>{let sum=0;for(let k=-4;k<5;k++)sum+=(5-Math.abs(k))/25*relief(Math.abs(i/1024*3.2+k*.016),1,...how);return sum}))
function dig(grid,n,span,{x,z,d,depth,rim,fresh,wild=1,soft=.03,oval=1,turn=0,sway=0,quick=false,ragged:rag=0,slid=0,lumps=0}){
  const step=span/n,R=d/2,reach=R*2.6*Math.max(oval,1/oval)+step,parts=d<2&&!quick?[-1/3,0,1/3]:[0]
  const tx=Math.cos(turn),tz=Math.sin(turn)
  const c2=sway*Math.cos(turn),s2=sway*Math.sin(turn),c3=sway*.7*Math.cos(turn*2),s3=sway*.7*Math.sin(turn*2)
  const a=Math.max(0,Math.ceil((x-reach+span/2)/step-.5)),b=Math.min(n-1,Math.floor((x+reach+span/2)/step-.5))
  const c=Math.max(0,Math.ceil((z-reach+span/2)/step-.5)),e=Math.min(n-1,Math.floor((z+reach+span/2)/step-.5))
  const A=fresh*crest(d,depth)/.22,B=fresh-A,C=1-fresh
  for(let j=c;j<=e;j++)for(let i=a;i<=b;i++){
    let sum=0
    for(const q of parts)for(const p of parts){
      const u=((i+.5+p)*step-span/2-x)/oval,v=((j+.5+q)*step-span/2-z)*oval,l=Math.sqrt(u*u+v*v)+1e-9,r=l/R
      if(r>2.6)continue
      if(rim!==undefined){
        const w=r*ragged(u,v,d,wild)
        sum+=(bowl(Math.abs(w-soft),depth,rim)+bowl(w,depth,rim)+bowl(w+soft,depth,rim))/3+wild*rubble(u,v,r,d,depth);continue
      }
      // Out of round: r times 1 + sway cos(2w + turn) + .7 sway cos(3w - 2 turn).
      const s=v/l,t=u/l,k=t*t-s*s,m=2*t*s,bent=rag&&r>.2?r*(1+rag*(noise(u/R*1.7+x,v/R*1.7+z,91)+.55*noise(u/R*4.1+z,v/R*4.1-x,92))):r
      const at=Math.min(1024,bent*(1+k*c2-m*s2+(k*t-m*s)*c3+(m*t+k*s)*s3)*320),h=at|0,f=at-h
      let shape=(A*young[h]+B*bare[h]+C*old[h])*(1-f)+(A*young[h+1]+B*bare[h+1]+C*old[h+1])*f
      if(slid){const lean=Math.max(0,t*tx+s*tz)**2*slid*(1-Math.max(0,1-r*2.2));shape+=((old[h]*(1-f)+old[h+1]*f)-shape)*lean}
      sum+=depth*(r>1.7?shape*smooth(2.6,1.7,r):shape)
      if(lumps&&r<1.5)sum+=lumps*smooth(1.5,1,r)*(noise((u+x)*1.6-v*.6,(v+z)*1.6+u*.6,94)+.7*noise(u*3.1+x,v*3.1+z,95))
    }
    grid[j*n+i]+=sum/parts.length**2
  }
}
// The near grid is seen through a soft lens (moonBase in field.js). A small crater
// is dug narrower and deeper by what the lens takes away again.
const keen=c=>{const a=c.d*c.d/4,b=a-.08;return c.d>2?c:{...c,d:2*Math.sqrt(b),depth:c.depth*a/b}}
// Adds a smooth surface through a coarser square of heights.
function spread({from,step,size,h},n,span,out=new Float32Array(n*n)){
  const cell=span/n,at=new Int32Array(n),w=new Float32Array(n*4),row=new Float32Array(size)
  for(let i=0;i<n;i++){const u=((i+.5)*cell-span/2-from)/step,k=Math.floor(u);at[i]=k-1;w.set(four(u-k),i*4)}
  let a=0,b=n
  while(a<b&&at[a]<0)a++
  while(b>a&&at[b-1]+3>=size)b--
  for(let j=a;j<b;j++){
    const p=at[j]*size,q=j*4
    for(let i=0;i<size;i++)row[i]=h[p+i]*w[q]+h[p+size+i]*w[q+1]+h[p+size*2+i]*w[q+2]+h[p+size*3+i]*w[q+3]
    for(let i=a;i<b;i++){const s=at[i],t=i*4;out[j*n+i]+=row[s]*w[t]+row[s+1]*w[t+1]+row[s+2]*w[t+2]+row[s+3]*w[t+3]}
  }
  return out
}

const HUMPS=.45
// Works the relief out. It takes a second and can run in a worker.
export function makeGround(options={}){
  const craters=scatter(options),ground=land(),step=SPAN/CELLS,coarser=FAR/FARCELLS
  const near=spread(ground,CELLS,SPAN),wide=spread(ground,WIDECELLS,WIDE),far=new Float32Array(FARCELLS*FARCELLS)
  spread(square(middle),CELLS,SPAN,near);spread(square(fine),CELLS,SPAN,near)
  // Round the measured part the ground goes on as rough as that was, but no higher
  // than the line of the horizon allows.
  const [great]=mapped,swell=spread({...ground,h:ground.h.map((y,k)=>{
    const x=ground.from+k%ground.size*8,z=ground.from+(k/ground.size|0)*8,d=Math.max(Math.abs(x),Math.abs(z))
    return d>EDGE?0:smooth(22,40,Math.hypot(x,z))*(1-smooth(88,104,d))*smooth(18,30,Math.hypot(x-great.x,z-great.z))*clamp((sight(x,z)-y)/1.5,0,1)
  })},CELLS,SPAN)
  // The last three waves are as long as a man or shorter. The measurements stand too far apart to know them.
  // The first two are made up only where the photographs do not tell how high the land lies.
  const row=new Float32Array(CELLS/16+1),free=new Float32Array(CELLS/16+1)
  for(let j=0,k=0;j<CELLS;j++){
    const z=j*step
    for(let b=0;b<row.length;b++){const x=b*16*step-SPAN/2;row[b]=Math.sqrt(lively(x,z-SPAN/2));free[b]=1-sighted(x,z-SPAN/2)}
    for(let i=0;i<CELLS;i++,k++)if(swell[k]>.001){
      const x=i*step,b=i>>4,f=(i&15)/16,rough=row[b]+(row[b+1]-row[b])*f,open=free[b]+(free[b+1]-free[b])*f
      near[k]+=swell[k]*((open>0?open*(.17*noise(x*.07+z*.058,z*.07-x*.058,23)+.1*noise(x*.18-z*.09,z*.18+x*.09,24)):0)+.05*noise(x*.23+z*.37,z*.23-x*.37,25)
        +rough*HUMPS*(.045*noise(x*.55-z*.31,z*.55+x*.31,26)+.04*noise(x*.7+z*1.02,z*.7-x*1.02,27)+.028*noise(x*2.1-z*.9,z*2.1+x*.9,28)))
    }
  }
  for(let j=0,k=0;j<FARCELLS;j++)for(let i=0;i<FARCELLS;i++,k++)far[k]=beyond((i+.5)*coarser-FAR/2,(j+.5)*coarser-FAR/2)
  const more=[...strewn({seed:1971,span:WIDE,keep:SPAN*.9,least:7,most:60}),...strewn({seed:1973,span:WIDE*.75,keep:SPAN*.8,least:8,most:26,density:.06,young:true})],large=[west,...strewn({seed:1970,span:FAR,keep:460,least:60,most:420})]
  for(const c of [...heaps,...craters])if(c.d>=SMALLEST)dig(near,CELLS,SPAN,keen(c))
  for(const c of more)dig(near,CELLS,SPAN,c)
  const [a,b]=mound.at(0,0).map(v=>Math.round((v+SPAN/2)/step)),n=mound.reach/step
  for(let j=b-n;j<b+n;j++)for(let i=a-n;i<a+n;i++)near[j*CELLS+i]+=mound.high((i+.5)*step-SPAN/2,(j+.5)*step-SPAN/2)
  for(const c of [...heaps,...craters,...more,...large])if(c.d>=6)dig(wide,WIDECELLS,WIDE,c)
  for(const c of large)dig(far,FARCELLS,FAR,c)
  return {near,wide,far,craters}
}
// The same relief as something to stand on.
export function groundFrom({near,wide,far:distance,craters}){
  const step=SPAN/CELLS
  const sample=(grid,n,cell,x,z)=>{
    const u=clamp(x/cell+n/2-.5,0,n-1.001),v=clamp(z/cell+n/2-.5,0,n-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i
    return (grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+n]*(1-a)+grid[k+n+1]*a)*b
  }
  // Near the visitor the ground is drawn through a soft lens (moonBase in field.js). Feet and
  // stones stand on what is seen, or they would sink into the small craters.
  const seen=(x,z)=>{
    const u=clamp(x/step+CELLS/2-.5,1,CELLS-2.001),v=clamp(z/step+CELLS/2-.5,1,CELLS-2.001),i=u|0,j=v|0,p=four(u-i),q=four(v-j)
    let h=0
    for(let b=0,k=(j-1)*CELLS+i-1;b<4;b++,k+=CELLS)h+=q[b]*(near[k]*p[0]+near[k+1]*p[1]+near[k+2]*p[2]+near[k+3]*p[3])
    return h
  }
  // The same seams as in the shader: see heightCode in regolith.js.
  function height(x,z){
    const d=Math.max(Math.abs(x),Math.abs(z)),k=smooth(SPAN*.4,SPAN*.49,d),m=smooth(WIDE*.42,WIDE*.49,d)
    return (k<1?seen(x,z)*(1-k):0)+(k>0?((m<1?sample(wide,WIDECELLS,WIDE/WIDECELLS,x,z)*(1-m):0)+(m>0?sample(distance,FARCELLS,FAR/FARCELLS,x,z)*m:0))*k:0)
  }
  function normal(x,z,out=[0,1,0],e=.35){
    const a=(height(x-e,z)-height(x+e,z))/(2*e),b=(height(x,z-e)-height(x,z+e))/(2*e),l=1/Math.hypot(a,1,b)
    out[0]=a*l;out[1]=l;out[2]=b*l
    return out
  }
  return {near,wide,far:distance,craters,height,normal}
}
export const createGround=options=>groundFrom(makeGround(options))

// The near grid as it is drawn, through a soft lens (moonBase in field.js). The Sun has to
// see the same ground, or the deepest sample of a small crater becomes a black square.
export function lens(grid,n){
  const row=grid.slice(),out=grid.slice()
  for(let k=1;k<grid.length-1;k++)row[k]=(grid[k-1]+4*grid[k]+grid[k+1])/6
  for(let k=n;k<grid.length-n;k++)out[k]=(row[k-n]+4*row[k]+row[k+n])/6
  return out
}
// For every sample, the tangent of the height at which the Sun clears the
// ground to its east. The Sun hardly leaves due east during the whole stay, so
// one direction is enough. Walking each row from east to west, only the points
// that can still be seen past the others are kept, so this is exact and quick.
export function horizon(grid,n,cell,{wrap=false,out=new Float32Array(n*n)}={}){
  const total=wrap?n*2:n,at=new Int32Array(total),up=new Float32Array(total)
  for(let j=0;j<n;j++){
    const row=j*n
    let top=0
    for(let s=total-1;s>=0;s--){
      const i=s%n,here=grid[row+i]
      while(top>1&&(up[top-1]-here)*(at[top-2]-s)<=(up[top-2]-here)*(at[top-1]-s))top--
      if(s<n)out[row+i]=top?Math.max(0,(up[top-1]-here)/((at[top-1]-s)*cell)):0
      at[top]=s;up[top++]=here
    }
  }
  return out
}
