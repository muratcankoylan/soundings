import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.document??={body:{classList:{add(){},remove(){},toggle(){}}},createElement:()=>({width:0,height:0,getContext:()=>pen})}
import {createFriend} from '../walk/friend.js'
import {tripMemory} from '../walk/friend-trip.js'
import {lines} from '../walk/friend-lines.js'
import {door,invitations} from '../walk/scene-door.js'
import {visor} from '../walk/scene-visor.js'
import {scene as step,floorAt} from '../walk/scene-step.js'
import {scene as descent} from '../walk/scene-descent.js'
import {scene as photographs,terrain} from '../walk/scene-photographs.js'
import {scene as investigations} from '../walk/scene-investigations.js'
import {red} from '../walk/sentence.js'
import {greeting,scene as inShadow} from '../walk/scene-shadow.js'

const pen=new Proxy({},{get:(_,k)=>k==='measureText'?s=>({width:String(s).length*20}):()=>({addColorStop(){}}),set:()=>true})
const empty={trips:0,prints:0,matched:[],hours:[],labels:[],calls:0,pictures:0,done:[],best:{}}
const print={x:4.38,z:-6.36},gone=p=>Math.hypot(p.x-print.x,p.z-print.z)

// The room Shadow with nothing in it but the photograph that is a door.
function shadow({ready=true,guest=false,story=empty,busy=()=>false,...options}={}){
  const me={x:0,z:3,yaw:0,pitch:0},shown=[],spoken=[],lamp=[],questions=[]
  const outside={ready,guest,trips:0,open:0,airing:false,story:{...story}}
  let room='Shadow',alone=false,occupied=false
  const friend=createFriend({walker:{pose:()=>me,passable:()=>true},where:()=>room,running:()=>true,enabled:()=>!alone,busy,
    show(text,sure){if(text)shown.push([+friend.clock.toFixed(1),text,sure])},question:q=>questions.push(q?.id??null),
    record:(kind,id)=>{if(kind==='friend')spoken.push([friend.clock,id])},
    body:{prints(){},reveal(){},wave(){},gesture(){},update(_,o){lamp.push([o.x,o.z])},lit:1},...options})
  const way=door({friend,outside,escort:{moving:false}})
  friend.add({rooms:['Shadow'],update:(dt,at)=>way.update(dt,at,occupied),leave:()=>way.leave(),idle:()=>way.idle()})
  return {friend,outside,me,way,shown,questions,lamp,
    get said(){return spoken.map(([,id])=>id)},get times(){return spoken.map(([t])=>t)},
    go(name){room=name},alone(v){alone=v},occupy(v){occupied=v},stand(x,z,yaw=0){Object.assign(me,{x,z,yaw})},
    run(seconds,dt=.05){for(let t=0;t<seconds-1e-9;t+=dt)friend.update(dt,me)},
    out(through=false){outside.through=through;friend.suspend(true)},
    // Home again, walking out of the photograph with their back to it.
    home(more={}){++outside.trips;outside.open=1;Object.assign(outside.story,{trips:outside.trips},more);Object.assign(me,{x:4.4,z:-6,yaw:Math.PI});friend.suspend(false)}}
}

test('a visitor who stands near the photograph is told once that it goes on behind the wall',()=>{
  const v=shadow()
  v.run(20);assert.deepEqual(v.said,[],'not from across the room')
  v.stand(4.4,-3);v.run(1.2)
  assert.deepEqual(v.said,['shadow.door'])
  v.run(3);assert.ok(gone({x:v.lamp.at(-1)[0],z:v.lamp.at(-1)[1]})<2.9,'the lamp waits beside it')
  v.run(200);assert.equal(v.said.filter(id=>id==='shadow.door').length,1)
})

test('there are two invitations at most in one visit, a minute and a half apart',()=>{
  for(const story of [empty,{...empty,prints:300}]){
    const v=shadow({story})
    for(let i=0;i<30;i++){v.stand(i%2?4.4:-5,i%2?-3:2);v.run(40);v.way.invite('door.stood')}
    assert.equal(v.said.length,2,v.said.join())
    assert.ok(v.said.every(id=>invitations.includes(id)));assert.equal(new Set(v.said).size,2)
    assert.ok(v.times[1]-v.times[0]>=90)
    assert.equal(v.said.includes('door.prints'),story.prints>0,'an earlier visit is mentioned only if there was one')
  }
})

