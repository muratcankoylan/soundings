// What the robot has to say: one line for each fault, a report for programs, a
// map for people, and a file for each fault with which it can be tried again.
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {clusters} from './robot-flood.mjs'

// Worst first. The second list is worth a look and does not fail a run.
const fatal=['exception','nan','lost','trapped','pocket','thrown','through','door','errand','hole','head','legs','sunk','floating','eye','post','snagged','rate','issue']
const mild=['boots','stuck','unseen','step','hidden','stone','slope']
const many=3 // being held up once or twice in one place is bad luck

// Puts together what was found in the same place. Each fault keeps the inputs
// of its first visitor, and says how often and how widely it happened. 'at' is
// where, so that a later run can add to it.
export function sort(found){
  const kinds=new Map()
  for(const f of found){const k=f.where+'|'+f.kind+'|'+f.room;kinds.has(k)?kinds.get(k).push(f):kinds.set(k,[f])}
  const out=[]
  for(const list of kinds.values()){
    // Walls hold somebody up along their whole length. Other faults are points.
    const reach=list[0].kind==='snagged'?2:.75
    const up=new Map(),top=f=>{while(up.has(f))f=up.get(f);return f},groups=new Map()
    for(const near of clusters(list.flatMap(f=>(f.at??[[f.x,f.z]]).map(([x,z])=>({x,z,f}))),reach))
      for(const {f} of near){const a=top(f),b=top(near[0].f);if(a!==b)up.set(a,b)}
    for(const f of list){const t=top(f);groups.has(t)?groups.get(t).push(f):groups.set(t,[f])}
    for(const group of groups.values()){
      const first=group.reduce((a,b)=>(b.tape?0:1)<(a.tape?0:1)||(b.tape?0:1)===(a.tape?0:1)&&(b.worst??0)>(a.worst??0)?b:a)
      const at=[...new Map(group.flatMap(f=>f.at??[[f.x,f.z]]).map(p=>[Math.round(p[0]*10)+','+Math.round(p[1]*10),p])).values()]
      const box=[Infinity,Infinity,-Infinity,-Infinity]
      for(const [x,z] of at){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z)}
      const count=group.reduce((n,f)=>n+(f.count??1),0)
      out.push({...first,at,box,count,level:mild.includes(first.kind)||first.kind==='snagged'&&count<many?'warn':'fail'})
    }
  }
  const rank=f=>(f.level==='warn'?100:0)+[...fatal,...mild].indexOf(f.kind)
  return out.sort((a,b)=>rank(a)-rank(b)||b.count-a.count)
}
const at=({x,z})=>`(${x.toFixed(2)}, ${z.toFixed(2)})`
export function line(f,i,{site,seed,out}){
  const wide=f.box[2]-f.box[0],deep=f.box[3]-f.box[1]
  return [f.kind.toUpperCase().padEnd(9),f.room.padEnd(16),at(f).padEnd(16),
    (f.count>1?`${f.count} times${Math.max(wide,deep)>.5?` over ${wide.toFixed(1)} × ${deep.toFixed(1)} m`:''}, `:'')+
      (f.second!==undefined?`seed ${f.seed??seed}, ${f.second.toFixed(1)} s, `:'')+f.text,
    `replay: node tests/robot.mjs ${site} --replay ${join(out,name(i))}`].join('  ')
}
const name=i=>`fault-${String(i+1).padStart(2,'0')}.json`

// 'add' keeps what earlier runs left in the same folder.
export function earlier(out){
  const file=join(out,'report.json')
  return existsSync(file)?JSON.parse(readFileSync(file)):null
}
export function write(out,{faults,numbers,site,seed,machine,commit,maps}){
  mkdirSync(out,{recursive:true})
  for(const old of readdirSync(out))if(/^fault-\d+\.json$/.test(old))rmSync(join(out,old))
  const bad=faults.filter(f=>f.level==='fail'),list=faults.map((f,i)=>line(f,i,{site,seed,out}))
  const many=(n,word)=>`${n} ${word}${n===1?'':'s'}`
  const head=`${bad.length?'FAIL':'PASS'}  ${many(bad.length,'fault')} and ${many(faults.length-bad.length,'remark')} in ${numbers.map(n=>n.plan).filter((p,i,a)=>a.indexOf(p)===i).join(', ')}`
  writeFileSync(join(out,'report.json'),JSON.stringify({commit,seed,machine,numbers,faults:faults.map(f=>({...f,at:f.at.map(p=>p.map(v=>+v.toFixed(2)))}))},null,1))
  writeFileSync(join(out,'report.txt'),[head,'','The five worst:',...list.slice(0,5),'','All of them, worst first:',...list,'','Numbers:',
    ...numbers.map(n=>JSON.stringify(n))].join('\n')+'\n')
  faults.forEach(({at,...f},i)=>writeFileSync(join(out,name(i)),JSON.stringify({site,seed,...f},null,1)))
  for(const [file,svg] of Object.entries(maps))writeFileSync(join(out,file),svg)
  return {head,list,bad:bad.length}
}

