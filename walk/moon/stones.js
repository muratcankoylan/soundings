// Loose stones. Their places follow from the square metre they lie in, so they
// are the same on every visit and nobody has to store them. Small ones are
// common: twice the size, a quarter of the number. Those under six centimetres
// are part of the soil (tiles.js); a few of them lie on top of it here.
import {dice} from './frame.js'

const layers=[ // side of a cell, smallest and largest stone, how far they are drawn, all in metres
  {cell:1,least:.024,most:.06,see:7,few:.22},
  {cell:2,least:.06,most:.11,see:15},
  {cell:6,least:.11,most:.25,see:34},
  {cell:16,least:.25,most:.9,see:110},
  {cell:64,least:.9,most:7,see:760,few:.012}
]
// Fragments per square metre that are larger than d. The counts from Surveyor's
// pictures fall off with a power between 1.8 and 2.6; above three centimetres
// the photographs of this site agree with the steeper end.
export const count=(d,rate=1)=>rate*(d<.03?3.82*(d/.03)**-2.11:3.82*(d/.03)**-2.45)

const key=(i,j,l)=>(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(l+1,83492791))>>>0
// 'rich' says how many times more large stones than usual lie near a place.
export function createStones({height,rate=1,placed=[],clear=()=>false,rich=()=>1}={}){
  const cells=new Map()
  function cell(l,i,j){
    const id=`${l},${i},${j}`
    let list=cells.get(id)
    if(list)return list
    const {cell:side,least,most,few=1}=layers[l],roll=dice(key(i,j,l))
    const mean=(count(least,rate)-count(most,rate))*side*side*few*(l<3?1:rich((i+.5)*side,(j+.5)*side,least))
    // A Poisson draw keeps empty patches empty.
    let n=0;const limit=Math.exp(-mean)
    if(mean<30)for(let p=roll();p>limit;p*=roll())n++
    else n=Math.round(mean+Math.sqrt(mean)*(roll()+roll()+roll()-1.5)*2)
    list=[]
    const q=least<.03?2.11:2.45,a=least**-q,b=most**-q
    for(let k=0;k<n;k++){
      const d=(a-roll()*(a-b))**(-1/q),x=(i+roll())*side,z=(j+roll())*side
      const s={x,z,d,yaw:roll()*Math.PI*2,wide:.62+.36*roll(),tall:.40+.36*roll(),sunk:.16+.46*roll()**1.3,tone:.80+.36*roll(),shape:roll()*8|0,id:`${id},${k}`}
      if(!clear(x,z,d))list.push(s)
    }
    for(const p of placed)if(p.layer===l&&Math.floor(p.x/side)===i&&Math.floor(p.z/side)===j)list.push(p)
    if(cells.size>9000)cells.clear()
    cells.set(id,list)
    return list
  }
  for(const p of placed)p.layer??=Math.max(0,layers.findIndex(l=>p.d<l.most))
  const gone=new Set()
  return {
    layers,gone,
    // All stones whose middle is within reach of a place, largest layers first.
    within(x,z,reach,least=0,out=[]){
      for(let l=layers.length-1;l>=0;l--){
        const {cell:side,most,see}=layers[l]
        if(most<=least)continue
        const r=typeof reach==='function'?reach(see):Math.min(reach,see)
        for(let j=Math.floor((z-r)/side);j<=(z+r)/side;j++)for(let i=Math.floor((x-r)/side);i<=(x+r)/side;i++){
          for(const s of cell(l,i,j))if(s.d>=least&&!gone.has(s.id)&&(s.x-x)**2+(s.z-z)**2<r*r)out.push(s)
        }
      }
      return out
    },
    top:s=>height(s.x,s.z)+s.d*s.tall*(1-s.sunk)
  }
}

// Eight broken lumps. Each is a ball cut by a few flat faces and roughened.
export function stoneShape(seed,detail=1){
  const roll=dice(seed*7919+13),t=(1+Math.sqrt(5))/2
  let points=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(v=>v/l)})
  let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
  for(let r=0;r<detail;r++){
    const middle=new Map(),next=[]
    const half=(a,b)=>{const k=a<b?a*10000+b:b*10000+a;if(!middle.has(k)){const p=points[a].map((v,i)=>v+points[b][i]),l=Math.hypot(...p);middle.set(k,points.push(p.map(v=>v/l))-1)}return middle.get(k)}
    for(const [a,b,c] of faces){const x=half(a,b),y=half(b,c),z=half(c,a);next.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}
    faces=next
  }
  const cuts=Array.from({length:7},()=>{const u=roll()*2-1,a=roll()*Math.PI*2,s=Math.sqrt(1-u*u);return [s*Math.cos(a),u,s*Math.sin(a),.52+.34*roll()]})
  const wave=Array.from({length:4},()=>[roll()*5-2.5,roll()*5-2.5,roll()*5-2.5,roll()*6.28])
  points=points.map(p=>{
    let r=1
    for(const [x,y,z,d] of cuts){const c=p[0]*x+p[1]*y+p[2]*z;if(c*r>d)r=d/c}
    for(const [x,y,z,q] of wave)r+=.035*Math.sin(p[0]*x*2+p[1]*y*2+p[2]*z*2+q)
    return p.map(v=>v*r*.5)
  })
  const position=new Float32Array(faces.length*9),normal=new Float32Array(faces.length*9)
  const smooth=points.map(()=>[0,0,0])
  const flat=faces.map(f=>{
    const [a,b,c]=f.map(i=>points[i]),u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i])
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    for(const i of f)n.forEach((w,k)=>{smooth[i][k]+=w})
    const l=Math.hypot(...n)||1
    return n.map(w=>w/l)
  })
  faces.forEach((f,k)=>f.forEach((i,j)=>{
    const s=smooth[i],l=Math.hypot(...s)||1
    // Between a facet and a pebble.
    const n=flat[k].map((w,q)=>w*.62+s[q]/l*.38),m=Math.hypot(...n)
    for(let q=0;q<3;q++){position[(k*3+j)*3+q]=points[i][q];normal[(k*3+j)*3+q]=n[q]/m}
  }))
  return {position,normal}
}