test('it greets whoever came with a link with what lies in it, and says no word of a walk',()=>{
  const walk={title:'Zebra',by:'Anna',stops:[{at:'as11-40-5874',words:'Xylophone?'}]}
  for(const [letter,id] of [[null,null],[undefined,null],[{id:'for-you',from:'',state:'waiting'},'shadow.letter'],[{id:'for-you',from:'plan',state:'ready'},'shadow.plan'],
    [{id:'as11-40-5903',from:'plan',scan:true,state:'ready'},'shadow.chosen'],[{id:'as11-40-5903',from:'',scan:true,state:'ready'},'shadow.letter'],
    // The letters are read a moment after the page opens. The picture of a walk may be a scan, or be made here.
    [{from:'',tour:null,id:'',state:'waiting'},'shadow.tour'],[{from:'',tour:walk,id:'as11-40-5874',scan:true,state:'ready'},'shadow.tour'],[{from:'plan',tour:walk,id:'spot',state:'ready'},'shadow.tour'],
    [{from:'',tour:false,id:'',state:'broken'},null]]){
    assert.equal(greeting(letter),id,JSON.stringify(letter))
    if(!id)continue
    assert.ok(invitations.includes(id),id);assert.ok(lines[id]?.text,id)
  }
  assert.doesNotMatch(lines['shadow.tour'].text,/Zebra|Anna|Xylophone|\b(?:I|we|I’ve|we’ve) (?:made|wrote)/i)
})

test('nobody is invited where there is no door, while it opens, or into something else',()=>{
  const near=v=>{v.stand(4.4,-3);v.run(6)}
  for(const change of [v=>{v.outside.ready=false},v=>{v.outside.open=.4},v=>{v.occupy(true)},v=>{v.alone(true)},v=>{v.friend.hush()}]){
    const v=shadow();change(v);near(v);v.run(120)
    assert.deepEqual(v.said,[])
  }
  let sounds=true
  const tape=shadow({busy:()=>sounds});near(tape);assert.deepEqual(tape.said,[]);sounds=false;tape.run(1);assert.deepEqual(tape.said,['shadow.door'])
  const asked=shadow();asked.run(1);asked.friend.ask({id:'q',text:'Anything?',seconds:30});near(asked)
  assert.deepEqual(asked.said,['q']);assert.equal(asked.friend.asking.id,'q')
  const talking=shadow();talking.run(1);talking.friend.say({id:'t',text:'A sentence about something else.'},{hold:8});near(talking)
  assert.deepEqual(talking.said,['t'])
  // Whoever has been out there needs no invitation, not even in a quiet moment.
  const back=shadow();back.run(2);back.out();back.home();back.outside.open=0;back.stand(-5,2);back.run(300)
  assert.ok(!back.said.some(id=>invitations.includes(id)),back.said.join())
  assert.equal(back.way.hint(),null);assert.equal(shadow().way.hint(),lines['door.again'].text);assert.equal(shadow({ready:false}).way.hint(),null)
})

test('somebody who came with a link hears about the footprints first',()=>{
  const v=shadow({guest:true})
  v.run(3);assert.deepEqual(v.said,['shadow.guest'])
  const late=shadow({guest:true,ready:false});late.run(5);assert.deepEqual(late.said,[]);late.outside.ready=true;late.run(1);assert.deepEqual(late.said,['shadow.guest'])
})

test('footprints that belong to a photograph are not announced on their own',()=>{
  const v=shadow({guest:true});v.outside.letter={state:'ready'}
  v.run(28);assert.deepEqual(v.said,[])
  // The big photograph is still a door as well.
  v.stand(4.4,-3);v.run(2);assert.deepEqual(v.said,['shadow.door'])
})

