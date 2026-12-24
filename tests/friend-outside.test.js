import test from 'node:test'
import assert from 'node:assert/strict'
import {createFriend} from '../walk/friend.js'
import {tidy,since,personal,tripMemory} from '../walk/friend-trip.js'
import {lines} from '../walk/friend-lines.js'
import outside,{rules,replies,notice} from '../walk/lines-outside.js'
import {quoted,reviewed,question,keepsakes,recall} from '../walk/friend-voice.js'
import {hours,kept,today,twilight} from '../walk/moon/hours.js'
import {print,HATCH,STEP,INSIDE,LIFTOFF,LANDING,GRAVITY,time} from '../walk/moon/frame.js'
import {sky} from '../walk/moon/ephemeris.js'
import {poses,portrait} from '../walk/moon/poses.js'
import {TASKS} from '../walk/moon/checklist.js'
import {range} from '../walk/moon/throw.js'
import {PLACE as drum,TIMES as set} from '../walk/moon/seismometer.js'
import {PLACE as mirror,TIMES as aimed} from '../walk/moon/reflector.js'
import {mapped} from '../walk/moon/ground.js'

const LIGHT=299792.458,hour=id=>hours.find(h=>h.id===id).t
const empty={trips:0,prints:0,matched:[],hours:[],labels:[],calls:0,pictures:0,done:[],best:{}}
// A call as walk/moon/scenes.js makes it.
const call=(clock,{n=1,metres=6,light=false,...story}={})=>{
  const km=sky(clock).earth.km
  return {call:{n,way:km/LIGHT,km},light,look:{hour:null,clock,near:null,match:null,metres,holding:false,done:0},story:{...empty,calls:n,prints:30,...story}}
}
const rule=id=>rules.find(r=>r.id===id)
// Every moment from which somebody might call: all hours and places.
const minutes=Array.from({length:Math.floor((LIFTOFF+300-hour('landed'))/15)},(_,i)=>hour('landed')+i*15)
const when=(id,more)=>minutes.filter(t=>{const reply=replies(new Set(rules.map(r=>r.id).filter(q=>q!==id&&q!=='outside.here')));return reply(call(t,more)).id===id})
const all=(times,test,id)=>{assert.ok(times.length,id+' is never said');for(const t of times)assert.ok(test(t),id+' at '+print(t))}

test('each line for the Moon has its moment, and no moment is without a line',()=>{
  const ids=Object.keys(outside.lines).filter(id=>id.startsWith('outside.'))
  assert.deepEqual(rules.map(r=>r.id).sort(),ids.filter(id=>id!=='outside.alone').sort())
  for(const r of rules)assert.ok(['first','now','place','you','next','here'].includes(r.kind),r.id)
  // The same sentences go to the voice service. Nothing private is among them, and no words of 1969.
  for(const id of ids)assert.equal(reviewed(id)?.text,quoted(outside.lines[id].text)?undefined:outside.lines[id].text)
  for(const id of ids)assert.equal(lines[id],outside.lines[id])
  const said=replies()
  for(const t of minutes)assert.ok(said(call(t)).text)
})

test('the first call is about the delay, with the seconds of that hour',()=>{
  for(const {t} of hours){
    const {id,text,source}=replies()(call(t)),way=sky(t).earth.km/LIGHT
    assert.equal(id,'outside.first')
    assert.ok(text.includes(way.toFixed(1)+' seconds after you called'),text)
    assert.ok(source.length>3)
  }
  // Without a distance it is still true.
  assert.equal(replies()({}).text,lines['outside.first'].text)
  // Everything was forgotten straight after it. Then the next call is the first one again.
  const said=new Set(),reply=replies(said)
  reply(call(hour('door')));said.clear();assert.equal(reply(call(hour('door'))).id,'outside.first')
  assert.ok(sky(LANDING).earth.km/LIGHT>1&&sky(LIFTOFF).earth.km/LIGHT>1)
})

