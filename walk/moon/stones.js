// Loose stones. Those that the crew's photographs show lie where they lay. The
// others are made up: their places follow from the square metre they lie in, so they
// are the same on every visit and nobody has to store them. Small ones are
// common: twice the size, a quarter of the number. Those under six centimetres
// are part of the soil (tiles.js); a few of them lie on top of it here.
import {dice,smooth} from './frame.js'
import {stones} from './land.js'
import {SMALLEST,heaped,lively,mapped,noise,relief,sight,watched,west,whole,words} from './ground.js'
import {blown} from './scour.js'

// Twelve letters each: x, z, longest side and height above the ground in cm, the way
// the long side runs, and the shape: the share across, pale or not, and which of the
// four lumps below comes closest to it in the photographs.
export const surveyed=words(stones,12).map((v,i)=>{
  const d=(v[6]*64+v[7])/100,high=(v[8]*64+v[9])/100,roll=dice(i+7),tone=(v[11]&8?1.16:.88)+.16*roll(),sunk=.15+.1*roll()
  return {x:whole(v[0],v[1],v[2])/100,z:whole(v[3],v[4],v[5])/100,d,yaw:v[10]*Math.PI/32,wide:.4+.08*(v[11]&7),tall:high/d/(1-sunk),sunk,tone,shape:v[11]>>4,id:`photographed,${i}`}
})
// The blocks of the heap on the floor of Little West. Only the largest could be measured
// from its rim. The others are made up.
const heap=()=>{
  const roll=dice(59),out=[]
  for(let i=0;i<380;i++){
    const {x,z}=heaped(roll),d=(.2**-2-roll()*(.2**-2-.9**-2))**-.5
    const s={x,z,d,yaw:roll()*Math.PI*2,wide:.6+.35*roll(),tall:.5+.35*roll(),sunk:.12+.2*roll(),tone:.95+.25*roll(),shape:roll()*4|0,id:`block,${i}`}
    if([...surveyed,...out].every(o=>Math.hypot(o.x-s.x,o.z-s.z)>(o.d+d)*.5))out.push(s)
  }
  return out
}
// A stone of this size would be longer than a hundredth of the width of a photograph, and
// none may be made up. Closer to a lens than five metres that is less than a clod of soil.
export const shown=(x,z)=>Math.max(.05,.01*watched(x,z))
// Craters too narrow for the grid of heights: how deep the soil lies in them there.
const narrow=mapped.filter(c=>c.d<SMALLEST),hollow=(x,z)=>{
  let q=0
  for(const c of narrow){
    const a=x-c.x,b=z-c.z,r=(a*a+b*b)*4/c.d/c.d
    if(r<1)q=Math.max(q,-relief(Math.sqrt(r),c.depth,c.fresh))
  }
  return q
}

const LUMPY=2.6
const layers=[ // side of a cell, smallest and largest stone, how far they are drawn, all in metres
  {cell:1,least:.024,most:.06,see:7,few:.22},
  {cell:2,least:.06,most:.11,see:24},
  {cell:6,least:.11,most:.25,see:120},
  {cell:16,least:.25,most:.9,see:160},
  {cell:64,least:.9,most:7,see:760,few:.012}
]
// Fragments per square metre that are larger than d. The counts from Surveyor's
// pictures fall off with a power between 1.8 and 2.6; above three centimetres
// the photographs of this site agree with the steeper end.
export const count=(d,rate=1)=>rate*(d<.03?3.82*(d/.03)**-2.11:3.82*(d/.03)**-2.45)

