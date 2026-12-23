import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {scene,around,floorAt,heading,path,speaks,remarks,dark,busy} from '../walk/scene-step.js'
import {spread,trail} from '../walk/trail.js'
import {printed,wrap,fit,stamp,scaled,looked,aside,eased} from '../walk/witness.js'
import {plate,route} from '../walk/lines-step.js'
import {converse} from '../walk/friend-talk.js'
import {lines} from '../walk/friend-lines.js'
import {deskNames} from '../walk/shuttle.js'
import {passage,seconds,red,held,copies} from '../walk/sentence.js'

const pen=new Proxy({},{get:(_,k)=>k==='measureText'?s=>({width:String(s).length*20}):()=>({addColorStop(){}}),set:()=>true})
globalThis.document??={createElement:()=>({width:0,height:0,getContext:()=>pen})}

function visit({aspect=1.78}={}){
  const said=[],asks=[],floor=new T.Group(),walk={said:new Set()}
  let claim={},t=null,stand=null,visits=0
  const stats={mode:'all',index:-1,passes:0,playing:true,resting:false,voices:[]}
  const me={x:-9.9,z:3.6,yaw:Math.PI/2,pitch:0,still:0}
  const clock={stats,page:{image:{}},get seat(){return {index:Math.round(around(me).a/(Math.PI/26))+red,lane:'hold'}},
    seconds:()=>t,wait(v){clock.waiting=v},again(){clock.replayed=true},rest(){if(stats.mode==='after')stats.mode=null},
    stop(){stats.mode=null;clock.stopped=true},async tape(at){clock.carrier=at;stats.mode='tape';t=passage.from;return true}}
  const friend={walk,speaking:false,at:{x:-11,z:2},get asking(){return asks.at(-1)?.open?{id:asks.at(-1).id}:null},
    say(id){const key=typeof id==='string'?id:id.id;said.push(key);walk.said.add(key);friend.speaking=true;return true},
    ask(job){asks.push({...job,open:true});return true},
    answer(yes){const job=asks.at(-1);job.open=false;const next=(yes?job.yes:job.no)();if(typeof next==='string')friend.say(next)},
    dismiss(){friend.speaking=false;if(asks.at(-1))asks.at(-1).open=false},
    unsay(...ids){if(ids.includes(said.at(-1))){friend.speaking=false;friend.dropped=said.at(-1)}},hold(v){claim=v??{}},get claim(){return claim},go(spot){stand=spot},come(){stand=null},lead(points){stand=points},get stand(){return stand}}
  const kit={T,camera:{aspect},scene:floor,friend,wings:{clock},visits:{reset(){visits++}},escort:null,record(){},reduced:()=>true}
  const act=scene(kit)
  act.enter(false)
  async function run(seconds,{turn=0,tape=0}={}){
    for(let k=0;k<Math.round(seconds*20);k++){
      const p=around(me);Object.assign(me,floorAt(p.a+turn/20,p.r));me.still=turn?0:me.still+.05
      if(tape&&t!==null){t+=.05;if(t>=passage.end){t=null;stats.mode='after'}}
      if(friend.speaking&&k%80===79)friend.speaking=false
      act.update(.05,{...me});await null
    }
  }
  return {act,run,said,asks,floor,stats,friend,me,clock,get visits(){return visits},get claim(){return claim}}
}

test('the friend lets the sentence play once before it says one short thing',async()=>{
  const v=visit()
  await v.run(4)
  assert.deepEqual(v.said,[],'nothing while the drum speaks for the first time')
  v.stats.passes=1;await v.run(4)
  assert.deepEqual(v.said,['step.crowd'])
  v.stats.passes=2;await v.run(6)
  assert.equal(v.said.length,1,'and it says it once')
  Object.assign(v.stats,{mode:'hold',index:red,passes:0,voices:[{}]});await v.run(3)
  assert.equal(v.said.length,1)
  v.stats.passes=1;await v.run(5)
  assert.deepEqual(v.said,['step.crowd','step.side'])
})

test('the unusual witnesses get one remark each, after they have been heard',async()=>{
  const v=visit()
  Object.assign(v.stats,{mode:'hold',voices:[{}]})
  for(const [i,id] of [[30,null],[31,'step.side'],[32,'step.wall'],[36,'step.twice'],[38,'step.other'],[6,null],[38,null]]){
    Object.assign(v.me,floorAt((i-red)*Math.PI/26,6.2))
    const before=v.said.length
    Object.assign(v.stats,{index:i,passes:0});await v.run(6)
    assert.equal(v.said.length,before,'silent through the first pass of dial '+i)
    v.stats.passes=1;await v.run(6)
    if(id&&id!=='step.side')assert.equal(v.said.at(-1),id)
  }
  assert.equal(new Set(v.said).size,v.said.length)
  assert.ok(v.said.length<=6)
})