test('looking for the photographer ends at the door, or goes on as before when there is none',()=>{
  for(const [ready,last] of [[true,'door.stood'],[false,'visor.lead']]){
    const v=shadow({ready}),room={objects:{look:{near:true,found:false}}}
    const game=visor({friend:v.friend,room},()=>{},()=>v.way.invite('door.stood'))
    v.friend.add({rooms:['Shadow'],update(dt,me){game.update(dt,me);v.way.update(dt,me,game.busy)}})
    v.stand(4.4,-3.4);v.run(2);room.objects.look.found=true;v.run(1.5)
    assert.equal(v.friend.asking.id,'visor.person');v.friend.answer(true);v.run(16)
    assert.equal(v.said.at(-1),last);assert.ok(!v.said.includes('shadow.door'))
    assert.ok(!(v.said.includes('visor.lead')&&v.said.includes('door.stood')),'one way at a time')
  }
})

const home=(more,story=empty)=>{const v=shadow({story});v.run(5);v.stand(4.4,-5);v.outside.open=1;v.run(1);v.out();v.home(more);return v}

test('while the photograph is open the lamp stands beside it and stays there',()=>{
  const v=shadow();v.run(5);v.stand(4.4,-4.4);v.outside.open=.5;v.run(3)
  const [x,z]=v.lamp.at(-1)
  assert.ok(x<2.2&&z>-6&&z<-4.5,'beside the frame, not in the way');assert.deepEqual(v.said,[])
  v.outside.open=0;v.stand(0,2);v.run(4);assert.ok(gone({x:v.lamp.at(-1)[0],z:v.lamp.at(-1)[1]})>5,'and comes along when it closes')
})

test('back home there is one thing it has noticed, then the television, then one question',()=>{
  const v=home({prints:80,today:{stone:{metres:41,home:8.4}}})
  v.run(3);assert.deepEqual(v.said,['after.stone']);assert.match(v.shown.at(-1)[1],/41 metres/)
  assert.ok(gone({x:v.lamp.at(-1)[0],z:v.lamp.at(-1)[1]})<3,'it is waiting there')
  // The visitor walks into the room. The photograph closes and shows their walk.
  v.stand(2,-1,Math.PI);v.outside.open=0;v.run(1);v.outside.airing=true;v.run(12)
  assert.deepEqual(v.said,['after.stone','shadow.air'])
  assert.ok(v.times[1]-v.times[0]>6,'the first line has had its time')
  v.run(30);assert.equal(v.friend.asking,null,'nobody talks over the broadcast')
  v.outside.airing=false;v.run(6)
  assert.equal(v.friend.asking.id,'after.earth')
  v.friend.answer(true);assert.equal(v.friend.walk.trip.earth,true);v.run(1);assert.equal(v.said.at(-1),'after.earth.yes')
  v.run(200);assert.equal(v.said.length,4)
})

test('whoever already looks at the television is not told to turn round',()=>{
  const v=home({prints:80,calls:1});v.run(9);v.stand(3.5,-2,0);v.outside.open=0;v.outside.airing=true;v.run(3)
  assert.equal(v.said.at(-1),'shadow.tv')
  // They have called the Earth. So they have looked at it, and nobody asks.
  v.outside.airing=false;v.run(130);assert.deepEqual(v.said,['after.call','shadow.tv'])
})

test('the question is asked once, gives way to the photograph, and may be left open',()=>{
  for(const [reply,earth,next] of [['no',false,'after.earth.no'],['I don’t know',false,'after.earth.no'],['yes',true,'after.earth.yes']]){
    const v=home({prints:80});v.stand(0,1,0);v.outside.open=0;v.run(20)
    assert.equal(v.friend.asking?.id,'after.earth',reply);assert.equal(v.friend.hear(reply),lines[next].text)
    assert.equal(v.friend.walk.trip.earth,earth)
  }
  const v=home({prints:80});v.stand(0,1,0);v.outside.open=0;v.run(20)
  assert.equal(v.friend.asking.id,'after.earth')
  // An open question would keep the photograph shut.
  v.stand(4.4,-4);v.run(.2);assert.equal(v.friend.asking,null);assert.equal(v.friend.walk.trip.earth,null)
  v.stand(0,1);v.run(200);assert.equal(v.said.filter(id=>id==='after.earth').length,1)
  // Not while they are walking, and not hours later.
  const busy=home({prints:80});busy.outside.open=0
  for(let t=0;t<130;t+=.05){busy.stand(3*Math.sin(t),1+Math.cos(t));busy.friend.update(.05,busy.me)}
  busy.run(100);assert.ok(!busy.said.includes('after.earth'))
})

