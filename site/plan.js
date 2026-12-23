// The plan of Tranquility Base. plan.py has drawn the chart, the list and the ways into the
// museum, and the page is whole without this file. Here the clock turns, the chart comes
// closer, and any spot on it becomes a way in. Every number comes from tranquility.json.
//
// The letters of a link are the museum's own (postcard.js). A copy would one day say
// something else than the door that reads it. None of these files loads three.js.
import {pack,turned} from '../walk/moon/postcard.js'
import {ANGLE} from '../walk/moon/magazine.js'

export const EYE=1.64 // metres over the ground, as in the museum
export const VIEW=ANGLE // degrees that a visitor's own view takes in here: the crew's lens, as on the easel behind the door
const DOWN=-5 // degrees. Whoever looks straight ahead sees half of a black sky
const RAD=Math.PI/180
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const two=v=>String(v).padStart(2,'0'),plain=v=>+v.toFixed(2)
export const clock=t=>{const s=Math.floor(t);return `${s/3600|0}:${two((s/60|0)%60)}:${two(s%60)}`}
export const parse=text=>text.split(':').reduce((a,v)=>a*60+Number(v),0)
export const bearing=(x,z)=>(Math.atan2(x,-z)/RAD+360)%360
const POINTS=['north','north-east','east','south-east','south','south-west','west','north-west']
export const compass=deg=>POINTS[Math.round(((deg%360)+360)%360/45)%8]
const number=(v,digits=1)=>String(+v.toFixed(digits))
// Centimetres where they are known, and no false ones where they are not.
export const metres=v=>v<.995?Math.round(v*100)+' cm':number(v,v<10?1:0)+' m'
export function away(x,z){
  const far=Math.hypot(x,z)
  return far<.5?'at the middle of Eagle':`${number(far,far<20?1:0)} m ${compass(bearing(x,z))} of Eagle`
}
const WORDS='no one two three four five six seven eight nine ten eleven twelve'.split(' ')
export const count=(n,one)=>`${WORDS[n]??n} ${one}${n===1?'':'s'}`
const upper=text=>text[0].toUpperCase()+text.slice(1)
const low=text=>/^[A-Z][a-z’ ]/.test(text)&&!/^(Armstrong|Aldrin|Houston|Eagle|Washington|Nixon)/.test(text)?text[0].toLowerCase()+text.slice(1):text

// --- where somebody is ---

const long=way=>{let l=0;for(let i=1;i<way.length;i++)l+=Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]);return l}
const between=(a,b)=>[[a.east,a.south],...b.via??[],[b.east,b.south]]
// The place of one of the two at a second, and the stop that it belongs to. On the way
// that is the next one. Null while he is inside Eagle.
export function whereabouts(stops,t){
  const i=stops.findLastIndex(s=>s.t<=t);if(i<0)return null
  const a=stops[i],b=stops[i+1]
  if(t<=a.until)return {x:a.east,z:a.south,stop:a,moving:false}
  if(!b)return null
  const way=between(a,b),part=(t-a.until)/(b.t-a.until)
  let left=long(way)*part
  for(let j=1;j<way.length;j++){
    const [px,pz]=way[j-1],[qx,qz]=way[j],l=Math.hypot(qx-px,qz-pz)
    if(left<=l||j===way.length-1){const f=l?Math.min(1,left/l):1;return {x:px+(qx-px)*f,z:pz+(qz-pz)*f,stop:b,from:a,moving:true}}
    left-=l
  }
}
// All corners of his way with the second at which he passed them.
export function trail(stops){
  const out=[]
  stops.forEach((s,i)=>{
    if(i){
      const a=stops[i-1],way=between(a,s),l=long(way)||1;let far=0
      for(let j=1;j<way.length-1;j++){far+=Math.hypot(way[j][0]-way[j-1][0],way[j][1]-way[j-1][1]);out.push([a.until+(s.t-a.until)*far/l,...way[j]])}
    }
    out.push([s.t,s.east,s.south]);if(s.until>s.t)out.push([s.until,s.east,s.south])
  })
  return out
}
// The part of it between two seconds, as points.
export function stretch(way,from,to){
  const out=[],put=(x,z)=>{const [a,b]=out.at(-1)??[];if(a!==x||b!==z)out.push([x,z])}
  for(let i=0;i<way.length;i++){
    const [t,x,z]=way[i],next=way[i+1]
    if(t>=from&&t<=to)put(x,z)
    if(next)for(const at of [from,to])if(t<at&&next[0]>at){const f=(at-t)/(next[0]-t);put(plain(x+(next[1]-x)*f),plain(z+(next[2]-z)*f))}
  }
  return out
}
export const taken=(cameras,t)=>cameras.filter(c=>c.t<=t)
const there=(row,t)=>(row.from??-Infinity)<=t&&t<(row.until??Infinity)
// Eagle's own parts have ids that begin with its name, and a cable is a line.
const outside=data=>data.things.filter(r=>!r.id.startsWith('eagle')&&!r.via)

// What somebody is doing at this second: a sentence, and how well it is known.
export function doing(stops,t){
  const at=whereabouts(stops,t)
  if(!at)return t<stops[0].t?{what:'Still inside Eagle.',note:'He comes out at '+clock(stops[0].t)}:{what:'Inside Eagle again.',note:''}
  const {stop,moving,x,z}=at,place=away(x,z)
  if(moving)return {what:'On his way. Next: '+low(stop.what),note:`${upper(place)}, good to ${metres(Math.max(stop.sure,at.from.sure))}`}
  const minutes=Math.round((t-stop.t)/60)
  return {what:stop.what,note:`${minutes?`For ${count(minutes,'minute')} now, `:'Just arrived, '}${place}, good to ${metres(stop.sure)}`}
}
// The same right after his name. A line that begins with what he does makes one sentence with it.
export const follows=text=>/^(On his way|Still inside|Inside Eagle)/.test(text)?' is '+low(text):/^[A-Z][a-z]*s\b/.test(text)?' '+low(text):': '+text
// Who took a photograph and how well its place is known. Letters lead to a view that the museum draws.
export const origin=(c,way='')=>`${clock(c.t)}. ${c.on==='window'?'Through a window of Eagle, before the walk. ':''}Taken by ${NAMES[c.by]}, the record says. The place is good to ${metres(c.sure)}.${way.includes('#photo=')?' Inside hangs the museum’s own picture of this view, with nobody in it.':''}`

// --- light ---