// Reachable ground is grey, the ways that were walked are blue, faults are red.
const ink={paper:'#ffffff',text:'#191919',quiet:'#666666',ground:'#dedede',solid:'#8c8c8c',way:'#257de0',fault:'#d63031'}
export function map({title,box,scale,cells,grid,solids=[],ways=[],rings=[],marks=[],names=[],faults}){
  const side=24,top=96,w=Math.max(1060,(box[2]-box[0])*scale+side*2),h=(box[3]-box[1])*scale+top+side*2
  const X=x=>(side+(x-box[0])*scale).toFixed(1),Z=z=>(top+(z-box[1])*scale).toFixed(1)
  const inside=(x,z)=>x>=box[0]&&x<=box[2]&&z>=box[1]&&z<=box[3]
  const text=(x,y,s,{size=13,fill=ink.quiet,anchor='start',weight=400}={})=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${escape(s)}</text>`
  const key=[],put=(mark,label)=>{key.push(mark(edge)+text(edge+20,68,label));edge+=44+label.length*6.6}
  let edge=side
  put(x=>`<rect x="${x}" y="57" width="13" height="13" fill="${ink.ground}"/>`,'can be reached')
  put(x=>`<rect x="${x}" y="57" width="13" height="13" fill="${ink.solid}"/>`,'solid, 0.4 to 1.7 m up')
  put(x=>`<path d="M${x} 64h14" stroke="${ink.way}" stroke-width="2"/>`,'ways of the last walkers')
  put(x=>`<circle cx="${x+7}" cy="64" r="7" fill="${ink.fault}"/>`,'fault, numbered as in report.txt')
  put(x=>`<circle cx="${x+7}" cy="64" r="6" fill="${ink.paper}" stroke="${ink.fault}" stroke-width="1.5"/>`,'remark')
  const ruler=edge+10*scale+50<w?10:5
  // Marks in the same place stand side by side.
  const spots=[]
  for(const [i,f] of faults.entries())if(inside(f.x,f.z)){
    let u=+X(f.x)
    const v=+Z(f.z)
    while(spots.some(s=>Math.hypot(s.u-u,s.v-v)<16))u+=4
    spots.push({...f,i,u,v})
  }
  const beyond=faults.flatMap((f,i)=>inside(f.x,f.z)?[]:`${i+1} ${at(f)}`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" font-family="Helvetica,Arial,sans-serif">
<rect width="100%" height="100%" fill="${ink.paper}"/>
${text(side,34,title,{size:18,fill:ink.text,weight:600})}
${key.join('')}
<path d="M${edge} 64h${ruler*scale}" stroke="${ink.quiet}" stroke-width="1.5"/>${text(edge+8+ruler*scale,68,ruler+' m')}
<path d="${runs(cells,grid,X,Z,scale)}" fill="${ink.ground}"/>
${rings.filter(r=>inside(r.x-r.r,r.z-r.r)&&inside(r.x+r.r,r.z+r.r)).map(r=>`<circle cx="${X(r.x)}" cy="${Z(r.z)}" r="${(r.r*scale).toFixed(1)}" fill="none" stroke="#c4c4c4"/>`).join('')}
<path d="${runs(solids.filter(s=>inside(s.x,s.z)),.1,X,Z,scale)}" fill="${ink.solid}"/>
${marks.map(m=>m.to?`<path d="M${X(m.x)} ${Z(m.z)}L${X(m.to[0])} ${Z(m.to[1])}" stroke="${ink.solid}" stroke-width="${Math.max(1.5,m.r*2*scale).toFixed(1)}" stroke-linecap="round"/>`:`<circle cx="${X(m.x)}" cy="${Z(m.z)}" r="${Math.max(1.5,m.r*scale).toFixed(1)}" fill="${ink.solid}"/>`).join('')}
<g fill="none" stroke="${ink.way}" stroke-opacity=".4">${ways.map(way=>`<path d="${trace(way,X,Z,inside)}"/>`).join('')}</g>
<g stroke="${ink.paper}" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${names.map(n=>text(X(n.x),Z(n.z),n.name,{anchor:'middle',fill:ink.text})).join('')}</g>
${spots.map(f=>`<g><title>${escape(`${f.i+1}. ${f.kind}, ${f.room} ${at(f)}: ${f.text}`)}</title><circle cx="${f.u.toFixed(1)}" cy="${f.v}" r="${f.level==='fail'?9:8}" fill="${f.level==='fail'?ink.fault:ink.paper}" stroke="${f.level==='fail'?ink.paper:ink.fault}" stroke-width="1.5"/>${text(f.u.toFixed(1),(f.v+3.6).toFixed(1),f.i+1,{size:10,fill:f.level==='fail'?ink.paper:ink.text,weight:600,anchor:'middle'})}</g>`).join('\n')}
${beyond.length?text(side,h-14,'Outside this map: '+beyond.join(', ')):''}
</svg>
`
}
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
// Neighbouring squares become one bar, or the file would be mostly squares.
function runs(cells,size,X,Z,scale){
  const rows=new Map()
  for(const {x,z} of cells){const j=Math.round(z/size);rows.has(j)?rows.get(j).add(Math.round(x/size)):rows.set(j,new Set([Math.round(x/size)]))}
  let d=''
  const high=(size*scale+.3).toFixed(1)
  for(const [j,row] of rows){
    const list=[...row].sort((a,b)=>a-b)
    for(let i=0;i<list.length;){
      let k=i;while(list[k+1]===list[k]+1)k++
      const wide=((list[k]-list[i]+1)*size*scale).toFixed(1)
      d+=`M${X((list[i]-.5)*size)} ${Z((j-.5)*size)}h${wide}v${high}h-${wide}z`
      i=k+1
    }
  }
  return d
}
// A way breaks where it leaves the picture or goes on somewhere else.
function trace(way,X,Z,inside){
  let d='',last=null
  for(const p of way){
    const on=inside(...p)
    if(on)d+=(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<6?'L':'M')+X(p[0])+' '+Z(p[1])
    last=on?p:null
  }
  return d
}