test('the walk leaves one light a second and lays down both printed lines',async()=>{
  const v=visit()
  v.friend.walk.said.add('step.walk')
  await v.run(.1)
  assert.equal(v.act.snapshot().phase,'carry');assert.equal(v.visits,1)
  assert.deepEqual(v.claim,{exhibits:true,radio:true})
  v.me.yaw=0;await v.run(4)
  assert.equal(v.act.snapshot().phase,'walk')
  assert.equal(v.clock.waiting,false)
  const spoken=v.said.length
  await v.run(passage.back-passage.from+.2,{turn:.16,tape:1})
  const s=v.act.snapshot()
  assert.equal(s.lights,2*(seconds+1),'one for each pair of feet, from the first word to the next voice')
  assert.equal(s.cards,2);assert.equal(v.said.length,spoken,'the friend is silent the whole way')
  await v.run(passage.end-passage.back+.3,{tape:1})
  assert.equal(v.act.snapshot().phase,'look')
  await v.run(30)
  assert.deepEqual(v.said.slice(spoken),['step.look','step.touch','step.both'])
  assert.equal(v.act.snapshot().phase,'meet')
  assert.deepEqual(v.claim,{radio:true},'the dials are the visitor’s again')
  assert.ok(v.floor.children.length>2,'the seconds stay on the floor')
  v.act.leave()
  assert.equal(v.floor.children.length,0);assert.deepEqual(v.claim,{})
})

test('whoever asks for the walk does not first have to sit out an older line',async()=>{
  const v=visit()
  v.stats.passes=1
  await v.run(1)
  assert.equal(v.said.at(-1),'step.crowd')
  v.friend.walk.said.add('step.walk');v.me.yaw=0
  await v.run(.1)
  assert.equal(v.friend.speaking,false)
  assert.equal(v.act.snapshot().phase,'carry')
  // Whatever it was, a remark about an exhibit as well.
  const w=visit()
  w.friend.say('fact.deck.0');w.friend.walk.said.add('step.walk');w.me.yaw=0
  await w.run(3)
  assert.equal(w.act.snapshot().phase,'walk')
})

test('walking off in the middle puts everything back',async()=>{
  const v=visit()
  v.friend.walk.said.add('step.walk');v.me.yaw=0
  await v.run(4);await v.run(6,{turn:.16,tape:1})
  assert.ok(v.act.snapshot().lights>4)
  v.act.leave()
  assert.ok(v.clock.stopped);assert.equal(v.floor.children.length,0);assert.equal(v.act.snapshot().phase,'meet')
  // Another part of the museum can also take the tape away.
  const w=visit()
  w.friend.walk.said.add('step.walk');w.me.yaw=0
  await w.run(4);w.stats.mode=null;await w.run(.2)
  assert.equal(w.act.snapshot().phase,'meet');assert.deepEqual(w.claim,{radio:true})
})

test('three dials that agree send the visitor to the one that does not, and then back to the page',async()=>{
  const v=visit()
  Object.assign(v.stats,{mode:'hold',voices:[{}]})
  const at=async i=>{
    Object.assign(v.me,floorAt((i-red)*Math.PI/26,6.2))
    Object.assign(v.stats,{index:i,passes:0});await v.run(3)
    v.stats.passes=1;await v.run(9)
  }
  for(const i of [24,25,26])await at(i)
  assert.equal(v.said.at(-1),'step.further')
  assert.equal(v.asks.length,0,'no question yet')
  assert.ok(Array.isArray(v.friend.stand)&&v.friend.stand.length>3,'the light walks ahead')
  await at(38);assert.equal(v.said.at(-1),'step.other')
  await at(39);await v.run(8)
  assert.deepEqual(v.asks.map(a=>a.id),['step.back'])
  v.friend.answer(true);assert.equal(v.said.at(-1),'step.follow')
  await v.run(4);await at(24)
  assert.deepEqual(v.asks.map(a=>a.id),['step.back','step.invite'])
  v.friend.answer(false);await v.run(40)
  assert.equal(v.asks.length,2,'no is an answer');assert.equal(v.act.snapshot().phase,'meet')
  assert.equal(v.said.at(-1),'step.later')
})

