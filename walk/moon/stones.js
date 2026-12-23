// Loose stones. Those that the crew's photographs show lie where they lay. The
// others are made up: their places follow from the square metre they lie in, so they
// are the same on every visit and nobody has to store them. Small ones are
// common: twice the size, a quarter of the number. Those under two centimetres
// are part of the soil (tiles.js).
import {dice,smooth} from './frame.js'
import {stones,distant} from './land.js'
import {pebbles as small} from './pebbles.js'
import {SMALLEST,breadth,heaped,lively,mapped,noise,relief,sight,watched,west,whole,words} from './ground.js'
import {blown} from './scour.js'

// Twelve letters each: x, z, longest side and height above the ground in cm, the way
// the long side runs, and the shape: the share across, pale or not, and which of the
// four lumps below comes closest to it in the photographs. All of them sit in the soil
// almost up to their widest place: none looks as if it had been set down on it. Ninety of them were compared with drawings of
// low and high stones in up to four photographs each: read by hand they had come out a third too high.
export const surveyed=words(stones,12).map((v,i)=>{
  const d=(v[6]*64+v[7])/100,high=(v[8]*64+v[9])/100,roll=dice(i+7),tone=(v[11]&8?1.16:.88)+.16*roll(),sunk=.36+.1*roll()
  return {x:whole(v[0],v[1],v[2])/100,z:whole(v[3],v[4],v[5])/100,d,yaw:v[10]*Math.PI/32,wide:.4+.08*(v[11]&7),tall:high/d*(.76+.24*smooth(.5,1.2,d))/(1-sunk),sunk,tone,shape:v[11]>>4,id:`photographed,${i}`}
})
// The small ones round Eagle and at the rim of Little West, two to thirty centimetres wide, each seen in the photographs that
// pebbles.js was made from. They are kept by square metres: a letter says how many lie in the next one, or from 48 on how
// many are empty. Four letters each: where in its square, the width and how pale, and how high it is for that. How long they are
// along the line of sight nobody could tell: that is made up, and so is how deep they sit.
export const pebbles=small.flatMap(({x:west,z:north,wide:across,text})=>{
  const v=words(text,1).flat(),out=[]
  for(let i=0,k=0;i<v.length;k++){
    if(v[i]>47){k+=v[i++]-48;continue}
    for(let n=v[i++];n>0;n--,i+=4){
      const id=`photographed,small,${west},${k},${n}`,roll=dice((k+1)*4099+n*127+west),wide=.62+.38*roll(),d=.018*1.2**(v[i+2]&15)*2/(1+wide),sunk=.34+.28*roll()**1.4,yaw=roll()*Math.PI*2
      out.push({x:west+k%across+(v[i]+.5)/64,z:north+(k/across|0)+(v[i+1]+.5)/64,d,yaw,wide,tall:(.1+.012*v[i+3])*(1+wide)/2/(1-sunk),sunk,tone:.84+.13*(v[i+2]>>4)+.06*roll(),shape:roll()*4|0,layer:d<.11?1:undefined,id})
    }
  }
  return out
})
// Those farther than twenty-five metres from Eagle were read from the photographs of all places that show them, by machine
// and, where that could not tell, by eye. Six letters each: x and z in thirteenths of a metre, the longest side, and in the
// last one how high it is for that, how pale, and whether it is a block. Nearly all of them turn a dark side to the cameras
// and a bright edge to the Sun. So one of the four sides that rocks.js gives to a block turns its back to the Sun.
export const farther=words(distant,6).map((v,i)=>{
  const roll=dice(i+1301),sunk=.36+.1*roll()
  return {x:whole(v[0],v[1])/13,z:whole(v[2],v[3])/13,d:breadth(v[4]),yaw:(whole(v[2],v[3])>0?1.41:.19)+.3*(roll()-.5)+Math.PI/2*(roll()*4|0),wide:.72+.24*roll(),tall:(.12+.08*(v[5]&7))/(1-sunk),sunk,tone:.8+.16*(v[5]>>3&3)+.08*roll(),shape:v[5]>>5?1+(roll()*2|0)*2:roll()*2|0?0:2,id:`photographed,far,${i}`}
})
// The ridge of broken rock on the floor of Little West. The largest blocks were measured from its rim (surveyed). These were read by eye from 5954
// and 5956, the two photographs that show it: x and z where the foot of each meets the ground, its width as seen from there, and its height for that.
const blocks=[68.65,-6.05,0.9,0.5, 68.89,-5.33,0.55,0.5, 71.08,-9.78,0.76,0.48, 70.19,-5.08,0.47,0.62, 69.58,-4,0.49,0.56, 68.71,-2.78,0.35,0.44, 69.16,-1.95,0.49,0.4, 69.87,-2.48,0.42,0.51, 70.47,-2.55,0.6,0.54, 72.19,-3.79,0.76,0.75, 71.97,-2.12,0.52,0.76, 73.84,-3.3,0.4,0.8, 73.4,-3.95,0.33,0.8, 73.9,-4.25,0.54,0.68, 74.01,-3.7,0.54,0.8, 75.11,-3.72,0.64,0.49, 75.82,-4.48,0.62,0.36, 76.22,-4.1,0.51,0.42, 72.86,-5.2,0.46,0.78, 73.01,-4.83,0.3,0.8, 70.51,-4.18,0.31,0.55, 73.23,-1.2,0.35,0.38, 73.64,-1.93,0.35,0.54, 76.12,-1.89,0.75,0.56, 77.08,-2.94,0.92,0.5, 77.01,-1.42,0.29,0.58, 74.83,0.06,0.4,0.43, 74.12,-2.15,0.25,0.49]
// Between them lies rubble of all sizes, half sunk in soil. That is made up.
const heap=()=>{
  const roll=dice(59),out=[],large=[...surveyed,...farther].filter(s=>Math.hypot(s.x-73,s.z+4)<12)
  // How far a stone reaches from its middle in the direction x, z.
  const half=(s,x,z)=>s.d/2*Math.hypot(x*Math.cos(s.yaw)-z*Math.sin(s.yaw),s.wide*(x*Math.sin(s.yaw)+z*Math.cos(s.yaw)))
  for(let i=0;i<blocks.length;i+=4){
    // What a photograph shows of a height is that of the whole ridge under a block, too.
    const [x,z,d,high]=blocks.slice(i,i+4),sunk=.34+.16*roll()
    out.push({x,z,d,yaw:Math.atan2(x-58,z-10)+.5*(roll()-.5),wide:.6+.35*roll(),tall:high*.72/(1-sunk),sunk,tone:.95+.2*roll(),shape:roll()*4|0,id:`block,${i/4}`})
  }
  for(let i=0;i<600;i++){
    const {x,z}=heaped(roll),[a,b]=i<120?[.18,.55]:[.07,.2],d=(a**-2-roll()*(a**-2-b**-2))**-.5,sunk=.34+.2*roll()
    const s={x,z,d,yaw:roll()*Math.PI*2,wide:.6+.38*roll(),tall:(.28+.3*roll())/(1-sunk),sunk,tone:.92+.25*roll(),shape:roll()*4|0,id:`block,${100+i}`}
    // They lean on each other, but none stands inside another.
    if([...large,...out].every(o=>{const x=o.x-s.x,z=o.z-s.z,l=Math.hypot(x,z)||1;return l>(o.d+d)*.5||l+.015>half(o,x/l,z/l)+half(s,x/l,z/l)}))out.push(s)
  }
  return out
}
// A stone of this size would be longer than a hundredth of the width of a photograph, and
// none may be made up. Closer to a lens than five metres that is less than a clod of soil.
// Round Eagle the photographs were searched for stones of five points: 'fine' says for each square of two metres how wide that is.
export const shown=(x,z)=>{
  for(const f of fields){const i=Math.floor((x-f.x)/2),j=Math.floor((z-f.z)/2);if(i>=0&&j>=0&&i<f.wide/2&&j<f.wide/2){const k=f.fine[j*f.wide/2+i];if(k<63)return .02*1.05**k}}
  return Math.max(.05,.01*watched(x,z))
}
const fields=small.map(f=>({...f,fine:words(f.fine,1).flat()}))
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
// How many times as many stones (oftener, from forty metres on) and clods (thicker) there are as small craters (lively, in ground.js), in the
// twelve directions from Eagle, north first and then to the east. Counted as dark and bright spots in seven photographs that look over that land.
const oftener=[1.,.15,.15,2.,1.5,1.5,1.5,2.4,1.1,1.,1.,.5],thicker=[1.2,1.1,1.3,1.8,1.6,1.5,1.4,1.8,.7,.7,.8,.6]
const often=(x,z,by=oftener)=>{const u=(Math.atan2(x,-z)/(Math.PI*2)+1)*12,i=Math.floor(u),f=smooth(0,1,u-i);return by[i%12]*(1-f)+by[(i+1)%12]*f}
const layers=[ // side of a cell, smallest and largest stone, how far they are drawn, all in metres
  {cell:1,least:.024,most:.06,see:14,few:.6},
  {cell:2,least:.06,most:.11,see:24,few:.5},
  {cell:6,least:.11,most:.25,see:120},
  {cell:16,least:.25,most:.9,see:160},
  {cell:64,least:.9,most:7,see:760,few:.012}
]
// Fragments per square metre that are larger than d. The counts from Surveyor's
// pictures fall off with a power between 1.8 and 2.6; above three centimetres
// the photographs of this site agree with the steeper end. Counted one by one on the ground that they show best, there are
// half as many from six to eleven centimetres. Of those from three to six only a third can be told from clods for sure, but the
// photographs have at least as many dark dots of that size as we draw with a little more than half.
export const count=(d,rate=1)=>rate*(d<.03?3.82*(d/.03)**-2.11:3.82*(d/.03)**-2.45)