test('a second outing gets another line, and an old one is never told again',()=>{
  const v=home({prints:80,calls:1})
  v.run(9);assert.deepEqual(v.said,['after.call'])
  v.out();v.home({prints:140,calls:2,hours:['before']});v.run(9)
  assert.deepEqual(v.said,['after.call','after.last'])
  // Nothing new and nothing left: the dust, and after that a wave is enough.
  v.out();v.home({prints:141});v.run(9);assert.deepEqual(v.said.slice(2),['shadow.dust'])
  v.out();v.home({prints:142});v.run(9);assert.equal(v.said.length,3)
})

test('coming home in quiet or alone is quiet, and company that is asked back later welcomes nobody',()=>{
  const quiet=shadow();quiet.run(3);quiet.friend.hush();quiet.out();quiet.home({prints:80,calls:1});quiet.outside.open=0;quiet.run(60)
  assert.deepEqual(quiet.said,[])
  quiet.friend.wake();quiet.run(60);assert.ok(!quiet.said.some(id=>/^after\.(?!earth)|dust/.test(id)),quiet.said.join())
  const alone=shadow();alone.run(3);alone.alone(true);alone.out();alone.home({prints:80,done:['wish'],today:{done:['wish']}});alone.outside.open=0;alone.run(60)
  assert.deepEqual(alone.said,[]);alone.alone(false);alone.run(3);assert.deepEqual(alone.said,[])
})

test('records and footprints of an earlier visit are not told as if they were new',()=>{
  const v=home({prints:340},{...empty,prints:300,done:['wish','quake','crater','stone','leap','picture'],pictures:4,best:{leap:4,stone:60}})
  v.run(9);assert.deepEqual(v.said,['after.steps'])
})

// Somebody who has been out there, with what is known of it.
function outing(more={},{from='Shadow',said=new Set(),earth}={}){
  const trip=tripMemory(said),outside={story:{...empty},trips:0}
  trip.follow(outside);trip.leave(from);Object.assign(outside.story,{trips:1,prints:90},more);outside.trips=1;trip.back(0)
  if(earth!==undefined)trip.earth=earth
  return {trip,said,outside}
}
const none={trip:tripMemory(),said:new Set()}

test('The First Step: one line, after two dials, and only for somebody who has been there',()=>{
  function visit({said,trip}){
    const heard=[],walk={said,trip},stats={mode:'hold',index:red,passes:1,playing:true,resting:false,voices:[{}]}
    const me={...floorAt(0,6.2),yaw:Math.PI/2,pitch:0,still:0}
    const clock={stats,page:{image:{}},seat:{index:red,lane:'hold'},seconds:()=>null,wait(){},again(){},rest(){},stop(){},tape:async()=>true}
    let left=0
    const friend={walk,get speaking(){return left>0},asking:null,at:{x:-11,z:2},say(id){heard.push(id);said.add(id);left=5;return true},ask(){return true},
      unsay(){},dismiss(){},hold(){},claim:{},go(){},come(){},lead(){}}
    const act=step({T,camera:{aspect:1.6},scene:new T.Group(),friend,wings:{clock},visits:{reset(){}},escort:null,record(){},reduced:()=>true})
    act.enter(false)
    const run=seconds=>{for(let t=0;t<seconds;t+=.05){left=Math.max(0,left-.05);me.still+=.05;act.update(.05,{...me})}}
    return {heard,run,stats,dial(i){stats.index=i;Object.assign(me,floorAt((i-red)*Math.PI/26,6.2))}}
  }
  for(const [trip,id] of [[none,null],[outing(),'step.there'],[outing({hours:['step']}),'step.there.hour'],[outing({},{from:'The Photographs'}),null]]){
    const v=visit(trip)
    v.run(8);assert.ok(!v.heard.some(id=>/there/.test(id)),'not at the first dial')
    v.dial(red+1);v.run(30);v.dial(red+2);v.run(60);v.dial(red+3);v.run(60)
    assert.deepEqual(v.heard.filter(id=>/there/.test(id)),id?[id]:[])
    assert.ok(v.heard.includes('step.further'),'the room goes on with its own')
  }
})

