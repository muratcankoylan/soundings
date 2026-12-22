// The shape of the ground, without graphics, so that a visitor, a stone and a
// test can stand on the same Moon. Three grids lie inside each other: the site,
// the land around it with West crater, and the plain as far as the horizon.
// Everything smaller than a stride is in the tiles.
import {clamp,dice,smooth} from './frame.js'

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
export function relief(r,depth,fresh){
  const rim=.22*depth,sharp=r<1?depth*(r*r-1)+rim:rim*r**-3.2
  const soft=-depth*Math.exp(-((r/.72)**2.2))+.10*depth*Math.exp(-(((r-1.15)/.38)**2))
  return fresh*sharp+(1-fresh)*soft
}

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

// Craters from the map come first. The rest follow the counts from orbit: a
// tenth of the size, a hundred times as many. Nearly all are old and shallow.
export const mapped=[
  {x:62,z:4,d:30,depth:4,rim:.55,name:'Little West'},
  {x:-15,z:9,d:9,depth:1,rim:.12,name:'the double crater, west half'},
  {x:-9.5,z:11.5,d:7,depth:.7,rim:.1,name:'the double crater, east half'}
]
// The great crater that the computer was steering for. Eagle flew over it.
export const west={x:550,z:0,d:190,depth:27,rim:3.6,name:'West crater'}
export function scatter({seed=1969,density=.079,least=1.6,most=24,clear=[[0,0,9]]}={}){
  const roll=dice(seed),craters=mapped.map(c=>({...c}))
  const area=SPAN*SPAN,count=Math.round(density*area*(least**-2-most**-2))
  for(let i=0;i<count;i++){
    const u=roll(),d=(least**-2-u*(least**-2-most**-2))**-.5
    const x=(roll()-.5)*SPAN,z=(roll()-.5)*SPAN,fresh=roll()**2.2
    // Nothing invented where the map has something to say.
    if(clear.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+d*.8)||mapped.some(c=>Math.hypot(x-c.x,z-c.z)<c.d*.5+d))continue
    craters.push({x,z,d,depth:d*(.022+.075*fresh),fresh:fresh*.5,turn:roll()*6.28,sway:.04+.08*roll()})
  }
  return craters
}

// Larger craters, over a square of 'span' metres. None reaches into 'keep', the
// square in the middle about which more is known.
function strewn({seed,span,keep,least,most,density=.079}){
  const roll=dice(seed),out=[],count=Math.round(density*span*span*(least**-2-most**-2))
  for(let i=0;i<count;i++){
    const u=roll(),d=(least**-2-u*(least**-2-most**-2))**-.5,x=(roll()-.5)*span,z=(roll()-.5)*span,fresh=roll()**2.6,turn=roll()*6.28,sway=.03+.07*roll()
    if(Math.max(Math.abs(x),Math.abs(z))<keep/2+d*.9||Math.hypot(x-west.x,z-west.z)<west.d*.62+d*.6)continue
    out.push({x,z,d,depth:d*(.020+.085*fresh),fresh:fresh*.6,turn,sway})
  }
  return out
}
// A great crater is no turned bowl. Its rim wanders in and out, the wall has slid
// down in places, and broken rock lies on its floor and around its edge.
function ragged(u,v,d){
  const w=Math.atan2(v,u),q=d*.37
  return 1+.050*Math.sin(2*w+q)+.034*Math.sin(3*w+q*2.1)+.022*Math.sin(5*w+q*3.7)+.05*fbm(Math.cos(w)*2.2+q,Math.sin(w)*2.2,3,61)
}
function rubble(u,v,r,d,depth){
  const w=Math.atan2(v,u),wall=smooth(.25,.6,r)*(1-smooth(.85,1.1,r)),around=smooth(.7,1.05,r)*(1-smooth(1.3,2.3,r)),floor=1-smooth(.25,.55,r)
  const slide=fbm(w*7+d,r*2.2,3,62)*.075*wall+fbm(w*19-d,r*5,2,63)*.03*wall
  return depth*(slide+fbm(u/d*13,v/d*13,3,64)*(.055*around+.035*floor)+fbm(u/d*37,v/d*37,2,65)*(.022*around+.022*floor+.012*wall))
}
// Presses a crater into a square grid.
function dig(grid,n,span,{x,z,d,depth,rim,fresh,turn,sway}){
  const step=span/n,R=d/2,reach=R*2.6
  const a=Math.max(0,Math.ceil((x-reach+span/2)/step-.5)),b=Math.min(n-1,Math.floor((x+reach+span/2)/step-.5))
  const c=Math.max(0,Math.ceil((z-reach+span/2)/step-.5)),e=Math.min(n-1,Math.floor((z+reach+span/2)/step-.5))
  for(let j=c;j<=e;j++)for(let i=a;i<=b;i++){
    const u=(i+.5)*step-span/2-x,v=(j+.5)*step-span/2-z,r=Math.hypot(u,v)/R
    if(r>2.6)continue
    if(fresh===undefined)grid[j*n+i]+=bowl(d>20?r*ragged(u,v,d):r,depth,rim)+(d>20?rubble(u,v,r,d,depth):0)
    else{const w=Math.atan2(v,u);grid[j*n+i]+=relief(r*(1+sway*Math.cos(2*w+turn)+sway*.7*Math.cos(3*w-turn*2)),depth,fresh)}
  }
}