const key=(i,j,l)=>(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(l+1,83492791))>>>0
// 'rich' says how many times more stones than usual lie near a place. 'clear' keeps
// a place free of stones that are made up.
export function createStones({height,rate=1,placed=[],clear=()=>false,rich=()=>1,hole=()=>0,low=()=>1}={}){
  const cells=new Map()
  // On a slope or over a hollow a stone goes in deeper, or its lower side would hang in the
  // air. It looks out of the ground as far as before.
  const seat=s=>{
    if(s.d<.06)return s
    const {x,z}=s,r=s.d*.4,low=hole(x,z)+Math.max(0,height(x,z)-Math.min(height(x+r,z),height(x-r,z),height(x,z+r),height(x,z-r)))
    const tall=s.tall+low/s.d;s.sunk=1-s.tall*(1-s.sunk)/tall;s.tall=tall
    return s
  }
  // No stone stands inside another.
  const apart=(list,x,z,d)=>list.every(s=>(s.x-x)**2+(s.z-z)**2>((s.d+d)*.5)**2)
  function cell(l,i,j){
    const id=`${l},${i},${j}`
    let list=cells.get(id)
    if(list)return list
    const {cell:side,least,most,few=1}=layers[l],roll=dice(key(i,j,l)),x0=i*side,z0=j*side
    const mean=(count(least,rate)-count(most,rate))*side*side*few*rich(x0+side/2,z0+side/2,least)
    // A Poisson draw keeps empty patches empty.
    let n=0;const limit=Math.exp(-mean)
    if(mean<30)for(let p=roll();p>limit;p*=roll())n++
    else n=Math.round(mean+Math.sqrt(mean)*(roll()+roll()+roll()-1.5)*2)
    const touches=s=>s.x>x0-s.d&&s.x<x0+side+s.d&&s.z>z0-s.d&&s.z<z0+side+s.d,near=placed.filter(touches)
    for(let m=l+1;n&&m<layers.length;m++){
      const w=layers[m].cell
      for(let b=Math.floor(z0/w);b*w<z0+side;b++)for(let a=Math.floor(x0/w);a*w<x0+side;a++)near.push(...cell(m,a,b).filter(touches))
    }
    list=[]
    const q=least<.03?2.11:2.45,a=least**-q,b=most**-q
    for(let k=0;k<n;k++){
      // Whole inside its own cell, so that it cannot meet one of the next.
      const d=(a-roll()*(a-b))**(-1/q),x=x0+d/2+roll()*(side-d),z=z0+d/2+roll()*(side-d)
      const s={x,z,d,yaw:roll()*Math.PI*2,wide:.62+.36*roll(),tall:(.40+.36*roll())*low(x,z),sunk:.16+.46*roll()**1.3,tone:.80+.36*roll(),shape:roll()*8|0,id:`${id},${k}`}
      if(apart(near,x,z,d)&&apart(list,x,z,d)&&!clear(x,z,d))list.push(seat(s))
    }
    for(const p of placed)if(p.layer===l&&Math.floor(p.x/side)===i&&Math.floor(p.z/side)===j)list.push(p)
    if(cells.size>24000)cells.clear()
    cells.set(id,list)
    return list
  }
  placed=placed.map(p=>seat({...p,layer:p.layer??Math.max(0,layers.findIndex(l=>p.d<l.most))}))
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

// All of them, as they lie round Eagle.
export function stonesOn(ground){
  // Clods lie on the edge of each small crater that the photographs show, and on the floor and the walls of the large ones.
  const broken=(x,z)=>{
    for(const c of mapped){const r=2*Math.hypot(x-c.x,z-c.z);if(c.d>3?r<c.d*1.05:c.fresh>.4&&r<c.d+1.6)return LUMPY}
    return 1
  }
  // What West crater threw out still lies around it: the field of boulders over which
  // Eagle flew on. Near Eagle the photographs show half as many as is usual.
  const rich=(x,z,least)=>{
    if(least<.11)return broken(x,z)
    const r=Math.hypot(x-west.x,z-west.z)/west.d,usual=.55*(r<.44?least<.9?1:8:1+(least<.9?4:380)*Math.exp(-(((r-.5)/.42)**2)))
    if(least>=.9)return usual
    // They lie in patches.
    const off=Math.hypot(x,z),k=smooth(28,44,off)*(1-smooth(170,260,off))
    return k?usual*(1-k)+k*lively(x,z)*Math.max(.12,1+1.3*noise(x/13,z/13,81)+.6*noise(x/5,z/5,82)):usual
  }
  // From forty metres on the photographs show low ones.
  const low=(x,z)=>1-.38*smooth(28,44,Math.hypot(x,z))
  // None is made up that a photograph would show, on the ground or against the sky.
  const clear=(x,z,d)=>Math.hypot(x,z)<2.4+d||d>shown(x,z)||d>.2&&ground.height(x,z)+d*.6>sight(x,z)||blown(x,z,d)||hollow(x,z)>.02
  return createStones({height:ground.height,rich,clear,hole:hollow,low,placed:[...surveyed,...heap()]})
}

// Where the tiles are too far away to be seen, the soil still is not smooth: it is covered with low lumps as broad
// as a hand or a step. Each square of ground holds up to sixteen, and rocks.js gives them their places. There are
// as many as the photographs are lively there, and none so wide that a photograph would show it by itself.
const squares=[{side:2.4,d:.55,from:15,to:76},{side:5,d:1.2,from:30,to:155},{side:10,d:2.4,from:62,to:290}],MANY=1
export function lumpsOn(){
  const cells=new Map()
  function cell(l,i,j){
    const id=(i*4096+j)*4+l
    let s=cells.get(id)
    if(s!==undefined)return s
    const {side,d,from,to}=squares[l],x=(i+.5)*side,z=(j+.5)*side,most=Math.min(d,shown(x,z)),many=MANY*Math.sqrt(lively(x,z))*Math.max(.12,1+noise(x/19,z/19,83)+.7*noise(x/8,z/8,84))
    s=null
    // Better few squares that are full than many with little in them.
    const share=Math.min(1,many*1.5)
    if(most>d*.35&&many>.12&&noise(i,j,85+l)<share*2-1)s={x,z,side,d:most,many:Math.min(1,many/share),from,to}
    if(cells.size>30000)cells.clear()
    cells.set(id,s)
    return s
  }
  return {
    within(x,z,scale=1,out=[]){
      squares.forEach(({side,from,to},l)=>{
        const r=to,a=(from-side)**2,b=r*r
        for(let j=Math.floor((z-r)/side);j<=(z+r)/side;j++)for(let i=Math.floor((x-r)/side);i<=(x+r)/side;i++){
          const q=((i+.5)*side-x)**2+((j+.5)*side-z)**2,s=q>a&&q<b?cell(l,i,j):null
          if(s)out.push(s)
        }
      })
      return out
    }
  }
}

// Four broken lumps in each fineness: a rounded one, two blocks and a low one with a broad
// top. Each is a ball cut by flat faces and roughened. In the photographs no edge is sharp,
// and a block looks out of the soil with sides that lean inward.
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
  const form=seed%10%4,any=(n,near,more)=>Array.from({length:n},()=>{const u=roll()*2-1,a=roll()*Math.PI*2,s=Math.sqrt(1-u*u);return [s*Math.cos(a),u,s*Math.sin(a),near+more*roll()]})
  const face=(x,y,z,d)=>{const v=[x,y,z].map(w=>w+(roll()-.5)*.5),l=Math.hypot(...v);return [...v.map(w=>w/l),d+.16*roll()]}
  const cuts=form===0?any(7,.62,.26):form===2?[[.25,.9,.2],[-.75,.65,.1],[.15,.55,-.85],[-.1,.5,.9],[.95,.35,0]].map(v=>face(...v,.36)).concat([[0,-1,0,.5]],any(3,.6,.2))
    :[[1,.5,0],[-1,.6,0],[0,1,0],[0,-1,0],[0,.5,1],[0,.6,-1]].map(v=>face(...v,.44)).concat(any(6,.55,.16))
  const wave=Array.from({length:9},(_,i)=>[...[0,0,0].map(()=>(roll()*10-5)*(i<4?1:2.2)),roll()*6.28,i<4?.035:.013])
  points=points.map(p=>{
    let near=1
    for(const [x,y,z,d] of cuts)near+=Math.max(0,(p[0]*x+p[1]*y+p[2]*z)/d)**7
    let r=near**(-1/7)
    for(const [x,y,z,q,w] of wave)r+=w*Math.sin(p[0]*x+p[1]*y+p[2]*z+q)
    return p.map(v=>v*r)
  })
  // It fills a box of one metre, so that a stone is as large as its numbers say.
  for(let a=0;a<3;a++){
    const v=points.map(p=>p[a]),lo=Math.min(...v),hi=Math.max(...v)
    for(const p of points)p[a]=(p[a]-lo)/(hi-lo)-.5
  }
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
    const crisp=form?.45:.25,n=flat[k].map((w,q)=>w*crisp+s[q]/l*(1-crisp)),m=Math.hypot(...n)
    for(let q=0;q<3;q++){position[(k*3+j)*3+q]=points[i][q];normal[(k*3+j)*3+q]=n[q]/m}
  }))
  return {position,normal}
}