test('nothing is said twice before all that fits has been said, and never twice in a row',()=>{
  for(const {id:name,t} of hours){
    const reply=replies(),said=[]
    for(let n=1;n<=60;n++){
      const next=reply(call(t+n*4,{n}))
      assert.notEqual(next.id,said.at(-1),name)
      said.push(next.id)
    }
    const again=said.findIndex((id,i)=>said.indexOf(id)<i),first=said.slice(0,again)
    assert.ok(first.length>=14,name+' has only '+first.length+' answers')
    // What came later belongs to a minute that had not begun.
    const open=rules.filter(r=>!first.includes(r.id)&&r.kind!=='now').map(r=>r.id)
    for(const id of open)assert.ok(!when(id).includes(minutes.find(m=>m>=t+again*4)),name+' repeats although '+id+' was open')
  }
})

test('whoever turns the clock on to today hears of today, and of nothing that is over',()=>{
  const reply=replies(),said=[],about=q=>({...q,look:{...q.look,hour:'now',clock:Math.round(today.t)}})
  for(let n=1;n<=60;n++)said.push(reply(about(call(hour('door'),{n}))).id)
  assert.deepEqual(said.slice(0,2),['outside.first','outside.today'])
  // The Sun is somewhere else, or not there at all. The tapes are over, and so is the walk.
  for(const id of ['shadows','stars','crater','flag','clock','houston','america','atlantic','pacific','inside','words','hark','washington','wish','leaving'])assert.ok(!said.includes('outside.'+id),id)
  for(const id of ['left','mirror','size','weight','jump','pins'])assert.ok(said.includes('outside.'+id),id)
  assert.ok(!when('outside.today').length,'and not while the crew is there')
  const news=since(tidy(null),tidy({...empty,prints:50,hours:['before','now']})),first=notice(news)
  assert.equal(first.id,'after.today');assert.equal(notice(news,{said:new Set(['after.today'])}).id,'after.last')
  assert.ok(today.t/3600>5e5,'half a million hours')
})

test('at night the friend says where the light comes from, and at the next sunset who is ahead',t=>{
  const answers=clock=>{const reply=replies(),call0=call(hour('door'));return Array.from({length:4},(_,n)=>reply({...call0,call:{...call0.call,n:n+1},look:{...call0.look,hour:'now',clock:Math.round(clock)}}).id)}
  t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,23,2)});assert.ok(!answers(today.t).includes('outside.night'),'by day')
  assert.deepEqual(answers(twilight().from+600).slice(0,2),['outside.first','outside.ahead'])
  t.mock.timers.setTime(Date.UTC(2027,0,5));assert.deepEqual(answers(today.t).slice(0,3),['outside.first','outside.today','outside.night'])
  assert.ok(!when('outside.ahead').length&&!when('outside.night').length,'and not while the crew is there')
})

test('the answers take turns between the place, the visitor and what is next',()=>{
  const reply=replies(),kinds=[]
  for(let n=1;n<=7;n++)kinds.push(rule(reply(call(hour('door'),{n})).id).kind)
  assert.deepEqual(kinds,['first','place','you','next','place','you','next'])
  // What passes in a minute goes first.
  const now=replies(new Set(['outside.first']))
  assert.equal(now(call(hour('step')+10)).id,'outside.hark')
  assert.equal(now(call(hour('washington')+20)).id,'outside.washington')
  assert.equal(now(call(hour('wish')+30)).id,'outside.wish')
  assert.equal(now(call(hour('before')+60)).id,'outside.leaving')
})

