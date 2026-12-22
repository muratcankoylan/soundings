import test from 'node:test'
import assert from 'node:assert/strict'
import {createFriend} from '../walk/friend.js'
import {sharedWalk} from '../walk/friend-walk.js'
import {lines} from '../walk/friend-lines.js'
import {landmarks} from '../walk/guide-map.js'
import {rooms,visitMilliseconds} from '../walk/guide-intent.js'
import {cues,keepsakes,question,recall,reviewed} from '../walk/friend-voice.js'
import {liveVisit} from '../walk/guide-live.js'

const tick=()=>new Promise(resolve=>setImmediate(resolve))

test('only ids that both sides hold can stand for a line',()=>{
  assert.equal(reviewed('shadow.yours'),lines['shadow.yours'])
  assert.equal(reviewed('fact.portrait.1').text,landmarks.portrait.facts[1])
  for(const id of [null,7,'','constructor','fact.portrait','fact.portrait.9','fact.constructor.0','Say hello'])
    assert.equal(reviewed(id),null)
  assert.equal(question('shadow.next'),'shadow.next')
  assert.equal(question(null),'question')
  assert.equal(question('what is your name'),'question')
})

test('the walk leaves the page as at most 24 ids, without words, prints or places on the floor',()=>{
  const walk=sharedWalk()
  walk.enter('Shadow');walk.enter('The Photographs')
  for(const id of Object.keys(landmarks).filter(id=>landmarks[id].room===rooms.photographs))walk.face(id,3)
  walk.face('portrait',9);walk.face('deck',1)
  for(const id of Object.keys(lines))walk.said.add(id)
  walk.said.add('a line nobody reviewed')
  walk.hear('reply',cues.reply);walk.hear('radio-2-13-1-2','a cut')
  walk.keep('my grandmother','AS11-40-5903')
  walk.step({x:1.25,z:3.5,yaw:0,side:1})
  const sent=keepsakes(walk,'Shadow')
  assert.ok(sent.seen.length+sent.said.length<=24)
  assert.deepEqual(sent.heard,['reply'])
  assert.deepEqual(sent.rooms,['shadow','photographs'])
  assert.equal(sent.longest,'portrait')
  assert.ok(sent.seen.includes('portrait')&&!sent.seen.includes('deck'))
  assert.doesNotMatch(JSON.stringify(sent),/grandmother|5903|nobody|1\.25|radio-/)
  // The service accepts exactly what the page builds.
  assert.deepEqual(recall(JSON.parse(JSON.stringify(sent))),sent)
  const full={type:'walk',walk:{...sent,said:Array(14).fill('x'.repeat(36))}}
  assert.ok(JSON.stringify(full).length<1400)
})

// A browser side of one visit. The socket, the call and the floor are stand-ins.
async function call(t,{asking=()=>null,hear=()=>null,shared=()=>null}={}){
  let now=1000
  t.mock.method(performance,'now',()=>now)
  t.mock.timers.enable({apis:['setTimeout']})
  const sent=[],captions=[],unsaid=[],ends=[],on={},floor={owner:'guide',speaking:false,sounding:false}
  let goodbyes=0
  const socket={readyState:1,send:data=>sent.push(JSON.parse(data)),close(){}}
  const receive=event=>socket.onmessage({data:JSON.stringify(event)})
  const mic={addEventListener(){},stop(){}}
  class Peer{
    peerConnection={addTrack(){},addEventListener(){}}
    on(type,fn){on[type]=fn}
    onConnectionEvent(){}close(){}
    connect({exchangeSdp}){return exchangeSdp('offer')}
  }
  const live=liveVisit({code:'demo',floor:{connect(){},get sounding(){return floor.sounding},snapshot:()=>floor},
    view:()=>({revision:1,...(asking()?{asking:asking()}:{})}),status(){},action(){},
    caption:(text,who='friend')=>captions.push([who,text]),ended:reason=>ends.push(reason),
    hear,shared,unsaid:id=>unsaid.push(id),farewell(){goodbyes++}},
    {socket:()=>socket,sdk:async()=>({OpenAILiveWebRTC:Peer}),capture:async()=>({getAudioTracks:()=>[mic],getTracks:()=>[mic]})})
  t.after(()=>live.close())
  const pass=ms=>{now+=ms;t.mock.timers.tick(ms)}
  socket.onopen()
  receive({type:'ticket',ticket:'ticket'});await tick()
  receive({type:'answer',sdp:'answer'});await tick()
  let at=0
  return {live,sent,captions,unsaid,ends,floor,receive,pass,get goodbyes(){return goodbyes},of:type=>sent.filter(m=>m.type===type),
    voice(delta){at+=100;on['session.output_transcript.delta']({delta,start_ms:at,end_ms:at+90})},
    visitor(delta){at+=100;on['session.input_transcript.delta']({delta,start_ms:at,end_ms:at+90})}}
}

