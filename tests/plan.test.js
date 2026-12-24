// The plan of Tranquility Base: where somebody is at a second, what was photographed by
// then, and whether every way into the museum leads to the place it promises.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {EYE,VIEW,NAMES,SINCE,address,ahead,away,bearing,beside,best,cast,clear,clock,compass,cover,doing,due,flagShadow,follows,letters,metres,onSite,origin,parse,settle,shadow,stretch,sun,taken,trail,unfold,whereabouts} from '../site/plan.js'
import {pieces} from '../site/deck.js'
import {APART,cut,held,left,places,spread} from '../site/plan-walk.js'
import {unpack,turned} from '../walk/moon/postcard.js'
import {MOST,NAME,TITLE,WORDS,read as opened,write} from '../walk/moon/tour.js'
import {WALKS,ours} from '../walk/moon/walks.js'
import {laid} from '../walk/moon/stops.js'
import {ANGLE} from '../walk/moon/magazine.js'
import {carried} from '../walk/outside.js'
import {stretches} from '../walk/moon/voices.js'
import * as radio from '../walk/moon/radio.js'
import {poses} from '../walk/moon/poses.js'
import {spots} from '../walk/moon/views.js'
import {LAND} from '../walk/moon/ride.js'

const root=fileURLToPath(new URL('..',import.meta.url)),read=name=>readFileSync(join(root,name),'utf8')
const data=JSON.parse(read('site/tranquility.json')),{paths,cameras,events,things}=data
const apart=(a,b)=>Math.abs(((a-b)%360+540)%360-180)
const python=code=>{
  const r=spawnSync('python3',['-B','-c',`import json,sys\nsys.path.insert(0,'site')\nimport plan\nraw=open('site/tranquility.json','rb').read()\nvoices,poses=(open(f'walk/moon/{n}.js',encoding='utf-8').read() for n in ('voices','poses'))\ndata,words,doors=plan.read(raw,voices,poses)\n${code}`],{cwd:root,encoding:'utf8',maxBuffer:1e8,env:{...process.env,PYTHONIOENCODING:'utf-8'}})
  assert.equal(r.status,0,r.stderr);return r.stdout
}
const page=python("print(plan.render(data,words,doors,len(raw),plan.made(open('walk/moon/walks.js',encoding='utf-8').read())))")
const same=JSON.parse(python(`print(json.dumps(dict(solids=plan.solids(data),
  shape=json.loads(json.dumps(dict(parts=plan.PARTS,bars=plan.BARS))),cloth=[*plan.flag_shape(plan.thing(data,'flag')),plan.CLOTH],
  at=[[t,[plan.whereabouts(data['paths'][who],t) for who in plan.MEN],plan.sun(data,t),plan.shadow(data,t),plan.flag_shadow(data,t)] for t in range(int(data['from'])-30,int(data['to'])+30,97)],
  beside=[[e['t'],plan.meeting(data,e['t'],e['who']),plan.beside(data,e['t'],plan.meeting(data,e['t'],e['who']))] for e in data['events']],
  says=[[t,[plan.doing(data['paths'][who],t) for who in plan.MEN]] for t in range(int(data['from']),int(data['to']),61)],
  origin=[[doors[c['id']],plan.origin(c,doors[c['id']])] for c in data['cameras']],
  after=[[w,plan.follows(w)] for w in ['On his way. Next: takes a stone.','Still inside Eagle.','Inside Eagle again.','Takes a stone.','Is inside.','On the porch.',*(s['what'] for who in plan.MEN for s in data['paths'][who])]],
  since=plan.SINCE,
  text=[[v,plan.metres(v),plan.away(v*7-9,3-v*5)] for v in (.02,.3,.994,.996,1,1.3,2.55,9.96,12,40.4)])))`))
const digits=path=>path.match(/-?\d+(?:\.\d+)?/g).map(Number)
// Two sets of letters for the same camera. The last bit of a number may fall to either side of a half.
const near=(a,b)=>{const [p,q]=[a,b].map(l=>unpack(l,()=>0));return Math.abs(p.t-q.t)<.11&&p.position.every((v,i)=>Math.abs(v-q.position[i])<.0101)&&Math.abs(p.quaternion.reduce((s,v,i)=>s+v*q.quaternion[i],0))>1-1e-7}