const key=(i,j,l)=>(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(l+1,83492791))>>>0
// 'rich' says how many times more stones than usual lie near a place. 'clear' keeps
// a place free of stones that are made up.
export function createStones({height,rate=1,placed=[],clear=()=>false,rich=()=>1,hole=()=>0,low=()=>1}={}){
  const cells=new Map(),plots=new Map(),PLOT=16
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
    const touches=s=>s.x>x0-s.d&&s.x<x0+side+s.d&&s.z>z0-s.d&&s.z<z0+side+s.d,mine=about(x0,z0,side),near=mine.filter(touches)
    for(let m=l+1;n&&m<layers.length;m++){
      const w=layers[m].cell
      for(let b=Math.floor(z0/w);b*w<z0+side;b++)for(let a=Math.floor(x0/w);a*w<x0+side;a++)near.push(...cell(m,a,b).filter(touches))
    }
    list=[]
    const q=least<.03?2.11:2.45,a=least**-q,b=most**-q
    for(let k=0;k<n;k++){
      // Whole inside its own cell, so that it cannot meet one of the next.
      const d=(a-roll()*(a-b))**(-1/q),x=x0+d/2+roll()*(side-d),z=z0+d/2+roll()*(side-d)
      const yaw=roll()*Math.PI*2,wide=.62+.36*roll(),high=(.40+.36*roll())*low(x,z),deep=roll()**1.3,sunk=.34+.28*deep
      const s={x,z,d,yaw,wide,tall:high*(.84-.46*deep)/(1-sunk),sunk,tone:.76+.64*roll()**2.2,shape:roll()*8|0,slight:!l,id:`${id},${k}`}
      if(apart(near,x,z,d)&&apart(list,x,z,d)&&!clear(x,z,d))list.push(seat(s))
    }
    for(const p of mine)if(p.layer===l&&Math.floor(p.x/side)===i&&Math.floor(p.z/side)===j)list.push(p)
    if(cells.size>24000)cells.clear()
    cells.set(id,list)
    return list
  }
  // Four thousand of them have their place. So that nobody has to go through all for each square, they are kept by plots.
  for(const s of placed){
    const p=seat({...s,layer:s.layer??Math.max(0,layers.findIndex(l=>s.d<l.most))})
    for(let b=Math.floor((p.z-p.d)/PLOT);b*PLOT<=p.z+p.d;b++)for(let a=Math.floor((p.x-p.d)/PLOT);a*PLOT<=p.x+p.d;a++){
      const id=a+','+b
      if(!plots.has(id))plots.set(id,[])
      plots.get(id).push(p)
    }
  }
  function about(x,z,side){
    const out=new Set()
    for(let b=Math.floor(z/PLOT);b*PLOT<z+side;b++)for(let a=Math.floor(x/PLOT);a*PLOT<x+side;a++)for(const p of plots.get(a+','+b)??[])out.add(p)
    return [...out]
  }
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
  const near=mapped.filter(c=>!c.distant)
  // Clods lie on the edge of each small crater that the photographs show, and on the floor and the walls of the large ones.
  const broken=(x,z)=>{
    for(const c of near){const r=2*Math.hypot(x-c.x,z-c.z);if(c.d>3?r<c.d*1.05:c.fresh>.4&&r<c.d+1.6)return LUMPY}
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
    return k?usual*(1-k)+k*lively(x,z)*often(x,z)*Math.max(.12,1+1.3*noise(x/13,z/13,81)+.6*noise(x/5,z/5,82)):usual
  }
  // From forty metres on the photographs show low ones.
  const low=(x,z)=>1-.38*smooth(28,44,Math.hypot(x,z))
  // None is made up that a photograph would show, on the ground or against the sky.
  const clear=(x,z,d)=>Math.hypot(x,z)<2.4+d||d>shown(x,z)||d>.2&&ground.height(x,z)+d*.6>sight(x,z)||blown(x,z,d)||hollow(x,z)>.02
  return createStones({height:ground.height,rich,clear,hole:hollow,low,placed:[...surveyed,...pebbles,...farther,...heap()]})
}