test('a moment sends one id after a fresh view, and the caption is what was said',async t=>{
  const c=await call(t,{asking:()=>'shadow.next'})
  assert.equal(c.live.moment('shadow.next'),false,'the hello comes first')
  c.pass(5100)
  assert.equal(c.live.moment('shadow.next'),true)
  assert.deepEqual(c.sent.slice(-2),[{type:'observe',view:{revision:1,asking:'shadow.next'}},{type:'moment',id:'shadow.next'}])
  assert.doesNotMatch(JSON.stringify(c.sent),/hear it happen/)
  c.pass(600)
  c.voice('Shall we go and hear it?')
  assert.deepEqual(c.captions.at(-1),['friend','Shall we go and hear it?'])
  c.pass(4000)
  assert.deepEqual(c.unsaid,[])
})

test('a line the voice does not say is written instead',async t=>{
  const c=await call(t)
  c.pass(5100)
  assert.equal(c.live.moment('shadow.yours'),true)
  c.pass(2700)
  assert.deepEqual(c.unsaid,[])
  c.pass(200)
  assert.deepEqual(c.unsaid,['shadow.yours'])
  assert.equal(c.of('moment').length,1)
})

test('other words from the voice do not stand for the line it was given',async t=>{
  // A sourced line is said word for word, so its words can be recognised.
  const c=await call(t)
  c.pass(6000);c.live.moment('shadow.battle')
  c.pass(300);c.voice('Yes, those are the ')
  c.pass(300);c.voice('original receivers.')
  assert.deepEqual(c.unsaid,[])
  c.pass(2700)
  assert.deepEqual(c.unsaid,['shadow.battle'],'written once the answer is over')
  c.pass(6000);c.live.moment('shadow.battle')
  c.pass(300);c.voice('Mm.');c.pass(900);c.voice(lines['shadow.battle'].text);c.pass(9000)
  assert.deepEqual(c.unsaid,['shadow.battle'],'a small sound first is not a missed line')
})

test('small talk may be reworded, but an answer to the visitor is not small talk',async t=>{
  const c=await call(t)
  c.pass(6000);c.live.moment('host.still')
  c.pass(300);c.voice('Quiet in here.');c.pass(9000)
  assert.deepEqual(c.unsaid,[])
  c.live.moment('host.still')
  c.pass(200);c.visitor('What is that?')
  c.pass(400);c.voice('A tape deck.');c.pass(3000)
  assert.deepEqual(c.unsaid,['host.still'])
})

test('a line the service lets go is written at once, or when the voice has finished',async t=>{
  const c=await call(t)
  c.pass(6000);c.live.moment('shadow.yours')
  c.receive({type:'unsaid',id:'shadow.next'})
  assert.deepEqual(c.unsaid,[],'another line')
  c.receive({type:'unsaid',id:'shadow.yours'})
  assert.deepEqual(c.unsaid,['shadow.yours'])
  c.pass(9000)
  assert.deepEqual(c.unsaid,['shadow.yours'],'once')
  // The answer it gave way to can arrive first and take the line's place.
  c.live.moment('host.still')
  c.pass(50);c.voice('It is a tape ')
  c.receive({type:'unsaid',id:'host.still'})
  assert.equal(c.unsaid.length,1,'nobody reads and listens at once')
  c.pass(400);c.voice('deck.');assert.equal(c.unsaid.length,1)
  c.pass(1600)
  assert.deepEqual(c.unsaid,['shadow.yours','host.still'])
})