test('a man stands at his stop, passes the corners on the way, and is nowhere outside before his time',()=>{
  const stops=[{t:100,until:110,east:0,south:0,sure:.2,what:'Here.'},{t:130,until:140,east:10,south:10,sure:1,what:'There.',via:[[10,0]]}]
  assert.equal(whereabouts(stops,99),null)
  for(const t of [100,105,110])assert.deepEqual([whereabouts(stops,t).x,whereabouts(stops,t).z,whereabouts(stops,t).moving],[0,0,false])
  const half=whereabouts(stops,120);assert.deepEqual([half.x,half.z,half.moving,half.stop],[10,0,true,stops[1]])
  assert.deepEqual([whereabouts(stops,115).x,whereabouts(stops,125).z],[5,5]);assert.equal(whereabouts(stops,140).z,10);assert.equal(whereabouts(stops,141),null)
  // The way behind him, cut out of the whole one at any two seconds.
  const way=trail(stops);assert.deepEqual(way,[[100,0,0],[110,0,0],[120,10,0],[130,10,10],[140,10,10]])
  assert.deepEqual(stretch(way,-Infinity,115),[[0,0],[5,0]]);assert.deepEqual(stretch(way,115,125),[[5,0],[10,0],[10,5]]);assert.deepEqual(stretch(way,0,99),[])
})
test('both men are where the file has them, and nobody jumps',()=>{
  for(const stops of Object.values(paths)){
    for(const s of stops)for(const t of [s.t,(s.t+s.until)/2,s.until]){const p=whereabouts(stops,t);assert.deepEqual([p.x,p.z,p.stop],[s.east,s.south,s])}
    let last=null
    for(let t=data.from;t<=data.to;t+=.5){
      const p=whereabouts(stops,t);assert.equal(!p,t<stops[0].t||t>stops.at(-1).until,clock(t))
      if(p&&last)assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<2.2,'four metres a second at '+clock(t));last=p
    }
    const way=trail(stops);assert.ok(way.every((p,i)=>!i||p[0]>=way[i-1][0]))
    for(const t of [data.from+3000,data.from+6000]){const p=whereabouts(stops,t),end=stretch(way,-Infinity,t).at(-1);assert.ok(Math.hypot(end[0]-p.x,end[1]-p.z)<.02)}
  }
})
test('there is a sentence for each of them at every second, with a place and its doubt',()=>{
  for(const stops of Object.values(paths))for(let t=data.from;t<=data.to;t+=7){
    const {what,note}=doing(stops,t);assert.match(what,/^[A-Z0-9“].*\S$/,clock(t));assert.doesNotMatch(what+note,/undefined|NaN|null|zero|\b0 minutes/)
    if(whereabouts(stops,t))assert.match(note,/ of Eagle, good to \d+(\.\d)? c?m$/)
  }
  // Without its script the page says it in the same words.
  assert.deepEqual(same.after.slice(0,6).map(([,after])=>after),[' is on his way. Next: takes a stone.',' is still inside Eagle.',' is inside Eagle again.',' takes a stone.',' is inside.',': On the porch.'])
  for(const [text,after] of same.after)assert.equal(follows(text),after)
  // The bay and the plaque came with Eagle. They were not 'there from' the second they were opened.
  assert.deepEqual(SINCE,same.since);for(const id in SINCE)assert.ok(things.some(r=>r.id===id&&r.from),id)
  for(const [t,said] of same.says)assert.deepEqual(said,Object.keys(NAMES).map(who=>{const {what,note}=doing(paths[who],t);return [what,note]}),clock(t))
})
test('a photograph is on the chart from its second on',()=>{
  const c=cameras.find(c=>c.id==='as11-40-5903');assert.ok(taken(cameras,c.t).includes(c)&&!taken(cameras,c.t-.1).includes(c))
  assert.equal(taken(cameras,data.to).length,cameras.length);assert.ok(taken(cameras,data.from).every(c=>c.on==='window'))
})
test('the way in from each photograph leads back to its place, its direction and its second',()=>{
  for(const c of cameras){
    const link=address(c.t,c),{photo,from}=carried(new URL(link,'https://example.org/soundings/tranquility/').hash);assert.equal(from,'plan',c.id)
    const p=unpack(photo,(x,z)=>.03*x-.01*z),q=turned(-c.heading*Math.PI/180,c.tilt*Math.PI/180,c.roll*Math.PI/180)
    // The letters hold no height over five metres. Eagle's windows are near that.
    assert.ok(Math.hypot(p.position[0]-c.east,p.position[2]-c.south)<.0075,c.id);assert.ok(Math.abs(p.position[1]-(.03*p.position[0]-.01*p.position[2])-Math.min(c.up,5))<.0006,c.id)
    assert.ok(Math.abs(p.t-c.t)<.051,c.id);assert.ok(2*Math.acos(Math.min(1,Math.abs(p.quaternion.reduce((a,v,i)=>a+v*q[i],0))))*180/Math.PI<.012,c.id)
  }
})
test('a slice on the chart is as wide as the picture behind its door',()=>{
  assert.equal(VIEW,ANGLE);for(const c of cameras)assert.ok(Math.abs(c.across-ANGLE)<3,c.id+' '+c.across)
})
test('a place that somebody chooses is free, near, and at the height of an eye',()=>{
  const {solids}=same
  for(let x=-30;x<=30;x+=1.7)for(let z=-30;z<=36;z+=1.7){
    const [a,b]=clear(solids,x,z);assert.ok(solids.every(([p,q,r])=>Math.hypot(a-p,b-q)>=r-.011),x+' '+z)
    const inside=solids.filter(([p,q,r])=>Math.hypot(x-p,z-q)<r);assert.ok(Math.hypot(a-x,b-z)<=(inside.length?3.4:0),x+' '+z)
  }
  const p=unpack(letters(398553,{east:-9,south:4,up:EYE,heading:65,tilt:-5}),()=>0)
  assert.deepEqual(p.position.map(v=>+v.toFixed(3)),[-9,EYE,4]);assert.equal(p.t,398553)
  // Beside somebody: a few steps away, clear of everything, and he is in the middle of the view.
  for(let t=data.from;t<data.to;t+=211)for(const stops of Object.values(paths)){
    const at=whereabouts(stops,t);if(!at)continue
    const v=beside(data,solids,t,[at.x,at.z]),far=Math.hypot(v.east-at.x,v.south-at.z)
    assert.ok(far>3.5&&far<6.9&&apart(v.heading,bearing(at.x-v.east,at.z-v.south))<.01&&v.across===VIEW,clock(t));assert.ok(solids.every(([p,q,r])=>Math.hypot(v.east-p,v.south-q)>=r),clock(t))
  }
  // Whoever goes along with him while the clock runs is not thrown from one side to the other.
  const leaps=keep=>{
    let n=0,last
    for(let t=data.from;t<data.to;t+=2){
      const at=whereabouts(paths.aldrin,t);if(!at){last=undefined;continue}
      const v=beside(data,solids,t,[at.x,at.z],keep?last:undefined);if(last&&Math.hypot(v.side[0]-last.side[0],v.side[1]-last.side[1])>2)n++
      last=v
    }
    return n
  }
  assert.ok(leaps(true)*2<leaps(false))
})
test('the names of two men who stand close together can both be read',()=>{
  // The chart of a phone, with the names as wide as they are there. At most the rim of a mark is lost, four pixels of it.
  const frame=[6,6,354,272],mark=([a,b])=>[a-8,b-8,a+8,b+8],lay=(a,b,more=[],was=[])=>settle([a,b].map((at,i)=>({at,wide:[69,46][i],first:1,was:was[i]})),[mark(a),mark(b),...more],frame)
  for(let x=10;x<=350;x+=10)for(let y=10;y<=268;y+=6)for(const [dx,dy] of [[0,0],[5,3],[-14,0],[20,-8],[40,6],[-60,-4],[90,0],[0,120]]){
    const a=[x,y],b=[x+dx,y+dy];if(b[0]<10||b[0]>350||b[1]<10||b[1]>268)continue
    const [p,q]=lay(a,b),lost=cover(p.box,q.box)+[p,q].reduce((n,{box:c})=>n+cover(c,mark(a))+cover(c,mark(b))+(c[2]-c[0])*(c[3]-c[1])-cover(c,frame),0);assert.ok(lost<50,`${a} and ${b}: ${lost}`)
  }
  const at=([p,q])=>[p,q].map(({side,dx,dy})=>[side,dx,dy])
  assert.deepEqual(at(lay([60,60],[200,140])),[[1,0,0],[1,0,0]]);assert.deepEqual(at(lay([100,60],[112,60])),[[-1,0,0],[1,0,0]]);assert.deepEqual(at(lay([112,60],[100,60])),[[1,0,0],[-1,0,0]])
  // A name that had to go to the other side stays there. One that went a line lower comes back.
  assert.deepEqual(at(lay([160,60],[200,140],[],[{side:-1,dx:0,dy:0},{side:1,dx:0,dy:17}])),[[-1,0,0],[1,0,0]])
  // A sign at the edge gives way to what is fixed there, with its arrow.
  const [sign]=settle([{at:[346,66],wide:90,first:-1,sign:'Armstrong, 33 m'},{at:[60,60],wide:46,first:1}],[[322,18,348,83],[284,78,350,134]],frame);assert.ok(!cover(sign.box,[322,18,348,83])&&!cover(sign.box,[284,78,350,134]))
})
test('what lies ahead is in front, the nearest first',()=>{
  const flag=things.find(r=>r.id==='flag'),view={east:flag.east,south:flag.south+6,heading:0}
  assert.equal(ahead(data,flag.from+600,view)[0],flag.name);assert.ok(!ahead(data,flag.from-600,view).includes(flag.name));assert.ok(!ahead(data,flag.from+600,{...view,heading:180}).includes(flag.name))
  const {x,z}=whereabouts(paths.aldrin,398553);assert.ok(ahead(data,398553,{east:x+3,south:z,heading:270}).includes(NAMES.aldrin))
})
test('the script and the printed page say the same',()=>{
  for(const [t,men,light,eagle,flag] of same.at){
    Object.values(paths).forEach((stops,i)=>{const p=whereabouts(stops,t);assert.equal(!!p,!!men[i],clock(t));if(p)assert.ok(Math.hypot(p.x-men[i][0],p.z-men[i][1])<1e-6,clock(t))})
    const now=sun(data,t);assert.ok(Math.abs(now.azimuth-light[0])<1e-9&&Math.abs(now.elevation-light[1])<1e-9)
    const fall=cast(data,t),heading=things.find(r=>r.id==='eagle').heading
    for(const [a,b] of [[shadow(same.shape,heading,fall),eagle],[flagShadow(same.cloth,fall),flag]]){
      const [p,q]=[digits(a),digits(b)];assert.equal(p.length,q.length);assert.ok(p.every((v,i)=>Math.abs(v-q[i])<.0101),clock(t))
    }
  }
  for(const [t,spot,link] of same.beside)assert.ok(near(carried(link.slice(link.indexOf('#'))).photo,letters(t,beside(data,same.solids,t,spot))),clock(t))
  for(const [v,length,place] of same.text){assert.equal(metres(v),length);assert.equal(away(v*7-9,3-v*5),place)}
})
test('shadows fall to the west and get shorter',()=>{
  const [early,late]=[data.from,data.to].map(t=>cast(data,t));assert.ok(early[0]<-2&&Math.abs(early[1])<.2&&late[0]>early[0]&&late[0]<-2)
  // The highest point of Eagle stands seven metres over the ground.
  const west=t=>Math.min(...digits(shadow(same.shape,things.find(r=>r.id==='eagle').heading,cast(data,t))).filter((_,i)=>i%2===0))
  assert.ok(west(data.from)<-18&&west(data.from)<west(data.to)&&west(data.to)>-30)
  // On a slope that rises toward the shadow it is shorter than on level ground.
  assert.ok(cast({...data,slope:null},data.from)[0]<early[0]);assert.ok(Math.abs(cast({...data,slope:null},data.from)[0]+1/Math.tan(sun(data,data.from).elevation*Math.PI/180))<.01)
})
test('only tape that was kept is played, and it starts at a cut',()=>{
  const mine=unfold(stretches),theirs=radio.unfold(stretches)
  assert.deepEqual(mine.map(({at,code,seconds,cuts})=>({at,code,seconds,cuts})),theirs.map(({at,code,seconds,cuts})=>({at,code,seconds,cuts:cuts.map(({id,at})=>({id,at}))})))
  const table=mine.sort((a,b)=>a.at-b.at),first=table[3]
  assert.deepEqual(due(table,first.at-5),{s:first,from:0});assert.equal(due(table,first.at-5,3),null)
  const long=table.find(s=>s.cuts.length>6),join=due(table,long.at+long.cuts[4].at)
  if(join.s===long)assert.equal(join.from,4)
  const silent=data.radio[0].until+300;assert.equal(due(table,silent),null)
  // The page has every cut before it loads a tape. So its key can be pressed whenever something will be heard, in the middle of a long talk too.
  const rows=[...page.matchAll(/id="s-([\d.]+)" data-long="([\d.]+)" data-cuts="([^"]+)"/g)].map(([,at,long,cuts])=>({at:+at,seconds:+long,cuts:cuts.split(' ').map(at=>({at:+at}))}))
  // It rounds to a tenth of a second, and at the edge of a cut that can decide.
  const heard=table.filter(s=>s.at<data.to),off=[];for(let t=data.from;t<data.to;t++)if(!due(rows,t)!==!due(heard,t))off.push(clock(t))
  assert.ok(off.length<4,off+'');assert.ok(due(rows,parse('110:16:30')),'the President cannot be heard')
  // The home page sends whoever wants to hear the voices to one second of this map.
  const from=/tranquility\/#at=([\d:]+)"/.exec(read('site/index.html'))[1]
  assert.ok(due(rows,parse(from)),'nobody speaks at '+from)
})
test('cuts that lie side by side in the archive are asked for at once',()=>{
  // Two that touch, one after a gap, one on the site itself, and one that would touch the gap's cut but lies in another file.
  const cuts={a:[3,100,20,'',0],b:[3,120,5,'',0],c:[3,130,10,'',0],d:[3,140,10,'',1],e:[4,140,10,'',0],f:[4,150,1,'',0]},of=pieces([{cuts:[...'abcde'].map(id=>({id}))},{cuts:[{id:'f'}]}],cuts)
  assert.deepEqual([...'abcdef'].map(id=>of.get(id)&&[of.get(id).part,of.get(id).start,of.get(id).end,of.get(id).last]),[[3,100,125,'b'],[3,100,125,'b'],[3,130,140,'c'],undefined,[4,140,150,'e'],[4,150,151,'f']])
  assert.equal(of.get('a'),of.get('b'))
})
test('a sentence stands in the list once, at the second when it was said',()=>{
  const rows=[...page.matchAll(/<li class="said" id="s-([\d.]+)"[^>]*data-cuts="([^"]+)"><a class="time" href="#s-\1"(?: data-at="([\d.]+)")?>([\d:]+)<\/a>([^]*?)<\/li>/g)].map(([,at,cuts,more=0,time,text])=>({
    at:+at,more:+more,cuts:cuts.split(' ').map(Number),t:parse(time),walk:text.match(/Walk in at ([\d:]+)/)[1]===time,lines:[...text.matchAll(/<p data-s="([\d.]+)"( hidden)?>.*?“(.*?)”/g)].map(([,s,hidden,text])=>({s:+s,hidden:!!hidden,text}))}))
  assert.equal(rows.length,unfold(stretches).filter(s=>s.at>=data.from&&s.at<=data.to).length)
  rows.forEach((r,i)=>{
    const first=r.lines.find(l=>!l.hidden),name=clock(r.t)+' '+first.text
    // Some tapes run for up to fifteen seconds before anybody speaks. The time is that of the words, and it leads to the cut that has them.
    assert.ok(Math.abs(r.at+first.s-r.t)<1.1&&r.walk,name);assert.ok(r.more<first.s+.2&&!r.cuts.some(c=>c>r.more+.1&&c<=first.s),name)
    // Two desks can share a sentence.
    const was=rows[i-1];if(was)assert.notEqual(first.text,was.lines.at(-1).text)
  })
  assert.ok(rows.some(r=>r.lines[0].hidden)&&rows.some(r=>r.more>10));assert.ok(rows.every((r,i)=>!i||rows[i-1].t<=r.t))
  // What somebody tells of comes before his words about it.
  assert.ok(page.indexOf(`id="t-${events.find(e=>e.id==='footpad').t}"`)<page.indexOf('I just checked getting back up to that first step'))
})
test('the list begins with the landing, and its way in leads to Eagle’s window',()=>{
  const list=page.slice(page.indexOf('id="walk"')),[,row]=list.match(/<li class="[^"]+"([^]*?)<\/li>/),begins=LAND.at
  assert.match(row,/^ id="landing">/);assert.ok(Math.abs(parse(row.match(/class="time">([\d:]+)</)[1])-begins)<1);assert.match(row,/<h4>The last minutes of the landing<\/h4>/)
  const [,href]=row.match(/<a class="in" href="([^"]+)"[^>]*>Walk in<\/a>/);assert.equal(href,'../museum/#ride=eagle');assert.deepEqual(carried(new URL(href,'http://localhost/tranquility/').hash),{ride:'eagle'})
  // The chart has no such second, so nobody is told to set it to one.
  assert.ok(!/class="time" href/.test(row)&&begins<data.from)
})
test('the page tells the whole walk without its script',()=>{
  const ids=[...page.matchAll(/ id="([^"]*)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);assert.doesNotMatch(page,/undefined|None|\bnan\b|NaN/)
  for(const e of events){assert.ok(ids.includes('t-'+e.t),e.id);assert.ok(page.includes(`>${clock(e.t)}</a>`),e.id)}
  // A moment is a whole sentence that says itself whom it is about. The page puts no name in front of it.
  for(const e of events){
    assert.match(e.what,/^(Armstrong|Aldrin|Houston|President Nixon|The|At)(’s)? .+[.”]$/,e.id)
    assert.equal(page.match(new RegExp(`id="t-${e.t}">[^]*?<p>(.*?)</p>`))[1].replace(/<[^>]+>/g,''),e.what,e.id)
  }
  // A frame is a way in only where the museum lets somebody step into it.
  const ways=new Set(spots(poses).flatMap(s=>s.poses.map(p=>p.id)))
  for(const c of cameras){
    const [,link]=page.match(new RegExp(`<li id="${c.id}"><a href="([^"]+)">`)),found=carried(new URL(link.replaceAll('&amp;','&'),'https://example.org/a/b/').hash)
    assert.ok(found.from==='plan'&&(ways.has(c.id)?found.frame===c.id:near(found.photo,letters(c.t,c))),c.id)
  }
  for(const s of data.sources)assert.ok(page.includes(`href="${s.url.replaceAll('&','&amp;')}"`)&&ids.includes('source-'+s.id),s.id)
  // Every label, list and button that the script looks up is there.
  const script=read('site/plan.js')+read('site/plan-walk.js'),wanted=[...script.matchAll(/\$\('([\w-]+)'\)/g)].map(m=>m[1])
  for(const id of new Set(wanted))assert.ok(ids.includes(id)||script.includes(`id:'${id}'`)||script.includes(`id="${id}"`),'no '+id)
  assert.equal(page.match(/<g id="photographs">.*?<\/g><\/g>|<g id="photographs">[^]*?\n/)[0].match(/<path/g).length,cameras.length)
})
test('a way in from the table leads to the thing while it is there',()=>{
  for(const row of things){
    const [,link]=page.match(new RegExp(`id="thing-${row.id}">[^]*?<a class="in" href="([^"]+)"`)),p=unpack(carried(new URL(link.replaceAll('&amp;','&'),'https://example.org/a/b/').hash).photo,()=>0)
    assert.ok((row.from??0)<=p.t&&p.t<(row.until??Infinity),`${row.id} is not there at ${clock(p.t)}`);if(row.id==='eagle')continue
    const [x,,z]=p.position,[a,b,c,d]=p.quaternion;assert.ok(Math.hypot(x-row.east,z-row.south)<6.9&&apart(bearing(row.east-x,row.south-z),bearing(-2*(a*c+b*d),2*(a*a+b*b)-1))<.3,row.id)
  }
})
test('the page says when the picture behind a door is the museum’s own',()=>{
  cameras.forEach((c,i)=>{
    const [way,says]=same.origin[i],{frame,photo}=carried(new URL(way,'https://example.org/a/b/').hash);assert.equal(origin(c,way),says);assert.ok(says.startsWith(clock(c.t)+'. ')&&says.includes(NAMES[c.by]),c.id)
    // A frame hangs the crew's photograph on the easel. Letters let the museum draw the view, and it draws nobody.
    assert.ok(!frame===!!photo&&says.endsWith(' Inside hangs the museum’s own picture of this view, with nobody in it.')===!!photo,c.id);assert.equal(origin(c),says.split(' Inside hangs')[0])
  })
  const [,says,way]=page.match(/<p id="facts">(.*?)<\/p>[^]*?id="door" href="([^"]+)"/);assert.ok(same.origin.some(([a,b])=>a===way.replaceAll('&amp;','&')&&b===says))
})
test('the first view is light, and nothing of it draws in three dimensions',()=>{
  const seen=new Map(),add=file=>{
    if(seen.has(file))return
    const text=readFileSync(file,'utf8');seen.set(file,text)
    for(const [,to] of text.matchAll(/^\s*(?:import|export)\s[^\n]*?from\s*['"]([^'"]+)['"]/gm)){assert.match(to,/^\.\.?\//,'a package in '+file);add(resolve(dirname(file),to))}
  }
  add(join(root,'site/plan.js'));for(const file of seen.keys())assert.doesNotMatch(file,/three|vendor/)
  // The page names the same modules ahead of time.
  const early=[...page.matchAll(/rel="modulepreload" href="\.\.\/museum\/([^"]+)"/g)].map(m=>join(root,'walk',m[1]));assert.deepEqual(new Set(early),new Set([...seen.keys()].slice(1)))
  const bytes=[page,read('site/plan.css'),read('site/tranquility.json'),...seen.values()].reduce((n,t)=>n+gzipSync(t).length,0);assert.ok(bytes<200000,bytes+' bytes')
  // What it loads later exists as well.
  for(const [,to] of read('site/plan.js').matchAll(/import\('([^']+)'\)/g))assert.ok(existsSync(join(root,'site',to)),to)
})
// The ground from above: two pictures and a table that belong together.
const flat=JSON.parse(read('site/above.json')),squares=JSON.parse(python('print(json.dumps(plan.table()))'))
test('the pictures of the ground are as large as the ground that they are laid on',()=>{
  const {whole,near,which}=flat,inside=(a,b)=>a.every((v,i)=>i<2?v>=b[i]:v<=b[i])
  // The museum lays the same two on the ground outside. In the table it reads where they lie, and which bytes are the right ones.
  for(const [name,part] of Object.entries({whole,near}))assert.deepEqual(squares[name],{...part,sha:createHash('sha256').update(readFileSync(join(root,'site',part.file))).digest('hex')},name)
  for(const [part,most] of [[whole,460e3],[near,1100e3],[which,60e3]]){
    const {file,box:[a,b,c,d],perMetre}=part,raw=readFileSync(join(root,'site',file)),letters=(at,n)=>raw.toString('latin1',at,at+n)
    // A picture with clear places says so in its first bytes, and how large it is.
    const [wide,high]=file.endsWith('.png')?[raw.readUInt32BE(16),raw.readUInt32BE(20)]:[raw.readUIntLE(24,3)+1,raw.readUIntLE(27,3)+1]
    if(!file.endsWith('.png'))assert.ok(letters(8,8)==='WEBPVP8X'&&raw[20]&16,file+' has no clear places')
    assert.ok(Math.abs(wide-(c-a)*perMetre)<1&&Math.abs(high-(d-b)*perMetre)<1,`${file} has ${wide} by ${high} points`);assert.ok(raw.length<most,file+' weighs '+raw.length)
  }
  assert.ok(inside(near.box,whole.box)&&near.perMetre>whole.perMetre*1.5);assert.deepEqual(which.box,whole.box)
  assert.ok(gzipSync(JSON.stringify(squares)).length<40000)
})
test('of every spot the page knows which photograph shows it best, or that none does',()=>{
  const small={box:[-1,-1,1,1],perMetre:1,photographs:['one','two'],who:['0102','0001'],fine:['09ff','000c']}
  assert.deepEqual([[-.5,-.5],[.5,-.5],[.5,.5],[-1,-1]].map(([x,z])=>best(small,x,z)),[{id:'one',fine:9},{id:'two',fine:255},{id:'one',fine:12},{id:'one',fine:9}])
  assert.equal(best(small,-.5,.5),null);for(const [x,z] of [[1,0],[0,1],[-1.01,0],[0,-7],[NaN,0]])assert.equal(best(small,x,z),undefined)
  // By the numbers of tranquility.json alone, the photograph that is named must have the spot in its picture, and a
  // point of it must cover as much ground as its height and its distance say.
  const cams=new Map(cameras.map(c=>[c.id,c])),[a,b,c,d]=squares.box,step=5/squares.perMetre,misses=[],sizes=[];let clear=0
  // The sum takes the ground for a plane that falls to the east. In Little West it lies metres lower.
  const deep=(x,z)=>data.ground.some(g=>g.radius>9&&g.east<200&&Math.hypot(g.east-x,g.south-z)<g.radius+2)
  for(let z=b+.01;z<d;z+=step)for(let x=a+.01;x<c;x+=step){
    const found=best(squares,x,z);if(!found){assert.equal(found,null);clear++;continue}
    const shot=cams.get(found.id);assert.ok(shot,found.id+' is no photograph of this page');assert.ok(found.fine>=1&&found.fine<=250);if(deep(x,z))continue
    const [i,j,k,w]=turned(-shot.heading*Math.PI/180,shot.tilt*Math.PI/180,shot.roll*Math.PI/180),[p,q,r]=[x-shot.east,data.slope.east*(x-shot.east)+data.slope.south*(z-shot.south)-shot.up,z-shot.south]
    // The spot as the camera sees it: to its right, over its middle, and before it.
    const [e,f,g]=[2*(j*r-k*q),2*(k*p-i*r),2*(i*q-j*p)],[right,over,back]=[p-w*e+j*g-k*f,q-w*f+k*e-i*g,r-w*g+i*f-j*e],half=Math.tan(shot.across*Math.PI/360)
    misses.push(back<0?Math.max(Math.abs(right),Math.abs(over))/-back/half:9)
    if(found.fine<250)sizes.push(found.fine/1000*shot.up*shot.focal/(p*p+q*q+r*r))
  }
  const at=(l,f)=>l.sort((a,b)=>a-b)[Math.floor(l.length*f)]
  assert.ok(clear>0&&misses.length>clear/2,`${misses.length} squares shown, ${clear} clear`);assert.ok(at(misses,.98)<1.02&&misses.at(-1)<1.3,`${at(misses,.98)}, ${misses.at(-1)}`);assert.ok(at(sizes,.1)>.5&&at(sizes,.5)>.7&&at(sizes,.5)<1.3&&at(sizes,.9)<1.6,[.1,.5,.9].map(f=>at(sizes,f))+'')
})
test('the page says when the ground was photographed, and lays it on the chart only for whoever asks',()=>{
  const used=new Set(squares.who.flatMap(row=>row.match(/../g)).map(h=>parseInt(h,16)).filter(Boolean).map(n=>squares.photographs[n-1])),shots=cameras.filter(c=>used.has(c.id)),early=shots.filter(c=>c.on==='window').length
  const from=l=>[Math.min(...l),Math.max(...l)].map(t=>clock(t).slice(0,-3)),hours=from(shots.map(c=>c.t)),walk=from(shots.filter(c=>c.on!=='window').map(c=>c.t));assert.equal(shots.length,used.size)
  const says=page.replace(/<[^>]+>/g,'').replace(/\s+/g,' ')
  for(const text of [`Photographs from ${hours[0]} to ${hours[1]}, laid flat.`,`real ground and shadows, photographed from ${hours.join(' to ')}`,`from ${walk.join(' to ')}.`,'So the footprints of all that time lie on the ground at once'])assert.ok(says.includes(text),text)
  // What was photographed out of the window before the walk shows no footprints. The page tells it apart.
  assert.equal(says.includes('came before it, at '+hours[0]+', through Eagle’s window'),early>1)
  assert.equal(says.includes('Little West Crater was photographed from one spot on its rim'),shots.some(c=>c.east>50))
  // The shadow of a man with the camera points away from the Sun and from his own place.
  const his=cameras.find(c=>c.id===best(squares,-18.4,2.9)?.id),fall=his?digits(shadow(same.shape,things.find(r=>r.id==='eagle').heading,cast(data,his.t))):[],tip=fall.indexOf(Math.min(...fall.filter((_,i)=>i%2===0))),below=2.9-fall[tip+1]
  assert.equal(says.includes('The long black figure just south of the tip of Eagle’s shadow is Buzz Aldrin’s own shadow'),his?.by==='aldrin'&&/shadow/.test(his.title)&&Math.abs(his.south-2.9)<.6&&his.east>-18.4&&Math.abs(fall[tip]+18.4)<4&&below>1&&below<4,[his?.id,fall[tip],below]+'')
  // A hole is a clear place with photographed ground all round it. A man with the camera stood in each of the large ones, or a step from it.
  const open=squares.who.map(row=>row.match(/../g).map(who=>who==='00')),at=(v,i)=>Math.floor((v-squares.box[i])*squares.perMetre),holes=[]
  open.forEach((row,j)=>row.forEach((_,i)=>{
    const hole=new Set,next=[[i,j]];let edge=false
    while(next.length){const [x,z]=next.pop(),clear=open[z]?.[x];if(!clear){edge||=clear===undefined;continue}open[z][x]=false;hole.add(x+' '+z);next.push([x+1,z],[x-1,z],[x,z+1],[x,z-1])}
    if(!edge&&hole.size>5*squares.perMetre**2&&i<at(40,0))holes.push(cameras.filter(c=>[...hole].some(s=>{const [x,z]=s.split(' ');return Math.hypot(x-at(c.east,0),z-at(c.south,1))<=squares.perMetre})).length)
  }))
  assert.equal(says.includes('Around Eagle there are three holes. At each of them a man stood and turned round with the camera'),holes.length===3&&holes.every(n=>n>5),holes+'')
  // Off at first, and without the script not a word leads to it. The files are known to the script alone.
  assert.match(page,/<button id="real" type="button" aria-pressed="false" aria-describedby="real-is">/);assert.match(page,/<p class="plate" id="plate" hidden>/);assert.match(page,/<p id="best" hidden>/)
  assert.ok(!/(?:src|href)="[^"]*above/.test(page));for(const part of ['whole','near']){assert.ok(page.includes(flat[part].file));assert.equal(page.split(flat[part].file).length,2)}
  const style=read('site/plan.css');assert.match(style,/html:not\(\.js\) \.flat\{display:none\}/)
})
// A walk for somebody else: see site/plan-walk.js. The way in from each photograph, and the photographs by what those ways hold.
const ways=new Map(cameras.map(c=>[c.id,page.match(new RegExp(`<li id="${c.id}"><a href="([^"]+)">`))[1].replaceAll('&amp;','&')])),known=new Map(cameras.filter(c=>c.on!=='window').map(c=>[held(ways.get(c.id)),c]))
test('a place of a walk has the same number on the map as in the museum',()=>{
  const spot=letters(398580,{east:-9,south:4,up:EYE,heading:65,tilt:-5}),late=letters(1.8e9,{east:180,south:-60,up:EYE,heading:300,tilt:3}),out=cameras.find(c=>c.on==='window').id
  // One through the window, one that nobody knows, and one whose way in is made of letters.
  const stops=['as11-40-5850',out,'as11-40-5999',spot,held(ways.get('as11-40-5882a')),late,'as11-40-5903'].map((at,i)=>({at,words:'Place '+i})),mine=places(stops,known),theirs=laid({title:'',by:'',stops},poses,()=>0)
  assert.deepEqual(mine.map(s=>[s.n,s.words]),theirs.map(s=>[s.n,s.words]));assert.deepEqual(mine.map(s=>s.n),[1,2,3,4,5]);assert.deepEqual(mine.map(s=>s.shot?.id??''),['as11-40-5850','','as11-40-5882a','','as11-40-5903'])
  mine.forEach((s,i)=>{const o=theirs[i];assert.ok(Math.hypot(s.x-o.x,s.z-o.z)<.02&&Math.abs(s.t-o.t)<.11&&apart(s.heading,-o.yaw*180/Math.PI)<.02,s.at)})
  // Every photograph of the walk can be a place, and none out of the window.
  assert.equal(known.size,cameras.filter(c=>c.on!=='window').length);for(const [at,c] of known)assert.equal(places([{at,words:''}],known)[0]?.shot,c)
})
test('the numbers of a walk lie clear of one another and of Eagle’s middle',()=>{
  const many=[...WALKS,{stops:Array.from({length:MOST},()=>({at:'as11-40-5903',words:''}))},{stops:cameras.filter(c=>/590[5-9]|591[0-2]/.test(c.id)).map(c=>({at:c.id,words:''}))}]
  for(const {stops} of many)for(const k of [.6,2,4.5,9.4,30,140]){
    const list=places(stops,known),at=spread(list,k).map(([dx,dy],i)=>[list[i].x*k+dx,list[i].z*k+dy])
    at.forEach(([a,b],i)=>{assert.ok(Math.hypot(a,b)>=APART&&Math.hypot(a-list[i].x*k,b-list[i].z*k)<56,`number ${i+1} at ${k}`);for(const [c,d] of at.slice(0,i))assert.ok(Math.hypot(a-c,b-d)>=APART,`number ${i+1} at ${k}`)})
  }
  // On paper the chart ends somewhere. Whoever stands beyond it has the number at the edge.
  const {k,x,z,wide,high}=JSON.parse(page.match(/id="shape">([^<]*)</)[1]).sheet,edge=[x*k+18,z*k+18,(x+wide)*k-18,(z+high)*k-18],off=[[-200,0],[-201,1],[-31,0],[300,90],[0,-90],[4,-90]].map(([x,z])=>({x,z,heading:90}))
  for(const list of [...many.map(w=>places(w.stops,known)),off]){const at=spread(list,k,edge).map(([dx,dy],i)=>[list[i].x*k+dx,list[i].z*k+dy]);at.forEach(([a,b],i)=>{assert.ok(a>edge[0]-.1&&b>edge[1]-.1&&a<edge[2]+.1&&b<edge[3]+.1,`${i+1} is off the paper`);for(const [c,d] of at.slice(0,i))assert.ok(Math.hypot(a-c,b-d)>=APART,`${i+1} lies on another`)})}
})
test('whoever writes hears in time that the room for the words ends',()=>{
  assert.deepEqual([0,100,139,140,159,160,170].map(n=>left('w'.repeat(n),WORDS)),[null,null,null,20,1,0,-10]);assert.equal(left('w'.repeat(WORDS)+' ',WORDS),0);assert.equal(left('👩'.repeat(TITLE-7),TITLE),7);assert.equal(left('',NAME),null)
  assert.equal(cut('One\n two \r\n',99),'One two ');assert.equal(Array.from(cut('👩'.repeat(99),NAME)).length,NAME);assert.equal(cut('Look ',WORDS),'Look ')
})
test('the museum’s own walks stand on the page, and their links are the ones that the museum knows',()=>{
  const cards=page.match(/<ul class="walks">[^]*?<\/ul>/)[0].split('<li><h3>').slice(1);assert.equal(cards.length,WALKS.length);assert.ok(page.includes(' id="walks"')&&page.includes('href="#walks"'))
  WALKS.forEach((walk,i)=>{
    const [,to]=cards[i].match(/class="door" href="([^"]+)"/),{tour,from}=carried(new URL(to.replaceAll('&amp;','&'),'https://example.org/soundings/tranquility/').hash);assert.equal(from,'plan')
    assert.ok(ours(opened(tour)),walk.title);assert.equal(to,`../museum/#tour=${write(walk)}&amp;from=plan`);assert.ok(cards[i].startsWith(walk.title+'</h3>')&&cards[i].includes('Made by Soundings.'));assert.equal(cards[i].match(/<img /g).length,walk.stops.length)
    // A picture that no camera of the crew took says so.
    const own=places(walk.stops,known).filter(s=>!s.shot).length;assert.equal(cards[i].match(/alt="The museum’s own view"/g)?.length??0,own);assert.equal(cards[i].includes('the museum’s own views, not photographs'),own>0)
  })
  // The page is made without the museum's scripts. In every language it writes the same letters as they do.
  const odd=[['Fünf Minuten “mit” Neils Kamera','Ms Brandt, 7b',['as11-40-5903','月は灰色ですか？ 👩🏽‍🚀'],['as11-40-5882a','a \\ b / c <i>']],['','',[letters(4e5,{east:3,south:4,up:EYE,heading:0}),'']]]
  assert.deepEqual(JSON.parse(python(`print(json.dumps([plan.tour(t,s,b) for t,b,*s in json.loads(${JSON.stringify(JSON.stringify(odd))})]))`)),odd.map(([title,by,...stops])=>write({title,by,stops:stops.map(([at,words])=>({at,words}))})))
  assert.ok(opened(write(WALKS[0])).stops.length===5&&/Choose up to eight places/.test(page)&&MOST===8)
})
test('each sheet of small pictures has the ones that the page takes from it',()=>{
  const {prints}=JSON.parse(page.match(/id="shape">([^<]*)</)[1])
  for(const [file,ids,across,most] of [[prints.file,cameras.map(c=>c.id),prints.across,210e3],['walks.webp',[...new Set(WALKS.flatMap(w=>places(w.stops,known).map(s=>s.shot?.id??s.at)))],0,30e3]]){
    const raw=readFileSync(join(root,'site',file)),wide=across||ids.length;assert.equal(raw.toString('latin1',8,16),'WEBPVP8X');assert.deepEqual([raw.readUIntLE(24,3)+1,raw.readUIntLE(27,3)+1],[wide*160,Math.ceil(ids.length/wide)*167],file)
    assert.ok(raw.includes(`>${ids.join(' ')}<`),file+' has other pictures: python3 site/prints.py');assert.ok(raw.length<most,file+' weighs '+raw.length)
  }
})
test('directions and times read as people say them',()=>{
  assert.deepEqual([0,44,46,90,181,270,359].map(compass),['north','north-east','north-east','east','south','west','north'])
  assert.equal(clock(393855),'109:24:15');assert.equal(parse('109:24:15'),393855);assert.equal(clock(393855.9),'109:24:15')
  assert.deepEqual([away(0,.2),away(0,-5),away(60,0),away(-3,-3)],['at the middle of Eagle','5 m north of Eagle','60 m east of Eagle','4.2 m north-west of Eagle'])
  const [x,z]=onSite(270)(0,5);assert.ok(Math.abs(x+5)<1e-9&&Math.abs(z)<1e-9,'the ladder of a lander that looks west is in the west')
})