// Works the relief out. It takes half a second and can run in a worker.
export function makeGround(options={}){
  const craters=scatter(options),step=SPAN/CELLS
  const near=new Float32Array(CELLS*CELLS)
  const swell=(x,z)=>1.15*fbm(x/140+3.1,z/140-1.7,3,5)+.16*fbm(x/19,z/19,3,23)
  const flat=(x,z)=>smooth(4,16,Math.hypot(x,z))
  const level=swell(0,0)
  for(let j=0,k=0;j<CELLS;j++){
    const z=(j+.5)*step-SPAN/2
    for(let i=0;i<CELLS;i++,k++){
      const x=(i+.5)*step-SPAN/2
      near[k]=(swell(x,z)-level)*(.35+.65*flat(x,z))
    }
  }
  for(const c of craters)dig(near,CELLS,SPAN,c)
  // Farther out the long waves of the plain are enough between the craters.
  const plain=(x,z)=>1.15*fbm(x/140+3.1,z/140-1.7,3,5)-level+7*fbm(x/900+8,z/900+2,4,41)*smooth(150,900,Math.hypot(x,z))
  const great=[west,...strewn({seed:1970,span:FAR,keep:460,least:60,most:420})]
  const distance=new Float32Array(FARCELLS*FARCELLS),coarse=FAR/FARCELLS
  for(let j=0,k=0;j<FARCELLS;j++)for(let i=0;i<FARCELLS;i++,k++)distance[k]=plain((i+.5)*coarse-FAR/2,(j+.5)*coarse-FAR/2)
  // They are worked out on every fourth point and drawn smooth between those.
  const land=new Float32Array(WIDECELLS*WIDECELLS),few=WIDECELLS/4+3,gap=WIDE/WIDECELLS*4,sparse=new Float32Array(few*few)
  for(let j=0;j<few;j++)for(let i=0;i<few;i++)sparse[j*few+i]=plain((i-1)*gap-WIDE/2,(j-1)*gap-WIDE/2)
  const bend=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  const row=new Float32Array(few)
  for(let j=0;j<WIDECELLS;j++){
    const v=(j+.5)/4,jj=Math.min(few-3,Math.floor(v)),f=v-jj
    for(let i=0;i<few;i++)row[i]=bend(sparse[jj*few+i],sparse[(jj+1)*few+i],sparse[(jj+2)*few+i],sparse[Math.min(few-1,jj+3)*few+i],f)
    for(let i=0;i<WIDECELLS;i++){const u=(i+.5)/4,ii=Math.min(few-3,Math.floor(u));land[j*WIDECELLS+i]=bend(row[ii],row[ii+1],row[ii+2],row[Math.min(few-1,ii+3)],u-ii)}
  }
  for(const c of great){dig(distance,FARCELLS,FAR,c);dig(land,WIDECELLS,WIDE,c)}
  for(const c of strewn({seed:1971,span:WIDE,keep:SPAN*.9,least:7,most:60}))dig(land,WIDECELLS,WIDE,c)
  return {near,wide:land,far:distance,craters}
}
// The same relief as something to stand on.
export function groundFrom({near,wide,far:distance,craters}){
  const step=SPAN/CELLS
  const sample=(grid,n,cell,x,z)=>{
    const u=clamp(x/cell+n/2-.5,0,n-1.001),v=clamp(z/cell+n/2-.5,0,n-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i
    return (grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+n]*(1-a)+grid[k+n+1]*a)*b
  }
  // The same seams as in the shader: see heightCode in regolith.js.
  function height(x,z){
    const d=Math.max(Math.abs(x),Math.abs(z)),k=smooth(SPAN*.4,SPAN*.49,d),m=smooth(WIDE*.42,WIDE*.49,d)
    return (k<1?sample(near,CELLS,step,x,z)*(1-k):0)+(k>0?((m<1?sample(wide,WIDECELLS,WIDE/WIDECELLS,x,z)*(1-m):0)+(m>0?sample(distance,FARCELLS,FAR/FARCELLS,x,z)*m:0))*k:0)
  }
  function normal(x,z,out=[0,1,0],e=.35){
    const a=(height(x-e,z)-height(x+e,z))/(2*e),b=(height(x,z-e)-height(x,z+e))/(2*e),l=1/Math.hypot(a,1,b)
    out[0]=a*l;out[1]=l;out[2]=b*l
    return out
  }
  return {near,wide,far:distance,craters,height,normal}
}
export const createGround=options=>groundFrom(makeGround(options))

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