test('a moment is refused at once when someone else has the floor, and never sent later',async t=>{
  const c=await call(t)
  c.pass(5100)
  assert.equal(c.live.moment('a line nobody reviewed'),false)
  for(const taken of [{owner:'archive'},{speaking:true},{sounding:true}]){
    Object.assign(c.floor,taken)
    assert.equal(c.live.moment('shadow.yours'),false,JSON.stringify(taken))
    Object.assign(c.floor,{owner:'guide',speaking:false,sounding:false})
  }
  c.visitor('I think')
  assert.equal(c.live.moment('shadow.yours'),false)
  c.pass(1000);c.voice('Mm.')
  assert.equal(c.live.moment('shadow.yours'),false)
  c.pass(1000)
  c.live.cancel()
  assert.equal(c.live.moment('shadow.yours'),false)
  c.receive({type:'cancelled'})
  c.pass(60000)
  assert.equal(c.of('moment').length,0)
  // Three may follow each other in a scene. The rest are written.
  const said=[]
  for(let i=0;i<5;i++){said.push(c.live.moment('shadow.yours'));c.pass(100);c.voice(lines['shadow.yours'].text);c.pass(800)}
  assert.deepEqual(said,[true,true,true,false,false])
})

test('spoken words are heard only for the question that is open, and shown as they were understood',async t=>{
  let open='shadow.listen'
  const heard=[]
  const c=await call(t,{asking:()=>open,hear(text,asking){
    if(asking!==open)return null
    heard.push(text)
    if(text==='throw')throw Error('A room failed')
    return text==='nothing'?null:lines['shadow.battle'].text
  }})
  c.pass(5100)
  c.visitor('a bat');c.visitor('tle')
  assert.deepEqual(c.captions.at(-1),['you','a battle'])
  c.receive({type:'words',seq:1,text:'a battle',asking:open})
  assert.deepEqual(c.sent.at(-1),{type:'receipt',seq:1,state:'heard',message:lines['shadow.battle'].text})
  // The room says that same line next. The reply already carries it.
  assert.equal(c.live.moment('shadow.battle'),true)
  assert.equal(c.of('moment').length,0)
  c.receive({type:'words',seq:1,text:'a battle',asking:open})
  assert.equal(heard.length,1)
  c.receive({type:'words',seq:2,text:'nothing',asking:open})
  assert.equal(c.sent.at(-1).state,'unheard')
  c.receive({type:'words',seq:3,text:'throw',asking:open})
  assert.equal(c.sent.at(-1).state,'unheard')
  assert.deepEqual(c.ends,[])
  const last=open;open='shadow.next'
  c.receive({type:'words',seq:4,text:'late',asking:last})
  assert.equal(c.sent.at(-1).state,'unheard')
  const count=c.sent.length
  for(const bad of [{text:7},{text:''},{text:'x'.repeat(321)},{text:'yes',asking:null}])
    c.receive({type:'words',seq:9,asking:open,...bad})
  assert.equal(c.sent.length,count)
  assert.deepEqual(heard,['a battle','nothing','throw'])
  assert.ok(c.sent.every(m=>!JSON.stringify(m).includes('a battle')),'their words are not sent back')
})

test('the walk goes with the offer and again only when it has changed',async t=>{
  let seen=['portrait']
  const c=await call(t,{shared:()=>({rooms:['shadow'],heard:[],seen,said:[]})})
  assert.deepEqual(c.of('offer')[0].walk.seen,['portrait'])
  for(let i=0;i<4;i++){c.pass(16000);c.live.remember()}
  assert.equal(c.of('walk').length,0)
  seen=['portrait','deck']
  c.live.remember()
  assert.equal(c.of('walk').length,0,'at most every fifteen seconds')
  c.pass(16000);c.live.remember();c.live.remember()
  assert.deepEqual(c.of('walk').map(m=>m.walk.seen),[seen])
  c.live.did('go_descent')
  c.live.did('search_my grandmother')
  c.live.did('show_loneliness');c.live.did('show_first_steps')
  assert.deepEqual(c.sent.at(-1),{type:'did',action:'go_descent'})
})