test('The Descent: one line, once the sentence is known, by what they said about the Earth',()=>{
  function visit({said,trip},steps=20){
    globalThis.window??=new EventTarget();globalThis.matchMedia??=()=>({matches:false})
    const heard=[],state={at:0,row:null,passes:0,stay:0,sounding:true,phase:0},rows=Array.from({length:40},(_,i)=>({id:'t'+i,channel:'HR1.0'+i,match:true,captioned:true,line:.8}))
    const sing={state,notes:new Map(),resting:false,turning:false,uncut:{at:null,pending:false},z:0,order:rows,caption:()=>'words',
      spot:id=>({side:1,x:0,z:-12-rows.findIndex(r=>r.id===id)*.2}),hush(_,then){then?.()},speak(){},wake(){},limit(){},hold(){},pin(){},carry(){},draft(){},write(){},drop(){},hang(){},refile(){},sort:()=>true}
    let left=0
    const node=()=>Object.assign(new EventTarget(),{style:{},append(){},setAttribute(){},focus(){},closest:()=>null,checked:false,hidden:false,value:''})
    const friend={walk:{said,trip},asking:null,get speaking(){return left>0},line:id=>lines[id].text,say(id){heard.push(id);said.add(id);left=4;return true},unsay(){},wave(){},hold(){},ask(){},dismiss(){},go(){},lead(){}}
    const was=globalThis.document;globalThis.document={createElement:node,body:was?.body}
    const things=new Map(),el=id=>things.get(id)??things.set(id,node()).get(id)
    const act=descent({friend,wings:{bank:{sing,stats:{mode:'sound',runs:0}}},el,reduced:false,record(){},walker:{pose:()=>me}}),me={x:.2,z:-11.2,yaw:0,still:2,busy:false}
    globalThis.document=was
    act.enter(true)
    for(let i=0;i<steps;i++){Object.assign(state,{at:i%40,row:rows[i%40],passes:0,stay:0});for(let t=0;t<3;t+=.05){left=Math.max(0,left-.05);state.stay+=.05;if(t>2)state.passes=1;act.update(.05,me)}}
    return heard.filter(id=>/there/.test(id))
  }
  assert.deepEqual(visit(none),[])
  assert.deepEqual(visit(outing(),4),[],'not before they have walked along the rail')
  for(const [earth,id] of [[true,'descent.there.seen'],[false,'descent.there.missed'],[null,'descent.there']])assert.deepEqual(visit(outing({},{earth}),40),[id])
  assert.deepEqual(visit(outing({calls:1}),40),['descent.there.seen'])
})

