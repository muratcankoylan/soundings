// Where can somebody get to? The floor itself is asked, one small step after
// another, so there is no second copy of any wall in here that could be wrong.
export const EYE=1.64 // metres from the floor to the eye, as in body.js
const ways=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]

// The floor without a body: no speed, no turning, only what it allows. 'most' is
// how far the fastest visitor moves between two questions, 3.2 cm in the museum.
// With longer steps one gets into corners that nobody can walk into.
export function feet({T,step,most=.03}){
  const last=new T.Vector3(),next=new T.Vector3(),stats={asked:0,thrown:[]}
  function one(dx,dz){
    next.set(last.x+dx,EYE,last.z+dz)
    step(next,last);stats.asked++
    const moved=Math.hypot(next.x-last.x,next.z-last.z)
    if(!(moved<.12)&&stats.thrown.length<50)stats.thrown.push({x:last.x,z:last.z,dx,dz,to:[next.x,next.z]})
    last.x=next.x;last.z=next.z
  }
  return {stats,
    // Which way does the floor push back, when somebody wants to go along
    // (dx,dz)? Null where they get on. Not always the way they want to go.
    refuses(x,z,dx,dz,far=.3){
      const l=Math.hypot(dx,dz)||1,wx=dx/l*far,wz=dz/l*far,[u,v]=this.push(x,z,wx,wz)
      if((u-x)*wx+(v-z)*wz>far*far/3)return null
      const a=x+wx-u,b=z+wz-v,m=Math.hypot(a,b)
      return m>.02?{x:u,z:v,dx:a/m,dz:b/m}:null
    },
    // Straight on by (dx,dz) in all, sliding where the floor makes it slide.
    push(x,z,dx,dz){
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/most))
      last.set(x,EYE,z)
      for(let i=0;i<n;i++)one(dx/n,dz/n)
      return [last.x,last.z]
    },
    // Towards a place, taking aim again before every step.
    toward(x,z,tx,tz){
      last.set(x,EYE,z)
      let left=Math.hypot(tx-x,tz-z)
      for(let i=Math.ceil(left/most*1.6)+2;i>0&&left>1e-9;i--){
        const s=Math.min(1,most/left)
        one((tx-last.x)*s,(tz-last.z)*s)
        const now=Math.hypot(tx-last.x,tz-last.z)
        if(now>left-1e-6)break
        left=now
      }
      return [last.x,last.z,left]
    }}
}