// Its bearing from true north, and its height.
export function sun(data,t){
  const rows=data.sun,i=rows.findIndex(r=>r.t>=t),b=rows[i<0?rows.length-1:Math.max(1,i)],a=rows[rows.indexOf(b)-1],f=clamp((t-a.t)/(b.t-a.t),0,1)
  return {azimuth:a.azimuth+(b.azimuth-a.azimuth)*f,elevation:a.elevation+(b.elevation-a.elevation)*f}
}
// How far a point throws its shadow for each metre of its height, to the east and to the
// south. The ground may rise: 'slope' says by how much, for each metre east and south.
export function cast(data,t){
  const {azimuth,elevation}=sun(data,t),x=-Math.sin(azimuth*RAD),z=Math.cos(azimuth*RAD)
  const far=1/(Math.tan(elevation*RAD)+(data.slope?.east??0)*x+(data.slope?.south??0)*z)
  return [x*far,z*far]
}
// The rubber band round some points.
export function hull(points){
  const sorted=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),out=[]
  for(const run of [sorted,[...sorted].reverse()]){
    const start=out.length
    for(const p of run){
      while(out.length-start>1){const [ax,ay]=out.at(-2),[bx,by]=out.at(-1);if((bx-ax)*(p[1]-ay)-(by-ay)*(p[0]-ax)>0)break;out.pop()}
      out.push(p)
    }
    out.pop()
  }
  return out
}
const path=points=>'M'+points.map(p=>plain(p[0])+' '+plain(p[1])).join('L')+'Z',line=points=>points.length>1?'M'+points.map(p=>plain(p[0])+' '+plain(p[1])).join('L'):''
export const onSite=heading=>{const c=Math.cos(heading*RAD),s=Math.sin(heading*RAD);return (x,z)=>[x*c+z*s,x*s-z*c]}
// The shadow of Eagle as one path: see plan.py, which draws the first one.
export function shadow({parts,bars},heading,[east,south]){
  const put=onSite(heading),fall=([x,z,y])=>{const [a,b]=put(x,z);return [a+y*east,b+y*south]}
  return parts.map(part=>path(hull(part.map(fall)))).join('')+bars.map(([a,b,wide])=>{
    const [p,q]=[fall(a),fall(b)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,ox=(p[1]-q[1])/l*wide/2,oz=(q[0]-p[0])/l*wide/2
    return path(hull([[p[0]+ox,p[1]+oz],[p[0]-ox,p[1]-oz],[q[0]+ox,q[1]+oz],[q[0]-ox,q[1]-oz]]))
  }).join('')
}
export function flagShadow([[x,z],[u,v],high,tall],[east,south]){
  const cloth=hull([[x,z],[u,v]].flatMap(([a,b])=>[high,high-tall].map(y=>[a+y*east,b+y*south])))
  const l=Math.hypot(east,south),ox=-south/l*.02,oz=east/l*.02,ex=x+high*east,ez=z+high*south
  return path(cloth)+path(hull([[x+ox,z+oz],[x-ox,z-oz],[ex+ox,ez+oz],[ex-ox,ez-oz]]))
}

// --- the way in ---

// Twenty letters for a camera, in metres and degrees. 'up' counts from the ground, and the
// museum stands the camera on its own ground again.
export const letters=(t,{east,south,up,heading,tilt=0,roll=0})=>
  pack({clock:t,position:[east,up,south],quaternion:turned(-heading*RAD,tilt*RAD,roll*RAD)},()=>0)
export const address=(t,view)=>`../museum/#photo=${letters(t,view)}&from=plan`
// Nobody can stand inside Eagle or in what the crew put down. The nearest free spot.
const free=(solids,x,z,more=0)=>solids.every(([a,b,r])=>Math.hypot(x-a,z-b)>=r+more)
export function clear(solids,x,z){
  if(free(solids,x,z))return [x,z]
  for(let far=.05;far<8;far+=.05)for(let i=0,n=Math.ceil(8+far*20);i<n;i++){
    const a=i/n*2*Math.PI,p=x+far*Math.sin(a),q=z-far*Math.cos(a)
    if(free(solids,p,q))return [plain(p),plain(q)]
  }
  return [x,z]
}
// A few steps from a place, with nothing in between and the Sun behind: as in plan.py.
// Whoever goes along with somebody leaves the 'last' place beside him only for a much better one.
export function beside(data,solids,t,[x,z],last){
  const light=sun(data,t).azimuth,apart=(a,b)=>Math.abs(((a-b)%360+540)%360-180)
  let best=null
  for(const far of [3.6,4.4,5.4,6.8])for(let turn=0;turn<360;turn+=10){
    const east=x+far*Math.sin(turn*RAD),south=z-far*Math.cos(turn*RAD)
    if(!free(solids,east,south,.2))continue
    const heading=bearing(x-east,z-south)
    const hidden=solids.some(([a,b,r])=>{
      const along=((a-east)*(x-east)+(b-south)*(z-south))/far
      return along>0&&along<far-.3&&Math.abs((a-east)*(z-south)-(b-south)*(x-east))/far<r*.8
    })
    const side=[east-x,south-z],step=last?Math.hypot(side[0]-last.side[0],side[1]-last.side[1]):0
    const cost=far*.3+4*hidden+3*Math.max(0,1-apart(heading,light)/70)+Math.min(1,apart(heading,bearing(-east,-south))/90)+step*.7
    if(!best||cost<best.cost)best={cost,side,east,south,up:EYE,heading,tilt:-Math.atan((EYE-.9)/far)/RAD,across:VIEW}
  }
  return best
}
// What a view holds, the nearest first.
export function ahead(data,t,{east,south,heading,across=VIEW}){
  const rows=[...data.things.filter(r=>there(r,t)&&r.main).map(r=>[r.name,r.east,r.south]),
    ...data.ground.filter(g=>g.name&&g.radius>4).map(g=>[g.name,g.east,g.south]),
    ...Object.entries(data.paths).map(([who,stops])=>{const p=whereabouts(stops,t);return p&&[NAMES[who],p.x,p.z]}).filter(Boolean)]
  return rows.map(([name,x,z])=>({name,far:Math.hypot(x-east,z-south),off:Math.abs(((bearing(x-east,z-south)-heading)%360+540)%360-180)}))
    .filter(r=>r.far>.6&&r.far<90&&r.off<across/2).sort((a,b)=>a.far-b.far).map(r=>r.name)
}
export const NAMES={armstrong:'Neil Armstrong',aldrin:'Buzz Aldrin'}
// Two things came with Eagle and were opened or uncovered later: the word before their time.
export const SINCE={'eagle-bay':'Open','eagle-plaque':'In sight'}

// Two words settle beside their marks, each on the side 'first' if it can: where they cover the least of each other
// and of what is taken, and stay in the frame. To go a line lower or higher costs something too. A sign at the edge
// takes its arrow with it, so it may slide farther. 'was' is where a word stood last: it does not jump for a trifle.
// A box is left, top, right, bottom.
export const cover=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
export function settle(words,taken,frame){
  const lines=[0,17,-17,34,-34].map(dy=>[0,dy]),more=[[0,51],[0,-51],[66,0],[66,17],[66,-17]]
  const [p,q]=words.map(({at:[x,y],wide,first,sign,was})=>[...lines,...(sign?more:[])].flatMap(([into,dy])=>[first,-first].map(side=>{
    const dx=into*first,ends=[sign?-7:9,10+wide].map(l=>x+dx+side*l),box=[Math.min(...ends),y+dy-7,Math.max(...ends),y+dy+7]
    const dear=(side!==first)*4+(into+Math.abs(dy))*3+(dy<0)-(was?.side===side&&was.dx===dx&&was.dy===dy)*40
    return {side,dx,dy,box,lost:dear+taken.reduce((sum,t)=>sum+cover(box,t),0)+9*((box[2]-box[0])*14-cover(box,frame))}
  })))
  let best,least=Infinity
  for(const a of p)for(const b of q){const lost=a.lost+b.lost+cover(a.box,b.box);if(lost<least){least=lost;best=[a,b]}}
  return best
}

// Which photograph shows a spot of the ground best, and how many millimetres of it one point covers there. Its
// letters are two for each square. Null: no photograph shows it well. Undefined: the picture does not reach so far.
export function best({box:[west,north,east,south],perMetre,photographs,who,fine},x,z){
  if(!(x>=west&&x<east&&z>=north&&z<south))return
  const at=Math.floor((x-west)*perMetre)*2,row=Math.floor((z-north)*perMetre),read=rows=>parseInt(rows[row].slice(at,at+2),16),n=read(who)
  return n?{id:photographs[n-1],fine:read(fine)}:null
}
const small=mm=>mm<100?mm+' mm':mm/10+' cm'+(mm<250?'':' or more')

// The stretches of tape: as unfold() in walk/moon/radio.js.
export const unfold=table=>table.map(([title,desk,segment,shift,seconds,first,words])=>{
  const start=segment+first[0]/16000
  return {title,code:desk,at:start+shift,seconds,words,cuts:first.map(n=>({id:`radio-${desk.slice(2).replace('.','-')}-${segment}-${n}`,at:(n-first[0])/16000}))}
})
// Cuts that lie side by side in the archive come in one piece. The President's call is 47 cuts, and that is three.
export function pieces(table,cuts){
  const of=new Map()
  for(const s of table){
    let last=null
    for(const {id} of s.cuts){
      const [part,start,length,,mounted]=cuts[id];if(mounted){last=null;continue}
      if(last?.part!==part||last.end!==start)last={part,start}
      last.end=start+length;last.last=id;of.set(id,last)
    }
  }
  return of
}
// What is kept of the minute that begins at 't': the stretch and its first cut to play.
export function due(table,t,within=60){
  const s=table.find(s=>s.at+s.seconds>t+.8);if(!s||s.at>t+within)return null
  const from=t<s.at+1.2?0:s.cuts.findIndex(c=>s.at+c.at>=t-.3)
  return from<0?due(table.slice(table.indexOf(s)+1),t,within):{s,from}
}

// Whatever fails in here, the printed chart stays, and the list. The page itself says so
// for a browser that cannot read this file.
const map=globalThis.document?.getElementById('map')
if(map){
  const first=map.outerHTML
  start().catch(error=>{document.documentElement.className='';map.outerHTML=first;throw error})
}

async function start(){
  const $=id=>document.getElementById(id),root=document.documentElement
  const r=await fetch('./tranquility.json');if(!r.ok)throw Error('The numbers did not come: '+r.status)
  const data=await r.json()
  const shape=JSON.parse($('shape').textContent),{solids}=shape
  // A phone, and a phone that lies on its side: the same two rules as in the style.
  const still=matchMedia('(prefers-reduced-motion:reduce)'),narrow=matchMedia('(max-width:760px),(max-width:1020px) and (max-height:30rem)'),lying=matchMedia('(min-width:560px) and (max-width:1020px) and (max-height:30rem)')
  const LETTER=matchMedia('(hover:none)').matches?[6.3,7,7]:[6,6.4,6] // how wide a letter of the chart is: a name, a sign at the edge, a number
  const ground=$('ground'),stage=$('stage'),ruler=$('time')
  const eagle=data.things.find(r=>r.id.startsWith('eagle')),flag=data.things.find(r=>r.id.startsWith('flag'))
  const cabin=onSite(eagle.heading),seats={armstrong:cabin(-.55,1.2),aldrin:cabin(.55,1.2)} // The commander stood on the left.
  const photos=new Map(data.cameras.map((c,i)=>[c.id,{...c,mark:$('photographs').children[i]}]))
  const men=Object.fromEntries(Object.keys(data.paths).map(who=>[who,{stops:data.paths[who],way:trail(data.paths[who])}]))
  const events=[...data.events].sort((a,b)=>a.t-b.t)
  const things=data.things.map(row=>[row,[...map.querySelectorAll(`[data-thing="${row.id}"]`)]]).filter(([,marks])=>marks.length)
  const state={t:+ruler.value,chosen:null,playing:false,real:false}
  const view={k:0,x:0,z:0,w:0,h:0}
  let out=null // the photograph that lies flat on the chart
  // Where this file came only at the second try, the page has gone back to paper in the meantime: see patience.js.
  root.classList.add('js','live');map.removeAttribute('viewBox') // From here on one unit is one pixel.
  const make=(tag,props={},parent)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in props)e.setAttribute(k,props[k]);parent?.append(e);return e}
  const say=(id,text)=>{const e=$(id);if(e.textContent!==text)e.textContent=text}

  // --- the scale ---

  // What somebody chose lies over the chart on a phone, and beside it when the phone lies on its side.
  const card=()=>narrow.matches&&!lying.matches&&!$('chosen').hidden?$('chosen').offsetHeight:0
  const closest=()=>out?340:140 // A sole on a photograph laid flat is a third of a metre long.
  function fit([a,b,c,d]){
    const {w,h}=view,foot=card(),k=clamp(Math.min((w-64)/(c-a),(h-foot-62)/(d-b)),1.5,closest())
    return {k,x:(a+c)/2-w/2/k,z:(b+d)/2-((h-foot)/2+2)/k}
  }
  // A wide chart holds the whole walk with the run to the east, a narrow one the ground where they worked.
  // On a phone both would be too small to read, so it opens at Eagle.
  const whole=()=>fit([shape.sheet.far[0],shape.sheet.near[1],shape.sheet.far[2],shape.sheet.near[3]]),busy=()=>fit(shape.sheet.near)
  const home=()=>view.w/view.h>1.15&&whole().k>5?whole():busy().k>5?busy():fit([-16,-13,12,9])
  let moving=0,resting=true // resting: nobody has touched the scale
  let tour=null // a walk that somebody makes or opened: see plan-walk.js
  function go(to,quick=still.matches){
    cancelAnimationFrame(moving)
    const from={...view},begun=performance.now()
    const step=now=>{
      const f=quick?1:clamp((now-begun)/320,0,1),e=f*f*(3-2*f),k=from.k*(to.k/from.k)**e
      // The way between two scales keeps the middle on a straight line.
      const s=from.k===to.k?e:(1/k-1/from.k)/(1/to.k-1/from.k)
      Object.assign(view,{k,x:from.x+(to.x-from.x)*s,z:from.z+(to.z-from.z)*s});show()
      if(f<1)moving=requestAnimationFrame(step)
    }
    if(quick)step(begun);else moving=requestAnimationFrame(step)
  }
  function zoom(by,px=view.w/2,py=(view.h-card())/2,quick=true){
    const k=clamp(view.k*by,Math.min(1.5,home().k),closest()),x=view.x+px/view.k-px/k,z=view.z+py/view.k-py/k
    resting=false;go({k,...within(k,x,z)},quick)
  }
  // The keys keep what is chosen where it is, if it can be seen.
  function scale(by){
    const v=eye()?.view,px=v&&(v.east-view.x)*view.k,py=v&&(v.south-view.z)*view.k
    if(v&&px>0&&py>0&&px<view.w&&py<view.h-card())zoom(by,px,py,still.matches);else zoom(by,undefined,undefined,still.matches)
  }
  let reach=[-90,-80,130,80]
  const within=(k,x,z)=>({x:clamp(x,reach[0]-view.w/2/k,reach[2]-view.w/2/k),z:clamp(z,reach[1]-view.h/2/k,reach[3]-view.h/2/k)})
  function shift(dx,dz,quick=true){resting=false;go({k:view.k,...within(view.k,view.x+dx,view.z+dz)},quick)}
  // A word at the edge for what has a name and lies off the chart. The sign for the Sun goes first.
  const beyond=light=>data.ground.filter(g=>g.name&&g.east>=200).map(g=>{
    const at=((view.x+view.w/view.k)*g.south/g.east-view.z)*view.k,y=Math.abs(at-light)<46?light+46:at
    if(tour?.boxes().some(b=>cover([view.w-120,y-8,view.w,y+8],b)))return ''
    const box=[view.w-120,y-8,view.w,y+8]
    if(view.w<600||at<100||y>view.h-foot-40||[...corner,...plates].some(b=>cover(box,b)))return ''
    signs.push(box)
    return `<g class="beyond" transform="translate(${view.w-14} ${y.toFixed(1)})"><path d="M-9 -4L0 0L-9 4Z"/><text x="-14" y="4" text-anchor="end">${g.name}, ${Math.round(Math.hypot(g.east,g.south)/10)*10} m</text></g>`
  }).join('')
  const STEPS=[.5,1,2,5,10,20,50]
  // Where the edge and the keys have something to say, the numbers along the edge, and where the visitor would stand.
  let signs=[],corner=[],numbers=[],mine=null
  // The switch of the real ground and its words also lie on the chart. They are measured only when they change.
  let plates=[]
  function fixed(){
    const at=stage.getBoundingClientRect()
    plates=['real','plate','coming'].map(id=>$(id).getBoundingClientRect()).filter(b=>b.width).map(b=>[b.left-at.left-4,b.top-at.top-4,b.right-at.left+4,b.bottom-at.top+4])
  }
  // The edge of a printed chart, the numbers along it, north, the Sun and the scale.
  function edge(){
    const {k,x,z,w,h}=view,bar=STEPS.find(s=>s*k>=30)??100,each=STEPS.find(s=>s*k>=66)??100
    // The Sun stands between north and the keys, on the line through Eagle. Where that is too low, it stands beside north.
    const under=Math.min(...[...corner,...plates].filter(b=>b[2]>w-76).map(b=>b[1]))-32,low=under<106,y=low?46:clamp(-z*k,106,under),aside=low?62:0
    let bars='';numbers=[]
    for(const [size,start,flat] of [[w,x,true],[h,z,false]]){
      for(let i=Math.floor(start/bar/2)*2;i*bar<start+size/k;i+=2){
        const a=clamp((i*bar-start)*k,0,size),b=clamp(((i+1)*bar-start)*k,0,size)
        if(b>a)bars+=flat?`M${a.toFixed(1)} 2.5H${b.toFixed(1)}M${a.toFixed(1)} ${h-2.5}H${b.toFixed(1)}`:`M2.5 ${a.toFixed(1)}V${b.toFixed(1)}M${w-2.5} ${a.toFixed(1)}V${b.toFixed(1)}`
      }
      for(let v=Math.ceil(start/each)*each;v<start+size/k;v+=each){
        const at=(v-start)*k,text=Math.abs(v)<1e-6?'0':number(Math.abs(v))+' '+(flat?v<0?'W':'E':v<0?'N':'S')
        if(flat&&at>44&&at<w-(low?150:54))numbers.push([[at-text.length*LETTER[2]/2,9,at+text.length*LETTER[2]/2,19],`<text x="${at.toFixed(1)}" y="17" text-anchor="middle">${text}</text>`])
        if(!flat&&at>40&&at<h-foot-44)numbers.push([[10,at-5,10+text.length*LETTER[2],at+5],`<text x="10" y="${(at+3).toFixed(1)}">${text}</text>`])
      }
    }
    // On a phone the keys fill the row. There the scale has its words above it, not behind it.
    const tight=w<480,size=STEPS.findLast(s=>s*k<=Math.min(140,w*.3,w-(tight?290:260)))??.5,l=size*k
    const long=size===1?'1 metre':size+' metres',wide=long.length*LETTER[2]
    const own=[[w-38,18,w-12,83],tight?[16,h-foot-35,24+Math.max(l,wide),h-foot-11]:[16,h-foot-25,l+30+wide,h-foot-11],[w-76-aside,y-28,w-10-aside,y+28]]
    signs=[...own,...corner,...plates]
    // On the photographs north, the Sun and the scale stand on a piece of paper.
    const back=shown()?own.map(([a,b,c,d])=>`<rect class="back" x="${a-2}" y="${b-3}" width="${c-a+4}" height="${d-b+6}"/>`).join(''):''
    return `${back}<path class="bars" d="${bars}"/><rect class="edge" x=".5" y=".5" width="${w-1}" height="${h-1}"/><rect class="edge" x="5" y="5" width="${w-10}" height="${h-10}"/><g class="numbers"></g>
      <g class="north" transform="translate(${w-26} 24)"><path d="M0 40V0M-4 9L0 0L4 9"/><text y="54" text-anchor="middle">N</text></g>${beyond(y)}
      <g class="light" transform="translate(${w-aside} ${y.toFixed(1)})"><circle cx="-24" r="5"/><path d="M-24 -11V-8M-24 11V8M-35 0H-32M-31.8 -7.8L-29.7 -5.7M-31.8 7.8L-29.7 5.7M-40 0H-62M-57 -3L-62 0L-57 3"/><text x="-13" y="-15" text-anchor="end">Sun</text><text x="-13" y="24" text-anchor="end">${sun(data,state.t).elevation.toFixed(1)}° high</text></g>
      <g class="bar" transform="translate(20 ${h-foot-18})"><path class="half" d="M0 0H${l/2}"/><path d="M0 -4V4M${l/2} -4V4M${l} -4V4M0 -2.5H${l}V2.5H0Z"/><text x="${tight?0:l+8}" y="${tight?-8:4}">${long}</text></g>`
  }
  let last=0,foot=0
  function show(){
    const {k,x,z}=view;if(!view.w)return
    foot=card() // Asked before anything is written. Every later question would lay the page out once more.
    ground.style.transform=`translate(${(-x*k).toFixed(2)}px,${(-z*k).toFixed(2)}px) scale(${k})`
    if(k!==last){last=k;map.style.setProperty('--k',k);map.dataset.level=k<8.6?'far':k<19?'mid':'near';tour?.scale(k)}
    if(state.real)spread()
    if(out)lie()
    little();$('rim').innerHTML=edge();beam();labels()
  }
  function measure(){
    const w=stage.clientWidth,h=stage.clientHeight;if(w<60||h<60||w===view.w&&h===view.h)return
    const cx=view.x+view.w/2/view.k,cz=view.z+view.h/2/view.k
    view.w=w;view.h=h;fixed()
    Object.assign(view,resting?home():{x:cx-w/2/view.k,z:cz-h/2/view.k});show()
  }

  // --- the small chart in the corner: where this piece belongs ---

  const key=make('svg',{id:'key',viewBox:`${shape.sheet.far[0]-12} ${shape.sheet.near[1]-8} ${shape.sheet.far[2]-shape.sheet.far[0]+34} ${shape.sheet.near[3]-shape.sheet.near[1]+16}`,'aria-hidden':'true'})
  for(const g of data.ground)if(g.radius>4&&Math.hypot(g.east,g.south)<150)make('circle',{class:'rim',cx:g.east,cy:g.south,r:g.radius},key)
  for(const who in men)make('path',{class:'way '+who,d:line(men[who].way.map(p=>[p[1],p[2]]))},key)
  make('circle',{class:'eagle',r:3},key)
  const pane=make('rect',{class:'window'},key),dots=Object.fromEntries(Object.keys(men).map(who=>[who,make('circle',{class:'man '+who,r:2.6},key)]))
  stage.append(key)
  let raised=-1
  function little(){
    const {k,x,z,w,h}=view,[a,,c]=shape.sheet.far,[,b,,d]=shape.sheet.near
    if(foot!==raised){raised=foot;stage.parentNode.style.setProperty('--card',foot+'px');fixed()} // The keys stand on it.
    const all=x<=a&&z<=b&&x+w/k>=c&&z+h/k>=d;if(all!==key.hasAttribute('hidden')){key.toggleAttribute('hidden',all);fixed()}
    corner=narrow.matches?[[w-274,h-foot-60,w,h-foot]]:[[w-425,h-52,w,h],...(all?[]:[[w-170,h-152,w,h]])]
    for(const [n,v] of Object.entries({x,y:z,width:w/k,height:(h-foot)/k}))pane.setAttribute(n,v.toFixed(1))
  }
  key.onpointerdown=e=>{
    e.stopPropagation();key.setPointerCapture(e.pointerId)
    const to=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(key.getScreenCTM().inverse());resting=false;go({k:view.k,...within(view.k,p.x-view.w/2/view.k,p.y-view.h/2/view.k)},true)}
    to(e);key.onpointermove=to;key.onpointerup=key.onpointercancel=()=>{key.onpointermove=null}
  }

  // --- the real ground ---

  // The crew's photographs laid flat. Not a byte of them comes before somebody asks. They are printed on a sheet of
  // their own, in the size of this scale. A chart that moves only carries the sheet along.
  const bed=document.createElement('div'),floor=document.createElement('div'),prints=document.createElement('span'),laid={},sheet=(([a,b,c,d])=>({x:a,z:b,w:c-a,h:d-b}))(shape.flat.whole.box)
  let finer=false,squares=null,asked=false,printed=0,rest=0
  bed.className='bed';bed.ariaHidden='true';bed.append(floor);floor.append(prints)
  const lay=part=>laid[part]??=(async()=>{
    const {file,box:[a,b,c,d]}=shape.flat[part],e=new Image(),at={left:(a-sheet.x)/sheet.w,top:(b-sheet.z)/sheet.h,width:(c-a)/sheet.w,height:(d-b)/sheet.h}
    for(const side in at)e.style[side]=at[side]*100+'%'
    e.alt='';e.src='./'+file;await e.decode();prints.append(e)
  })().catch(error=>{laid[part]=null;throw error})
  const shown=()=>root.classList.contains('real')
  function print(){
    clearTimeout(rest);rest=0;printed=view.k
    Object.assign(floor.style,{width:sheet.w*printed+'px',height:sheet.h*printed+'px',willChange:''})
  }
  function spread(){
    const {k,x,z,w,h}=view,{whole:{perMetre},near:{box:[a,b,c,d]}}=shape.flat
    // While the scale changes, the sheet is drawn larger or smaller. When it stands still again, it is printed anew.
    if(!printed)print()
    else if(k!==printed){floor.style.willChange='transform';clearTimeout(rest);rest=setTimeout(()=>{print();spread()},220)}
    const px=(sheet.x-x)*k-5,py=(sheet.z-z)*k-5
    floor.style.transform=k===printed?`translate3d(${Math.round(px)}px,${Math.round(py)}px,0)`:`translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) scale(${k/printed})`
    // The finer one comes when the chart stands still and the glass could show half as much again as the whole one
    // holds. Without it that one stays.
    if(finer&&k===printed&&shown()&&k*Math.min(2,devicePixelRatio)>1.4*perMetre&&x<c&&z<d&&x+w/k>a&&z+h/k>b){finer=false;lay('near').catch(()=>setTimeout(()=>{finer=true},9000))}
  }
  function coming(...words){$('coming').replaceChildren(...words);$('coming').hidden=!words.length;$('plate').hidden=!shown()||!!out;fixed();show()}
  async function uncover(on){
    state.real=on;finer=on&&!navigator.connection?.saveData;$('real').setAttribute('aria-pressed',on);remember()
    if(!on){root.classList.remove('real');bed.remove();coming();bedded();tell();return announce('The chart shows the drawn ground.',0)}
    printed=0;stage.prepend(bed);coming('The photographs are on their way.');announce($('coming').textContent,300)
    try{await lay('whole')}
    catch{
      if(!state.real||shown())return
      const again=document.createElement('button');again.type='button';again.textContent='Try again';again.onclick=()=>{$('real').focus({preventScroll:true});uncover(true)}
      coming('The photographs did not come through. ',again);return announce('The photographs did not come through.',0)
    }
    if(!state.real)return // Somebody has put them away in the meantime.
    root.classList.add('real');underlay();walkers();coming();bedded();tell();announce('The chart shows the real ground. '+$('plate').firstChild.textContent,0)
  }
  $('real').onclick=()=>uncover(!state.real)
  // On a photograph a thin dark line needs a light one under it. Craters and Eagle's legs never change: theirs are
  // printed on the sheet, or every frame would have to draw them again.
  function underlay(){
    if(floor.lastChild!==prints)return
    const light=make('svg',{viewBox:`${sheet.x} ${sheet.z} ${sheet.w} ${sheet.h}`},floor),legs=make('g',{transform:$('eagle').getAttribute('transform')},light)
    for(const e of map.querySelectorAll('#eagle g'))legs.append(e.cloneNode(true))
    const rims=[...map.querySelectorAll('.rim')].map(e=>[e.cx,e.cy,e.r].map(v=>v.baseVal.value)).map(([x,z,r])=>`M${plain(x-r)} ${z}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`).join('')
    make('path',{d:rims},light)
    for(const e of map.querySelectorAll('.cloth,.cable')){const under=e.cloneNode();under.setAttribute('class','halo');e.before(under)}
  }
  // Which photograph shows the chosen spot best. The table for it comes with the first question. Without it nothing is said.
  async function learn(){
    asked=true
    try{const r=await fetch('./above.json');if(!r.ok)return;squares=await r.json()}catch{return}
    praise();show();sight();if(!calm&&!$('best').hidden)announce($('best').textContent,0)
  }
  function praise(){
    const c=state.chosen,e=$('best'),at=c?.kind==='spot'?[c.x,c.z]:c?.row?[c.row.east,c.row.south]:null
    if(shown()&&at&&!squares&&!asked)learn()
    const found=shown()&&at&&squares?best(squares,...at):undefined,now=found?found.id+found.fine:found===null?'none':''
    if(e.dataset.now===now)return
    e.dataset.now=now;e.hidden=!now;if(!found){e.textContent='No photograph shows this spot well.';return}
    const go=document.createElement('button');go.type='button';go.textContent='Photograph '+found.id.split('-').at(-1)
    go.onclick=()=>{choose({kind:'photo',id:found.id});$('door').focus({preventScroll:true});read()}
    e.replaceChildren(go,` shows this spot best. One point of it covers ${small(found.fine)}.`)
  }

  // --- one photograph, laid flat ---

  // The chosen photograph at its full size on the ground that it shows: see plan-laid.js.
  // It is unrolled from the feet of whoever held the camera.
  const roll=document.createElement('div'),flat=$('unroll'),tail=document.createElement('i');let tools=null,cloth=null,unrolling=0
  roll.className='roll';roll.ariaHidden='true'
  const LAID=id=>id.toUpperCase()+', laid flat. What stands up falls away from the camera.'
  const lie=()=>{cloth.style.transform=tools.css(out.matrix,{k:view.k,x:view.x+5/view.k,z:view.z+5/view.k})}
  // On the drawn chart its lines go on through the picture. On the real ground the picture covers that.
  const bedded=()=>{if(out){coming(LAID(out.id));roll.classList.toggle('over',!shown());if(shown())bed.after(roll);else map.after(roll)}}
  const tellFlat=()=>{
    const c=state.chosen;$('lay').hidden=c?.kind!=='photo'||!shape.laid[c.id];tail.textContent=out?' the chart':' on the chart';flat.replaceChildren(out?'Take it off':'Lay it flat',tail)
  }
  function takeUp(next){
    if(!out)return
    cancelAnimationFrame(unrolling);out=null;roll.remove();coming();tellFlat();if(state.chosen)doorway()
    if(!next&&view.k>closest())go(eye()?fit([eye().view.east-5,eye().view.south-5,eye().view.east+5,eye().view.south+5]):home())
  }
  async function layFlat(quick=still.matches){
    // The key keeps the focus while the photograph is on its way.
    const id=state.chosen.id,shot=photos.get(id),print=new Image();print.alt='';flat.ariaDisabled='true'
    try{
      tools??=await import('./plan-laid.js')
      await new Promise((ok,no)=>{print.onload=ok;print.onerror=no;print.src=`../museum/media/record-${id}.jpg`})
    }catch{return announce('The photograph did not come through.',0)}
    finally{flat.ariaDisabled=null}
    if(state.chosen?.id!==id||out)return
    roll.replaceChildren(cloth=print)
    const plane=shape.laid[id],far=tools.reach(shot,plane),near=tools.nearest(shot,plane)
    out={id,matrix:tools.onGround(shot,plane)}
    const until=f=>{const e=1-(1-f)**3,p=tools.part(shot,plane,near+(far-near)*e);if(p)cloth.style.clipPath=`polygon(${p.map(([u,v])=>u.toFixed(1)+'px '+v.toFixed(1)+'px').join()})`}
    until(quick?1:.02);bedded();tellFlat();lie()
    const seen=tools.part(shot,plane,far*.72).map(([u,v])=>tools.fall(out.matrix,u,v)),x=seen.map(p=>p[0]),z=seen.map(p=>p[1])
    resting=false;go(fit([Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]),quick)
    coming(LAID(id));announce('The photograph lies on the chart, seen from straight above. What stands up falls away from the camera.',300);remember()
    if(quick)return
    const begun=performance.now(),step=now=>{if(out?.id!==id)return;const f=clamp((now-begun-250)/1500,.02,1);until(f);if(f<1)unrolling=requestAnimationFrame(step)}
    cancelAnimationFrame(unrolling);unrolling=requestAnimationFrame(step)
  }
  flat.onclick=()=>{
    if(out){takeUp();announce('The photograph is off the chart.',0);return remember()}
    if(flat.ariaDisabled)return
    // On a narrow page the chart may be out of sight above this key.
    stage.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'});layFlat()
  }

  // --- the two men and their ways ---

  const AGES=[[0,120],[120,360],[360,Infinity]] // seconds ago. The last minutes are drawn strongest.
  for(const [who,m] of Object.entries(men)){
    m.halo=make('path',{class:'halo'},$('gone'))
    m.lines=AGES.map((_,i)=>make('path',{class:`gone ${who} age${i}`},$('gone'))).reverse()
    m.group=make('g',{class:who},$('men'));m.circle=make('circle',{class:'doubt'},m.group)
    const mark=make('g',{class:'px'},m.group);make('circle',{class:'man',r:5},mark);m.name=make('text',{class:'name'},mark);m.name.textContent=NAMES[who].split(' ')[1]
  }
  const names=[...map.querySelectorAll('.names>g')].map(g=>{
    const text=g.querySelector('text'),[x,z]=g.getAttribute('transform').match(/-?[\d.]+/g).map(Number),land=text.classList.contains('land')
    return {text,x,z,off:+g.dataset.off||0,way:1,level:g.parentNode.classList[1],dx:+text.getAttribute('x'),dy:+text.getAttribute('y'),side:['end','middle','start'].indexOf(text.getAttribute('text-anchor'))-1,wide:text.textContent.length*(land?6.6:g.classList.contains('lander')?LETTER[0]*1.6:LETTER[0])}
  })
  const east=(n,way)=>way<0?n.x-2*n.off:n.x
  function hang(n,way){
    if(way===n.way)return
    n.way=way;n.text.parentNode.setAttribute('transform',`translate(${plain(east(n,way))} ${n.z})`);n.text.setAttribute('x',way*n.dx);n.text.setAttribute('text-anchor',['end','middle','start'][n.side*way+1])
  }
  // On paper every name stands where the printed chart has it.
  addEventListener('beforeprint',()=>{for(const n of names)hang(n,1)});addEventListener('afterprint',()=>show())
  function labels(){
    const {k,x,z,w,h}=view,low=h-foot,frame=[6,6,w-6,low-6],around=([a,b],r)=>[a-r,b-r,a+r,b+r]
    if(!Object.values(men)[0].at)return
    const taken=[...signs,...tour?.boxes()??[]],spots=Object.entries(men).map(([who,m])=>{const at=[(m.at[0]-x)*k,(m.at[1]-z)*k];return {who,m,at,off:at[0]<6||at[1]<6||at[0]>w-6||at[1]>low-6}})
    for(const s of spots)if(!s.off)taken.push(around(s.at,8))
    let arrow=[],out=''
    if(mine){
      const px=(mine.east-x)*k,py=(mine.south-z)*k;taken.push(around([px,py],8))
      arrow=[14,30,46].map(l=>around([px+l*Math.sin(mine.heading*RAD),py-l*Math.cos(mine.heading*RAD)],5))
    }
    // Outside the frame a small arrow at the edge points to him, with his name and how far it is.
    const words=spots.map(({m,at,off})=>{
      const name=m.name.textContent;m.name.classList.toggle('waits',off);if(off!==m.off){m.off=off;m.was=null}
      if(!off)return {at,wide:name.length*7.6,first:1,was:m.was}
      // At the lower edge the scale has the left corner and the keys have the right one.
      const ex=clamp(at[0],14,w-14),ey=clamp(at[1],28,low-(ex>w-(narrow.matches?276:435)?68:48)),text=`${name}, ${Math.round(Math.hypot(at[0]-ex,at[1]-ey)/k)} m`
      return {at:[ex,ey],wide:text.length*LETTER[1],first:ex>w/2?-1:1,sign:text,was:m.was}
    })
    settle(words,[...taken,...arrow],frame).forEach((put,i)=>{
      const {side,dx,dy,box}=put,{who,m,at}=spots[i],{at:[a,b],sign}=words[i],[ex,ey]=[a+dx,b+dy],end=side<0?'end':'start';taken.push(box);m.was=put
      if(sign)out+=`<g class="off ${who}" transform="translate(${ex.toFixed(1)} ${ey.toFixed(1)})"><path transform="rotate(${bearing(at[0]-ex,at[1]-ey).toFixed(0)})" d="M-5 5L0 -5L5 5Z"/><text x="${side*11}" y="4" text-anchor="${end}">${sign}</text></g>`
      else{m.name.setAttribute('x',side*10);m.name.setAttribute('y',4+dy);m.name.setAttribute('text-anchor',end)}
    })
    $('rim').insertAdjacentHTML('beforeend',out)
    // The visitor's own word stands on the side where it is least in the way of the arrow and of the men's names.
    if(mine){
      const px=(mine.east-x)*k,py=(mine.south-z)*k
      const box=([dx,dy,side])=>[px+dx-(side+1)*13,py+dy-10,px+dx+(1-side)*13,py+dy+3],sides=[[0,20,0],[0,-11,0],[-11,4,1],[11,4,-1]]
      const lost=s=>[...taken,...arrow].reduce((sum,b)=>sum+cover(box(s),b),0),best=sides.reduce((a,b)=>lost(b)<lost(a)?b:a),word=pin.lastChild
      word.setAttribute('x',best[0]);word.setAttribute('y',best[1]);word.setAttribute('text-anchor',['start','middle','end'][best[2]+1])
      taken.push(box(best))
    }
    // The names were set for three scales. At the edge a name changes sides. Under a sign, a man or his name it waits.
    const read=[]
    for(const n of names){
      if(n.level!==map.dataset.level)continue
      const py=(n.z-z)*k+n.dy,from=way=>(east(n,way)-x)*k+way*n.dx-(n.side===0?.5:n.side*way>0?0:1)*n.wide,fits=a=>a>12&&a+n.wide<w-12
      const way=n.side&&!fits(from(1))&&fits(from(-1))?-1:1,a=from(way)
      const box=[a,py-10,a+n.wide,py+4],waits=!fits(a)||py<16||py>view.h-9||taken.some(b=>cover(box,b))
      hang(n,way);n.text.classList.toggle('waits',waits);if(!waits)read.push(box)
    }
    // A number at the edge gives way to all of them.
    $('rim').querySelector('.numbers').innerHTML=numbers.filter(([b])=>![...plates,...taken.slice(signs.length),...read].some(t=>cover(b,t))).map(([,text])=>text).join('')
  }
  function walkers(){
    for(const [who,m] of Object.entries(men)){
      const at=whereabouts(m.stops,state.t),place=at?[at.x,at.z]:seats[who]
      m.at=place;m.group.setAttribute('transform',`translate(${plain(place[0])} ${plain(place[1])})`)
      m.group.classList.toggle('inside',!at)
      m.circle.setAttribute('r',at?at.moving?Math.max(at.stop.sure,at.from.sure):at.stop.sure:0)
      AGES.forEach(([young,old],i)=>m.lines[AGES.length-1-i].setAttribute('d',line(stretch(m.way,state.t-old,state.t-young))))
      if(shown())m.halo.setAttribute('d',line(stretch(m.way,state.t-AGES[1][1],state.t)))
      dots[who].setAttribute('cx',place[0]);dots[who].setAttribute('cy',place[1])
    }
  }

  // --- what is chosen: a photograph, a spot, a thing, a crater, or one of the two ---

  const you=$('you'),fade=make('radialGradient',{id:'fade',gradientUnits:'userSpaceOnUse',r:24},you)
  make('stop',{offset:0,class:'near'},fade);make('stop',{offset:1,class:'far'},fade)
  const ring=make('path',{class:'halo'},$('cone')),cone=make('path',{class:'cone'},$('cone')),spot=make('g',{class:'spot'},you),pin=make('g',{class:'px'},spot)
  pin.innerHTML='<g class="turn"><path d="M0 -8V-42"/><circle class="grip" cy="-50" r="7"/><path class="tip" d="M-3 -48.5L0 -52.5L3 -48.5"/><circle class="hit" cy="-50" r="22"/></g><circle class="here" r="6"/><circle class="eye" r="2"/><text x="0" y="20" text-anchor="middle">You</text>'
  // The camera behind the way in, at the second that it leads to.
  function eye(){
    const c=state.chosen,t=state.t
    if(!c)return null
    if(c.kind==='photo'){const p=photos.get(c.id);return {t:p.t,view:p}}
    if(c.kind==='spot')return {t:c.t??t,view:{east:c.x,south:c.z,up:EYE,heading:c.heading,tilt:c.tilt??DOWN,across:VIEW}}
    if(c.kind==='man'){const at=whereabouts(men[c.id].stops,t);return {t,view:c.view=beside(data,solids,t,at?[at.x,at.z]:cabin(0,5.4),c.view)}}
    const row=c.row,when=there(row,t)?t:t<(row.from??0)?row.from+1:row.until-1,own=row===eagle?cabin(0,5.4):[row.east,row.south]
    // A wide crater is looked at from its rim.
    if(row.radius>2.5){const [x,z]=clear(solids,row.east-(row.radius+2.5)*Math.sin(75*RAD),row.south+(row.radius+2.5)*Math.cos(75*RAD));return {t:when,view:{east:x,south:z,up:EYE,heading:bearing(row.east-x,row.south-z),tilt:-9,across:VIEW}}}
    return {t:when,view:beside(data,solids,when,own)}
  }
  const gone=t=>Math.abs(t-state.t)>30 // The clock has left this second.
  function beam(){
    const now=eye(),own=now&&state.chosen.kind!=='photo';mine=own?now.view:null;$('cone').toggleAttribute('hidden',!now);spot.toggleAttribute('hidden',!own);if(!now)return
    const {east,south,heading,across}=now.view,far=24,half=across/2
    for(const [n,v] of [['cx',east],['cy',south]])fade.setAttribute(n,v)
    const [a,b]=[-half,half].map(d=>[east+far*Math.sin((heading+d)*RAD),south-far*Math.cos((heading+d)*RAD)])
    cone.classList.toggle('past',gone(now.t))
    for(const e of [ring,cone])e.setAttribute('d',`M${east} ${south}L${plain(a[0])} ${plain(a[1])}A${far} ${far} 0 0 1 ${plain(b[0])} ${plain(b[1])}Z`)
    spot.setAttribute('transform',`translate(${plain(east)} ${plain(south)})`)
    pin.firstChild.setAttribute('transform',`rotate(${heading.toFixed(1)})`)
  }
  const list=(names,most=4)=>names.slice(0,most).join(', ').replace(/, ([^,]*)$/,' and $1')
  function tell(){
    const c=state.chosen,now=eye();if(!c)return
    // The museum hangs some photographs up itself. The list below knows the right address of each.
    const {view:v,t}=now,row=c.row,way=c.kind==='photo'?document.querySelector(`#${c.id} a`).href:c.at?`../museum/#photo=${c.at}&from=plan`:address(t,v)
    let name,text,facts
    if(c.kind==='photo'){
      name=c.id.toUpperCase();text=v.title;facts=origin(v,way)
    }else if(c.kind==='spot'){
      const seen=ahead(data,t,v)
      // A walk can lead to a day of our own years. There the hours since launch say nothing any more.
      name=c.at&&state.tour?'A place on this walk':'Your own place';text=`${upper(away(v.east,v.south))}, looking ${compass(v.heading)}.`
      facts=`${t<1e6?clock(t):tour.when(t)}, with your eye ${EYE.toFixed(2)} m over the ground. ${seen.length?'Ahead: '+list(seen)+'.':'Nothing stands in this direction.'}${Math.abs(t-state.t)>1?` The chart shows ${clock(state.t)}.`:''}`
    }else if(c.kind==='man'){
      const d=doing(men[c.id].stops,t),out=whereabouts(men[c.id].stops,t)
      name=out?'Beside '+NAMES[c.id]:'At the foot of the ladder';text=out?d.what:NAMES[c.id]+follows(d.what)
      facts=`${clock(t)}. ${d.note?d.note+'.':''} The museum draws no figure of him. A label says where he stood.`
    }else{
      name=row.name;text=row.line??(row.radius?`A ${row.kind}, ${metres(row.radius*2)} across.`:'')
      const when=[row.from&&'from '+clock(row.from),row.until&&'until '+clock(row.until)].filter(Boolean).join(' ')
      const how={measured:'Measured in several photographs',photographed:'Read off a picture',reconstructed:'Worked out from other things'}[row.kind]
      facts=`${upper(away(row.east,row.south))}, good to ${metres(row.sure)}.${when?` ${SINCE[row.id]??'There'} ${when}.`:''}${t===state.t?'':` The way in leads to ${clock(t)}.`} ${how?how+'. ':''}${row.source??''}`
    }
    say('name',name);say('line',text);say('facts',facts);tellFlat()
    $('door').href=way;$('add').hidden=v.on==='window';praise();tour?.tell(gesture?.stop);doorway()
    for(const p of photos.values())p.mark.classList.toggle('on',c.kind==='photo'&&p.id===c.id)
  }
  // A photograph keeps its own second. When the clock stands at another one the key says where it leads, and the
  // photograph's place can be had at the time on the clock.
  function doorway(){
    const {view:v,t}=eye(),left=gone(t)&&t<1e6,door=$('door')
    door.firstChild.data=left?`Walk in at ${clock(t).slice(0,-3)}`:'Walk in here ';door.lastChild.hidden=left
    $('then').hidden=!left||!!out||state.chosen.kind!=='photo'||v.on==='window';say('meanwhile','This place at '+clock(state.t))
  }
  $('meanwhile').onclick=()=>{const {view:v}=eye();choose(spotAt(v.east,v.south,v.heading));$('door').focus({preventScroll:true});read()}
  function choose(what,{turn=true}={}){
    if(gesture?.stop)letGo()
    const next=!!out&&out.id!==what.id&&what.kind==='photo'&&!!shape.laid[what.id];if(out&&out.id!==what.id)takeUp(next)
    if(what.kind==='stop')return tour.visit(what.n)
    state.chosen=what;if(!squares)asked=false
    const shot=what.kind==='photo'&&photos.get(what.id)
    const first=$('chosen').hidden;$('chosen').hidden=false;$('none').hidden=$('sent').hidden=$('print').hidden=true;$('chosen').classList.toggle('pictured',!!shot)
    if(shot){
      picture(shot)
      if(turn){halt();time(shot.t,{quiet:true})}
      $('photographs').append(shot.mark)
    }
    const at=what.kind==='photo'?what.id:what.kind==='thing'?'thing-'+what.row.id:what.kind==='land'?'land-'+what.row.id:''
    $('pick').value=at
    tell();show();remember();sight(first&&resting&&card()?home():undefined)
    if(next)layFlat()
  }
  // From off the chart, what is chosen comes to the middle. Otherwise the chart moves no farther than it must.
  function sight({k,x,z}=view){
    if(gesture||!view.w||!state.chosen)return // The ground stays where it is while a hand draws on it.
    const {east,south}=eye().view,foot=view.h-card(),px=(east-x)*k,py=(south-z)*k,small=narrow.matches
    if(px<0||py<0||px>view.w||py>view.h){x=east-view.w/2/k;z=south-foot/2/k}
    else{x+=(px-clamp(px,30,view.w-(small?100:30)))/k;z+=(py-clamp(py,40,foot-(small?60:40)))/k}
    if(k!==view.k||x!==view.x||z!==view.z)go({k,x,z})
  }
  function drop(){
    takeUp()
    if(gesture?.kind==='turn')letGo()
    state.chosen=null;tour?.tell();$('chosen').hidden=true;$('none').hidden=false;$('pick').value='';for(const p of photos.values())p.mark.classList.remove('on')
    if(resting)go(home());else show()
    remember()
  }
  $('shut').onclick=()=>{drop();stage.focus({preventScroll:true})}
  // On a tablet that stands upright the card is below the chart. After a press on the chart it comes up as far as its keys need.
  const reveal=()=>{if($('chosen').getBoundingClientRect().top>=stage.getBoundingClientRect().bottom)$('door').parentNode.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'})}
  let lifted=-1e9
  // The picture itself comes only for whoever chose it.
  const picture=shot=>{
    const image=$('picture'),src=`../museum/media/record-${shot.id}.jpg`
    const again=()=>{if(performance.now()-lifted<3000)reveal()} // The card has grown.
    // The page asks for it again: see patience.js. When it comes after all, nobody reads any more that it did not.
    const lost='The photograph did not come through. ',facts=()=>$('facts').textContent.replace(lost,'')
    image.alt=shot.title;image.onload=()=>{say('facts',facts());$('print').hidden=false;again()}
    image.onerror=()=>{say('facts',lost+facts());again()}
    if(image.getAttribute('src')===src&&image.complete&&image.naturalWidth)$('print').hidden=false
    else image.src=src
  }
  $('print').onclick=()=>{
    const shot=photos.get(state.chosen.id),full=$('full');full.src=$('picture').src;full.alt=shot.title
    say('larger-name',`${shot.id.toUpperCase()}. ${shot.title}. ${origin(shot)} Photograph: NASA. The green is in the scan${shot.tilt+shot.across/2>2?'. On the film the sky is black':', not on the film'}.`);$('larger').showModal()
  }
  $('larger').onclick=e=>{if(e.target===$('larger'))$('larger').close()}
  // A telephone passes things on in its own way, as in the museum: see hand() in walk/walk.js. True and false say
  // whether the link was copied. Null: the telephone has taken it, or nobody wants it any more.
  const sends=!!navigator.share&&matchMedia('(pointer:coarse)').matches
  async function copied(link,beside){
    if(sends)try{await navigator.share({url:link});return null}catch(error){if(error?.name==='AbortError')return null}
    let done=true
    try{await navigator.clipboard.writeText(link)}
    catch{ // No clipboard here: the old way.
      const field=document.createElement('textarea');field.value=link;field.style.position='fixed';field.style.opacity=0;beside.append(field);field.select()
      try{done=document.execCommand('copy')}catch{done=false}
      field.remove()
    }
    return done
  }
  if(sends)$('copy').firstChild.data='Send '
  const words=[...$('copy').childNodes]
  $('copy').onclick=async()=>{
    // '&from=plan' is for whoever chose it here, and not for whoever is sent it.
    const {t}=eye(),to=gone(t)&&t<1e6?`, and leads to ${clock(t)}`:'',done=await copied($('door').href.replace('&from=plan',''),$('chosen'));if(done===null)return
    // The sentence stays. 'Copied' alone does not say what comes next.
    const text=done?`The link is copied${to}. Now paste it into a message.`:'The link could not be copied.'
    say('copy',done?'Copied':'Could not copy');say('sent',text);$('sent').hidden=false;show();$('sent').scrollIntoView({block:'nearest'});announce(text,0)
    setTimeout(()=>$('copy').replaceChildren(...words),2400)
  }

  // --- the clock ---

  const day=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Chicago',day:'numeric',month:'long',hour:'numeric',minute:'2-digit',hour12:true})
  const START=Date.parse(data.clock.start)
  const texas=t=>{const p=Object.fromEntries(day.formatToParts(START+t*1000).map(({type,value})=>[type,value]));return `${p.hour}:${p.minute} ${p.dayPeriod.toLowerCase().replaceAll('.','').trim()} on ${p.day} ${p.month}`}
  const spoken=[...document.querySelectorAll('.said')].map(li=>({t:+li.id.slice(2),long:+li.dataset.long,cuts:li.dataset.cuts.split(' ').map(at=>({at:+at})),lines:[...li.querySelectorAll('[data-s]')].map(p=>({s:+p.dataset.s,who:p.querySelector('b').textContent,text:p.childNodes[1].textContent.trim(),page:p.querySelector('small').textContent}))}))
  const kept=t=>data.radio.some(r=>t>=r.from&&t<r.until)
  // The number of a photograph is not torn at the end of a line.
  const unbroken=text=>text.split(/(AS11-\d\d-\d{4}\w?)/).map((part,i)=>{if(!(i%2))return part;const e=document.createElement('span');e.className='whole';e.textContent=part;return e})
  let shade=-1e9,wrote=0
  function sentence(e,who,{what,note}){
    const name=document.createElement('b'),small=document.createElement('small');name.className=who;name.textContent=NAMES[who];small.textContent=note
    e.replaceChildren(name,...unbroken(follows(what)),small)
  }
  // While time runs, each of the two keeps the room of his longest sentence. Otherwise everything below them hops.
  // All of his sentences lie on one another for a moment, and that is as high as the highest.
  // In a low window both longest ones together are higher than the chart beside them, and the ruler would go down.
  // They hardly ever come at the same time, so each gives up that much.
  function steady(on){
    const two=Object.keys(men).map($),ruler=()=>$('ruler').getBoundingClientRect().top
    for(const e of two)e.style.minHeight=''
    if(!on||!two[0].offsetWidth)return
    const y=ruler(),high=two.map(e=>{
      const all=document.createElement('div'),{stops}=men[e.id]
      all.style.cssText=`position:absolute;visibility:hidden;display:grid;width:${e.offsetWidth}px`
      for(const s of stops)for(const t of [s.t,s.until,s.until+1]){const p=document.createElement('p');p.style.cssText='grid-area:1/1;margin:0';sentence(p,e.id,doing(stops,t));all.append(p)}
      e.after(all);const h=all.offsetHeight;all.remove();return h
    }),keep=less=>two.forEach((e,i)=>{e.style.minHeight=high[i]-less+'px'})
    keep(0);const over=ruler()-y;if(over>0)keep(over)
  }
  function sentences(){
    wrote=performance.now()
    for(const who in men){
      const d=doing(men[who].stops,state.t),e=$(who),text=d.what+'|'+d.note
      if(e.dataset.now!==text){e.dataset.now=text;sentence(e,who,d)}
    }
    const past=events.findLast(e=>e.t<=state.t),just=$('just')
    if(just.dataset.now!==String(past?.t)){
      just.dataset.now=past?.t;just.replaceChildren()
      if(past){const when=document.createElement('small'),name=document.createElement('b');when.textContent=clock(past.t);name.textContent=past.name+'.';just.append(when,' ',name,' ',...unbroken(past.what),' ',document.getElementById('t-'+past.t).querySelector('.in').cloneNode(true))}
    }
    if(state.chosen?.kind==='photo')doorway();else if(state.chosen)tell()
    tapes()
  }
  function tapes(){
    const t=state.t,s=spoken.find(s=>t>=s.t-1&&t<s.t+s.long+4),l=s?.lines.findLast(l=>l.s<=t-s.t+.2)??s?.lines[0]
    const e=$('words'),text=l?`${l.who} ${l.text} ${l.page}`:''
    if(e.dataset.now!==text){
      e.dataset.now=text;e.replaceChildren()
      if(l){const b=document.createElement('b'),small=document.createElement('small');b.textContent=l.who;small.textContent=l.page;e.append(b,' ',l.text,' ',small)}
    }
    const soon=due(table,t)
    $('hear').disabled=!tape&&!soon
    if(heard)return say('tape',`The tape of desk ${heard.code}, as it was recorded. Good to 2.5 seconds.`)
    if(tape||soon)return say('tape',tape?'Waiting for the next words.':'The museum has a tape of this minute.')
    const next=table.find(s=>s.at>t)??table[0],go=document.createElement('button')
    const why=kept(t)?'The museum has a tape of this minute, but no voice from it is here.':'The museum has no tape of this minute.'
    go.type='button';go.textContent=`Next voices: ${clock(next.at)}`;go.onclick=()=>{halt();time(next.at-1);$('hear').focus({preventScroll:true})}
    if(!$('tape').textContent.startsWith(why+' '+go.textContent))$('tape').replaceChildren(why+' ',go,...kept(t)?[]:[' ',elsewhere])
    elsewhere.href=REAL_TIME+clock(t)
  }
  // Other people have the tapes of the whole flight, on the same clock.
  const REAL_TIME='https://apolloinrealtime.org/11/?t=',elsewhere=document.createElement('a')
  elsewhere.rel='noreferrer';elsewhere.innerHTML='Try Apollo in Real Time <span aria-hidden="true">↗</span>'
  const table=spoken.map(s=>({at:s.t,seconds:s.long,cuts:s.cuts}))
  // Everything that hangs on the time. 'quiet': no announcement.
  function time(t,{quiet=false}={}){
    state.t=clamp(t,data.from,data.to);if(state.chosen?.kind==='spot'&&!gesture?.stop)delete state.chosen.at,delete state.chosen.t
    const text=clock(state.t)
    say('clock',text);if(+ruler.value!==Math.round(state.t))ruler.value=Math.round(state.t)
    ruler.style.setProperty('--at',(state.t-data.from)/(data.to-data.from))
    ruler.setAttribute('aria-valuetext',text)
    for(const c of photos.values())c.mark.classList.toggle('later',c.t>state.t)
    for(const [row,marks] of things)for(const e of marks)e.classList.toggle('later',!there(row,state.t))
    if(Math.abs(state.t-shade)>20||!state.playing){
      shade=state.t;const fall=cast(data,state.t)
      $('shadow').setAttribute('d',shadow(shape,eagle.heading,fall));$('flag-shadow').setAttribute('d',there(flag,state.t)?flagShadow(shape.cloth,fall):'')
      say('shade',text.slice(0,-3));say('houston',`Houston: ${texas(state.t)}.`)
    }
    walkers();show()
    if(!state.playing&&!heard||performance.now()-wrote>240)sentences()
    if(!quiet&&!state.playing)tellLater()
    if(!state.playing)remember()
  }

  // Said aloud only when the hand has come to rest.
  let calm=0,mind=0
  function announce(text,wait=900){clearTimeout(calm);calm=setTimeout(()=>{calm=0;$('live').textContent=text.call?text():text},wait)}
  // What was chosen, and what the photographs know about it.
  const read=()=>announce(()=>$('name').textContent+'. '+$('line').textContent+($('best').hidden?'':' '+$('best').textContent),300)
  const told=()=>Object.keys(men).map(who=>NAMES[who]+follows(doing(men[who].stops,state.t).what)).join(' ')
  const tellLater=()=>announce(told())
  // The address keeps the second and the choice, so that a page can be sent to a class.
  function remember(){
    if(!root.classList.contains('ready'))return
    clearTimeout(mind);mind=setTimeout(write,400)
  }
  function write(){
    clearTimeout(mind);mind=0
    const c=state.chosen,parts=[...state.tour?['tour='+state.tour]:[],'at='+clock(state.t)]
    if(c?.kind==='photo')parts.push('photo='+c.id)
    if(c?.kind==='spot')parts.push('spot='+[c.x,c.z,c.heading].map(plain).join(','))
    if(c?.kind==='man')parts.push('beside='+c.id)
    if(c?.kind==='thing')parts.push('thing='+c.row.id)
    if(c?.kind==='land')parts.push('land='+c.row.id)
    if(state.real)parts.push('ground=real')
    if(out)parts.push('laid=flat')
    history.replaceState(null,'','#'+parts.join('&'))
  }
  // Whoever walks in at once finds this second and this place again with the Back button.
  addEventListener('click',e=>{if(mind&&e.target.closest('a'))write()},true)
  function recall(){
    const p=new URLSearchParams(location.hash.slice(1)),at=/^\d{3}:\d\d:\d\d$/.test(p.get('at')??'')?parse(p.get('at')):null
    const spot=(p.get('spot')||'?').split(',').map(Number),row=data.things.find(r=>r.id===p.get('thing')),land=data.ground.find(g=>g.id===p.get('land')&&g.east<200)
    const what=photos.has(p.get('photo'))?{kind:'photo',id:p.get('photo')}:spot.length===3&&spot.every(Number.isFinite)?spotAt(...spot):Object.hasOwn(men,p.get('beside'))?{kind:'man',id:p.get('beside')}:row?{kind:'thing',row}:land?.name?{kind:'land',row:land}:null
    // The letters of a walk from the front, and of two walks the last whole one, as the museum reads them: see carried()
    // in walk/outside.js. Looked for from the end, a long row of odd signs behind the letters takes minutes.
    const tours=p.getAll('tour').map(v=>/^(1[\w-]{8,8000})[^\w-]*$/.exec(v)?.[1]??'-')
    return {at,what,real:p.get('ground')==='real',flatly:p.get('laid')==='flat',tour:tours.findLast(v=>v!=='-')??tours[0]??null}
  }
  function spotAt(x,z,heading){const [a,b]=clear(solids,clamp(x,-90,130),clamp(z,-90,90));return {kind:'spot',x:plain(a),z:plain(b),heading:((heading??bearing(-a,-b))%360+360)%360}}

  // --- time that passes ---

  let frame=0,before=0
  function halt(){
    if(state.playing){state.playing=false;steady(false);cancelAnimationFrame(frame);clearInterval(frame);$('play').setAttribute('aria-pressed','false');label('play','Play');time(state.t)}
    if(heard||tape)hush()
  }
  const label=(id,text)=>{const e=$(id).querySelector('span');if(e.textContent!==text)e.textContent=text}
  function play(){
    if(state.playing)return halt()
    halt();if(state.t>=data.to-1)time(data.from)
    state.playing=true;steady(true);$('play').setAttribute('aria-pressed','true');label('play','Stop')
    let named=events.findLast(e=>e.t<=state.t)
    const on=dt=>{
      time(state.t+dt*60)
      const e=events.findLast(e=>e.t<=state.t);if(e!==named){named=e;announce(clock(e.t)+' '+e.name,0)}
      if(state.t>=data.to)halt()
    }
    // Whoever asked for less motion gets a minute at a time.
    if(still.matches){frame=setInterval(()=>on(1),1000);return}
    before=performance.now()
    const step=now=>{const dt=Math.min(.1,(now-before)/1000);before=now;if(state.playing){frame=requestAnimationFrame(step);on(dt)}}
    frame=requestAnimationFrame(step)
  }
  $('play').onclick=play
  const next=()=>{halt();const e=events.find(e=>e.t>state.t+.5);if(e)time(e.t)},back=()=>{halt();const e=events.findLast(e=>e.t<state.t-.5);if(e)time(e.t)}
  $('next').onclick=next;$('back').onclick=back

  // --- the ruler ---

  const marks=[...events.map(e=>({t:e.t,text:`${clock(e.t)} ${e.name}`})),...data.cameras.map(c=>({t:c.t,id:c.id,text:`${clock(c.t)} Photograph ${c.id.split('-').at(-1)}: ${c.title}`}))]
  const note=$('note')
  function near(px,reach=5){
    const wide=ruler.parentElement.clientWidth,t=data.from+px/wide*(data.to-data.from),each=(data.to-data.from)/wide
    let best=null
    for(const m of marks)if(Math.abs(m.t-t)<=reach*each&&(!best||Math.abs(m.t-t)<Math.abs(best.t-t)))best=m
    return {t,mark:best}
  }
  const bubble=(px,text)=>{note.hidden=!text;if(!text)return;note.textContent=text;const w=ruler.parentElement.clientWidth;note.style.left=clamp(px,Math.min(110,w/2),Math.max(w-110,w/2))+'px'}
  let pressed=null,stood=0
  ruler.addEventListener('pointerdown',e=>{pressed=e.clientX;stood=state.t})
  // A thumb that moves the page may come down here. The browser takes it away then, and the clock goes back.
  ruler.addEventListener('pointercancel',()=>{pressed=null;bubble(0,'');time(stood)})
  ruler.addEventListener('input',()=>{halt();time(+ruler.value)})
  ruler.addEventListener('pointermove',e=>{
    const box=ruler.parentElement.getBoundingClientRect(),px=e.clientX-box.left,{t,mark}=near(px)
    if(e.buttons)bubble((state.t-data.from)/(data.to-data.from)*box.width,clock(state.t))
    else if(e.pointerType==='mouse')bubble(px,mark?.text??clock(clamp(t,data.from,data.to)))
  })
  ruler.addEventListener('pointerleave',()=>bubble(0,''))
  // A press on a mark means the mark, not the second beside it.
  ruler.addEventListener('pointerup',e=>{
    const box=ruler.parentElement.getBoundingClientRect(),press=pressed!==null&&Math.abs(e.clientX-pressed)<4;pressed=null
    if(e.pointerType!=='mouse')bubble(0,'')
    if(!press)return
    const {mark}=near(e.clientX-box.left,e.pointerType==='mouse'?5:9)
    if(mark)setTimeout(()=>mark.id?choose({kind:'photo',id:mark.id}):time(mark.t))
  })
  ruler.addEventListener('keydown',e=>{
    const by={ArrowRight:10,ArrowUp:10,ArrowLeft:-10,ArrowDown:-10}[e.key]
    if(by){e.preventDefault();halt();time(state.t+by*(e.shiftKey?6:1))}
    else if(e.key==='PageUp'){e.preventDefault();back()}
    else if(e.key==='PageDown'){e.preventDefault();next()}
  })

  // --- hands on the chart ---

  const tip=$('tip'),fingers=new Map()
  let gesture=null,hand=false,pressedOnce=false
  const point=e=>{const b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
  const metre=([px,py])=>[view.x+px/view.k,view.z+py/view.k]
  // What lies under a finger. A slice is meant by its middle, so that the pictures of a panorama can be told apart.
  function under([px,py],reach=11){
    let best=null
    const {k,x,z}=view,see=(far,what)=>{if(far<reach&&(!best||far<best.far))best={far,what}}
    for(const c of photos.values()){
      const later=c.t>state.t,r=later?0:8,ax=(c.east-x)*k+r*Math.sin(c.heading*RAD),ay=(c.south-z)*k-r*Math.cos(c.heading*RAD)
      see(Math.hypot(px-ax,py-ay)+(later?4:0),{kind:'photo',id:c.id})
    }
    for(const who in men){const at=men[who].at;see(Math.hypot(px-(at[0]-x)*k,py-(at[1]-z)*k)-3,{kind:'man',id:who})}
    for(const row of outside(data))if(there(row,state.t))see(Math.hypot(px-(row.east-x)*k,py-(row.south-z)*k),{kind:'thing',row})
    tour?.under(px,py,see)
    if(!best&&Math.hypot(...metre([px,py]))<2.2)best={what:{kind:'thing',row:eagle}}
    return best?.what??null
  }
  const nameOf=w=>w.kind==='stop'?tour.name(w.n):w.kind==='photo'?`${w.id.toUpperCase()}, ${clock(photos.get(w.id).t)}. ${photos.get(w.id).title}`:w.kind==='man'?'Stand beside '+NAMES[w.id]:w.row.name
  function hint(text,[px,py]=[0,0]){
    tip.hidden=!text;if(!text)return
    if(tip.textContent!==text)tip.textContent=text
    const right=px>view.w/2;tip.style.left=right?'':px+18+'px';tip.style.right=right?view.w-px+18+'px':'';tip.style.top=clamp(py-10,8,view.h-70)+'px'
  }
  const toward=(c,p)=>{const [x,z]=metre(p);return Math.round(bearing(x-c.x,z-c.z))}
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('#key')||e.button>1)return
    if(e.isPrimary)fingers.clear() // The first finger of a hand: no other one lies on the glass.
    const p=point(e);fingers.set(e.pointerId,p);hint('')
    // The mark under a finger may be drawn anew before the finger is lifted. The chart stays, and hears of it.
    try{stage.setPointerCapture(e.pointerId)}catch{}
    if(fingers.size>2)return // A third finger does not take the chart away from the first two.
    if(fingers.size===2){
      letGo();const [a,b]=[...fingers.values()];gesture={kind:'pinch',pair:[...fingers.keys()],far:Math.max(8,Math.hypot(a[0]-b[0],a[1]-b[1])),k:view.k,middle:metre([(a[0]+b[0])/2,(a[1]+b[1])/2])}
    }else if(e.target.closest('.turn')&&state.chosen){
      const {view:v,t}=eye(),{tilt}=state.chosen;state.chosen={...spotAt(v.east,v.south,v.heading),t,tilt};gesture={kind:'turn',stop:tour?.here()}
    }else{
      const mouse=e.pointerType==='mouse'
      gesture={kind:'press',drag:!mouse||hand||e.button===1||e.shiftKey?'move':'turn',from:p,last:p,mouse}
    }
    if(gesture.kind==='turn'||e.pointerType==='mouse'){e.preventDefault();stage.focus({preventScroll:true})}
  })
  stage.addEventListener('pointermove',e=>{
    const p=point(e)
    if(!fingers.has(e.pointerId)){
      if(e.pointerType!=='mouse'||e.target.closest('#key'))return void hint('')
      const what=e.target.closest('.turn')?null:under(p);stage.classList.toggle('on-mark',!!what)
      return void hint(what?nameOf(what):!pressedOnce&&!hand&&!e.target.closest('.turn')?'Press here to stand here. Drag to where you want to look.':'',p)
    }
    fingers.set(e.pointerId,p)
    const g=gesture;if(!g)return
    if(g.kind==='pinch'){
      const [a,b]=g.pair.map(id=>fingers.get(id)),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,k=clamp(g.k*Math.hypot(a[0]-b[0],a[1]-b[1])/g.far,1.5,closest())
      resting=false;go({k,...within(k,g.middle[0]-mx/k,g.middle[1]-my/k)},true);return
    }
    if(g.kind==='press'&&Math.hypot(p[0]-g.from[0],p[1]-g.from[1])>(g.mouse?6:9)){
      g.kind=g.drag
      if(g.kind==='turn'){pressedOnce=true;const [x,z]=metre(g.from);choose(spotAt(x,z))}
    }
    if(g.kind==='move'){resting=false;go({k:view.k,...within(view.k,view.x-(p[0]-g.last[0])/view.k,view.z-(p[1]-g.last[1])/view.k)},true)}
    if(g.kind==='turn'){state.chosen.heading=toward(state.chosen,p);tell();show()}
    g.last=p
  })
  // Whoever turns the arrow of a place in their walk turns that place: see tell() in plan-walk.js.
  function letGo(){const stop=gesture?.stop;gesture=null;if(stop)tour.turned()}
  function lift(e){
    const p=fingers.get(e.pointerId),g=gesture;fingers.delete(e.pointerId)
    if(!p||!g||g.kind==='pinch'&&!g.pair.includes(e.pointerId))return
    letGo()
    if(e.type==='pointercancel')return
    if(g.kind==='press'&&e.button!==1){
      const what=under(p,g.mouse?11:22);pressedOnce=true
      lifted=performance.now()
      if(what)choose(what);else{const [x,z]=metre(p);choose(spotAt(x,z))}
      read();reveal()
    }
    if(g.kind==='turn'){sight();remember();announce((g.stop?`Place ${g.stop} of your walk. `:'')+$('line').textContent,300);reveal()}
  }
  stage.addEventListener('pointerup',lift);stage.addEventListener('pointercancel',lift)
  stage.addEventListener('pointerleave',()=>hint(''))
  stage.addEventListener('touchstart',e=>{if(e.target.closest('.turn'))e.preventDefault()},{passive:false})
  // The wheel belongs to the page first. It turns the scale once it starts over the chart,
  // and at the smallest scale the page goes on. So does it for whoever comes back from below.
  let passing=0
  addEventListener('wheel',e=>{if(!e.defaultPrevented)passing=e.timeStamp},{passive:true})
  stage.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&(e.timeStamp-passing<260||e.deltaY>0&&view.k<=home().k*1.01||e.deltaY<0&&stage.getBoundingClientRect().top<0))return
    e.preventDefault();const [px,py]=point(e);hint('')
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-120,120)*(e.ctrlKey?.01:.0022)),px,py)
  },{passive:false})
  stage.tabIndex=0
  stage.setAttribute('role','group');stage.setAttribute('aria-label','The chart. The arrow keys move it, plus and minus change its scale.')
  stage.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const by={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(by)shift(by[0]*view.w*.12/view.k,by[1]*view.h*.12/view.k)
    else if(e.key==='+'||e.key==='=')scale(1.4)
    else if(e.key==='-')scale(1/1.4)
    else if(e.key==='0'){resting=true;go(home())}
    else if(e.key==='Escape')drop()
    else return
    e.preventDefault()
  })
  $('closer').onclick=()=>scale(1.6);$('wider').onclick=()=>scale(1/1.6)
  $('whole').onclick=()=>{resting=false;go(whole())}
  $('near').onclick=()=>{resting=false;go(fit([-12,-12,10,10]))}
  $('hand').onclick=()=>{hand=!hand;$('hand').setAttribute('aria-pressed',hand);stage.classList.toggle('hand',hand)}
  for(const b of document.querySelectorAll('[data-court]'))b.onclick=()=>{
    const on=b.getAttribute('aria-pressed')!=='true'
    for(const o of document.querySelectorAll('[data-court]')){const mine=on&&o===b;o.setAttribute('aria-pressed',mine);$('court-'+o.dataset.court).toggleAttribute('hidden',!mine)}
    if(on&&b.dataset.court==='football'){resting=false;go(fit([-54,-36,Math.max(54,shape.sheet.far[2]),36]))}
  }

  // --- without a mouse ---

  $('pick').onchange=e=>{
    const v=e.target.value;if(!v)return
    choose(photos.has(v)?{kind:'photo',id:v}:v.startsWith('land-')?{kind:'land',row:data.ground.find(g=>g.id===v.slice(5))}:{kind:'thing',row:data.things.find(r=>r.id===v.slice(6))})
    read()
  }
  $('spot').onsubmit=e=>{
    e.preventDefault();const {east,south,toward}=e.target.elements
    choose(spotAt(+east.value,+south.value,+toward.value));announce($('line').textContent+' '+$('facts').textContent,300)
  }
  for(const b of document.querySelectorAll('[data-beside]'))b.onclick=()=>{choose({kind:'man',id:b.dataset.beside});read()}
  // A time in the list sets the chart to it.
  $('walk').addEventListener('click',e=>{
    const a=e.target.closest('a.time');if(!a)return
    e.preventDefault();halt()
    const id=a.hash.slice(1);if(photos.has(id))choose({kind:'photo',id});else time(+id.slice(2)+(+a.dataset.at||0))
    document.querySelector('.sheet').scrollIntoView({behavior:still.matches?'auto':'smooth'});ruler.focus({preventScroll:true})
  })
  document.querySelector('.sift').hidden=false
  $('all').onclick=()=>{
    const on=$('all').getAttribute('aria-expanded')!=='true'
    for(const chapter of document.querySelectorAll('.ten'))chapter.open=on
    $('all').setAttribute('aria-expanded',on);$('all').textContent=on?'Close every chapter':'Open every chapter'
  }
  for(const b of document.querySelectorAll('[data-sift]'))b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);$('walk').classList.toggle('no-'+b.dataset.sift,!on)}

  // --- the sound ---

  // The same cuts, the same archive and the same check as in the museum: see archive.js and
  // walk/shuttle.js. Nothing of it is loaded before somebody wants to hear it.
  const ARCHIVE='https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/756173e636b84eb1e636dfed7d574c68974b592f/radio/'
  let deck=null,heard=null,tape=null
  async function open(){
    const [{reel},index]=await Promise.all([import('../walk/reel.js'),fetch('./tapes.json').then(r=>{if(!r.ok)throw Error('No list of tapes');return r.json()})])
    const ctx=deck.ctx,input=ctx.createGain(),table=unfold(index.stretches),piece=pieces(table,index.cuts);input.connect(ctx.destination)
    async function bring({part,start,end},signal){
      const r=await fetch(ARCHIVE+String(part).padStart(4,'0')+'.bin',{headers:{Range:`bytes=${start}-${end-1}`},credentials:'omit',referrerPolicy:'no-referrer',signal})
      if(!r.ok)throw Error('The archive does not answer')
      const bytes=await r.arrayBuffer();return r.status===206?bytes:bytes.slice(start,end)
    }
    async function cut(id,code,signal){
      const [,start,length,digest,mounted]=index.cuts[id],from=piece.get(id);let bytes
      if(mounted){const r=await fetch(`../museum/radio/${id}.mp3`,{signal});if(!r.ok)throw Error('The museum does not answer');bytes=await r.arrayBuffer()}
      else{
        const mine=from.bytes??=bring(from,signal);if(id===from.last)from.bytes=null
        try{bytes=(await mine).slice(start-from.start,start-from.start+length)}catch(error){if(from.bytes===mine)from.bytes=null;throw error}
      }
      const sum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('')
      if(bytes.byteLength!==length||sum!==digest)throw Error('This is not the recording')
      return {bytes}
    }
    // The desks recorded at very different levels. This only sets the volume.
    const bus={input,active(){},balance(pcm){let sum=0;for(let i=0;i<pcm.length;i+=7)sum+=pcm[i]*pcm[i];input.gain.setTargetAtTime(clamp(.1/Math.max(Math.sqrt(sum/Math.ceil(pcm.length/7)),.004),.35,3.6),ctx.currentTime,.004)}}
    return {reel:reel({cut},{output:()=>({context:ctx,bus})}),table}
  }
  function hush(){
    cancelAnimationFrame(tape?.frame);tape=null;heard=null;deck?.set?.reel.halt()
    $('hear').setAttribute('aria-pressed','false');label('hear','Hear this minute');sentences()
  }
  async function hear(){
    if(tape)return hush()
    halt()
    const mine=tape={frame:0};$('hear').setAttribute('aria-pressed','true');label('hear','Stop')
    say('tape','The tape is being threaded.')
    const torn=error=>{if(tape!==mine)return;hush();say('tape','The archive did not answer, so this tape stays silent.');console.warn('Soundings: no tape.',error)}
    try{
      deck??={ctx:new (globalThis.AudioContext??globalThis.webkitAudioContext)()};void deck.ctx.resume()
      deck.set??=await open();if(tape!==mine)return
      const {reel,table}=deck.set,end=state.t+60,first=due(table,state.t);if(!first)return hush()
      await reel.load(first.s,first.from);if(tape!==mine)return
      if(first.s.at>state.t+3)time(first.s.at-1.5,{quiet:true}) // Nobody waits through a long silence.
      let then=performance.now(),ready=first.s,busy=false
      // The clock follows the tape at its own speed. Between two stretches it runs on alone.
      const step=now=>{
        if(tape!==mine)return
        mine.frame=requestAnimationFrame(step)
        const dt=Math.min(.25,(now-then)/1000);then=now
        if(busy)return
        if(heard&&reel.playing)return time(heard.at+reel.seconds,{quiet:true})
        if(heard){state.t=Math.max(state.t,heard.at+heard.seconds);heard=null}
        const next=due(table,state.t,Math.max(0,end-state.t));if(!next)return hush()
        const {s,from}=next;time(state.t+dt,{quiet:true})
        if(s!==ready){ready=s;reel.load(s,from).catch(torn)}
        if(state.t>=s.at+s.cuts[from].at-.05){busy=true;reel.play(s,from).then(on=>{if(on&&tape===mine)heard=s;busy=false;sentences()},torn)}
      }
      mine.frame=requestAnimationFrame(step)
    }catch(error){torn(error)}
  }
  $('hear').onclick=hear

  // --- a walk for somebody else ---

  // Up to eight places in one link: see plan-walk.js. It is loaded when somebody adds a place, opens such a walk, or
  // has left one in this browser.
  const KEPT='soundings.walk',store={get(){try{return localStorage.getItem(KEPT)}catch{return null}},
    set(text){try{if(text)localStorage.setItem(KEPT,text);else localStorage.removeItem(KEPT);return true}catch{return false}},
    watch(changed){addEventListener('storage',e=>{if(e.key===KEPT||!e.key)changed()})}}
  // The chart moves until it holds Eagle and all of these points, clear of the keys that lie on it. It never comes closer.
  function room(points,quick){
    const [a,b,c,d]=[0,1,0,1].map((i,j)=>(j<2?Math.min:Math.max)(0,...points.map(p=>p[i]))),{k,x,z,w,h}=view,high=plates.filter(p=>p[3]<h/2)
    const top=Math.max(0,...high.map(p=>p[3])),foot=Math.max(card()+48,...plates.filter(p=>!high.includes(p)).map(p=>h-p[1]))
    reach=[Math.min(-90,a),Math.min(-80,b),Math.max(130,c),Math.max(80,d)]
    if((a-x)*k>30&&(b-z)*k>30+top&&(c-x)*k<w-30&&(d-z)*k<h-foot-30)return
    const near=Math.min(k,Math.max(1.5,Math.min((w-76)/(c-a||1),(h-top-foot-76)/(d-b||1))));resting=false
    go({k:near,x:(a+c)/2-w/2/near,z:(b+d)/2-(h+top-foot)/2/near},quick||still.matches)
  }
  const walk=()=>import('./plan-walk.js').then(({createWalk})=>tour??=createWalk({$,data,photos,state,view,sheet:shape.sheet,store,make,choose,time,show,room,remember,announce,copied,sends,prints:shape.prints,listed:list,quiet:()=>still.matches}))
  const lost=error=>{announce('This part of the page did not come through. Try again.',0);console.warn('Soundings: no walk.',error)}
  // A phone shows its keyboard only when the field gets the focus at once.
  $('add').onclick=()=>tour?tour.press():walk().then(tour=>tour.press()).catch(lost)
  $('add-too').onclick=()=>{if(!$('add').hidden)$('add').click()}
  for(const b of document.querySelectorAll('.on-map'))b.onclick=()=>walk().then(tour=>tour.open(new URLSearchParams(b.parentNode.querySelector('a').hash.slice(1)).get('tour'))).catch(lost)

  // --- the first picture ---

  const {at,what,real,flatly,tour:given}=recall()
  measure();time(at??state.t,{quiet:true});new ResizeObserver(measure).observe(stage)
  if(what)choose(what,{turn:at===null})
  else if(given&&at===null)drop()
  // Whoever pays for every byte gets the first photograph when they ask for it.
  else if(at===null&&!navigator.connection?.saveData)choose({kind:'photo',id:shape.first},{turn:false})
  else if(at===null){state.chosen={kind:'photo',id:shape.first};tell();show()}
  else drop()
  if(real)uncover(true)
  if(flatly&&shape.laid[what?.id])layFlat(true)
  if(given||store.get())walk().then(tour=>tour.open(given,{stay:!!what||at!==null,first:()=>choose({kind:'photo',id:shape.first},{turn:false})})).catch(lost)
  addEventListener('hashchange',()=>{
    const {at,what,real,flatly,tour:given}=recall();if(at!==null)time(at)
    if(what)choose(what,{turn:at===null});else if(at!==null)drop()
    if((at!==null||what||real)&&real!==state.real)uncover(real)
    if(what&&flatly!==!!out){if(!flatly)takeUp();else if(shape.laid[what.id])layFlat()}
    if(given||tour&&(at!==null||what||real))walk().then(tour=>tour.open(given,{stay:!!what||at!==null})).catch(lost)
  })
  addEventListener('visibilitychange',()=>{if(document.hidden)halt()})
  root.classList.add('ready')
}
