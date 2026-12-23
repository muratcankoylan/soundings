// The two who were here. Nobody draws them. Their prints come one at a time, each at
// the second in which it was made, and the dust that a boot threw flies once more.
// Whoever looks at the place where one of them stands at this second can read who it
// is and what he does there. Where they were: see crew.js.
import {armstrong,aldrin} from './crew.js'
import {bare,led,measured,trodden} from './bootprints.js'
import {pebbles,surveyed} from './stones.js'
import {tracks,whereabouts} from './tracks.js'
import {clamp,time} from './frame.js'
import {toEagle,toSite} from './lander.js'

// crew.js knows the places. The ways between them go through the prints that were measured, where there are any.
export const PEOPLE=[{id:'armstrong',name:'Neil Armstrong',stops:led('armstrong',armstrong),seed:1930},{id:'aldrin',name:'Buzz Aldrin',stops:led('aldrin',aldrin),seed:1931}]
// How high the eyes look for him: a man's chest is about a metre over his boots. On the way
// up those are on the ground, on the foot pad, on the lowest and on the highest rung and on
// the porch: metres toward the ladder and up, in Eagle's own frame, because the ladder leans
// back with her.
const CHEST=1.05,CLIMB=[[4.75,0],[4.5,.2],[4.2,.2],[3.9,1.18],[3.01,2.62],[2.79,3.1],[1.85,3.3]]
const chest=(p,ground)=>{
  if(!p.stop.off)return ground+CHEST
  const out=toEagle(p.x,ground+CHEST,p.z)[2],i=clamp(CLIMB.findIndex(([z])=>z<=out),1,CLIMB.length-1),[[a,low],[b,high]]=CLIMB.slice(i-1,i+1)
  return Math.max(ground,toSite(0,low+(high-low)*clamp((a-out)/(a-b),0,1),out)[1])+CHEST
}
const HATCH=-2.1 // from here on somebody is inside
const NEAR=26

// Everything in a list that lies within a metre of a place, found by square metres.
const squares=list=>{
  const kept=new Map(),name=(x,z)=>x*1e4+z
  for(const s of list){const k=name(Math.floor(s.x),Math.floor(s.z));kept.has(k)?kept.get(k).push(s):kept.set(k,[s])}
  return (x,z,is)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of kept.get(name(Math.floor(x)+i,Math.floor(z)+j))??[])if(is(s))return true;return false}
}
// How far a point lies from the middle line of a sole, which has this much sole to each side of it.
const HALF=.075,from=(p,x,z)=>{const e=-Math.sin(p.yaw),n=-Math.cos(p.yaw),k=clamp((x-p.x)*e+(z-p.z)*n,-.085,.09);return Math.hypot(x-p.x-e*k,z-p.z-n*k)}
const touch=(p,q)=>[-.085,0,.09].some(k=>from(p,q.x-Math.sin(q.yaw)*k,q.z-Math.cos(q.yaw)*k)<2*HALF)
const known=squares(measured),stony=squares([...surveyed,...pebbles].filter(s=>s.d>=.03))

// Every print that they left on the ground: first those that the photographs show, measured, and then made-up ones for all
// the steps between. 'solid' lists what the lander stands on, and 'things' where something else was set down, until which
// second it stayed there and how much room it takes. Half a boot more stays free: nobody stepped on any of it. A made-up
// print also gives way where a photograph that was taken later shows the ground without it, and to a measured print: that is
// the step itself. Only where so many boots went that nobody can tell their prints apart is it enough that it leaves the
// measured one whole. And it lies beside the stones that the photographs show, not on them.
export const footprints=(solid=[],things=[])=>{
  const near=things.filter(s=>s.r>.05),even=p=>!stony(p.x,p.z,s=>from(p,s.x,s.z)<HALF+s.d*.4)
  const free=p=>!solid.some(s=>!s.from&&Math.hypot(p.x-s.x,p.z-s.z)<s.r)&&!near.some(s=>p.time<(s.until??Infinity)&&Math.hypot(p.x-s.x,p.z-s.z)<s.r+.15)
    &&p.time>=bare(p.x,p.z)&&!known(p.x,p.z,trodden(p.x,p.z)?q=>touch(q,p):q=>Math.hypot(q.x-p.x,q.z-p.z)<.3)
  return [...measured,...PEOPLE.flatMap(p=>tracks(p.stops.filter(s=>!s.off),{seed:p.seed,free,even}).map(q=>({...q,who:p.id})))]
}
export const sure=m=>m<.3?'known to a hand’s breadth or two':m<=1.05?'known to about '+Math.round(m*10)*10+' centimetres':'known to about '+Math.round(m)+' metres'

