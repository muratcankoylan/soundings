import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {HATCH,INSIDE,LANDING,SITE,RADIUS,parse,print,time,toward} from '../walk/moon/frame.js'
import {hours,kept} from '../walk/moon/hours.js'
import {sky} from '../walk/moon/ephemeris.js'
import {whereabouts} from '../walk/moon/tracks.js'
import {HEADING} from '../walk/moon/lander.js'
import {PLACES} from '../walk/moon/places.js'
import {TIMES as OUT} from '../walk/moon/seismometer.js'
import {TIMES as AIMED} from '../walk/moon/reflector.js'
import * as crew from '../walk/moon/crew.js'

const root=fileURLToPath(new URL('..',import.meta.url)),read=name=>readFileSync(join(root,name),'utf8')
const text=read('site/tranquility.json'),data=JSON.parse(text)
const {paths,events,cameras,things,ground,radio,sun,sources}=data
const people=Object.entries(paths),stops=people.flatMap(([who,l])=>l.map(s=>({who,...s})))
const far=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz),number=v=>typeof v==='number'&&Number.isFinite(v)
// The path in the names that the museum's own modules use.
const known=l=>l.map(s=>({...s,x:s.east,z:s.south,off:s.on==='ladder'?1:0,via:s.via??[]}))
const at=(who,t)=>whereabouts(known(paths[who]),t)