test('the ring geometry agrees with the dials and the shorter way round',()=>{
  const p=around(floorAt(1.2,6.4))
  assert.ok(Math.abs(p.a-1.2)<1e-9&&Math.abs(p.r-6.4)<1e-9)
  const here=floorAt(0,6.3)
  assert.equal(heading({...here,yaw:0},null,-1),1,'facing along the ring towards the plus dials')
  assert.equal(heading({...here,yaw:Math.PI},null,1),-1)
  assert.equal(heading({...here,yaw:Math.PI/2},null,-1),-1,'facing the drum keeps the last way')
  assert.equal(heading({...floorAt(.02,6.3),yaw:Math.PI},here,-1),1,'feet win over eyes')
  const way=path(here,46)
  const [x,z]=way.at(-1),end=around({x,z})
  assert.ok(Math.abs(end.a-(46-red)*Math.PI/26)<1e-9)
  assert.ok(way.length<11&&way.every(([x,z])=>around({x,z}).r>5.6&&around({x,z}).r<6.9))
})

test('the lights say which seconds have a voice on HR1.03',()=>{
  const marks=Array.from({length:seconds+1},(_,k)=>speaks(passage.step+k)?'x':'.').join('')
  assert.equal(marks,'xxx..xxxx..............x')
  let spots=[]
  for(let k=0;k<9;k++)spots.push(spread(spots,0,0))
  for(let a=0;a<9;a++)for(let b=0;b<a;b++)assert.ok(Math.hypot(spots[a].x-spots[b].x,spots[a].z-spots[b].z)>.15,'standing still does not stack the lights')
  assert.deepEqual([spread(spots,2,0).x,spread(spots,2,0).z],[2,0])
})

test('a slip prints words in the order of the tape and never cuts a caption',()=>{
  const text="That's one small step for man."
  assert.equal(printed(text,-1),'');assert.equal(printed(text,.5),"That's one small");assert.equal(printed(text,9),text)
  const measure=(s,size)=>s.length*size*.48
  assert.deepEqual(wrap('one two three',8,s=>s.length),['one two','three'])
  for(const words of ['small',text,"We're here. Hey, we're gonna do a channel to channel out of the DSC to a third computer So that we can get a checkpoint tape, okay?"]){
    const set=fit(words,measure)
    assert.equal(set.lines.join(' '),words)
    assert.ok(set.lines.length<=4&&set.lines.every(s=>measure(s,set.size)<=650),words)
  }
  assert.equal(stamp(393840+held(red).from),'109:24:24')
})

test('the room can answer for itself, and asks which when two dials share a name',()=>{
  const ask=s=>converse(s,{room:'The First Step'})?.id
  for(const s of ['play it','Play this dial.','Let me hear it','Hear Armstrong','again','I missed it'])assert.equal(ask(s),'step.replay',s)
  assert.equal(ask('When was this?'),'step.when');assert.equal(ask('Why are there 52 dials?'),'step.fifty')
  assert.equal(ask('What do the numbers mean?'),'step.numbers');assert.equal(ask('Did he say “a man”?'),'step.aman')
  for(const text of ['What is the dark hand?','Why are there two hands?','What does the red needle show?','What does level mean?'])assert.equal(ask(text),'step.hands',text)
  for(const text of ['Did they shake hands?','What was in his hands?'])assert.notEqual(ask(text),'step.hands',text)
  assert.equal(ask('Who is speaking?'),'step.who');assert.equal(ask('Which dials are empty?'),'step.empty')
  assert.equal(ask('What did he say?'),'step.said');assert.equal(ask('How many seconds?'),'step.seconds')
  assert.equal(ask('Take me to CAPCOM'),'step.which.capcom');assert.equal(ask('take me to CAPCOM L'),'step.find.36')
  assert.equal(ask('Where is the flight director?'),'step.which.flightdirector')
  for(const s of ['go to the descent','show me earthrise','play the alarm','stop','go to the red dial','play the first step','when did the mission launch'])assert.equal(ask(s),undefined,s)
  assert.equal(converse('play it',{room:'Shadow'}),null)
  for(const [i,name] of deskNames.entries())assert.ok(lines['step.find.'+i].text&&route(i),name)
  assert.equal(plate(51),-25);assert.equal(plate(50),26);assert.equal(plate(0),-24)
})

test('every line names its source and none of them overclaims',()=>{
  for(const [id,line] of Object.entries(lines))if(id.startsWith('step.')){
    assert.ok(line.source,id);assert.doesNotMatch(line.text,/[!—;]/,id)
    if(/machine wrote/.test(line.text))assert.match(line.source,/HR/,id)
  }
  for(const id of ['step.wall','step.twice','step.hiss','step.buildings','step.both','step.copies','step.seconds'])assert.equal(lines[id].sure,false,id)
})