// What a visitor can read about the measured prints: a few of them speak for all. Whose print it is, is said only of the one
// that was there while the other man still stood on the foot pad.
const TOLD=[
  ['prints-photograph',-1.16,-6.37,.3,time(110,42,33),'Prints from the photograph','Seventeen boot prints in photograph 5903 could be measured. They lie where it shows them. Look for them in the picture.',
    'AS11-40-5903. How they were measured: docs/site-survey.md'],
  ['print-between',-2.02,-5.57,.16,time(110,42,33),'A print made between two photographs','Photograph 5903 shows this print. Photograph 5902, the last one before, shows the ground here without it.',
    'AS11-40-5902 and 5903, twelve seconds apart by the table of photograph times'],
  ['print-armstrong',-5.38,2.68,.16,time(109,39,46),'Neil Armstrong’s print','In photograph 5869 this print is there, and Buzz Aldrin still stands on the foot pad. So it is Neil Armstrong’s.',
    'AS11-40-5869, at its lower edge'],
  ['prints-pairs',-6.5,-9.97,.35,time(110,15,22),'Prints two by two','These prints lie side by side in pairs. Somebody may have hopped here with both feet at once.',
    'AS11-40-5905 and 5906. That they are hops is our reading'],
  ['print-eight',-3.18,-6.73,.16,time(110,33,53),'A print in eight photographs','Eight photographs show this print. Its place was measured in three, two from the south and one from the north. They agree to within fifteen centimetres.',
    'AS11-40-5895, 5916, 5963, 5964 and 5967 to 5970','measured'],
  ['prints-between',-.23,29.89,.3,time(111,6,40),'A row made between two photographs','Photograph 5948 shows this row of prints. Photograph 5947, the last one before, was taken when they were not there yet.',
    'AS11-40-5947 and 5948, eighteen seconds apart by the table of photograph times']
]

export function create({ground,prints,parts,part}){
  const all=footprints(parts.filter(p=>p.name==='lander').flatMap(p=>p.solid??[]),parts.flatMap(p=>p.clear??[])).sort((a,b)=>a.time-b.time)
  prints.crew(all)
  const now={},spots=PEOPLE.map(p=>({id:p.id,x:0,y:-99,z:0,r:.95,name:p.name+', at this second',kind:'reconstructed',from:Infinity,until:-Infinity,
    line:()=>{const w=now[p.id];return !w?'':w.moving?'On his way. Next: '+w.stop.what[0].toLowerCase()+w.stop.what.slice(1):w.stop.what},
    get source(){const s=now[p.id]?.stop;return s?'from television, tape and photographs, '+sure(s.sure??1):''}}))
  let last=null
  const seen=(p,clock)=>{const w=whereabouts(p.stops,clock);return w&&(w.x<HATCH||!w.stop.off)?w:null}
  function place(clock){
    PEOPLE.forEach((p,i)=>{
      const here=seen(p,clock),s=spots[i]
      now[p.id]=here
      if(!here){s.from=Infinity;return}
      s.from=-Infinity;s.until=Infinity;s.x=here.x;s.z=here.z;s.y=chest(here,ground.height(here.x,here.z))
    })
  }
  return {
    spots:[...spots,...TOLD.map(([id,x,z,r,from,name,line,source,kind='photographed'])=>({id,x,y:ground.height(x,z)+.02,z,r,from,name,line,source,kind}))],
    // Where no stone of ours may lie: x, z and how many metres round it. In a measured print there was none.
    clear:[...PEOPLE.flatMap(p=>p.stops.filter(s=>!s.off).map(({x,z})=>({x,z,r:.2}))),...measured.map(({x,z})=>({x,z,r:.15}))],
    // Who is outside at a second of the mission, where, and what they do there.
    at:clock=>PEOPLE.flatMap(p=>{const w=seen(p,clock);return w?[{id:p.id,name:p.name,what:w.stop.what,moving:w.moving,x:w.x,z:w.z,sure:w.stop.sure??1}]:[]}),
    time:place,
    // While the clock runs as a clock does, each of their steps throws its dust.
    update(dt,{clock,here}){
      if(last!==null&&clock>last&&clock-last<1.5&&here){
        for(let i=all.findIndex(p=>p.time>last);i>=0&&i<all.length&&all[i].time<=clock;i++){
          const p=all[i];if(Math.hypot(p.x-here.x,p.z-here.z)>NEAR)continue
          // They ran on their toes, and a toe throws more than a sole.
          const go=p.going??0
          part('dust')?.kick?.({x:p.x,y:ground.height(p.x,p.z),z:p.z,yaw:p.yaw,side:p.side,vx:-Math.sin(p.yaw)*go,vz:-Math.cos(p.yaw)*go,impact:.2+.4*p.deep,kind:go>.6?'scuff':undefined})
        }
      }
      last=clock
    }
  }
}