test('every line is true whenever it is said',()=>{
  const at=(h,m,s)=>time(h,m,s),face=t=>sky(t).earth
  // Degrees between a town and the middle of the disc, and the height of the Sun there.
  const rad=Math.PI/180,apart=(a,b,c,d)=>Math.acos(Math.sin(a*rad)*Math.sin(c*rad)+Math.cos(a*rad)*Math.cos(c*rad)*Math.cos((b-d)*rad))/rad
  const seen=(t,lat,lon)=>apart(lat,lon,face(t).latitude,face(t).longitude)<88,light=(t,lat,lon)=>90-apart(lat,lon,face(t).season,face(t).noon)
  const houston=[29.76,-95.37],south=[[-3.1,-60],[-12.05,-77.05],[-16.5,-68.15],[-33.45,-70.67]],lagos=[6.5,3.4],nairobi=[-1.3,36.8],hawaii=[21.3,-157.9]
  all(when('outside.hark'),t=>t<STEP+10&&STEP+10-t<60,'outside.hark')
  all(when('outside.words'),t=>t>STEP&&t<at(109,57,24),'outside.words')
  all(when('outside.wish'),t=>t>=at(111,24,39)&&t<at(111,27,20),'outside.wish')
  assert.equal(replies(new Set(['outside.first']))(call(at(111,25),{done:['wish']})).id==='outside.wish',false,'they have jumped already')
  all(when('outside.washington'),t=>t>=hour('washington')&&t<at(110,18,30),'outside.washington')
  all(when('outside.leaving'),t=>LIFTOFF-t>0&&LIFTOFF-t<160,'outside.leaving')
  all(when('outside.left'),t=>t>LIFTOFF,'outside.left')
  all(when('outside.inside'),t=>t>INSIDE&&t<LIFTOFF,'outside.inside')
  all(when('outside.flag'),t=>t>at(110,9,40)&&t<LIFTOFF,'outside.flag')
  all(when('outside.mirror'),t=>t>=aimed.down,'outside.mirror')
  all(when('outside.instrument'),t=>t>=set.down,'outside.instrument')
  assert.ok(drum.z>15&&mirror.z>15&&Math.abs(mirror.x)<5,'both stand south of Eagle')
  all(when('outside.houston'),t=>seen(t,...houston)&&light(t,...houston)<-6,'outside.houston')
  // Manaus, Lima, La Paz and Santiago, by the Sun over each of them.
  all(when('outside.america'),t=>south.every(p=>{const h=12+(p[1]-face(t).noon)/15;return seen(t,...p)&&light(t,...p)>0&&h>14.5&&h<18}),'outside.america')
  all(when('outside.pacific'),t=>face(t).longitude<-120||face(t).longitude>150,'outside.pacific')
  all(when('outside.pacific'),t=>seen(t,...hawaii)&&!seen(t,...nairobi),'outside.pacific')
  // The middle of the disc lies west of the coast. The Sun sets over Lagos.
  all(when('outside.atlantic'),t=>face(t).longitude>-20&&face(t).longitude<0&&face(t).latitude<0&&seen(t,...lagos)&&light(t,...lagos)>-1&&light(t,...lagos)<9,'outside.atlantic')
  all(when('outside.clock'),t=>t<hour('before')&&apart(face(t).latitude,face(t).longitude,face(hour('before')).latitude,face(hour('before')).longitude)>40,'outside.clock')
  assert.ok(!when('outside.clock',{hours:['before']}).length)
  // The Sun is behind whoever looks at the Earth, and the Earth stands high.
  for(const t of minutes){
    const {sun,earth}=sky(t)
    assert.ok(Math.abs(Math.abs(sun.azimuth-earth.azimuth)-180)<7,'shadows point to the Earth')
    assert.ok(earth.azimuth>268&&earth.azimuth<278&&Math.abs(earth.elevation/90-2/3)<.02)
    assert.ok(earth.width/.5181>3.5&&earth.width/.5181<3.75,'nearly four times')
    // Ten years on foot, at four kilometres and a half an hour.
    assert.ok(Math.abs(earth.km/4.4/24/365.25-10)<.12)
  }
  assert.ok(Math.abs(9.81/GRAVITY-6)<.06)
  assert.ok(when('outside.bright').every(t=>t>at(103,22,30)))
  // Two prints of the Earth, a few steps east of Eagle.
  for(const id of ['as11-40-5923','as11-40-5924']){
    const p=poses.find(p=>p.id===id).position
    assert.ok(p[0]>4&&p[0]<8&&Math.abs(p[2])<3,id)
    assert.ok(!when('outside.picture',{matched:[id]}).length)
    // Before the second in which it was taken there is no pin to look for.
    assert.ok(when('outside.picture').length&&when('outside.picture').every(t=>t>=poses.find(p=>p.id===id).t),id)
  }
  // The crater one of them ran to, seen against the Sun.
  const west=mapped.find(c=>c.name==='Little West')
  assert.ok(west.x>65&&west.x<78&&Math.abs(Math.atan2(west.x,-west.z)*180/Math.PI-sky(hour('wish')).sun.azimuth)<8)
  assert.ok(!when('outside.crater',{metres:40}).length&&!when('outside.crater',{done:['crater']}).length)
  assert.ok(!when('outside.far').length&&when('outside.far',{metres:60}).length&&when('outside.further',{metres:200}).length)
  // Only for somebody who did it.
  for(const [id,more] of [['outside.matched',{matched:['as11-40-5862']}],['outside.thrown',{best:{stone:12}}],['outside.flown',{done:['land']}],['outside.light',{light:true}]]){
    assert.ok(!when(id).length,id);assert.ok(when(id,more).length,id)
  }
  for(const [id,more] of [['outside.pins',{matched:['as11-40-5862']}],['outside.stone',{best:{stone:12}}],['outside.jump',{best:{leap:2}}],['outside.instrument',{done:['quake']}]]){
    assert.ok(when(id).length,id);assert.ok(!when(id,more).length,id)
  }
})

