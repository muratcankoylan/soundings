// Two square pieces of ground that repeat without a seam. The larger one holds
// small craters, broken soil and clods, the smaller one the grain underfoot.
// Counts follow the surveys: a fragment half as wide is four times as common,
// and so is a crater.
import {dice} from './frame.js'
import {horizon,relief} from './ground.js'

const periodic=(x,z,n,seed)=>{
  let h=Math.imul((x%n+n)%n,374761393)+Math.imul((z%n+n)%n,668265263)+Math.imul(seed,2246822519)|0
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/2147483648-1
}
// Adds one octave of smooth noise with 'n' cells across the tile.
function octave(grid,size,n,gain,seed){
  const row=new Float32Array(n+1),next=new Float32Array(n+1),scale=n/size
  const ease=new Float32Array(size),cell=new Int32Array(size)
  for(let i=0;i<size;i++){const u=(i+.5)*scale,c=u|0,f=u-c;cell[i]=c;ease[i]=f*f*f*(f*(f*6-15)+10)}
  let held=-1
  for(let j=0,k=0;j<size;j++){
    if(cell[j]!==held){held=cell[j];for(let i=0;i<=n;i++){row[i]=periodic(i,held,n,seed);next[i]=periodic(i,held+1,n,seed)}}
    const v=ease[j]
    for(let i=0;i<size;i++,k++){
      const c=cell[i],u=ease[i],a=row[c]+(row[c+1]-row[c])*u,b=next[c]+(next[c+1]-next[c])*u
      grid[k]+=gain*(a+(b-a)*v)
    }
  }
}
function stamp(size,cell,x,z,reach,draw){
  const u=x/cell-.5,v=z/cell-.5,r=reach/cell
  for(let j=Math.ceil(v-r);j<=v+r;j++)for(let i=Math.ceil(u-r);i<=u+r;i++){
    draw(((j%size+size)%size)*size+(i%size+size)%size,(i-u)*cell,(j-v)*cell)
  }
}

// Smooth noise with bumps from 'hi' down to 'lo' metres across, rms 1. The lower
// 'hurst', the more of the small ones.
function weather(size,span,hi,lo,hurst,seed){
  const out=new Float32Array(size*size)
  for(let width=hi,i=0;width>lo*.99;width/=2.07,i++){
    // Two cells of this noise make one bump and one hollow.
    const n=Math.max(1,Math.round(2*span/width))
    if(n>size)break
    octave(out,size,n,(width/hi)**hurst,seed+i)
  }
  let sum=0;for(const v of out)sum+=v*v
  const k=1/Math.sqrt(sum/out.length||1)
  for(let i=0;i<out.length;i++)out[i]*=k
  return out
}
// How far from the middle of a crater a point lies. None is quite round.
export function dish(roll){
  const [a,b,c,d,e]=Array.from({length:5},()=>roll()*6.283)
  return (x,z,R)=>{
    const th=Math.atan2(z,x)
    return Math.hypot(x,z)/R*(1+.08*Math.cos(2*th+a)+.06*Math.cos(3*th+b)+.04*Math.cos(5*th+c)+.03*Math.cos(8*th+d)+.025*Math.cos(13*th+e))
  }
}
// Counts and depths come from surveys, the rest was fitted to photographs 5934,
// 5937 and 5941 until the shadows covered the same share of the ground.
//   craters  smallest and largest width in metres; N(>d) = .079 / d² for each m²
//   worn     how depth over width runs from old to new, and how rare new ones are
//   soil     bumps: from, to, how their height falls with width, rms in metres
//   crumbs   the same, but gathered in patches and round the newer craters
//   clods    soft lumps of soil; stones: hard ones. Smallest and largest width.
export function makeTile({size=1024,span=12.8,seed=11,craters=[.10,1.6],worn=[.025,.115,2.1,.7],broken=true,
  soil=[3,.03,.7,.0052],crumbs=[[.16,.045,.2,.0015,-.8],[.07,.026,.1,.0011,-1]],patches=[6,.25,.6,.4,.7],
  clods=[.025,.09],stones=[.014,.062],rate=5000}={}){
  const cell=span/size,area=span*span,roll=dice(seed)
  const height=new Float32Array(size*size),tone=new Float32Array(size*size),rough=weather(size,span,...patches.slice(0,3),seed*7)
  for(let i=0;i<rough.length;i++)rough[i]=Math.min(2.2,Math.max(.15,patches[4]+patches[3]*rough[i]))
  const pick=([least,most],q)=>{const a=least**-q,b=most**-q;return (a-roll()*(a-b))**(-1/q)}
  const torn=broken?new Float32Array(size*size):null
  const list=Array.from({length:Math.round(.079*area*(craters[0]**-2-craters[1]**-2))},()=>pick(craters,2)).sort((a,b)=>b-a)
  for(const d of list){
    const R=d/2,x=roll()*span,z=roll()*span,t=roll()**worn[2],depth=d*(worn[0]+worn[1]*t),far=dish(roll)
    stamp(size,cell,x,z,Math.min(d*1.6,span*.49),(k,a,b)=>{
      const r=far(a,b,R)
      height[k]+=relief(r,depth,t*worn[3])
      const near=(r/1.18)**4
      if(near<6){
        const e=Math.exp(-near);rough[k]+=(broken?1.1:.4)*t*e
        if(torn)torn[k]=Math.max(torn[k],Math.min(.02*d,.0055)*Math.sqrt(t)*e)
      }
    })
  }
  if(torn){const n=weather(size,span,.22,.022,.7,seed*7+20);for(let k=0;k<height.length;k++)height[k]+=torn[k]*Math.max(n[k],-1.2)}
  {const n=weather(size,span,...soil.slice(0,3),seed*7+40);for(let k=0;k<height.length;k++)height[k]+=soil[3]*n[k]}
  crumbs.forEach(([hi,lo,hurst,tall,floor],i)=>{
    const n=weather(size,span,hi,lo,hurst,seed*7+60+20*i)
    for(let k=0;k<height.length;k++)height[k]+=tall*rough[k]*Math.max(n[k],floor)
  })
  // Fragments per square metre above a size in millimetres.
  const count=([least,most])=>(((least*1e3)**-2.11)-((most*1e3)**-2.11))*rate*area
  function lump(d,x,z,{high,bury,light}){
    const turn=roll()*Math.PI,wide=.6+.4*roll(),c=Math.cos(turn),s=Math.sin(turn),q=2+2*roll(),edge=.38+.22*roll(),lean=(roll()-.5)*.5,tip=(roll()-.5)*.5
    const faces=Array.from({length:3+roll()*3|0},()=>{const b=roll()*6.283;return [Math.cos(b),Math.sin(b),.6+.9*roll(),.75+.5*roll()]})
    const tall=d*high*(.34+.22*roll())
    stamp(size,cell,x,z,d*.55,(k,a,b)=>{
      const u=(a*c+b*s)/(d*.5),v=(b*c-a*s)/(d*.5*wide),r=Math.hypot(u,v)
      if(r>=1)return
      let h=(1-r**q)**edge*(1+lean*u+tip*v)
      for(const [cx,cz,slope,at] of faces)h=Math.min(h,Math.max(0,at-slope*(u*cx+v*cz-.2)))
      h=h*tall-bury*d
      if(h>0){height[k]+=h;if(light)tone[k]=light}
    })
  }
  if(clods){
    // More of them where the soil is broken already.
    let n=Math.round(2.2*count(clods))
    for(let tries=n*9;n>0&&tries>0;tries--){
      const x=roll()*span,z=roll()*span,k=Math.min(size-1,z/cell|0)*size+Math.min(size-1,x/cell|0)
      if(roll()>(rough[k]/2)**1.5)continue
      lump(pick(clods,2.11),x,z,{high:.46,bury:.03,light:0});n--
    }
  }
  for(let n=Math.round(count(stones));n>0;n--)lump(pick(stones,2.11),roll()*span,roll()*span,{high:1,bury:.07,light:.12+.33*roll()})
  return finishTile({size,span,height,tone})
}