// Where the tiles are too far away to be seen, the soil still is not smooth: it is covered with low lumps as broad
// as a hand or a step. Each square of ground holds up to sixteen, and rocks.js gives them their places. There are
// as many as the photographs are lively there, and none so wide that a photograph would show it by itself: where one was
// taken close by, they are no wider than a hand.
const squares=[{side:2.4,d:.55,from:15,to:76},{side:5,d:1.2,from:30,to:155},{side:10,d:2.4,from:62,to:290}],MANY=1.25
export function lumpsOn(){
  const cells=new Map()
  function cell(l,i,j){
    const id=(i*4096+j)*4+l
    let s=cells.get(id)
    if(s!==undefined)return s
    const {side,d,from,to}=squares[l],x=(i+.5)*side,z=(j+.5)*side,most=Math.min(d,shown(x,z)),many=MANY*lively(x,z)*often(x,z,thicker)*Math.max(.12,1+1.3*noise(x/19,z/19,83)+1.1*noise(x/8,z/8,84))
    s=null
    // Better few squares that are full than many with little in them.
    const share=Math.min(1,many*.9)
    if(most>(l?d*.35:.1)&&many>.12&&noise(i,j,85+l)<share*2-1)s={x,z,side,d:most,many:Math.min(1,many/share),from,to}
    if(cells.size>30000)cells.clear()
    cells.set(id,s)
    return s
  }
  return {
    // Without anything that smooths the edges (scale .5) half of them would be sparks. Then every other square stays empty.
    within(x,z,scale=1,out=[]){
      squares.forEach(({side,from,to},l)=>{
        const r=to,a=(from-side)**2,b=r*r
        for(let j=Math.floor((z-r)/side);j<=(z+r)/side;j++)for(let i=Math.floor((x-r)/side);i<=(x+r)/side;i++){
          const q=((i+.5)*side-x)**2+((j+.5)*side-z)**2,s=q>a&&q<b&&(scale>.6||noise(i,j,89+l)>0)?cell(l,i,j):null
          if(s)out.push(s)
        }
      })
      return out
    }
  }
}

