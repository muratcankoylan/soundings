// Use, dust and hands. One small tile is made when the museum opens and every
// room shares it, so that nothing in here looks as if it had come today.
//   r  soft blotches    g  scratches    b  dust and grit    a  smears of hands
import * as T from 'three'

const SIZE=512
let tile
export function patina(){
  if(tile)return tile
  const n=SIZE,data=new Uint8Array(n*n*4),scratch=new Float32Array(n*n)
  let seed=40591
  const roll=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  // Smooth noise that meets itself at the edges. Where a point lies between two
  // threads is the same in every row, so that is worked out once.
  const cloth=k=>{
    const grid=Float32Array.from({length:k*k},roll),from=new Int32Array(n),to=new Int32Array(n),soft=new Float64Array(n)
    for(let i=0;i<n;i++){
      const p=i*k/n,f=p-Math.floor(p)
      from[i]=Math.floor(p)%k;to[i]=(from[i]+1)%k;soft[i]=f*f*(3-2*f)
    }
    return (x,y)=>{
      const a=from[x],b=to[x],c=from[y]*k,d=to[y]*k,u=soft[x],v=soft[y]
      return (grid[c+a]*(1-u)+grid[c+b]*u)*(1-v)+(grid[d+a]*(1-u)+grid[d+b]*u)*v
    }
  }
  const blotch=[4,9,19,41,83].map(cloth),grit=cloth(256),hand=cloth(13)
  for(let s=0;s<210;s++){
    let x=roll()*n,y=roll()*n,a=roll()*6.283
    const length=20+roll()*roll()*260,depth=.25+.75*roll()*roll(),bend=(roll()-.5)*.006
    for(let i=0;i<length;i++){
      a+=bend;x=(x+Math.cos(a)+n)%n;y=(y+Math.sin(a)+n)%n
      const p=(y|0)*n+(x|0);scratch[p]=Math.max(scratch[p],depth*Math.sin(Math.PI*i/length))
    }
  }
  const byte=v=>255*Math.max(0,Math.min(1,v))
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
    let b=0,part=.5
    for(const f of blotch){b+=part*f(x,y);part*=.55}
    data[4*i]=byte((b-.28)*1.25)
    data[4*i+1]=byte(scratch[i])
    data[4*i+2]=byte(grit(x,y)**5)
    data[4*i+3]=byte(Math.max(0,Math.min(1,(hand((x*3)%n,y)-.55)*3))*grit((x*2)%n,(y*.5)|0))
  }
  tile=new T.DataTexture(data,n,n,T.RGBAFormat)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter
  tile.generateMipmaps=true;tile.anisotropy=1;tile.needsUpdate=true
  return tile
}
// What it does to a point P, in metres, on a face with normal N: how light it
// is (1 is unchanged), how much rougher, how much dust lies on it, and how deep
// a scratch goes. Reading the tile twice at two sizes hides that it repeats.
export const wear=`
  uniform sampler2D patinaMap;
  vec4 worn(vec3 P,vec3 N){
    // The side is chosen by the flat face and not by N, which turns over in the middle
    // of a rounded edge. Folds of exactly 45 degrees need the steps to decide.
    vec3 a=abs(N),s=abs(floor(17.*normalize(cross(dFdx(P),dFdy(P)))+.5));
    vec2 q=s.y>10.2?P.xz:s.x>s.z?P.zy:P.xy;
    vec4 far=texture2D(patinaMap,q*.21),near=texture2D(patinaMap,q.yx*1.13+.37);
    // Shoes and mops reach the foot of a wall.
    float foot=a.y<.6?1.-smoothstep(0.,.55,P.y):0.;
    return vec4((.62+.55*far.r+.22*(near.r-.5))*(1.-.28*foot*(.4+far.r)),
      .34*(far.r-.5)+.22*(near.r-.5)-.16*near.a,
      smoothstep(.45,.95,N.y)*(.25+.75*far.r)*(.6+.8*near.b),
      near.g*(.35+far.r));
  }`
