// The two who were here. Nobody draws them. Their prints come one at a time, each at
// the second in which it was made, and the dust that a boot threw flies once more.
// Whoever looks at the place where one of them stands at this second can read who it
// is and what he does there. Where they were: see crew.js.
import {armstrong,aldrin} from './crew.js'
import {tracks,whereabouts} from './tracks.js'
import {clamp} from './frame.js'
import {toEagle,toSite} from './lander.js'

export const PEOPLE=[{id:'armstrong',name:'Neil Armstrong',stops:armstrong,seed:1930},{id:'aldrin',name:'Buzz Aldrin',stops:aldrin,seed:1931}]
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

// Every print that they left on the ground. 'solid' lists what the lander stands on, and
// 'things' where something else was set down, until which second it stayed there and how
// much room it takes. Half a boot more stays free: nobody stepped on any of it.
export const footprints=(solid=[],things=[])=>{
  const near=things.filter(s=>s.r>.05),free=(x,z,time)=>!solid.some(s=>!s.from&&Math.hypot(x-s.x,z-s.z)<s.r)&&!near.some(s=>time<(s.until??Infinity)&&Math.hypot(x-s.x,z-s.z)<s.r+.15)
  return PEOPLE.flatMap(p=>tracks(p.stops.filter(s=>!s.off),{seed:p.seed,free}).map(q=>({...q,who:p.id})))
}
export const sure=m=>m<.3?'known to a hand’s breadth or two':m<=1.05?'known to about '+Math.round(m*10)*10+' centimetres':'known to about '+Math.round(m)+' metres'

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
    spots,
    // Where no stone of ours may lie: x, z and how many metres round it.
    clear:PEOPLE.flatMap(p=>p.stops.filter(s=>!s.off).map(({x,z})=>({x,z,r:.2}))),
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