// A ball of triangles. The first points of a finer one are those of a coarser one.
const balls=[]
export function ball(detail){
  if(balls[detail])return balls[detail]
  const t=(1+Math.sqrt(5))/2,points=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(v=>v/l)})
  let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
  for(let r=0;r<detail;r++){
    const middle=new Map(),next=[]
    const half=(a,b)=>{const k=a<b?a*10000+b:b*10000+a;if(!middle.has(k)){const p=points[a].map((v,i)=>v+points[b][i]),l=Math.hypot(...p);middle.set(k,points.push(p.map(v=>v/l))-1)}return middle.get(k)}
    for(const [a,b,c] of faces){const x=half(a,b),y=half(b,c),z=half(c,a);next.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}
    faces=next
  }
  return balls[detail]={points,faces}
}
// Broken rock. Its sides are flat pieces that lean inward and meet in corners, steep at the foot and lying back higher up, one of them is steeper
// than the others and one is a long slope. Pieces are missing, and nothing is even. The last digit of 'seed' says of which kind it is,
// as the photographs were read: 0 rounded, 1 and 3 a block, 2 a low one with a broad top. Everything above the widest place is rock,
// below it goes straight down: nobody sees that. Gives the distance of the surface for each direction.
// Ten came out as pyramids, seen from one side at least, and no stone in the photographs is one: these take the dice of another.
const other={10:113,11:164,13:148,21:105,32:110,33:103,43:139,63:112,71:116,73:123}
function lump(seed){
  const roll=dice((other[seed]??seed)*7919+13),kind=seed%10%4,cuts=[],turn=roll()*6.283
  const cut=(a,lean,far)=>cuts.push([Math.cos(a)*Math.cos(lean),Math.sin(lean),Math.sin(a)*Math.cos(lean),far])
  const n=kind===0?6:kind===2?6:4+(roll()*2|0),long=1+(roll()*(n-2)|0)
  for(let k=0;k<n;k++)cut(turn+(k+.7*(roll()-.5))*6.283/n,k===0?.02+.08*roll():k===long?.42+.3*roll():.05+.25*roll(),.74+.2*roll())
  const m=kind===2?2:3,lie=turn+(long+.5*(roll()-.5))*6.283/n
  for(let k=0;k<m;k++)cut(turn+(k+.5+.7*(roll()-.5))*6.283/m,.6+.45*roll(),kind===2?.78+.1*roll():.80+.15*roll())
  // The top is no table: it leans to the side of the long slope.
  cut(lie,1.571-(kind===2?.05+.2*roll():.12+.4*roll()),kind===2?.46+.08*roll():.54+.16*roll())
  // Pieces have broken out of it: between two of the places left there is a step.
  const steps=Array.from({length:kind===0?20:26},()=>{const a=roll()*6.283,u=-.15+1.1*roll(),s=Math.sqrt(Math.max(0,1-u*u));return [s*Math.cos(a),u,s*Math.sin(a),(roll()-.5)*(kind===0?.12:.2)]})
  const block=kind!==0,waves=Array.from({length:8},(_,i)=>[...[0,0,0].map(()=>(roll()-.5)*[5,17][i%2]),roll()*6.283,[.035,.022][i%2]])
  const over=(x,y,z)=>{
    let sum=0,near=-1,next=-1,own=0,other=0
    // The nearest of all these planes counts, and where two meet the edge is a little round.
    for(const c of cuts){let v=(x*c[0]+y*c[1]+z*c[2])/c[3];if(v>0){v*=v;v*=v;v*=v;sum+=block?v*v:v}}
    for(const c of steps){const v=x*c[0]+y*c[1]+z*c[2];if(v>near){next=near;other=own;near=v;own=c[3]}else if(v>next){next=v;other=c[3]}}
    let r=sum**(block?-1/16:-1/8)*(1+own+(other-own)*.5*(1-smooth(0,.035,near-next)))
    for(const c of waves)r*=1+c[4]*(Math.abs(Math.sin(c[0]*x+c[1]*y+c[2]*z+c[3]))-.6)
    return r
  }
  return (x,y,z)=>{
    if(y>=0)return over(x,y,z)
    const h=Math.hypot(x,z)||1e-6
    return ((h/over(x/h,0,z/h))**6+(-y/.6)**6)**(-1/6)
  }
}
// Which of the thirty-two a stone has: the kind that was read from the photographs, and for the rest a number that it keeps in the hand and
// after a throw.
export const formOf=s=>(s.shape&3)+4*(Math.floor(s.tone*7919)&7)
// And the dice that cut it.
export const seedOf=form=>(form>>2)*10+(form&3)
// Each fills a box of one metre, so that a stone is as large as its numbers say. rocks.js keeps all of them on the graphics card.
export function stoneForm(seed,detail=1){
  const {points:round,faces}=ball(detail),far=lump(seed),low=[9,9,9],high=[-9,-9,-9]
  const out=(x,y,z)=>{const r=far(x,y,z);return [x*r,y*r,z*r]},points=round.map(([x,y,z])=>out(x,y,z))
  for(const p of points)for(let a=0;a<3;a++){if(p[a]<low[a])low[a]=p[a];if(p[a]>high[a])high[a]=p[a]}
  const fit=p=>{for(let a=0;a<3;a++)p[a]=(p[a]-low[a])/(high[a]-low[a])-.5;return p}
  points.forEach(fit)
  const smooth=points.map(()=>[0,0,0]),flat=faces.map(([i,j,k])=>{
    const a=points[i],b=points[j],c=points[k],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
    const n=[y*w-z*v,z*u-x*w,x*v-y*u],l=Math.hypot(n[0],n[1],n[2])||1
    for(const q of [smooth[i],smooth[j],smooth[k]]){q[0]+=n[0];q[1]+=n[1];q[2]+=n[2]}
    return [n[0]/l,n[1]/l,n[2]/l]
  })
  for(const q of smooth){const l=Math.hypot(q[0],q[1],q[2])||1;q[0]/=l;q[1]/=l;q[2]/=l}
  return {points,faces,flat,smooth,on:(x,y,z)=>fit(out(x,y,z))}
}
export function stoneShape(seed,detail=1){
  const {points,faces,flat,smooth}=stoneForm(seed,detail),position=new Float32Array(faces.length*9),normal=new Float32Array(faces.length*9)
  // Between a facet and a pebble.
  const crisp=seed%10%4?.45:.25
  faces.forEach((f,k)=>f.forEach((i,j)=>{
    const n=flat[k].map((w,q)=>w*crisp+smooth[i][q]*(1-crisp)),m=Math.hypot(...n)
    for(let q=0;q<3;q++){position[(k*3+j)*3+q]=points[i][q];normal[(k*3+j)*3+q]=n[q]/m}
  }))
  return {position,normal}
}