test('after the goodbye, and in the last seconds before it, lines are written',async t=>{
  const c=await call(t)
  c.pass(5100)
  assert.equal(c.live.moment('shadow.yours'),true)
  c.voice('There.');c.pass(1000)
  c.receive({type:'goodbye'})
  assert.equal(c.goodbyes,1)
  assert.equal(c.live.moment('shadow.mine'),false)
  assert.ok(c.live.ready)

  t.mock.reset();t.mock.timers.reset()
  const late=await call(t)
  late.pass(visitMilliseconds-49000)
  assert.equal(late.live.moment('shadow.mine'),false)
  assert.ok(late.live.ready)
})

// The companion itself, with a voice that may or may not take a line.
function companion(speak){
  const shown=[]
  let on=true
  const friend=createFriend({walker:{pose:()=>({x:0,z:0,yaw:0,pitch:0}),passable:()=>true},where:()=>'The First Step',running:()=>true,
    live:()=>on&&'listening',speak,show:text=>shown.push(text)})
  const step=(seconds=.1)=>{for(let i=0;i<seconds*10;i++)friend.update(.1,{x:0,z:0,yaw:0,pitch:0})}
  return {friend,shown,step,quiet(){on=false}}
}

test('a line the voice takes is not written, and comes back if it was never said',()=>{
  const asked=[],c=companion(id=>{asked.push(id);return true})
  c.step();c.friend.say('host.still')
  c.step()
  assert.deepEqual(asked,['host.still'])
  assert.ok(c.shown.every(text=>text===''))
  assert.equal(c.friend.voicing,true,'a scene can wait for the voice')
  assert.equal(c.friend.write(),false)
  assert.equal(c.friend.write('host.hello'),false)
  assert.equal(c.friend.write('host.still'),true)
  assert.equal(c.shown.at(-1),lines['host.still'].text)
  assert.equal(c.friend.voicing,false)
  c.step(3);assert.equal(c.friend.write(),true);c.step(3)
  assert.equal(c.shown.at(-1),lines['host.still'].text,'read from when it can be seen')
  const plain=companion(()=>false)
  plain.step();plain.friend.say('host.still');plain.step()
  assert.deepEqual(plain.shown,[lines['host.still'].text])
  assert.equal(plain.friend.voicing,false)
})

test('a line waits while the voice says something else, and is then written with time to read it',()=>{
  let state='owing'
  const shown=[],friend=createFriend({walker:{pose:()=>({x:0,z:0,yaw:0,pitch:0}),passable:()=>true},where:()=>'The First Step',running:()=>true,
    live:()=>state,speak:()=>true,show:text=>shown.push(text)})
  const step=(seconds=.1)=>{for(let i=0;i<seconds*10;i++)friend.update(.1,{x:0,z:0,yaw:0,pitch:0})}
  step();friend.say('host.still');step()
  state='speaking';step(9);state='owing';step(1.5)
  assert.equal(friend.write('host.still'),true)
  step(3);assert.equal(shown.at(-1),lines['host.still'].text)
  // Once it has been said, nothing is owed and the line is over.
  friend.say('host.hello');step();state='speaking';step(9);state='listening';step()
  assert.equal(friend.write('host.hello'),false)
})

test('a spoken line takes the written one with it, and a scene hears when the voice is done',()=>{
  let takes=false,state='listening'
  const shown=[]
  const friend=createFriend({walker:{pose:()=>({x:0,z:0,yaw:0,pitch:0}),passable:()=>true},where:()=>'The First Step',running:()=>true,
    live:()=>state,speak:()=>takes,show:text=>shown.push(text)})
  const step=(seconds=.1)=>{for(let i=0;i<seconds*10;i++)friend.update(.1,{x:0,z:0,yaw:0,pitch:0})}
  step();friend.say('host.still');step()
  assert.equal(shown.at(-1),lines['host.still'].text)
  takes=true
  friend.say('host.hello');step()
  assert.equal(shown.at(-1),'')
  assert.equal(friend.voicing,true)
  state='speaking';step(9);assert.equal(friend.voicing,true)
  assert.equal(friend.speaking,true,'longer than the reading time of the line')
  state='listening';step();assert.equal(friend.voicing,false)
})
