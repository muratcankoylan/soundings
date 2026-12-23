// What boots cannot walk through. Each obstacle is a post {x,z,r} or a rail
// {from:[x,z],to:[x,z],r}. One with a 'top' can be cleared by leaping over it.
export const GIRTH=.24 // half the width of a visitor in a suit
// Somebody can stand inside one all the same: they came down on it from a leap, or
// the clock was turned and it was set down on them. They may leave whichever way they
// like. If they stand still they slide off, by this much in a step of the gait, which
// is about a metre a second.
const SLIDE=.008,TOUCH=.01
// Things no higher than a knee, this close and all round somebody who came down between
// them, can shut a pocket with no way out. There one steps over them.
const KNEE=.45,CLOSE=.25

// Where boots end up that are set down at (x,z): there, or beside what stands in the way. Between Eagle's legs
// the struts shut corners that nobody walks out of, and a link can name a place in one. Or two struts hold each
// other's push, and somebody would stand in both. Then it is the nearest place with some room round it that
// somebody can leave.
const HAND=.125,round=[0,1,2,3,4,5,6,7].map(i=>[Math.sin(i*Math.PI/4)*HAND,Math.cos(i*Math.PI/4)*HAND])
export function setDown(block,x,z,y){
  let a=x,b=z
  for(let i=0;i<600;i++){const [p,q]=block(a,b,[a,b,y]);if(p===a&&q===b)break;a=p;b=q}
  const shut=new Set(),cell=(p,q)=>Math.round(p/HAND)+' '+Math.round(q/HAND)
  // Two metres straight on are free nearly everywhere. If not, they feel their way, a hand's breadth at a time and
  // outwards first, until they are as far away.
  const clear=(x,z)=>round.some(([u,v])=>{for(let i=2;i<=16;i+=2){const p=x+u*i,q=z+v*i,[s,t]=block(p,q,[p-u*2,q-v*2,y]);if(s!==p||t!==q)return false}return true})
  function open(x,z){
    if(clear(x,z))return true
    const seen=new Set([cell(x,z)]),way=[[x,z]],far=([p,q])=>Math.hypot(p-x,q-z)
    while(way.length){
      const [p,q]=way.pop(),next=[]
      if(far([p,q])>2)return true
      for(const [u,v] of round){const to=block(p+u,q+v,[p,q,y]),c=cell(...to);if(!seen.has(c)){seen.add(c);next.push(to)}}
      way.push(...next.sort((a,b)=>far(a)-far(b)))
    }
    for(const c of seen)shut.add(c)
    return false
  }
  const room=(p,q)=>[[0,0],...round].every(([u,v])=>{const [s,t]=block(p+u,q+v,[p,q,y]);return s===p+u&&t===q+v})
  if(block.depth(a,b,y)<.03&&open(a,b))return [a,b]
  for(let far=.25;far<6;far+=.25)for(let i=0;i<16;i++){
    const p=x+Math.sin(i*Math.PI/8)*far,q=z+Math.cos(i*Math.PI/8)*far
    if(!shut.has(cell(p,q))&&room(p,q)&&open(p,q))return [p,q]
  }
  return [a,b]
}

export function blocker(list,height){
  let mx=0,mz=0
  // Distance from the middle of a post or a rail. Leaves the middle in mx and mz.
  function reach(s,x,z){
    mx=s.x;mz=s.z
    if(s.from){
      const [ax,az]=s.from,ux=s.to[0]-ax,uz=s.to[1]-az,l=ux*ux+uz*uz
      const k=l?Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/l)):0
      mx=ax+ux*k;mz=az+uz*k
    }
    return Math.hypot(x-mx,z-mz)
  }
  const over=(s,x,z,last)=>s.top!==undefined&&last[2]-height(x,z)>=s.top
  function free(x,z,last,slide){
    // Whoever is on something low may walk off it whichever way they like.
    const near=list(last[0],last[1]),far=s=>reach(s,last[0],last[1])-s.r-GIRTH,low=s=>s.top<=KNEE
    // The bearings of the low ones. Where a half circle is free of them, there is a way out.
    const bearings=near.filter(s=>low(s)&&far(s)<CLOSE).map(s=>{reach(s,last[0],last[1]);return Math.atan2(mz-last[1],mx-last[0])}).sort((a,b)=>a-b)
    const shut=bearings.length>2&&bearings.every((a,i)=>(i?a-bearings[i-1]:a-bearings.at(-1)+Math.PI*2)<Math.PI)
    const all=near.filter(s=>slide||s.top===undefined||far(s)>=-.03&&!(shut&&low(s)))
    // Twice, because leaving one obstacle can lead into its neighbour.
    for(let round=0;round<2;round++)for(const s of all){
      const full=s.r+GIRTH
      if(reach(s,x,z)>=full||over(s,x,z,last))continue
      const least=Math.min(full,reach(s,last[0],last[1])+slide),d=reach(s,x,z)
      if(d>=least)continue
      let dx=x-mx,dz=z-mz,l=d
      if(l<1e-6){dx=last[0]-mx;dz=last[1]-mz;l=Math.hypot(dx,dz)}
      if(l<1e-6){dx=l=1;dz=0}
      x=mx+dx/l*least;z=mz+dz/l*least
    }
    // Nobody is pressed deeper into anything than they were.
    for(const s of all){
      const d=reach(s,x,z),full=s.r+GIRTH-TOUCH
      if(d<full&&!over(s,x,z,last)&&d<Math.min(full,reach(s,last[0],last[1]))-1e-6)return null
    }
    return [x,z]
  }
  // The nearest free place to (x,z) for boots that were at last=[x,z,y]. And how deep somebody who stands there
  // is in anything.
  return Object.assign((x,z,last)=>{
    const still=Math.abs(x-last[0])+Math.abs(z-last[1])<1e-6
    return still&&free(x,z,last,SLIDE)||free(x,z,last,0)||[last[0],last[1]]
  },{depth:(x,z,y)=>Math.max(0,...list(x,z).filter(s=>!over(s,x,z,[x,z,y])).map(s=>s.r+GIRTH-reach(s,x,z)))})
}
