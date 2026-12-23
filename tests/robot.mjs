// Our own visitor. It walks the installed museum and the Moon behind the
// photograph with the real body, the real floor and the real gait, looks for
// places in which somebody can get stuck, fall through or be thrown about, and
// writes down where, why and how to do it again. It mends nothing.
//
//   node tests/robot.mjs _site --seed 7 --walkers 200 --minutes 10 --out robot
//
// --where museum,both,moon      'both' is the museum with its photograph open
// --plans look,doors,walls,errands,rate,wander, for 'both' also doorway,frames,rides,
//   and for the Moon leaps,landings,frames,rides,slopes,far,stones,spots,hours,visit
// --room Shadow         only there          --first 100   number of the first walker
// --grid .1             a finer flood       --add         keep what is in --out
// --body walk/body.js   try another body    --replay robot/fault-01.json
// --walk another/walk   take the Moon from another copy of walk/
//
// Exit 0: nothing wrong. 1: a fault in the museum. 2: a fault in the robot.
import {readFileSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {installed,museum} from './robot-museum.mjs'
import {both,moon} from './robot-moon.mjs'
import {play,visitor} from './robot-body.mjs'
import {earlier,map,sort,write} from './robot-report.mjs'
import * as inside from './robot-plans.mjs'
import * as outside from './robot-outside.mjs'

const start=performance.now(),spent=()=>(performance.now()-start)/1000
const flags={add:false},options={where:'museum,both,moon',plans:'',seed:7,walkers:200,minutes:10,first:0,grid:.25,room:'',body:'',walk:'',replay:'',out:join(tmpdir(),'soundings-robot')}
let site='_site'

async function place(where){
  if(where!=='moon'&&!installed(site))throw Error(`${site} holds no installed museum. Build it with: npm run pages`)
  const here=where==='museum'?await museum(site):await (where==='moon'?moon:both)(site,{issue:text=>issues.push(text),walk:options.walk})
  if(options.body)here.body=(await import(pathToFileURL(resolve(options.body)))).body
  return {where,site,...inside.tray(here,{grid:options.grid})}
}
const issues=[]
async function main(){
  const argv=process.argv.slice(2)
  if(argv[0]&&!argv[0].startsWith('--'))site=argv.shift()
  for(let i=0;i<argv.length;i++){
    const key=argv[i].replace(/^--/,'')
    if(key in flags)flags[key]=true
    else if(key in options)options[key]=typeof options[key]==='number'?Number(argv[++i]):argv[++i]
    else throw Error('There is no option '+argv[i])
  }
  if(options.replay)return again(JSON.parse(readFileSync(options.replay)))
  const plans={...inside,...outside},order={museum:['look','doors','walls','errands','rate','wander'],both:['doorway','frames','rides','doors','errands','wander'],
    moon:['look','walls','leaps','landings','frames','rides','slopes','far','stones','spots','hours','visit','rate','wander']}
  const wanted=options.plans?options.plans.split(','):null
  const old=flags.add?earlier(options.out):null,found=old?.faults??[],numbers=old?.numbers??[],drawn=[]
  for(const where of options.where.split(',')){
    const list=order[where].filter(p=>!wanted||wanted.includes(p))
    if(!list.length)continue
    const c={...await place(where),seed:options.seed,walkers:options.walkers,first:options.first,minutes:options.minutes,room:options.room,
      tell:f=>found.push({run:where,where,...f,seed:options.seed,grid:options.grid})}
    // 'run' is where a plan ran, and 'where' on whose map its find belongs.
    const ways=[]
    inside.lost(c)
    console.log(`${where}: ${c.flood.cells.length} squares of ${options.grid} m can be reached. ${spent().toFixed(1)} s`)
    for(const plan of list){
      const from=spent(),n=await plans[plan]({...c,ways:['wander','errands'].includes(plan)?ways:undefined})
      numbers.push({where,plan,room:options.room||undefined,...tidy(n),seconds:+(spent()-from).toFixed(1)})
      console.log(`  ${plan.padEnd(8)} ${JSON.stringify(numbers.at(-1))}`)
    }
    drawn.push({c,ways})
  }
  for(const text of new Set(issues))found.push({kind:'issue',text,where:'moon',room:'Tranquility Base',x:0,z:0})
  const faults=sort(found),maps={}
  for(const {c,ways} of drawn)maps[c.where+'.svg']=picture(c,ways,faults.map(f=>f.where===c.where?f:{...f,x:NaN}),numbers)
  const {head,list,bad}=write(options.out,{faults,numbers,site,seed:options.seed,maps,commit:commit(),machine:`${cpus().length} × ${cpus()[0].model}, Node ${process.version}`})
  console.log(['',head+`  (${spent().toFixed(1)} s)`,...list.slice(0,60),'',resolve(options.out,'report.txt')].join('\n'))
  return bad?1:0
}
const tidy=n=>Object.fromEntries(Object.entries(n).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(3):v]))
function commit(){try{return execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()}catch{return 'unknown'}}