function vault({said,trip,outside},{active=null,arrival=2}={}){
  let clock=0
  const me={x:20,z:3.6,yaw:-Math.PI/2,pitch:0},log=[],rows=[['5862','An astronaut emerges from Eagle'],['5863','An astronaut emerges from Eagle'],['5866','An astronaut descends the ladder'],['5869','An astronaut on the Moon'],['5937','The lunar plain at Tranquility Base'],['5875','An astronaut with the flag and Eagle']]
    .map(([n,label])=>({id:'record-photo-as11-40-'+n,frame:'AS11-40-'+n,label,note:'Moonwalk · Magazine 40 S'}))
  const asked={rows,out:false,parted:false,settled:true,age:9,lone:-1,kept:-1,held:null,roll:null,first:-1,frames:rows.map(r=>r.frame),book:null,
    front(){},mark(){},gather:()=>[],chance:()=>.6,load:async()=>null,part:()=>null,
    // A print needs two seconds to come round the visitor, who looks to the east.
    at:()=>asked.out&&clock-asked.since>arrival?{x:21.4,y:1.6,z:3.6}:{x:19,y:1.6,z:3}}
  const wish={current:null,typing:false,get out(){return asked.out},hand(){},greet(){},reply:()=>true,say(){},async take(){},
    dismiss(){wish.current=null;asked.out=false;log.push(['dismiss'])},present(label,seats){wish.current={heard:label,seats};asked.out=true;asked.since=clock;log.push(['present',...seats.map(i=>rows[i]?.frame.slice(-4))]);return true}}
  let room='The Photographs',sounds=false
  const friend=createFriend({walker:{pose:()=>me,passable:()=>true,assist(){}},where:()=>room,running:()=>true,busy:()=>asked.out||sounds})
  // The walk of this visitor, with the outing they came from.
  if(trip.trips){friend.walk.trip.follow(outside);const s=outside.story;outside.story={...empty};friend.suspend(true);outside.story=s;friend.suspend(false)}
  for(const id of said)friend.walk.said.add(id)
  const visits={active}
  friend.add(photographs({friend,wish,walker:{pose:()=>me,passable:()=>true,assist(){}},camera:{},wings:{vault:{asked},name:()=>room},annex:{active:false},record(){},sounding:()=>sounds,visits,
    links:{stats:{playing:null},stop(){},cue:async()=>true},escort:{active:false,moving:false,visit(){}},el:()=>({checked:false,hidden:true})}))
  return {friend,visits,log,wish,rows,me,go(name){room=name},sound(v){sounds=v},run(seconds){for(let t=0;t<seconds;t+=1/30){clock+=1/30;friend.update(1/30,me)}},
    get said(){return [...friend.walk.said].filter(id=>/^photographs\.there/.test(id))}}
}

test('somebody who only flew Eagle has no dust on their boots, and was not out there',()=>{
  const flight=more=>{const v=shadow();v.run(2);v.go('The Descent');v.run(1);v.out();v.home(more);v.go('Shadow');v.outside.open=0;v.stand(-3,2);v.run(150);return v}
  const good=flight({done:['land'],today:{done:['land']}})
  assert.deepEqual(good.said,['after.flown'])
  assert.deepEqual(flight({}).said,[],'and whoever broke it off hears nothing')
  for(const v of [good,flight({})]){assert.equal(v.friend.walk.trip.been,false);assert.equal(v.friend.walk.trip.untold('descent'),false);assert.doesNotMatch(v.friend.walk.recap('Shadow'),/Moon/)}
  // They flew, climbed out and walked.
  const both=flight({prints:40,done:['land'],hours:['landed'],today:{steps:40,done:['land']}})
  assert.deepEqual(both.said,['after.flown','after.earth']);assert.equal(both.friend.walk.trip.left('Shadow'),false)
})

test('somebody who stood in a print and took no step has been there, and the next outing does not wipe it out',()=>{
  const v=shadow(),trip=v.friend.walk.trip,id='as11-40-5862'
  v.run(2);v.go('The Photographs');v.run(1);v.out(true);v.home({matched:[id]});v.go('Shadow');v.outside.open=0;v.stand(-3,2);v.run(9)
  assert.deepEqual(v.said,['after.through']);assert.equal(trip.walked,false)
  // Whoever pressed the button there walked into no print.
  const w=shadow();w.run(2);w.go('The Photographs');w.run(1);w.out();w.home({prints:30,today:{steps:30}});w.go('Shadow');w.outside.open=0;w.stand(-3,2);w.run(9);assert.deepEqual(w.said,['after.steps'])
  assert.equal(trip.been,true);assert.ok(trip.untold('photographs'));assert.match(v.friend.walk.recap('Shadow'),/You also went out to the Moon, without me/)
  // There were no footprints yet. So nobody has smoothed them out.
  v.run(60);v.out();v.home({prints:30,today:{steps:30}});v.run(9)
  assert.ok(trip.matched(id));assert.match(v.friend.walk.recap('Shadow'),/twice/)
  assert.equal(v.said.filter(s=>s==='after.through').length,1);assert.equal(v.said.at(-1),'after.steps')
  // Now they have, and the companion was not told.
  v.outside.story.prints=0;assert.equal(trip.been,false);assert.equal(trip.untold('photographs'),false)
  v.out();assert.deepEqual(trip.frames,[]);assert.ok(!v.friend.walk.said.has('after.through'))
})