test('each remark belongs to the tape it describes',()=>{
  const at=kind=>[...copies].flatMap((k,i)=>k===kind?[i]:[])
  const said=id=>Object.keys(remarks).map(Number).filter(i=>remarks[i]===id)
  assert.deepEqual(said('step.twice'),at('x'),'only the tapes with both copies have it twice')
  assert.deepEqual(said('step.other'),at('o'));assert.deepEqual(at('o'),[busy])
  assert.deepEqual([...dark],at('-'))
  const names={'step.twice':['HR1.16 INCO','HR1.14 CAPCOM L'],'step.other':['HR2.15 Computer support'],
    'step.wall':['HR1.24 RTC'],'step.hiss':['HR1.13 Surgeon R'],'step.buildings':['HR2.26 GOSS 4']}
  for(const id in names)assert.deepEqual(said(id).map(i=>deskNames[i]),names[id])
})

test('a printed line turns to the visitor only while nobody is looking at it',()=>{
  const world=new T.Group(),floor=trail(world)
  floor.card(new T.Texture(),{x:0,z:-3,yaw:0})
  const card=world.children.at(-1),turn=()=>card.rotation.z
  floor.face({x:0,z:0,yaw:0});assert.equal(turn(),0,'in view it lies still')
  floor.face({x:0,z:-6,yaw:0});assert.ok(Math.abs(Math.abs(turn())-Math.PI)<1e-9,'behind them it reads from the other side')
  const before=turn()
  floor.face({x:.4,z:-6,yaw:Math.PI});assert.equal(turn(),before,'and it lies still when they look back')
  floor.dispose();assert.equal(world.children.length,0)
})

test('the printed line lies clear of the drum and the foot of the wall',async()=>{
  for(const aspect of [1.78,.46])for(const r of [5.7,6.1,6.4,6.6,6.9,7.4,7.8]){
    const v=visit({aspect})
    Object.assign(v.me,floorAt(0,r));v.friend.walk.said.add('step.walk');v.me.yaw=0
    await v.run(3.5)
    const spot=v.friend.stand(v.me);v.friend.at=spot
    await v.run(1.2,{tape:1})
    const card=v.floor.children.find(m=>m.name.includes('printed')),c=around(card.position),half=card.geometry.parameters.width/2
    assert.ok(c.r-half>5.12&&c.r+half<8.15,aspect+' '+r+' '+c.r)
    assert.ok(Math.abs(around(spot).r-r)>.09||r<5.8,'the two trails keep apart')
    v.act.leave()
  }
})

test('a slip keeps its whole heading in view, however close the visitor stands',()=>{
  const tan=Math.tan(Math.PI/6)
  assert.deepEqual(scaled({r:6.3,y:1.64,tan,aspect:1.78}),{size:1,high:1.816},'a step back it hangs under the lamp')
  for(const aspect of [1.78,.46])for(const r of [5.12,5.3,5.56]){
    const {size,high}=scaled({r,y:1.64,tan,aspect}),d=r-4.93
    assert.ok(high<=1.64+d*tan,'the top edge is in the frame')
    assert.ok(size*.545<=2*d*tan*aspect,'and both sides')
  }
})

test('a small slip slides to where the visitor looks and never leaves its own slot',()=>{
  const pitch=Math.PI*2/52
  assert.ok(Math.abs(looked(0,6,0,-1))<1e-9,'straight at the drum');assert.ok(looked(0,6,-.3,-1)<-.05)
  assert.equal(looked(0,6,0,1),0,'looking away changes nothing')
  assert.ok(Math.abs(aside(0,.05,1))<.003,'a full slip fills its slot')
  const free=aside(0,-1,.4);assert.ok(free<-.03&&-free+.4*.545/4.93/2<pitch/2,'a small one stays between its neighbours')
  assert.ok(Math.abs(aside(3.1,-3.1,.4))<.1,'and the seam at the back is no wall')
})

test('a remark about one dial is withdrawn at the next',async()=>{
  const v=visit()
  Object.assign(v.stats,{mode:'all',passes:1});await v.run(3)
  assert.equal(v.said.at(-1),'step.crowd');assert.ok(v.friend.speaking)
  Object.assign(v.stats,{mode:'hold',index:red,passes:0});await v.run(.1)
  assert.equal(v.friend.dropped,'step.crowd');assert.ok(!v.friend.speaking)
})

test('a slip comes all the way out and stays there at any frame rate',()=>{
  for(const dt of [1/120,1/60,.075]){
    let out=0
    for(let t=0;t<.4;t+=dt)out=eased(out,1,dt)
    for(let k=0;k<20;k++){assert.equal(out,1,'the heading says who wrote it, so it is never cut');out=eased(out,1,dt)}
    for(let t=0;t<.4;t+=dt)out=eased(out,0,dt)
    assert.equal(out,0)
  }
  assert.equal(eased(0,1,1),1,'and at once with reduced motion')
})
