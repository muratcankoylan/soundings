// The boot prints that the crew's photographs show: what walk/moon/bootprints.js keeps of
// survey/bootprints.json, and how the made-up prints make room for them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moon} from './robot-moon.mjs'
import {bare,led,measured,trodden} from '../walk/moon/bootprints.js'
import {footprints,PEOPLE} from '../walk/moon/company.js'
import {armstrong,aldrin} from '../walk/moon/crew.js'
import {tracks,whereabouts} from '../walk/moon/tracks.js'
import {poses,portrait} from '../walk/moon/poses.js'
import {KINDS,short} from '../walk/moon/labels.js'
import {PLACES} from '../walk/moon/places.js'
import {INSIDE,STEP,print} from '../walk/moon/frame.js'
import {spots,outsideIntent} from '../walk/guide-outside.js'
import {laid} from '../survey/lay_bootprints.mjs'

const survey=JSON.parse(readFileSync(new URL('../survey/bootprints.json',import.meta.url))),rows=survey.prints.map(r=>Object.fromEntries(survey.columns.map((name,i)=>[name,r[i]])))
const issues=[],{world}=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:text=>issues.push(String(text))}),{ground,stones}=world,company=world.part('company')
const solid=world.part('lander').solid,things=world.parts.filter(p=>p!==company).flatMap(p=>p.clear??[])
const all=footprints(solid,things),made=all.filter(p=>!p.measured),taken=new Map([portrait,...poses].map(p=>[p.id.slice(-4),p.t]))
const where=p=>`${p.x.toFixed(2)}, ${p.z.toFixed(2)} at ${print(p.time)}`
// How far a point lies from the middle line of a sole, which is fifteen centimetres wide.
const HALF=.075,from=(p,x,z)=>{const e=-Math.sin(p.yaw),n=-Math.cos(p.yaw),k=Math.max(-.085,Math.min(.09,(x-p.x)*e+(z-p.z)*n));return Math.hypot(x-p.x-e*k,z-p.z-n*k)}
const inside=(x,z,shape)=>{let hit=false;for(let i=0,j=shape.length-1;i<shape.length;j=i++){const [a,b]=shape[i],[c,d]=shape[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit}

test('the letters hold what was measured, and hold it short',()=>{
  assert.deepEqual(issues,[])
  assert.ok(readFileSync(new URL('../walk/moon/bootprints.js',import.meta.url)).length<=13500)
  assert.ok(rows.length>400);assert.equal(measured.length,rows.length)
  measured.forEach((p,i)=>{
    const r=rows[i];assert.ok(Math.hypot(p.x-r.x,p.z-r.z)<.012,where(p))
    assert.ok(Math.abs(((-p.yaw*180/Math.PI-r.yaw)%360+540)%360-180)<1.5,where(p))
    assert.deepEqual([p.side,p.time,p.sure,p.photographs,[.2,.45,.8].indexOf(p.deep)],[r.boot,r.second,r.sure,Math.min(4,r.photographs.split(' ').length),r.deep],where(p))
    // A photograph does not say whose it is, and neither do we.
    assert.ok(p.measured&&p.who===undefined)
  })
  // Four in ten are in a second photograph too. In one of four the place was measured there once more: that is how the photographs
  // were laid over each other. In the others the print was only known again.
  const times=rows.map(()=>0);for(const [i,,,,,own] of survey.marks)times[i]+=own
  assert.ok(rows.filter(r=>r.photographs.includes(' ')).length>150);assert.ok(times.every(n=>n>0)&&times.filter(n=>n>1).length>100)
})
test('nobody made one before the first step, before the ground was seen without it, or after its photograph',()=>{
  for(const r of rows){
    const seen=r.photographs.split(' ').map(n=>taken.get(n));assert.ok(seen.every(Number.isFinite),r.photographs)
    assert.ok(r.second>=STEP&&r.second<Math.min(...seen)&&r.second<INSIDE,`${print(r.second)} and photograph ${r.photographs}`)
    if(r.after!==null)assert.ok(r.after<r.second&&r.after<Math.min(...seen),print(r.second))
    // Only while one of them was alone outside can anybody say whose print it is.
    assert.equal(!!r.whose,Math.min(...seen)<aldrin.find(s=>!s.off).t,r.photographs)
  }
})
test('each lies where the lines of sight of its photographs meet the ground',()=>{
  const seen=rows.map(()=>new Set());for(const [i,photograph] of survey.marks)seen[i].add(photograph)
  rows.forEach((r,i)=>assert.deepEqual([...seen[i]].sort(),r.photographs.split(' '),r.x+' '+r.z))
  // Only the marks whose place was measured count. The camera of 5895 stands a little askew in poses.js: its nine are left out.
  const {now,moved}=laid(survey,ground),part=(l,f)=>l.sort((a,b)=>a-b)[Math.floor(l.length*f)]
  const off=survey.marks.flatMap(([i,photograph,,,,own],k)=>!own||photograph==='5895'?[]:[Math.hypot(now[k][0]-rows[i].x,now[k][1]-rows[i].z)])
  assert.ok(part(off,.5)<.04&&part(off,.9)<.2,`${part(off,.5)} and ${part(off,.9)}`)
  // Has somebody corrected the ground? Then the prints have to go along with it: see survey/README.md.
  const far=moved.map(m=>Math.hypot(...m)),many=far.filter(d=>d>.1).length
  assert.ok(many<=8&&part(far,.95)<.05,`the ground has changed: ${many} prints lie more than ten centimetres beside their photographs. node survey/lay_bootprints.mjs write`)
})
test('of two prints that overlap, the one that a photograph shows on top was made later',()=>{
  assert.ok(survey.over.length>20)
  for(const [u,l,photograph] of survey.over){
    const upper=rows[u],lower=rows[l],name=`${upper.x}, ${upper.z} in ${photograph}`
    assert.ok(Math.hypot(upper.x-lower.x,upper.z-lower.z)<.4,name);assert.ok(upper.second>lower.second,name);assert.ok(upper.before<=taken.get(photograph),name)
  }
})
test('they lie on open ground: under no foot of Eagle, and in no stone that is higher than a sole',t=>{
  const high=[]
  for(const p of measured){
    assert.ok(Number.isFinite(ground.height(p.x,p.z)))
    for(const s of solid)if(!s.from)assert.ok(Math.hypot(p.x-s.x,p.z-s.z)>s.r,where(p))
    for(const s of stones.within(p.x,p.z,.9))if(from(p,s.x,s.z)<HALF+s.d*.4){
      assert.ok(s.id.startsWith('photographed')||s.d<.05,s.id)
      const up=stones.top(s)-ground.height(s.x,s.z);if(up>.035)high.push(`${s.id}, ${(up*100).toFixed(1)} centimetres high, in the print at ${where(p)}`);assert.ok(up<.06,high.at(-1))
    }
  }
  // Where a stone was read from one photograph alone, it may lie fifteen centimetres nearer or farther than here. So one of them
  // may touch a sole. More than one says that a stone is none, but the lit wall of a print, or that the ground has moved.
  assert.ok(high.length<=1,high.join('; '));for(const s of high)t.diagnostic(s)
})
test('a made-up print gives way to a measured one, to a stone, and to a photograph of the ground without it',t=>{
  assert.deepEqual(all.filter(p=>p.measured),measured)
  assert.ok(made.length>2200&&made.length<3000,String(made.length))
  for(const p of made){
    assert.ok(p.time>=bare(p.x,p.z),where(p))
    const free=trodden(p.x,p.z)?HALF:.3
    for(const q of measured)if(Math.abs(q.x-p.x)<.5&&Math.abs(q.z-p.z)<.5)assert.ok((free===.3?Math.hypot(q.x-p.x,q.z-p.z):from(q,p.x,p.z))>=free,`${where(p)} beside a measured one`)
    for(const s of stones.within(p.x,p.z,.6,.03))if(s.id.startsWith('photographed')&&s.d<.9)assert.ok(from(p,s.x,s.z)>=HALF+s.d*.4-1e-9,`${where(p)} on ${s.id}`)
  }
  // The map has squares of a quarter of a metre, the list has the outlines. Photograph 5901 is out of focus and no witness.
  const seen=survey.ground.filter(g=>g.photograph!=='5901'),mixed=survey.ground.flatMap(g=>g.trodden)
  const wrong=made.filter(p=>seen.some(g=>g.t>p.time&&g.shown.some(s=>inside(p.x,p.z,s))&&!(g.glare&&inside(p.x,p.z,g.glare)))&&!mixed.some(s=>inside(p.x,p.z,s))).length
  assert.ok(wrong<=10,wrong+' on ground that a later photograph shows without them')
  // Away from the photographs everything is as it was.
  const far=p=>Math.hypot(p.x,p.z)>45,before=[armstrong,aldrin].flatMap((stops,i)=>tracks(stops.filter(s=>!s.off),{seed:PEOPLE[i].seed})).filter(far),now=made.filter(far)
  assert.ok(now.length>=before.length-10&&now.length<=before.length&&before.length>=40,`${before.length} and ${now.length}`)
  t.diagnostic(`${measured.length} measured and ${made.length} made up, ${wrong} of them where a later photograph shows none`)
})
test('both of them still leave a trail that can be walked along',()=>{
  // Two metres are three steps. Longer than that nobody follows a trail that is not there.
  for(const p of PEOPLE)for(let t=p.stops[0].t;t<p.stops.at(-1).until;t+=1){
    const w=whereabouts(p.stops,t);if(!w||!w.moving||w.stop.off)continue
    const i=p.stops.indexOf(w.stop);if(i<1||p.stops[i-1].off||Math.hypot(w.x-w.stop.x,w.z-w.stop.z)<.8||Math.hypot(w.x-p.stops[i-1].x,w.z-p.stops[i-1].z)<.8)continue
    assert.ok(all.some(q=>q.time<=t+2&&Math.hypot(q.x-w.x,q.z-w.z)<1.35),`${p.id} at ${print(t)}: ${w.x.toFixed(2)}, ${w.z.toFixed(2)}`)
  }
})
test('a corner belongs to a way that crew.js still has, and moves nobody from where he worked',()=>{
  for(const {who,to,via} of survey.ways){
    const stops=who==='aldrin'?aldrin:armstrong,stop=stops.find(s=>s.t===to);assert.ok(stop&&!stop.off&&via.length,`${who} ${print(to)}`)
    const way=led(who,stops).find(s=>s.t===to);assert.equal(way.via.length,via.length)
    way.via.forEach((c,i)=>assert.ok(Math.hypot(c[0]-via[i][0],c[1]-via[i][1])<.04,print(to)))
  }
  for(const [who,stops] of [['armstrong',armstrong],['aldrin',aldrin]])assert.deepEqual(led(who,stops).map(({via,...s})=>s),stops.map(({via,...s})=>s))
  // Aldrin went round the south side of the seismometer: eight prints say so.
  const s=PLACES.seismometer,south=PEOPLE[1].stops.find(s=>s.t===399990).via.filter(([,z])=>z>s.z+1)
  assert.ok(south.some(([x])=>x>s.x+.8)&&south.some(([x])=>x<s.x-.8),JSON.stringify(south))
})
test('a few of them can be read, in words that agree with the list',()=>{
  const told=company.spots.slice(PEOPLE.length),of=id=>told.find(s=>s.id===id),near=s=>rows.filter(r=>Math.hypot(r.x-s.x,r.z-s.z)<Math.max(.03,s.r===.16?.03:s.r+.2)),shows=(r,n)=>r.photographs.split(' ').includes(n)
  assert.ok(told.length>=5&&told.length<=8);assert.equal(new Set(told.map(s=>s.id)).size,told.length)
  for(const s of told){
    assert.ok(KINDS[s.kind]&&Math.abs(s.y-ground.height(s.x,s.z))<.05&&s.r>.1&&s.r<.5,s.id)
    assert.match(s.name,/^[A-Z].{3,40}[^.]$/);assert.match(s.line,/^[A-Z].*\.$/);assert.doesNotMatch(s.line,/[!;–—]/);assert.ok(s.line.split(' ').length<=26,s.line)
    assert.match(short(s.source),/^AS11-40-\d{4}/)
    const under=near(s);assert.ok(under.length,s.id+' lies on no print');assert.ok(under.some(r=>r.second<=s.from),s.id+' comes before its print')
    // Every photograph that it names shows the print, or is the one that does not.
    for(const [n] of s.line.matchAll(/\b59\d\d\b|\b58\d\d\b/g))assert.ok(under.some(r=>shows(r,n)||r.after===taken.get(n)),`${s.id} names ${n}`)
    assert.equal(/Armstrong|Aldrin/.test(s.name),under.some(r=>r.whose),s.id)
  }
  const word=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty']
  assert.equal(of('prints-photograph').line.split(' ')[0].toLowerCase(),word[rows.filter(r=>shows(r,'5903')).length]);assert.equal(of('prints-photograph').from,portrait.t)
  const most=near(of('print-eight'))[0].photographs.split(' '),north=most.filter(n=>poses.find(p=>p.id.endsWith(n)).position[2]<of('print-eight').z)
  assert.equal(of('print-eight').line.split(' ')[0].toLowerCase(),word[most.length]);assert.equal(north.length,1)
  // Eight show it, three were measured. What the line says about these three has to be so.
  const own=survey.marks.filter(m=>m[5]&&rows[m[0]]===near(of('print-eight'))[0]);assert.deepEqual(own.map(m=>m[1]).sort(),['5895','5916','5964']);assert.deepEqual(own.filter(m=>north.includes(m[1])).map(m=>m[1]),north)
  const two=own.filter(m=>m[1]!=='5895').map(m=>m.slice(6));assert.ok(Math.hypot(two[0][0]-two[1][0],two[0][1]-two[1][1])<.15)
  for(const [id,a,b] of [['print-between','5902','5903'],['prints-between','5947','5948']])assert.ok(of(id).source.includes(word[taken.get(b)-taken.get(a)]+' seconds apart'),id)
  assert.ok(rows.filter(r=>shows(r,'5948')&&r.after===taken.get('5947')).length>=8)
  // The friend on the radio can name them all, and finds those that a visitor looks for who came through the photograph.
  for(const s of told){const [thing,name]=spots[s.id]??[];assert.equal(thing,'bootprints',s.id);assert.equal(/Armstrong|Aldrin/.test(name),/Armstrong|Aldrin/.test(s.name),s.id)}
  for(const asked of ['Where are the footprints from the photograph?','Show me the boot prints in the picture'])assert.equal(outsideIntent(asked),'where_bootprints')
})
test('the cable lies where the photographs show it, to a hand’s breadth',()=>{
  const {first,north}=PLACES.cable,course=[...first,...north],far=[]
  const off=([x,z])=>{let least=9;for(let i=1;i<course.length;i++){const [a,b]=course[i-1],[c,d]=course[i],l=(c-a)**2+(d-b)**2||1,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));least=Math.min(least,Math.hypot(a+(c-a)*k-x,b+(d-b)*k-z))}return least}
  for(const {photograph,line} of survey.cables)if([photograph].flat().some(n=>['5873','5874','5875'].includes(n)))far.push(...line.map(off))
  far.sort((a,b)=>a-b);assert.ok(far.length>40);assert.ok(far[far.length>>1]<.05&&far[Math.floor(far.length*.95)]<.12,`${far[far.length>>1]} and ${far[Math.floor(far.length*.95)]}`)
})
