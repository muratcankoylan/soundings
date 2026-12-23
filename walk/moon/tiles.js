// Two square pieces of ground that repeat without a seam. The larger one holds
// small craters, broken soil and clods, the smaller one the grain underfoot.
// Counts follow the surveys: a fragment half as wide is four times as common,
// and so is a crater. The soil between them is no plane: in the photographs its light
// changes at every size from two centimetres to two metres. It is a carpet of low grains that
// touch, with swells under it and single clods on it. Waves and creases are kept low: seen from
// the side they are lines, and soil that is made of them looks combed.
import {dice} from './frame.js'
import {horizon,relief} from './ground.js'

// One pass of the fast Fourier transform over every row of a square.
function rows(re,im,n){
  const cos=new Float64Array(n/2),sin=new Float64Array(n/2),turn=new Uint32Array(n),R=new Float64Array(n),I=new Float64Array(n)
  for(let i=0;i<n/2;i++){cos[i]=Math.cos(2*Math.PI*i/n);sin[i]=Math.sin(2*Math.PI*i/n)}
  for(let i=1,bits=Math.log2(n);i<n;i++)turn[i]=turn[i>>1]>>1|(i&1)<<bits-1
  for(let j=0;j<n;j++){
    const row=j*n
    let empty=true
    for(let i=0;i<n;i++){const k=row+turn[i];R[i]=re[k];I[i]=im[k];if(R[i]||I[i])empty=false}
    if(empty)continue
    for(let half=1,step=n/2;half<n;half*=2,step/=2)for(let a=0;a<n;a+=2*half)for(let k=a,w=0;k<a+half;k++,w+=step){
      const m=k+half,c=cos[w],s=sin[w],x=R[m]*c-I[m]*s,y=R[m]*s+I[m]*c
      R[m]=R[k]-x;I[m]=I[k]-y;R[k]+=x;I[k]+=y
    }
    for(let i=0;i<n;i++){re[row+i]=R[i];im[row+i]=I[i]}
  }
}
function flip(a,n){
  const out=new Float32Array(n*n)
  for(let y=0;y<n;y+=16)for(let x=0;x<n;x+=16)for(let j=y;j<y+16;j++)for(let i=x;i<x+16;i++)out[i*n+j]=a[j*n+i]
  return out
}
// Two pieces of random ground that have nothing to do with each other, each the sum of all
// waves that fit into the tile. Bumps from 'hi' down to 'lo' metres across; the lower 'hurst',
// the more of the small ones. 'steep' is the usual slope, or with 'flat' the usual height.
function waves(size,span,first,second,roll){
  let re=new Float32Array(size*size),im=new Float32Array(size*size),powers=[0,0]
  const loud=[first,second].map(([hi,lo,hurst])=>Float32Array.from({length:size},(_,r)=>{
    const wide=span/2/(r+1e-9);return wide>hi*1.5||wide<lo*.7?0:Math.min(1,Math.max(0,3*(1.5-wide/hi)))*Math.min(1,Math.max(0,(wide/lo-.7)/.3))*(r+1e-9)**(-1-hurst)}))
  const most=size/2-1
  for(let v=0;v<=most;v++)for(let u=v?-most:1;u<=most;u++){
    const r=Math.sqrt(u*u+v*v),i=r|0,f=r-i
    if(i>size-2)continue
    const a=loud[0][i]+(loud[0][i+1]-loud[0][i])*f,b=loud[1][i]+(loud[1][i+1]-loud[1][i])*f
    if(!a&&!b)continue
    const ar=a*(roll()-.5),ai=a*(roll()-.5),br=b*(roll()-.5),bi=b*(roll()-.5),k=v*size+(u+size)%size,o=(size-v)%size*size+(size-u)%size
    const pull=r*r*(2*Math.PI/span)**2/2
    powers[0]+=2*(ar*ar+ai*ai)*(first[4]?1:pull);powers[1]+=2*(br*br+bi*bi)*(second[4]?1:pull)
    re[k]=ar-bi;im[k]=ai+br;re[o]=ar+bi;im[o]=br-ai
  }
  rows(re,im,size);re=flip(re,size);im=flip(im,size);rows(re,im,size)
  const g=first[3]/Math.sqrt(powers[0]||1),h=second[3]/Math.sqrt(powers[1]||1)
  for(let i=0;i<re.length;i++){re[i]*=g;im[i]*=h}
  return [re,im]
}
function stamp(size,cell,x,z,reach,draw){
  const u=x/cell-.5,v=z/cell-.5,r=reach/cell
  for(let j=Math.ceil(v-r);j<=v+r;j++)for(let i=Math.ceil(u-r);i<=u+r;i++){
    draw(((j%size+size)%size)*size+(i%size+size)%size,(i-u)*cell,(j-v)*cell)
  }
}