test('the file is whole, a row to a line, and says in which frame and on which terms',()=>{
  assert.deepEqual(Object.keys(data),['title','frame','clock','from','to','licence','made','slope','paths','events','cameras','things','ground','radio','sun','sources','fields'])
  assert.equal(data.from,HATCH);assert.equal(data.to,INSIDE)
  assert.equal(Date.parse(data.clock.start),Date.UTC(1969,6,16,13,32))
  for(const s of [data.title,data.frame,data.clock.text,data.licence,data.made,data.slope.text])assert.match(s,/^\S.+$/s)
  const rows=text.split('\n').filter(l=>/^ {2,3}\{/.test(l))
  assert.equal(rows.length,stops.length+[events,cameras,things,ground,radio,sun,sources].reduce((n,l)=>n+l.length,0))
  for(const r of rows)assert.doesNotThrow(()=>JSON.parse(r.replace(/,$/,'')),r)
  assert.doesNotMatch(text,/localhost|127\.0\.0\.1|\/(?:Users|home|private|tmp|root)\/|NaN|undefined/)
  // Every field that needs a word has one.
  for(const l of [stops,events,cameras,things,ground,sun])for(const r of l)for(const f of Object.keys(r))
    assert.ok(data.fields[f]||/^(who|what|source|url|id|name|title|line|by|kind|east|south|from|radius|scan)$/.test(f),'nobody explains '+f)
})
test('DATA.md tells the numbers that stand in the file',()=>{
  const said=Object.fromEntries([...read('DATA.md').matchAll(/^\| `(\w+)` \| (.+?) \| (.+?) \|$/gm)].map(([,part,what,sure])=>[part,{what,sure}]))
  const counts={paths:[paths.armstrong,paths.aldrin],events:[events],cameras:[cameras],things:[things],ground:[ground]}
  for(const [part,lists] of Object.entries(counts)){
    const {what,sure}=said[part],all=lists.flat().map(r=>r.sure).sort((a,b)=>a-b),[half,...rest]=sure.match(/[\d.]+(?= (?:m|seconds)\b)|(?<=weakest to )\d+/g).map(Number)
    assert.deepEqual(what.match(/\b\d+\b/g).slice(0,lists.length).map(Number),lists.map(l=>l.length),part)
    assert.ok(Math.abs(half-all[all.length>>1])<=.05,`${part}: half are good to ${all[all.length>>1]}`);assert.equal(rest.at(-1),all.at(-1),part)
  }
})
test('every row knows its time, its place and how sure it is, and none is out of order',()=>{
  for(const [who,l] of people)l.forEach((s,i)=>{
    const where=who+' '+print(s.t)
    assert.ok([s.t,s.until,s.east,s.south,s.wide,s.speed??0,s.pace??0,s.most??0].every(number)&&s.sure>0&&s.sure<=3,where)
    assert.ok(s.t>=HATCH&&s.until>=s.t&&s.until<=INSIDE,where)
    // Nobody is in two places at once.
    if(i)assert.ok(s.t>l[i-1].until,where)
    assert.match(s.what,/^[A-Z0-9“].*\.$/,where)
  })
  for(const [name,l] of Object.entries({events,cameras}))l.forEach((r,i)=>{
    assert.ok(number(r.t)&&r.sure>0&&(!i||r.t>=l[i-1].t),name+' '+r.id)
  })
  assert.ok(events[0].t===HATCH&&events.at(-1).t===INSIDE)
  assert.ok(events.every(e=>/^(armstrong|aldrin|both|houston|washington)$/.test(e.who)&&e.name&&e.sure<=60&&/^[A-Z].*\.”?$/.test(e.what)))
  for(const l of [events,cameras,things,ground,sources])assert.equal(new Set(l.map(r=>r.id)).size,l.length)
  for(const o of things){
    assert.ok(/^(photographed|measured|reconstructed)$/.test(o.kind)&&[o.east,o.south,o.size,o.from].every(number)&&o.sure>0&&o.sure<=6,o.id)
    assert.ok((o.until===null||o.until>o.from)&&(o.heading===null||o.heading>=0&&o.heading<360)&&o.name&&/\.”?$/.test(o.line),o.id)
  }
  for(const g of ground)assert.ok(/^(crater|hollow|rock)$/.test(g.kind)&&[g.east,g.south].every(number)&&g.radius>0&&g.sure>0&&typeof g.name==='string',g.id)
})
test('nobody goes faster than the research says, and nobody walks through Eagle',()=>{
  for(const [who,l] of people)for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],way=[[a.east,a.south],...(b.via??[]),[b.east,b.south]];let metres=0
    for(let k=1;k<way.length;k++)metres+=far(...way[k],...way[k-1])
    const speed=metres/(b.t-a.until)
    assert.ok(speed<=b.speed*1.02+.01&&speed<1.1,`${who} ${print(b.t)}: ${speed.toFixed(2)} metres a second, the research has ${b.speed}`)
    // On the ground he goes round the lander. Its bell is 1.5 metres wide.
    if(!a.on&&!b.on)for(let k=1;k<way.length;k++)for(let f=0;f<=1;f+=.05)
      assert.ok(Math.hypot(way[k-1][0]+(way[k][0]-way[k-1][0])*f,way[k-1][1]+(way[k][1]-way[k-1][1])*f)>1.4,`${who} ${print(b.t)}`)
  }
})
test('every row says who says so',()=>{
  for(const r of [...stops,...events,...cameras,...things,...ground])assert.match(r.source,/^[A-Z].{8,}\.$/,r.id??r.who+' '+print(r.t))
  for(const s of sources)assert.ok(s.title&&s.by&&/\.$/.test(s.what)&&/^https:\/\//.test(s.url),s.id)
  for(const r of [...things,...ground])assert.match(r.url,/^(https:\/\/\S+)?$/,r.id)
  // The pages of the transcript that hold the walk.
  for(const r of [...stops,...events])for(const p of r.pages??[])assert.ok(p>=370&&p<=412,r.what+' '+p)
  // Visitors read these sentences. They are not notes among researchers.
  const inside=/\b(tied|stamp|stamped|LM|MESA|EASEP|SEQ|PSEP|LRRR|PLSS|EVA|CDR|LMP|residual|sigma|json|solved|parallax)\b|!/
  for(const r of [...stops,...events,...cameras,...things,...ground,...sources])
    for(const k of ['what','source','line','name','title'])assert.doesNotMatch(r[k]??'',inside,(r.id??print(r.t))+' '+k)
})
test('every photograph hangs in the museum, and was taken where its photographer stood',()=>{
  const frames=new Set(JSON.parse(read('site/projection.json')).map(r=>r[0].toLowerCase())),film=cameras.map(c=>c.id)
  assert.deepEqual([...film].sort(),film,'one roll of film: a higher number was taken later')
  for(const c of cameras){
    assert.ok(frames.has(c.id),c.id+' is not one of the museum’s frames')
    // 5901 leans by 39 degrees, as its foot pad does.
    assert.ok(c.heading>=0&&c.heading<360&&Math.abs(c.tilt)<60&&Math.abs(c.roll)<40&&c.across>40&&c.across<60&&c.turn>0&&c.title,c.id)
    if(c.on==='window'){assert.ok(c.t>LANDING&&c.t<HATCH&&c.up>4.4&&c.up<6&&far(c.east,c.south,0,0)<2,c.id);continue}
    assert.ok(c.up>.7&&c.up<2.3&&c.sure<=.8,c.id+' '+c.up)
    // A panorama has one stop, in the middle of the circle on which the lens went round.
    const p=at(c.by,c.t);assert.ok(p&&far(p.x,p.z,c.east,c.south)<1.1,`${c.id}: ${p&&far(p.x,p.z,c.east,c.south).toFixed(2)} metres from the photographer`)
  }
})
test('the Earth stands where two photographs show it',()=>{
  // Read in the museum's copies: so many degrees from the middle of the picture.
  for(const [id,apart] of [['as11-40-5923',14.6],['as11-40-5924',14.5]]){
    const c=cameras.find(c=>c.id===id),{earth}=sky(c.t),r=Math.PI/180
    const cos=Math.sin(c.tilt*r)*Math.sin(earth.elevation*r)+Math.cos(c.tilt*r)*Math.cos(earth.elevation*r)*Math.cos((c.heading-earth.azimuth)*r)
    assert.ok(Math.abs(Math.acos(cos)/r-apart)<1,`${id}: ${(Math.acos(cos)/r).toFixed(1)} degrees`)
  }
})
test('a man who is in a photograph stands in front of its lens at that second',()=>{
  const found=[]
  for(const [who,l] of people)for(const s of l)for(const m of s.source.matchAll(/\bHe is (?:seen from behind )?in photographs? (5\d{3}(?:(?:, | and )5\d{3})*)/g))for(const n of m[1].match(/\d+/g)){
    const c=cameras.find(c=>c.id==='as11-40-'+n),p=at(who,c.t),side=((Math.atan2(p.x-c.east,c.south-p.z)*180/Math.PI-c.heading)%360+540)%360-180
    // He may have taken one step more when the shutter fell.
    assert.ok(c.by!==who&&far(p.x,p.z,s.east,s.south)<1,`${who} ${print(s.t)}: ${n} was taken at ${print(c.t)}, when he was somewhere else`)
    assert.ok(Math.abs(side)<c.across/2,`${n} has ${who} ${side.toFixed(1)} degrees beside its middle`);found.push(n)
  }
  assert.ok(found.includes('5886')&&found.length>=20,'only '+found)
})
test('what stands on the plan stands in the museum at the same place',()=>{
  // This module keeps the place on the table to itself. The constant is read from the text.
  const kept=(file,name)=>{
    const m=read(`walk/moon/${file}.js`).match(new RegExp(`(?:const|,)\\s*${name}=(\\{[^}]*\\}|\\[[\\s\\S]*?\\n\\])`));assert.ok(m,`${file}.js has no ${name}`)
    return Function('return '+m[1])()
  }
  // Eagle's own frame has x to the south leg and z to the ladder.
  const [e,s]=toward(HEADING),eagle=(x,z)=>({x:s*x+e*z,z:s*z-e*x})
  const lander=read('walk/moon/lander-lower.js'),label=id=>{const m=lander.match(new RegExp(`see\\('${id}',([-\\d.]+),[-\\d.]+,([-\\d.]+),`));assert.ok(m,id);return eagle(+m[1],+m[2])}
  const left=read('walk/moon/left.js'),packet=left.match(/packet:at\(([-\d.]+),([-\d.]+)\)/),dropped=left.match(/DROPPED=parse\('([\d:]+)'\)/),table=kept('television','TABLE'),course=[...PLACES.cable.then,...PLACES.cable.north]
  const here={
    eagle:{x:0,z:0},'eagle-engine':label('bell'),'eagle-plaque':label('plaque'),table:label('table'),
    'eagle-pad-north':label('pad'),'eagle-pad-west':label('bare-leg'),'eagle-pad-south':eagle(4.23,0),'eagle-pad-east':eagle(0,-4.23),
    television:PLACES.television,'television-table':eagle(table.x,table.z),
    'solar-wind':PLACES.sheet,'solar-wind-staff':PLACES.staff,flag:PLACES.flag,seismometer:PLACES.seismometer,reflector:PLACES.reflector,
    'stereo-camera-1':PLACES.camera[0],'stereo-camera-2':PLACES.camera[1],'stereo-camera-3':PLACES.camera[2],'stereo-camera-4':PLACES.camera[3],
    'jettison-bag':PLACES.bag,'sampler-ring':PLACES.ring,boom:PLACES.boom,strip:PLACES.strip,'core-tube':PLACES.core,
    packet:{...eagle(+packet[1],+packet[2]),from:parse(dropped[1])}
  }
  for(const [id,p] of Object.entries(here)){
    const o=things.find(o=>o.id===id);assert.ok(o,id)
    assert.ok(far(o.east,o.south,p.x,p.z)<=.3,`${id}: ${far(o.east,o.south,p.x,p.z).toFixed(2)} metres apart`)
    if(p.from)assert.ok(Math.abs(o.from-p.from)<=1&&(p.until===undefined||Math.abs(o.until-p.until)<=1),id+' at another time')
  }
  const cable=things.find(o=>o.id==='television-cable').via
  for(const [i,[x,z]] of course.entries())assert.ok(far(...cable[i],x,z)<=.3,'cable '+i)
  assert.ok(Math.abs(things.find(o=>o.id==='seismometer').from-OUT.down)<=1&&Math.abs(things.find(o=>o.id==='reflector').from-AIMED.down)<=1)
  assert.equal(things[0].heading,HEADING)
  // The museum shows nothing of these, so there is nothing to compare. The doors of the
  // equipment bay are drawn in many parts and have no place of their own in the module.
  assert.deepEqual(things.map(o=>o.id).filter(id=>!here[id]),['television-cable','reflector-folded','sampler-handle','core-tube-second','eagle-bay'])
})
test('the moments, the tapes and the Sun are those of the museum',()=>{
  for(const h of hours.filter(h=>h.t>HATCH&&h.t<INSIDE)){
    const near=events.reduce((a,b)=>Math.abs(b.t-h.t)<Math.abs(a.t-h.t)?b:a)
    assert.ok(Math.abs(near.t-h.t)<=60,`${h.id}: the nearest moment is ${near.id}, ${Math.round(near.t-h.t)} seconds away`)
  }
  const when=Object.fromEntries(events.map(e=>[e.id,e.t]))
  assert.equal(when['first-step'],time(109,24,15));assert.equal(when['photograph-5903'],cameras.find(c=>c.id==='as11-40-5903').t)
  assert.ok(Math.abs(when['reflector-placed']-AIMED.aimed)<=1&&Math.abs(when['seismometer-placed']-OUT.down)<=30)
  assert.deepEqual(radio,kept.filter(([a,b])=>b>HATCH&&a<INSIDE).map(([a,b])=>({from:Math.max(a,HATCH),until:Math.min(b,INSIDE)})))
  assert.ok(sun[0].t===HATCH&&sun.at(-1).t===INSIDE&&sun.length>12)
  for(const {t,azimuth,elevation} of sun){const s=sky(t).sun;assert.ok(Math.abs(s.azimuth-azimuth)<.01&&Math.abs(s.elevation-elevation)<.01,print(t))}
})

const python=spawnSync('python3',['--version']).status===0
const made=(...what)=>{const r=spawnSync('python3',['-B',join(root,'tranquility.py'),...what],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout}
test('the museum’s path is the one in the file, and its cameras can be made from it',{skip:!python&&'needs python3'},async()=>{
  const folder=mkdtempSync(join(tmpdir(),'tranquility-'))
  try{
    made(folder)
    const now=await import(pathToFileURL(join(folder,'crew.js'))),lens=await import(pathToFileURL(join(folder,'poses.js')))
    assert.deepEqual(now.armstrong,crew.armstrong);assert.deepEqual(now.aldrin,crew.aldrin)
    // All but the one that has another size: see scan.
    const list=cameras.filter(c=>!c.scan);assert.deepEqual(lens.poses.map(p=>p.id),list.map(c=>c.id))
    lens.poses.forEach((p,i)=>{
      const c=list[i],[x,,z]=p.position,turn=((lens.azimuth(p)-c.heading)%360+540)%360-180
      assert.ok(far(x,z,c.east,c.south)<.002&&Math.abs(turn)<.02&&p.t===c.t&&p.by===(c.by==='armstrong'?'A':'B'),p.id)
      // The line at its pin says how sure the place is, and from how many points.
      assert.ok(p.sure===+c.sure.toFixed(2)&&p.shares===+(/from ([\d,]+) points that it shares/.exec(c.source)?.[1].replace(',','')??0),p.id+' '+p.sure+' '+p.shares)
      assert.ok(Math.abs(p.focal-c.focal)<.051&&Math.abs(Math.hypot(...p.quaternion)-1)<1e-5,p.id)
      // The copies show bare film on both sides. What the lens drew is 1126 of their 1224 pixels wide.
      assert.ok(Math.abs(2*Math.atan(1126/2/p.focal)*180/Math.PI-c.across)<.051,p.id)
    })
    assert.equal(lens.portrait,lens.poses.find(p=>p.id==='as11-40-5903'))
    // And the walk really has the rows that the program writes today.
    const walked=await import('../walk/moon/poses.js');assert.deepEqual(walked.poses,lens.poses)
  }finally{rmSync(folder,{recursive:true})}
})
test('the map for other programs has Eagle where the orbiter saw it',{skip:!python&&'needs python3'},()=>{
  const folder=mkdtempSync(join(tmpdir(),'tranquility-'))
  try{
    made('--geojson',join(folder,'moon.geojson'))
    const map=JSON.parse(readFileSync(join(folder,'moon.geojson'),'utf8')),find=id=>map.features.find(f=>f.properties.id===id)
    const metres=([lon,lat],[a,b])=>Math.hypot((lon-a)*Math.cos(b*Math.PI/180),lat-b)*Math.PI/180*RADIUS
    assert.match(map.crs.properties.name,/IAU:2015:30100$/)
    assert.deepEqual(find('eagle').geometry.coordinates,[SITE.lon,SITE.lat]);assert.equal(find('eagle').properties.heading,255.4)
    // Measured from orbit and by laser: Wagner and others, 2017, https://doi.org/10.1016/j.icarus.2016.05.011,
    // with the reflector from https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html
    for(const [id,place] of [['seismometer',[23.47315,.67322]],['reflector',[23.47307,.67345]]])assert.ok(metres(find(id).geometry.coordinates,place)<.5,id)
    assert.ok(map.features.length>=stops.length+cameras.length+things.length+ground.length)
    for(const f of map.features){
      const list=f.geometry.type==='Point'?[f.geometry.coordinates]:f.geometry.coordinates
      for(const p of list)assert.ok(metres(p,[SITE.lon,SITE.lat])<600,JSON.stringify(f.properties).slice(0,80))
    }
    assert.equal(find('first-step').properties.begin,'1969-07-21T02:56:15Z')
    const c=cameras.find(c=>c.id==='as11-40-5924'),{heading,tilt}=find(c.id).properties;assert.deepEqual([heading,tilt],[c.heading,c.tilt])
  }finally{rmSync(folder,{recursive:true})}
})
test('a time that the file quotes can be read back',()=>{
  // The first quoted time of a sentence lies near its row, unless it speaks of later words.
  for(const r of [...stops,...events]){
    const quoted=[...r.source.matchAll(/\b1\d\d:\d\d:\d\d\b/g)].map(m=>parse(m[0]))
    if(quoted.length)assert.ok(quoted.some(t=>t>=r.t-120&&t<=(r.until??r.t)+300),`${print(r.t)} ${r.source}`)
  }
})