// Slopes, the Sun's horizon and its square: averages of these three still make
// sense when a tile is seen from far away.
export function finishTile({size,span,height,tone}){
  const cell=span/size,n=size,rise=horizon(height,n,cell,{wrap:true})
  const shape=new Float32Array(n*n*4),shade=new Float32Array(n*n*2)
  for(let j=0,k=0;j<n;j++){
    const up=((j+n-1)%n)*n,down=((j+1)%n)*n
    for(let i=0;i<n;i++,k++){
      const l=j*n+(i+n-1)%n,r=j*n+(i+1)%n
      shape[k*4]=height[k]
      shape[k*4+1]=(height[r]-height[l])/(2*cell)
      shape[k*4+2]=(height[down+i]-height[up+i])/(2*cell)
      shape[k*4+3]=tone?tone[k]:0
      shade[k*2]=rise[k];shade[k*2+1]=rise[k]*rise[k]
    }
  }
  return {size,span,height,shape,shade}
}
export const coarse=()=>makeTile()
export const fine=()=>makeTile({span:2.1,seed:40,craters:[.02,.10],worn:[.02,.14,3,1],broken:false,soil:[.4,.006,.75,.0009],
  crumbs:[[.035,.009,.2,.00068,-.6],[.012,.005,.1,.00027,-9]],patches:[1,.05,.5,.22,.9],clods:null,stones:[.005,.022]})

// Half floats keep the textures small and can be filtered everywhere.
const pun=new Float32Array(1),bits=new Uint32Array(pun.buffer)
export function half(source){
  const out=new Uint16Array(source.length)
  for(let i=0;i<source.length;i++){
    pun[0]=source[i]
    const x=bits[0],sign=x>>>16&0x8000,e=(x>>>23&255)-112,m=x&0x7fffff
    if(e<=0)out[i]=e<-10?sign:sign|((m|0x800000)>>(1-e)+12)+((m|0x800000)>>(1-e)+11&1)
    else out[i]=e>=31?sign|0x7bff:(sign|e<<10|m>>13)+(m>>12&1)
  }
  return out
}