test('the hours and tasks written down here are those of the Moon',()=>{
  const ids=new Set(hours.map(h=>h.id)),tasks=new Set(TASKS.map(t=>t.id))
  for(const id of ['landed','step','before'])assert.ok(ids.has(id),id)
  for(const id of ['wish','quake','crater'])assert.ok(tasks.has(id),id)
  assert.ok(hour('landed')<HATCH,'nobody had opened the hatch')
  // The sentence and the call from Washington are on tapes that were kept.
  for(const t of [time(109,24,24),time(110,16,30),time(111,24,39)])assert.ok(kept.some(([a,b])=>t>a&&t<b),print(t))
  assert.equal(portrait.id,'as11-40-5903')
})

test('no line promises a recording that the museum does not have',()=>{
  for(const [id,{text}] of Object.entries(outside.lines))
    assert.doesNotMatch(text,/magnificent|desolation|plaque|core tube|raise the flag|small step|giant leap/i,id)
})

test('a story with strange values does no harm',()=>{
  const odd=[null,undefined,NaN,Infinity,-Infinity,-3,0,1e300,'12','',true,[],{},[null],{x:1},()=>1,Symbol('x')]
  const keys=['trips','prints','matched','hours','labels','calls','pictures','done','best','today']
  const clean=text=>assert.doesNotMatch(String(text),/NaN|undefined|null|Infinity|\[object|e\+/,text)
  let n=0
  for(const v of odd){
    for(const key of keys){
      const story={...empty,[key]:v},t=tidy(story)
      assert.deepEqual(tidy(t),t,'tidying twice changes nothing')
      for(const q of [{call:{way:1.28,km:384000},story,look:{clock:397000,metres:3}},{call:v,story,look:v},v]){
        const reply=replies()
        for(let i=0;i<4;i++){const r=reply(q);clean(r.text);assert.ok(r.text.length>8);n++}
      }
      const line=notice(since(tidy(null),t),{rooms:[]})
      if(line)clean(line.text)
      const memory=tripMemory();memory.follow({story});memory.leave('Shadow');memory.back(1);memory.forget()
      assert.ok(memory.trips===0)
    }
    for(const part of [{best:{leap:v,stone:v}},{today:{leap:v,steps:v,early:v,done:v,stone:v}},{today:{stone:{metres:v,home:v}}},{today:{stone:{metres:40,home:v}}}]){
      const line=notice(since(tidy(null),tidy({...empty,prints:20,...part})),{rooms:[]})
      if(line)clean(line.text)
      const reply=replies();for(let i=0;i<20;i++)clean(reply(call(397000,part)).text)
    }
  }
  assert.ok(n>500)
  assert.deepEqual(tidy({matched:['as11-40-5862','as11-40-5862','<b>','A'.repeat(90),7]}).matched,['as11-40-5862'])
})

test('one thing is noticed after an outing, the rarest first, and only what was new',()=>{
  const news=story=>since(tidy(null),tidy({...empty,prints:200,...story}))
  const full={hours:['landed','step','before'],matched:['as11-40-5862','as11-40-5863'],calls:2,pictures:3,
    today:{leap:2.6,steps:200,early:40,done:['land','wish','crater','quake'],stone:{metres:41,home:8.4}}}
  const said=new Set(),told=[]
  for(let i=0;i<20;i++){const l=notice(news(full),{said,rooms:[],from:'The Photographs'});if(!l)break;said.add(l.id);told.push(l.id)}
  assert.deepEqual(told,['after.flown','after.wish','after.hatch','after.through','after.crater','after.stood','after.quake','after.stone','after.last','after.step','after.leap','after.call','after.pictures'])
  const only=(story,o)=>notice(news(story),o)
  assert.match(only({today:{stone:{metres:41.4,home:8.4}}}).text,/flew 41 metres.*after about 8\./)
  assert.doesNotMatch(only({best:{stone:30}}).text,/about/,'a record without its other half gives no second number')
  assert.equal(only({today:{stone:{metres:3,home:1}},hours:['door']}),null,'a stone that was dropped')
  assert.match(only({today:{leap:2.6}}).text,/2\.6 seconds.*over in 0\.4/)
  assert.match(only({matched:['as11-40-5862','as11-40-5863','as11-40-5866']}).text,/where 3 of our photographs/)
  assert.equal(only({matched:['as11-40-5862']}).text,lines['after.stood'].text)
  // Whoever walked into one print stood in that one anyway.
  assert.equal(only({matched:['as11-40-5862']},{from:'The Photographs'}).id,'after.through')
  assert.match(only({hours:['landed'],today:{early:30}}).text,/footprints.*opened the hatch/)
  assert.equal(only({hours:['landed']}).text,lines['after.hatch'].text)
  assert.equal(only({hours:['step']},{rooms:['The First Step']}),null)
  assert.match(only({today:{steps:63}}).text,/about 60 steps/)
  assert.equal(only({}).text,lines['after.steps'].text)
  // Whoever looked at things and heard the radio on the way has still just walked.
  assert.equal(only({labels:['ladder','pad'],today:{steps:63,done:['label','radio']}}).id,'after.steps')
  for(const more of [{today:{done:['word']}},{done:['liftoff']},{today:{leap:1.2,done:['leap']}},{today:{stone:{metres:3,home:1},done:['stone']}}])assert.equal(only(more),null,JSON.stringify(more))
  assert.equal(notice(since(tidy(null),tidy(empty))),null)
  assert.equal(notice(null),null)
})

test('the same throw and the same jump at home are worked out, not guessed',()=>{
  // From the hand, a sixth would be wrong. walk/moon/throw.js knows both.
  const moon=range(9,.6,1.5),home=range(9,.6,1.5,9.81)
  assert.ok(home/moon>1/6*1.05&&home<moon)
  const line=notice(since(tidy(null),tidy({...empty,prints:20,today:{stone:{metres:moon,home}}})))
  assert.ok(line.text.includes(Math.round(moon)+' metres')&&line.text.includes('about '+Math.round(home)+'.'),line.text)
  // The same push off the ground: the time in the air shrinks with the weight.
  assert.match(notice(since(tidy(null),tidy({...empty,prints:20,today:{leap:3}}))).text,new RegExp('in '+(3*GRAVITY/9.81).toFixed(1).replace('.','\\.')+'\\.'))
  // Somebody at home can never throw farther than out there.
  assert.equal(tidy({today:{stone:{metres:5,home:9}}}).today.stone,null)
})

test('only what happened since the last time is news, and old records are not',()=>{
  const outing={story:null,trips:0},said=new Set(),trip=tripMemory(said)
  trip.follow(outing)
  assert.equal(trip.traces,0,'nothing is known before it is loaded')
  // Footprints and records of an earlier visit.
  outing.story={...empty,prints:300,done:['leap','stone','wish'],best:{leap:3.1,stone:50}}
  assert.equal(trip.traces,300);assert.equal(trip.been,false)
  trip.leave('Shadow');assert.ok(trip.away);assert.equal(trip.traces,0)
  outing.story={...outing.story,prints:360,trips:1,hours:['step'],matched:['as11-40-5863']}
  trip.back(12)
  assert.equal(trip.at,12);assert.equal(trip.from,'Shadow');assert.equal(trip.away,false)
  assert.deepEqual(trip.news.done,[]);assert.deepEqual(trip.news.best,{leap:0,stone:0})
  assert.deepEqual(trip.news.matched,['as11-40-5863']);assert.equal(trip.news.prints,60)
  assert.ok(trip.been&&trip.hour('step')&&trip.matched('as11-40-5863')&&trip.left('Shadow')&&!trip.left('The Photographs'))
  // The second outing tells nothing of the first.
  trip.leave('The Photographs')
  outing.story={...outing.story,prints:380,trips:2,best:{leap:3.4,stone:50},calls:1}
  trip.back(200)
  assert.deepEqual(trip.news.hours,[]);assert.equal(trip.news.best.leap,3.4);assert.equal(trip.news.calls,1)
  assert.equal(trip.earth,true,'whoever calls has looked up');assert.equal(trip.trips,2)
  assert.deepEqual(trip.frames,['as11-40-5863'])
  // In the middle of an outing the records of earlier visits stay out of it.
  assert.deepEqual(trip.known(outing.story).done,[])
  assert.equal(trip.back(300),undefined);assert.equal(trip.trips,2,'coming back twice counts once')
})

test('smoothing out the footprints forgets the outing and what was said about it',()=>{
  const outing={story:{...empty,prints:40,trips:1},trips:1},said=new Set(['shadow.come','after.stood','outside.first','photographs.there','descent.there.seen','door.stood']),trip=tripMemory(said)
  trip.follow(outing);trip.leave('Shadow');outing.story={...outing.story,prints:90,calls:1,hours:['step'],matched:['as11-40-5863']};trip.back()
  assert.ok(trip.been&&!trip.untold('photographs')&&trip.untold('step'))
  outing.story={...outing.story,prints:0,done:[],best:{}}
  assert.equal(trip.been,false,'the prints are gone at once')
  trip.forget()
  assert.deepEqual([...said],['shadow.come','door.stood'])
  assert.deepEqual([trip.trips,trip.been,trip.earth,trip.frames,trip.hour('step'),trip.left('Shadow')],[0,false,null,[],false,false])
  // They go again. Only the new outing counts.
  trip.leave('Shadow');outing.story={...outing.story,prints:12,calls:1};trip.back(5)
  assert.equal(trip.news.calls,0);assert.equal(trip.earth,null);assert.equal(trip.trips,1);assert.ok(trip.untold('photographs'))
  // The button is on the page outside as well. The companion hears of it later.
  outing.story={...outing.story,prints:0};trip.leave('Shadow')
  assert.equal(trip.trips,0)
  for(const id of Object.keys(lines))assert.equal(personal(id),/^(?:outside|after)\.|\.there(?:\.|$)/.test(id),id)
})

test('what is known from an earlier visit is written here and never sent',()=>{
  const secret=Object.keys(lines).filter(id=>lines[id].private)
  assert.deepEqual(secret.sort(),['door.prints','photographs.before','photographs.riddle.all'])
  for(const id of secret){assert.equal(reviewed(id),null);assert.equal(question(id),'question')}
  const c=company();c.run(1)
  for(const id of [...secret,'after.wish'])c.friend.walk.said.add(id)
  const sent=JSON.stringify(keepsakes(c.friend.walk,'Shadow'))
  for(const id of secret)assert.ok(!sent.includes(id))
  assert.deepEqual(recall({said:secret}).said,[])
  // With the voice on, the page writes such a line and gives the voice nothing.
  const spoken=[],v=company({live:()=>'listening',speak:id=>!!reviewed(id)&&(spoken.push(id),true)});v.run(1)
  v.friend.say('door.prints');v.run(.2)
  assert.deepEqual(spoken,[]);assert.equal(v.shown.at(-1)[0],lines['door.prints'].text)
  v.run(12);v.friend.say('after.wish');v.run(.2)
  assert.deepEqual(spoken,['after.wish'])
  // The friend never says whose footprints they are.
  assert.match(lines['door.prints'].text,/Maybe/);assert.equal(lines['door.prints'].sure,false,'and trembles, because it does not know');assert.doesNotMatch(lines['door.prints'].text,/your footprints/i)
})

function company(options={}){
  const pose={x:0,z:0,yaw:0,pitch:0},shown=[],spots=[]
  let room='Shadow',on=true
  const friend=createFriend({walker:{pose:()=>pose,passable:()=>true},where:()=>room,running:()=>true,enabled:()=>on,
    show:(text,sure)=>shown.push([text,sure]),
    body:{prints(){},reveal(){},wave(){},gesture(){},update(_,o){spots.push(o)},lit:1},...options})
  return {friend,pose,shown,spots,go(name){room=name},alone(v){on=!v},
    run(seconds,dt=.05){for(let t=0;t<seconds-1e-9;t+=dt)friend.update(dt,pose)}}
}

test('the friend answers from home: with its own words, softly when asked to be quiet, and not at all for somebody alone',()=>{
  const c=company(),outing={story:{...empty},trips:0},{friend}=c
  friend.walk.trip.follow(outing);c.run(2)
  friend.say('shadow.come');c.run(.2);assert.ok(friend.speaking)
  friend.suspend(true)
  assert.equal(friend.saying,null,'nothing stays on the page');assert.equal(friend.asking,null)
  assert.equal(friend.say('shadow.come'),false);assert.equal(friend.ask({id:'q',text:'?'}),false)
  const first=friend.called(call(hour('door')))
  assert.equal(first.id,'outside.first');assert.ok(first.hold>=3.6);assert.equal(first.title,undefined)
  assert.ok(friend.walk.said.has('outside.first'))
  assert.equal(c.shown.at(-1)[0],'','the page shows the answer on the Moon, not in the museum')
  const lamp=friend.called(call(hour('door'),{n:2}))
  assert.equal(lamp.id,'outside.light','it waits in the room behind the frame')
  friend.hush()
  assert.deepEqual([1,2,3].map(()=>friend.called(call(hour('door'))).id),['outside.here','outside.first','outside.here'])
  c.alone(true)
  const nobody=friend.called(call(hour('door')))
  assert.deepEqual([nobody.id,nobody.title],['outside.alone','The Earth'])
  assert.doesNotMatch(nobody.text,/\bI\b|I’m/)
  assert.ok(friend.called(null).text)
})

test('somebody who comes home can ask the friend about it',()=>{
  const c=company(),outing={story:{...empty},trips:0},{friend}=c,said=id=>lines[id].text
  friend.walk.trip.follow(outing);c.run(2)
  const about={'after.where':['Where were you?','Were you with me out there?','Why didn’t you come with me?','Why don’t you come along?','Why did you not come with me?'],
    'after.late':['Why did you answer so late?','Why was your voice so strange?'],
    'after.kept':['Did you miss me?','I’m back','Hey, I’m home again','What did you do while I was gone?'],
    'after.see':['Did you see me?','Could you see me out there?','Did you see me jump?'],
    'after.unheard':['Did you hear me?'],'after.prints':['Are my footprints still there?','Are our tracks still out there?','Did I leave footprints?'],'after.smooth':['Smooth out my footprints','How do I erase my footprints?'],
    'after.real':['Was that real?','Was that the real Moon?','Is the ground out there real?','Was I really on the Moon?']}
  // None of this is answered for somebody who has not been there.
  for(const [id,asked] of Object.entries(about))for(const q of asked)assert.notEqual(friend.hear(q),said(id),q)
  assert.equal(friend.hear('Have you ever been to the Moon?'),said('moon.never'))
  assert.equal(friend.hear('Were you there?'),said('moon.never'))
  friend.suspend(true);Object.assign(outing,{trips:1,story:{...empty,prints:70,trips:1}});friend.suspend(false)
  for(const [id,asked] of Object.entries(about))for(const q of asked)assert.equal(friend.hear(q),said(id),q)
  assert.equal(friend.hear('Were you there?'),said('after.where'))
  friend.suspend(true);Object.assign(outing,{trips:2,story:{...empty,prints:90,trips:2,calls:1}});friend.suspend(false)
  assert.equal(friend.hear('Did you hear me call?'),said('after.heard'));assert.equal(friend.hear('Did you hear me?'),said('after.heard'))
  // What the museum knows about its visitors is another question, and stays one.
  assert.match(friend.hear('Can you see me?'),/I can’t see you and I’m not listening/)
  // Somebody who only flew was away as well, and left no footprints.
  const f=company(),flight={story:{...empty},trips:0};f.friend.walk.trip.follow(flight);f.run(1)
  f.friend.suspend(true);Object.assign(flight,{trips:1,story:{...empty,trips:1,done:['land'],today:{done:['land']}}});f.friend.suspend(false)
  assert.equal(f.friend.hear('Where were you?'),said('after.where'));assert.equal(f.friend.hear('Did you hear me?'),said('after.unheard'))
  for(const id of ['after.prints','after.smooth'])for(const q of about[id])assert.notEqual(f.friend.hear(q),said(id),q)
  // Forgotten is forgotten.
  Object.assign(outing.story,{prints:0});friend.smooth()
  for(const [id,asked] of Object.entries(about))for(const q of asked)assert.notEqual(friend.hear(q),said(id),q)
})

test('what can be asked about the Moon before anybody has been there',()=>{
  const c=company(),{friend}=c,said=id=>lines[id].text;c.run(2)
  for(const [id,asked] of Object.entries({'moon.mine':['Where are my pictures?','How do I save my Moon photos?','Can I send my picture to a friend?','Where do my pictures hang?'],
    'moon.film':['Am I on TV?','Can I save the film of my walk?','Where is my television film?','Is my moonwalk recorded?','How do I get the video of my moon walk?'],
    'moon.fly':['Let me fly','Can I land the lunar module?','How do I land?','I want to see the landing','Show me the landing'],
    'moon.stay':['Come with me to the Moon','Will you come outside with me?','Can you come along to the Moon?']}))for(const q of asked)assert.equal(friend.hear(q),said(id),q)
  // The Moon itself is still a walk through the photograph, and a picture of something else a search.
  for(const q of ['Land on the Moon','Take me to the Moon','Show me pictures of the flag','Come with me','When did they land on the Moon?','Play the film','What is this film?','Start the television'])for(const id of ['moon.fly','moon.stay','moon.mine','moon.film'])assert.notEqual(friend.hear(q),said(id),q)
})

test('its light waits where it stood, and its clock stands still until the visitor is back',()=>{
  const c=company(),{friend}=c
  c.run(3);friend.go({x:2,z:-5},{seconds:900});c.run(.1)
  const clock=friend.clock
  friend.suspend(true);friend.suspend(true)
  assert.deepEqual([c.spots.at(-1).x,c.spots.at(-1).z],[2,-5]);assert.equal(c.spots.at(-1).speaking,false)
  assert.equal(friend.clock,clock);assert.equal(friend.walk.trip.away,true)
  friend.suspend(false)
  assert.equal(friend.walk.trip.at,clock);assert.equal(friend.walk.trip.trips,1)
  assert.ok(friend.say('host.still'))
})

test('asked to forget, the friend drops the line that is up and says nothing of it later',()=>{
  const c=company(),outing={story:{...empty},trips:0},{friend}=c
  friend.walk.trip.follow(outing);c.run(1)
  friend.suspend(true);outing.story={...empty,prints:80,trips:1};friend.suspend(false)
  assert.match(friend.recap(),/You also went out to the Moon, without me\./)
  friend.say('after.steps');c.run(.2);assert.ok(friend.speaking)
  outing.story={...empty,trips:1};friend.smooth()
  assert.equal(friend.saying,null)
  assert.doesNotMatch(friend.recap(),/Moon/)
  assert.notEqual(friend.hear('say that again'),lines['after.steps'].text)
  // Something else is left alone.
  friend.say('host.still');c.run(.2);friend.smooth();assert.ok(friend.speaking)
  // With the voice on, the recap leaves the page, so it says nothing of the trip.
  const v=company({live:()=>'listening'});v.friend.walk.trip.follow({story:{...empty,prints:9},trips:1});v.run(1)
  v.friend.suspend(true);v.friend.suspend(false)
  assert.doesNotMatch(v.friend.recap(),/Moon/)
})