function picture(c,ways,faults,numbers){
  const {place:p,flood:f,things:mesh}=c,solids=[]
  mesh.footprint({low:.35,high:1.72,cell:.1}).each(s=>solids.push(s))
  let box=[Infinity,Infinity,-Infinity,-Infinity]
  for(const q of f.cells){box[0]=Math.min(box[0],q.x-3);box[1]=Math.min(box[1],q.z-3);box[2]=Math.max(box[2],q.x+3);box[3]=Math.max(box[3],q.z+3)}
  // A room that nobody can get into still has to be on the map.
  for(const {min,max} of Object.values(p.gates??[]).map(g=>g.box)){box[0]=Math.min(box[0],min.x-3);box[1]=Math.min(box[1],min.z-3);box[2]=Math.max(box[2],max.x+3);box[3]=Math.max(box[3],max.z+3)}
  const hours=numbers.filter(n=>n.where===c.where).reduce((s,n)=>s+(n.hours??0),0)
  return map({title:`${{moon:'Tranquility Base',both:'The museum with its photograph open'}[c.where]??'The museum'}: ${(f.cells.length*f.grid**2).toFixed(0)} m² ${p.within?'round what stands there can be reached':'can be reached'}, ${hours.toFixed(0)} hours walked, seed ${options.seed}`,
    box,scale:Math.max(20,1012/(box[2]-box[0])),cells:f.cells,grid:f.grid,solids,ways,faults,rings:p.rings?.()??[],marks:[...p.solids?.()??[],...p.lines??[]].map(o=>({x:o.x??o.from[0],z:o.z??o.from[1],to:o.to,r:o.r})),names:p.names?.()??[]})
}

// Does the same thing still happen there?
async function again(fault){
  options.grid=fault.grid??options.grid
  const c={...await place(fault.run),seed:fault.seed,walkers:1,minutes:options.minutes,wanted:item=>JSON.stringify(item)===JSON.stringify(fault.item)}
  const found=[],tell=f=>found.push(f),near=f=>f.kind===fault.kind&&Math.hypot(f.x-fault.x,f.z-fault.z)<1.5
  // First the last ten seconds by themselves, then the whole visit.
  if(fault.tape){
    const {parts,clock,...start}=fault.tape,now=c.place.clock
    if(clock)c.place.time(clock)
    const v=visitor(c.place,start)
    play(v,c.place,parts,{...c,tell})
    v.dispose()
    if(clock)c.place.time(now)
  }
  if(!found.some(near))await {...inside,...outside}[fault.plan]({...c,first:fault.item?.k??0,tell})
  const same=found.filter(near)
  console.log(same.length?`STILL THERE  ${fault.kind}  ${fault.room}  ${same[0].text}`:`GONE  ${fault.kind}  ${fault.room}  ${fault.text}`)
  return same.length?1:0
}

main().then(code=>process.exit(code),error=>{console.error('The robot itself failed.',error.stack??error);process.exit(2)})