// A crater of radius 1 and depth 1, from the middle to four radii: new, then old.
const LONG=1024,bowls=[1,0].map(fresh=>Float32Array.from({length:LONG+2},(_,i)=>relief(i/LONG*4,1,fresh)))

export const settings={
  coarse:{size:1024,span:12.8,seed:11,craters:[.08,.4],worn:[.025,.10,1.9,.5],
    soil:[1.2,.35,.75,.03],crust:[.05,.025,.7,.0002],ledge:[.9,.05,.75,.6,0],patches:[4,.25,.6,.28],
    drift:[.5,.05,.4,.45],grain:[.12,.05,.02,.04,.4,.3],crumbs:[.08,.05,.07,.15,1.6,.45],dents:null,pale:[.7,.03,-.4,.0145],stones:[.014,.062],rate:2500},
  fine:{size:1024,span:1.5,seed:40,craters:[.02,.10],worn:[.02,.05,3,.6],
    soil:[.025,.004,.3,.12],crust:[.012,.004,.3,.0001],ledge:[.16,.010,.7,.6,0],patches:[.8,.05,.5,.3],
    drift:[.35,.02,.4,.15],grain:[.018,.004,1.2,.05,.2,.3],crumbs:[.024,.005,.05,.3,2.2,.45],dents:null,pale:[.08,.0045,-.15,.009],stones:[.004,.022],rate:3000}
}
// Counts and depths come from surveys, the rest was fitted to photographs.
//   craters  smallest and largest width in metres; N(>d) = .079 / d² for each m²
//   worn     how depth over width runs from old to new, and how rare new ones are
//   soil     smooth bumps: from, to, how their height falls with width, usual slope
//   crust    the same for lumps that touch in sharp creases
//   ledge    plates of crust: from, to, the same fall, plates for each bump, height of a step
//   patches  rougher and calmer ground: from, to, the same fall, how much
//   drift    where the crumbs lie closer and higher: from, to, the same fall, how much
//   grain    low lumps that touch and cover the ground: widest, narrowest, the share of the ground that each size is thrown on,
//            their usual height over width, how closely they keep to the drifts, and how torn their outline is
//   crumbs   the same for single clods. Most of them are lower than that, a few much higher
//   dents    the same for small hollows
//   pale     paler and darker soil: from, to, the same fall, how much
//   stones   smallest and largest width
export function makeTile({size,span,seed,craters,worn,soil,crust,ledge,patches,drift,grain,crumbs,dents,pale,stones,rate}){
  const cell=span/size,area=span*span,all=size*size,roll=dice(seed)
  const height=new Float32Array(all)
  const [rough,plate]=waves(size,span,[...patches,1],[...ledge.slice(0,4),1],roll),[bumps,lumps]=waves(size,span,soil,crust,roll),[thick,tone]=waves(size,span,[...drift,1],[...pale,1],roll)
  // What frays an edge is as wide as a lump.
  let sum=0;for(const v of lumps)sum+=v*v
  const usual=Math.sqrt(sum/all)||1
  for(let i=0;i<all;i++){rough[i]=Math.min(1.7,Math.max(.3,Math.exp(rough[i])));lumps[i]/=usual}
  const pick=([least,most],q)=>{const a=least**-q,b=most**-q;return (a-roll()*(a-b))**(-1/q)}
  const list=Array.from({length:Math.round(.079*area*(craters[0]**-2-craters[1]**-2))},()=>pick(craters,2)).sort((a,b)=>b-a)
  for(const d of list){
    const R=d/2,x=roll()*span,z=roll()*span,t=roll()**worn[2],depth=d*(worn[0]+worn[1]*t),young=t*worn[3]
    // Out of round, and frayed.
    const a2=.10*(roll()-.5)*2,b2=.10*(roll()-.5)*2,a3=.07*(roll()-.5)*2,b3=.07*(roll()-.5)*2,torn=.10+.10*roll()
    const [A,B]=bowls,u0=x/cell-.5,v0=z/cell-.5,r=Math.min(d*1.6,span*.49)/cell
    for(let j=Math.ceil(v0-r);j<=v0+r;j++){
      const row=((j%size+size)%size)*size,b=(j-v0)*cell
      for(let i=Math.ceil(u0-r);i<=u0+r;i++){
        const k=row+(i%size+size)%size,a=(i-u0)*cell,l=Math.sqrt(a*a+b*b)+1e-9,t1=a/l,s1=b/l,c2=t1*t1-s1*s1,s2=2*t1*s1
        const q=l/R*(1+a2*c2+b2*s2+a3*(c2*t1-s2*s1)+b3*(s2*t1+c2*s1)+torn*lumps[k]*.5)*LONG/4
        if(q>=LONG)continue
        const h=q|0,f=q-h,sharp=A[h]+(A[h+1]-A[h])*f,soft=B[h]+(B[h+1]-B[h])*f
        height[k]+=depth*(young*sharp+(1-young)*soft)
        // A new crater has thrown out clods, and soil that the Sun has not yet darkened.
        const near=(q/LONG*4/1.18)**4
        if(near<6){const there=young*Math.exp(-near);rough[k]+=.5*there;tone[k]+=.063*there}
      }
    }
  }
  for(let i=0;i<all;i++){
    const r=rough[i],q=plate[i]+.12*lumps[i]+100,f=q-Math.floor(q),s=f<.16?f/.16:1
    height[i]+=r*(bumps[i]+Math.abs(lumps[i])*usual+ledge[4]*(s*s*(3-2*s)-f))
  }
  // What lies about lies where it fell: every size covers its share of the ground, and more of it where the soil
  // is loose. A clod is two or three lumps grown together, with a torn outline, and sits in the soil. Dents are pressed into it.
  function strew([most,least,share,high,heaps,torn],sign,low){
    for(let d=most;d>least;d/=2)for(let n=Math.round(share*area/(.7854*(d*.75)**2));n>0;n--){
      const x=roll()*size,z=roll()*size,k=(z|0)*size+(x|0),loose=Math.exp(heaps*thick[k])*rough[k]
      if(loose<roll()*2.5)continue
      const wide=d*(.5+.5*roll()),tall=low?high*(.4+1.2*roll()):Math.min(.6,-high*Math.log(1-roll())),parts=sign>0?1+roll()*3|0:1,sill=height[k]
      for(let q=0;q<parts;q++){
        const own=wide*(q?.35+.5*roll():parts>1?.8:1),r=Math.max(own/2/cell,.75),long=1+.6*roll(),turn=roll()*Math.PI,c=Math.cos(turn)/r,s=Math.sin(turn)/r,R=r*long*(1+.5*torn)
        const aside=q?wide/2/cell*(.4+.5*roll()):0,round=roll()*2*Math.PI,u=x+aside*Math.cos(round),v=z+aside*Math.sin(round),rise=own*tall*(q?.7+.6*roll():1)
        for(let j=Math.ceil(v-R);j<=v+R;j++)for(let i=Math.ceil(u-R);i<=u+R;i++){
          const a=((i-u)*c+(j-v)*s)/long,b=(j-v)*c-(i-u)*s,o=(j&size-1)*size+(i&size-1),e=(a*a+b*b)*(1+torn*lumps[o])
          if(e>=1||e<0)continue
          if(sign>0)height[o]=Math.max(height[o],sill+rise*(low?1-e:Math.sqrt(1-e))*(1+.35*torn*lumps[o]))
          else height[o]-=rise*(1-e)*(1-e)
        }
      }
    }
  }
  if(grain)strew(grain,1,true)
  if(dents)strew(dents,-1)
  if(crumbs)strew(crumbs,1)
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
      if(h>0){height[k]+=h;tone[k]=light}
    })
  }
  for(let n=Math.round(count(stones));n>0;n--)lump(pick(stones,2.11),roll()*span,roll()*span,{high:1,bury:.07,light:.055+.15*roll()})
  let mean=0;for(const h of height)mean+=h/all
  for(let i=0;i<all;i++)height[i]-=mean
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
export const coarse=()=>makeTile(settings.coarse)
export const fine=()=>makeTile(settings.fine)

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