test('The Photographs: the prints they stood in come off the wall, once, after the room has asked its question',()=>{
  const v=vault(outing({matched:['as11-40-5862','as11-40-5863','as11-40-5866','as11-40-5869']}))
  v.run(4);assert.equal(v.friend.asking.id,'photographs.word');v.run(30)
  assert.deepEqual(v.log,[],'not over an open question')
  v.friend.answer(false);v.run(16)
  assert.deepEqual(v.log[0],['present','5863','5866','5869'],'the last three')
  assert.deepEqual(v.said,['photographs.there.these'])
  v.run(20);assert.deepEqual(v.log.at(-1),['dismiss']);assert.equal(v.friend.claim.radio,undefined)
  v.run(120);assert.equal(v.log.length,2);assert.equal(v.said.length,1)
  // Whoever is alone, or was never there, sees nothing of it.
  const other=vault(none);other.run(4);other.friend.answer(false);other.run(90);assert.deepEqual(other.log,[]);assert.deepEqual(other.said,[])
})

test('The Photographs: nothing is said about prints that are still on their way',()=>{
  // How long after the prints have left the wall the line comes.
  const wait=o=>{
    const v=vault(outing({matched:['as11-40-5862']}),o);v.run(4);v.friend.answer(false)
    let out=0,t=0
    while(!v.said.length&&t<60){v.run(.1);t+=.1;if(v.wish.out)out+=.1}
    return out
  }
  assert.ok(Math.abs(wait({arrival:3})-3.5)<.3);assert.ok(wait({arrival:5})>5.3)
  // Some may never get there. The room does not wait for ever.
  const slow=wait({arrival:1e3});assert.ok(slow>8.8&&slow<9.6,String(slow))
  // Somebody who walks off before they arrive is shown them once more, and then left in peace.
  const off=vault(outing({matched:['as11-40-5862']}),{arrival:1e3});off.run(4);off.friend.answer(false)
  for(let n=0;n<5;n++){for(let t=0;t<40&&!off.wish.out;t++)off.run(1);if(off.wish.out)off.wish.dismiss();off.run(1)}
  assert.equal(off.log.filter(([what])=>what==='present').length,2);assert.deepEqual(off.said,[])
  assert.equal(off.friend.claim.radio,undefined,'and the room is free again')
})

test('The Photographs: in front of such a print, or of the ground, there is one line and no show',()=>{
  const hit=i=>({photo:true,index:i})
  const stood=vault(outing({matched:['as11-40-5863']}),{active:hit(1)});stood.run(4);stood.friend.answer(false);stood.run(40)
  assert.deepEqual(stood.said,['photographs.there']);assert.deepEqual(stood.log,[])
  const ground=vault(outing(),{active:hit(4)});ground.run(4);ground.friend.answer(false);ground.run(40)
  assert.deepEqual(ground.said,['photographs.there.ground'])
  const flag=vault(outing(),{active:hit(5)});flag.run(4);flag.friend.answer(false);flag.run(90);assert.deepEqual(flag.said,[])
  // Nobody talks over a tape that belongs to the print.
  const loud=vault(outing(),{active:hit(4)});loud.run(4);loud.friend.answer(false);loud.sound(true);loud.run(40);assert.deepEqual(loud.said,[])
  // One print alone is one print.
  const one=vault(outing({matched:['as11-40-5862']}));one.run(4);one.friend.answer(false);one.run(30);assert.deepEqual([one.log[0],one.said],[['present','5862'],['photographs.there']])
  // They leave while the prints are out: the room takes them back.
  const gone=vault(outing({matched:['as11-40-5862']}));gone.run(4);gone.friend.answer(false);gone.run(18);assert.equal(gone.log.length,1);gone.go('Shadow');gone.run(1);assert.deepEqual(gone.log.at(-1),['dismiss'])
  assert.ok(terrain({frame:'AS11-40-5937',label:'The lunar plain at Tranquility Base',note:'Moonwalk · x'}))
  for(const row of [null,{frame:'AS11-44-6565',label:'The lunar surface',note:'Lunar orbit'},{frame:'AS11-45-6704',label:'Lunar soil',note:'Moonwalk'},{frame:'AS11-40-5875',label:'An astronaut with the flag and Eagle',note:'Moonwalk'}])assert.ok(!terrain(row))
})

