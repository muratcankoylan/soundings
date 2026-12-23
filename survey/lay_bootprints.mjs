// Lays the boot prints on the ground again after somebody has corrected it. A mark is a point in a photograph, and a print lies
// where the lines of sight through its marks meet the soil. When the soil comes to lie higher or lower, that place moves, and
// the print goes along with it.
//   node survey/lay_bootprints.mjs         says how far the prints would have to move
//   node survey/lay_bootprints.mjs write   moves them in bootprints.json. After that, make_bootprints.py packs the list
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createGround} from '../walk/moon/ground.js'
import {RADIUS} from '../walk/moon/frame.js'
import {poses,portrait} from '../walk/moon/poses.js'

const list=new URL('bootprints.json',import.meta.url),cameras=new Map([...poses,portrait].map(p=>[p.id.slice(-4),p]))
export const read=()=>JSON.parse(readFileSync(list,'utf8'))
// Where the line of sight through a point of a photograph meets the ground: east, south and how flat it comes in, or null.
export function met(photograph,u,v,ground){
  const {position:[px,py,pz],quaternion:[x,y,z,w],focal,centre}=cameras.get(photograph),a=(u-centre[0])/focal,b=(centre[1]-v)/focal,l=Math.hypot(a,b,1)
  const p=2*(y*-1-z*b),q=2*(z*a+x),r=2*(x*b-y*a),way=[a+w*p+y*r-z*q,b+w*q+z*p-x*r,-1+w*r+x*q-y*p].map(n=>n/l)
  const over=s=>{const e=px+way[0]*s,n=pz+way[2]*s;return py+way[1]*s-ground.height(e,n)+(e*e+n*n)/(2*RADIUS)}
  let low=.5,high=null
  for(let s=.5;s<60;s*=1.004){if(over(s)<0){high=s;break}low=s}
  if(high===null)return null
  for(let i=0;i<30;i++){const s=(low+high)/2;over(s)<0?high=s:low=s}
  return [px+way[0]*high,pz+way[2]*high,-way[1]]
}
// For every print how far it has to move, and for every mark where it lies now. A steep look counts more than a flat one, and
// a photograph in which a print was only known again counts nothing.
export function laid({prints,marks},ground=createGround()){
  const now=marks.map(([,photograph,u,v])=>met(photograph,u,v,ground)),moved=prints.map(()=>[0,0,0])
  marks.forEach(([print,,,,,own,x,z],i)=>{const at=now[i];if(!own||!at||x===undefined)return;const m=moved[print],c=at[2]**2;m[0]+=c*(at[0]-x);m[1]+=c*(at[1]-z);m[2]+=c})
  return {now,moved:moved.map(([x,z,c])=>c?[x/c,z/c]:[0,0])}
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const data=read(),{now,moved}=laid(data),far=moved.map(m=>Math.hypot(...m)).sort((a,b)=>a-b),part=f=>(far[Math.min(far.length-1,Math.floor(far.length*f))]*100).toFixed(1),round=n=>+n.toFixed(3)
  console.log(`${far.length} prints from ${data.marks.filter(m=>m[5]).length} measured marks. They have to move by ${part(.5)} centimetres in the middle, nine of ten by less than ${part(.9)}, one by ${part(1)}`)
  if(process.argv[2]==='write'){
    const rows=(name,all)=>[new RegExp(`"${name}":\\[\\n[^]*?\\n \\]`),`"${name}":[\n  ${all.map(r=>JSON.stringify(r)).join(',\n  ')}\n ]`]
    let text=readFileSync(list,'utf8')
    for(const [old,fresh] of [rows('prints',data.prints.map(([x,z,...rest],i)=>[round(x+moved[i][0]),round(z+moved[i][1]),...rest])),
      rows('marks',data.marks.map((m,i)=>[...m.slice(0,6),...(now[i]??[]).slice(0,2).map(round)]))])text=text.replace(old,()=>fresh)
    JSON.parse(text);writeFileSync(list,text);console.log('written')
  }
}