// Spreads from the entrances over a grid. Each square keeps the exact spot at
// which it was first entered, so its way in is known to be a real one.
export function flood(place,{grid=.25,most=80000,within=()=>true}={}){
  const walk=feet(place),cells=[],index=new Map()
  const key=(i,j)=>(i+4096)*8192+j+4096
  const near=(x,z)=>index.get(key(Math.round(x/grid),Math.round(z/grid)))??null
  function add(x,z,from){
    const i=Math.round(x/grid),j=Math.round(z/grid),k=key(i,j)
    if(index.has(k)||cells.length>=most||!within(x,z))return
    const c={x,z,i,j,from,home:false,room:place.room(x,z)}
    index.set(k,c);cells.push(c)
  }
  for(const [x,z] of place.entrances)add(x,z,null)
  for(let n=0;n<cells.length;n++){
    const c=cells[n]
    for(const [a,b] of ways){
      if(index.has(key(c.i+a,c.j+b)))continue
      const [x,z]=walk.toward(c.x,c.z,(c.i+a)*grid,(c.j+b)*grid)
      if(Number.isFinite(x+z))add(x,z,c)
    }
  }
  // Now backwards: from which squares does an exact step lead to a square that
  // is already known to lead home?
  const into=new Map(cells.map(c=>[c,[]]))
  for(const c of cells){
    if(c.from)into.get(c).push(c.from)
    for(const [a,b] of ways){
      const d=index.get(key(c.i+a,c.j+b))
      if(d&&d.from!==c&&walk.toward(c.x,c.z,d.x,d.z)[2]<.02)into.get(d).push(c)
    }
  }
  function lead(list){
    for(const c of list)c.home=true
    for(let n=0;n<list.length;n++)for(const c of into.get(list[n]))if(!c.home){c.home=true;list.push(c)}
  }
  lead([cells[0]])
  // The rest may only have been unlucky with the grid. Look closer before
  // calling it a pocket, on squares of five centimetres.
  const lost=cells.filter(c=>!c.home)
  let budget=30000
  for(const c of lost)if(!c.home&&escapes(c))lead([c])
  function escapes(c,fine=.05,tries=6000){
    const seen=new Set(),line=[[c.x,c.z]]
    for(let n=0;n<line.length&&n<tries&&budget-->0;n++){
      const [x,z]=line[n]
      for(const [a,b] of [[0,0],...ways]){
        const d=index.get(key(Math.round(x/grid)+a,Math.round(z/grid)+b))
        if(d?.home&&walk.toward(x,z,d.x,d.z)[2]<.02)return true
      }
      for(const [a,b] of ways){
        const [u,v]=walk.toward(x,z,(Math.round(x/fine)+a)*fine,(Math.round(z/fine)+b)*fine),k=Math.round(u/fine)+','+Math.round(v/fine)
        if(!seen.has(k)){seen.add(k);line.push([u,v])}
      }
    }
    return false
  }
  const pockets=clusters(cells.filter(c=>!c.home),grid*1.6)
  // Squares that nobody reaches although there is reachable ground all round.
  function islands(){
    const seen=new Set(),out=[]
    for(const c of cells)for(const [a,b] of ways.slice(0,4)){
      if(index.has(key(c.i+a,c.j+b))||seen.has(key(c.i+a,c.j+b)))continue
      const list=[[c.i+a,c.j+b]];let closed=true
      seen.add(key(c.i+a,c.j+b))
      for(let n=0;n<list.length;n++)for(const [u,v] of ways.slice(0,4)){
        const i=list[n][0]+u,j=list[n][1]+v,k=key(i,j)
        if(index.has(k)||seen.has(k))continue
        if(list.length>4000||!within(i*grid,j*grid)){closed=false;continue}
        seen.add(k);list.push([i,j])
      }
      if(closed)out.push(list.map(([i,j])=>({x:i*grid,z:j*grid,room:c.room})))
    }
    return out
  }
  return {grid,cells,pockets,islands,walk,near,covers:within,full:cells.length>=most,
    // A place counts as known when its own square or one beside it was reached.
    known(x,z){
      const i=Math.round(x/grid),j=Math.round(z/grid)
      if(index.has(key(i,j)))return true
      return ways.some(([a,b])=>index.has(key(i+a,j+b)))
    },
    beside(x,z){
      const i=Math.round(x/grid),j=Math.round(z/grid)
      return [[0,0],...ways].map(([a,b])=>index.get(key(i+a,j+b))).filter(Boolean).sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))
    },
    way(c){const list=[];for(;c;c=c.from)list.unshift(c);return list}}
}

// Puts together what lies within 'reach' of each other, biggest group first.
export function clusters(list,reach){
  const squares=new Map(),of=c=>[Math.floor(c.x/reach),Math.floor(c.z/reach)]
  for(const c of list){const k=of(c).join();squares.has(k)?squares.get(k).push(c):squares.set(k,[c])}
  const done=new Set(),out=[]
  for(const c of list){
    if(done.has(c))continue
    const group=[c];done.add(c)
    for(let n=0;n<group.length;n++){
      const p=group[n],[i,j]=of(p)
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of squares.get((i+a)+','+(j+b))??[])
        if(!done.has(q)&&Math.hypot(p.x-q.x,p.z-q.z)<=reach){done.add(q);group.push(q)}
    }
    out.push(group)
  }
  return out.sort((a,b)=>b.length-a.length)
}
export const middle=list=>[list.reduce((s,c)=>s+c.x,0)/list.length,list.reduce((s,c)=>s+c.z,0)/list.length]