test('Investigations: the alarm comes first, then one line for somebody who knows how it ended',async()=>{
  function visit({said,trip,outside}){
    const me={x:0,z:18,yaw:0,pitch:0},spoken=[]
    const stage=new Proxy({free:true,sealed:true,heard:0,carrying:false,clock:0,met:null,reveal:0,marks:new Proxy({},{get:()=>()=>{}})},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)})
    const friend=createFriend({walker:{pose:()=>me,passable:()=>true},where:()=>'Twenty-three seconds',running:()=>true,record:(kind,id)=>{if(kind==='friend')spoken.push(id)}})
    if(trip.trips){friend.walk.trip.follow(outside);const s=outside.story;outside.story={...empty};friend.suspend(true);outside.story=s;friend.suspend(false)}
    const act=friend.add(investigations({friend,annex:{stage,name:'Twenty-three seconds'},record(){},read:async()=>new ArrayBuffer(0),audio:{source:()=>({})},ctx:null}))
    return {friend,spoken,act,stage,run(s){for(let t=0;t<s;t+=.05)friend.update(.05,me)}}
  }
  const v=visit(outing());v.run(3)
  assert.equal(v.friend.asking.id,'call.offer');v.run(5);assert.ok(!v.spoken.includes('call.there'))
  v.friend.answer(false);v.run(40)
  assert.equal(v.spoken.filter(id=>id==='call.there').length,1)
  const other=visit(none);other.run(3);other.friend.answer(false);other.run(60);assert.ok(!other.spoken.includes('call.there'))
})

// Somebody who was told to walk into it walked past an easel that was not ready, twice.
test('the companion says “walk into it” when the picture is there and leads somewhere, and not before',()=>{
  const play=({letter,moving=false})=>{
    const s=shadow(),escort={moving};let there=false;const {friend}=s,outside=Object.assign(s.outside,{letter,done:'',snapshot:()=>({state:'loading'})})
    const act=inShadow({T,scene:new T.Group(),friend,audio:{},ctx:{},read:async()=>new ArrayBuffer(0),record(){},outside,escort,easel:()=>there,walker:{pose:()=>s.me},room:{objects:{look:{near:false,found:false}}},wings:{},camera:new T.PerspectiveCamera(),running:()=>true})
    friend.add(act);return {...s,act,escort,come(){there=true},get said(){return s.said.filter(id=>/^shadow/.test(id))}}
  }
  for(const [letter,id] of [[{id:'for-you',from:''},'letter'],[{id:'for-you',from:'plan'},'plan'],[{id:'as11-40-5903',from:'plan',scan:true},'chosen'],[{id:'as11-40-5903',from:'',scan:true,tour:{stops:[]}},'tour']]){
    const v=play({letter});v.run(12);assert.deepEqual(v.said,[`shadow.${id}.soon`]);assert.equal(v.act.hint(),lines[`shadow.${id}.soon`].text)
    v.come();v.run(3);assert.deepEqual(v.said,[`shadow.${id}.soon`,'shadow.there']);v.run(20);assert.equal(v.said.filter(t=>t==='shadow.there').length,1);assert.equal(v.act.hint(),lines['shadow.'+id].text)
    // It is there from the first moment, as on every later visit.
    const w=play({letter});w.come();w.run(12);assert.deepEqual(w.said,['shadow.'+id])
  }
  // Before the large one, once it is open, whoever does not know where to go is sent in.
  const near=play({letter:null});near.outside.open=1;assert.equal(near.act.hint(),lines['door.stood'].text);near.outside.open=0;assert.notEqual(near.act.hint(),lines['door.stood'].text)
  for(const id of ['letter','plan','chosen','tour'])assert.doesNotMatch(lines[`shadow.${id}.soon`].text,/walk (?:in|on into)|step in/i)
  // The sign on the easel tells of a picture that will never come.
  const v=play({letter:{id:'for-you',from:'',state:'failed'}});v.run(12);assert.ok(!v.said.some(id=>/soon|there/.test(id)))
})
