import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {posix} from 'node:path'
import {visit} from '../walk/guide.js'
import {panel} from '../walk/guide-panel.js'
import {createFloor} from '../walk/guide-floor.js'
import {rooms,intent,outside,routeKey} from '../walk/guide-intent.js'
import {hours,checkLook,spots,stands} from '../walk/guide-outside.js'
import {TONES} from '../walk/guide-line.js'

// The whole guide in the page: panel, walk, sound desk, live call and the radio
// to the Moon are the real ones. The nodes of the sound, the page's elements, the
// service and the Moon are stand-ins, and one clock turns all of them.
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const settle=async()=>{for(let i=0;i<8;i++)await tick()}

function sounds(clock){
  const param=value=>({value,events:[],cancelScheduledValues(){},setValueAtTime(v,t){this.events.push([v,t]);this.value=v},
    linearRampToValueAtTime(v,t){this.events.push([v,t]);this.value=v},setTargetAtTime(v,t){this.events.push([v,t]);this.value=v}})
  const nodes=[]
  const node=(kind,rest={})=>{const n={kind,to:[],connect(next){this.to.push(next);return next},disconnect(next){this.to=next?this.to.filter(o=>o!==next):[]},...rest};nodes.push(n);return n}
  return {nodes,state:'running',sampleRate:48000,volume:0,destination:node('speakers'),get currentTime(){return clock.now},
    createGain:()=>node('gain',{gain:param(1)}),createDelay:longest=>node('delay',{longest,delayTime:param(0)}),
    createBiquadFilter:()=>node('filter',{frequency:param(350),Q:param(1)}),
    createOscillator:()=>node('tone',{frequency:param(440),start(t){this.from=t},stop(){}}),
    createAnalyser(){const ctx=this;return node('meter',{getFloatTimeDomainData:y=>y.fill(ctx.volume)})},
    createMediaStreamSource:()=>node('voice')}
}
// Somebody stands in the middle and faces north.
function moon(clock){
  const done=[],at={flag:[-7.6,-6.7],ladder:[-3.4,.8],seismometer:[.2,28.3]}
  return {done,way:1.3,tape:false,met:hours.door.t,near:null,bus:{input:{kind:'helmet',gain:{value:1}},active(){}},
    look(){return {hour:Object.keys(hours).findLast(h=>hours[h].t<=this.met+5),clock:this.met,near:this.near,match:null,metres:4,holding:false,done:1}},
    where(id){return at[id]&&stands(id,this.met)?{metres:Math.hypot(...at[id]),turn:Math.atan2(at[id][0],-at[id][1])}:null},
    turn(id){done.push(['turn',id,clock.now]);this.met=hours[id].t;return true},step(n){done.push(['step',n])},list:()=>'To do outside: jump, throw a stone.'}
}

async function guideFor(t,{voice=false,files,home=true,state='ready',dry=()=>false,plain,told={}}={}){
  const clock={now:100},real=performance.now
  performance.now=()=>clock.now*1000
  t.after(()=>{performance.now=real})
  t.mock.timers.enable({apis:['setTimeout']})
  const nodes={},classes=new Set(),listeners={}
  const el=id=>nodes[id]??={id,hidden:true,textContent:'',value:'',dataset:{},style:{},querySelectorAll:()=>[],getContext:()=>({}),setAttribute(){},toggleAttribute(){},focus(){},contains:()=>false}
  const window={isSecureContext:true,addEventListener:(type,fn)=>{(listeners[type]??=[]).push(fn)}}
  window.top=window
  const location={protocol:'http:',hostname:'127.0.0.1',host:'127.0.0.1:8079'}
  const document={getElementById:el,body:{classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}},querySelector:key=>voice&&key.includes('voice-pilot')?{content:'loopback'}:null}
  class MediaStream{constructor(tracks){this.tracks=tracks}}
  class Audio{async play(){}pause(){}}
  for(const [key,value] of Object.entries({window,document,location,MediaStream,Audio})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key]})
  }
  const ctx=sounds(clock),room=()=>rooms.shadow,route={state:'idle',leads:[],lead(dest,mode){this.leads.push(dest);this.state='moving';return true},cancel(){if(this.state==='moving')this.state='cancelled'},
    update(){},snapshot(){return {state:this.state,distance:3,waypoint:null}}}
  const catalog={stops:0,update(){},steer(){},stop(){this.stops++},snapshot:()=>({kind:null,frames:[],failed:[]})}
  const floor=createFloor({ctx,audio:null,read:async()=>{},bench:{releaseGuide(){},rendered(){}},interrupt(){},describe(){},record(){},memory:null,radio:null,sounding:()=>false})
  const place=moon(clock),calls=[]
  const door={place:null,get ready(){return state==='ready'},snapshot:()=>({state}),wake:id=>calls.push(['wake',id]),...(home?{home(){calls.push(['home',clock.now]);go(null)}}:{}),...told}
  const friend={asking:null,at:null,dismissed:0,woken:0,write(){},wake(){this.woken++},hear:()=>null,dismiss(){this.dismissed++}}
  const lines=[]
  const tour=visit({room,route,catalog,floor,friend,door,dry,display:text=>ui.say(text)})
  const sent=[],on={},socket={readyState:1,send:data=>sent.push(JSON.parse(data)),close(){}}
  const receive=event=>socket.onmessage({data:JSON.stringify(event)})
  const mic={kind:'audio',enabled:false,addEventListener(){},stop(){this.readyState='ended'}},remote={kind:'audio',addEventListener(){},stop(){this.readyState='ended'}}
  let track
  class Peer{
    peerConnection={addTrack(){},addEventListener:(type,fn)=>{track=fn}}
    on(type,fn){on[type]=fn}onConnectionEvent(){}close(){}
    connect({exchangeSdp}){return exchangeSdp('offer')}
  }
  const voiceTransport={socket:()=>socket,sdk:async()=>({OpenAILiveWebRTC:Peer}),capture:async()=>({getAudioTracks:()=>[mic],getTracks:()=>[mic]})}
  const ui=panel({tour,route,floor,room,friend,voiceTransport,reduced:()=>false,running:()=>true,enter(){},scene:{add(){}},camera:{},wish:{pause(){friend.quiet=(friend.quiet??0)+1}},
    annex:{snapshot:()=>({}),guide(){}},door,ctx,...(plain?{plain}:{}),...(files?{radioFiles:files}:{})})
  function go(where){door.place=where;ui.abroad(where)}
  function frame(dt=1/60){
    clock.now+=dt;t.mock.timers.tick(dt*1000)
    if(floor.active)tour.before(dt)
    if(door.place)ui.abroad(door.place)
    if(floor.active){if(!ui.away)tour.after(dt);ui.update()}
    const text=el('guide-answer').textContent
    if(text!==lines.at(-1)?.[1])lines.push([clock.now,text])
  }
  const pass=seconds=>{for(let i=0;i<Math.round(seconds*60);i++)frame()}
  const type=text=>{el('guide-query').value=text;el('guide-ask').onsubmit({preventDefault(){}});frame(0)}
  const press=(code,key='')=>{const e={code,key,target:{closest:()=>null},preventDefault(){this.stopped=true},stopImmediatePropagation(){}};for(const fn of listeners.keydown)fn(e);return e}
  if(voice){
    el('guide-open').onclick();el('access-code').value='demo';el('consent').onsubmit({preventDefault(){}})
    socket.onopen();receive({type:'ticket',ticket:'t'});await settle()
    track({track:remote})
    receive({type:'answer',sdp:'answer'});await settle()
    assert(ui.live());pass(.5)
  }
  let at=0
  const say=delta=>{at+=100;on['session.output_transcript.delta']({delta,start_ms:at,end_ms:at+90})}
  // The friend talks for so many seconds. A word comes every .3 seconds.
  const talk=(text,seconds)=>{
    const words=text.split(' ');ctx.volume=.05
    for(const [i,w] of words.entries()){say((i?' ':'')+w);pass(seconds/words.length)}
    ctx.volume=0
  }
  const gate=ctx.nodes.find(n=>n.kind==='gain'&&n.to[0]?.kind!=='speakers')
  return {clock,ctx,ui,tour,floor,route,catalog,place,door,calls,friend,el,sent,receive,mic,remote,lines,classes,pass,type,press,talk,say,go,frame,gate,
    caption:()=>el('friend-voice').hidden?'':el('friend-voice').textContent,answer:()=>el('guide-answer').textContent,of:kind=>sent.filter(m=>m.type===kind)}
}

test('every way to ask for the Moon leads to the photograph that opens, and says the truth about it',async t=>{
  for(const text of ['take me to the Moon','can we go outside?','open the photograph','I want to walk on the Moon','go through the photograph'])
    if(intent(text,{room:rooms.shadow,frames:[]})!=='go_outside')assert.fail(text+' is '+intent(text,{room:rooms.shadow,frames:[]}))
  const g=await guideFor(t);g.el('guide-open').onclick()
  g.type('Take me to the Moon');assert.deepEqual(g.route.leads,['outside']);assert.deepEqual(g.calls[0],['wake','as11-40-5903'])
  assert.equal(g.answer(),'On the way to the photograph that opens.');assert.equal(g.tour.view().destination,'shadow')
  g.route.state='arrived';g.pass(.1)
  assert.equal(g.answer(),'Stand still close in front of it and it opens. Walk through. I’ll stay here, and you can call me.')
  assert.equal(g.friend.dismissed,1,'an open question would keep it shut')
})

test('a Moon that is still being built, cannot be loaded or is switched off is no promise',async t=>{
  const loading=await guideFor(t,{state:'loading'});loading.el('guide-open').onclick();loading.type('let’s go outside');loading.route.state='arrived';loading.pass(.1)
  assert.match(loading.answer(),/still being built/)
})
test('without a Moon nobody is led to a photograph that stays shut',async t=>{
  const g=await guideFor(t,{state:'failed'});g.el('guide-open').onclick();g.type('take me to the moon')
  assert.deepEqual(g.route.leads,[]);assert.match(g.answer(),/^The way out didn’t load/)
})
test('the switch that keeps the photograph shut is named',async t=>{
  const g=await guideFor(t,{dry:()=>true});g.el('guide-open').onclick();g.type('take me to the moon');g.route.state='arrived';g.pass(.1)
  assert.match(g.answer(),/It stays shut while “Listen to the original channel/)
})

test('going out stops the walk and the prints, and G calls home from out there',async t=>{
  const g=await guideFor(t)
  g.go(g.place);await settle();g.pass(.2)
  assert.equal(g.floor.active,false,'nobody has to have the guide open');assert.equal(g.friend.woken,0)
  g.press('KeyG');await settle()
  assert.equal(g.friend.woken,1,'whoever calls wants company again, out there too')
  assert.equal(g.friend.quiet,1,'an open word line would take the letters that are typed to the guide')
  assert.equal(g.answer(),'Calling home. 1.3 s each way.');assert.equal(g.el('companion').hidden,false);assert(g.classes.has('escorted'))
  g.pass(2.5);assert.equal(g.answer(),'Calling home. 1.3 s each way.');g.pass(.2);assert.match(g.answer(),/^I’m here\./)
  assert.equal(g.el('where').textContent,outside);assert.equal(g.el('distance').textContent,'1.3 s')
  assert.equal(g.el('guide-mode').hidden,true);assert.equal(g.el('radio-menu').hidden,true)
  // The slash belongs to the photographs out there.
  assert.equal(g.press('Slash','/').stopped,undefined)
  g.type('Show me the first step')
  assert.equal(g.el('voice-line').textContent,'Show me the first step');assert.equal(g.answer(),'On its way, 1.3 s.')
  const asked=g.clock.now;g.pass(3)
  assert.equal(g.answer(),'109:23, the first step. Find the ladder, and listen.')
  assert(Math.abs(g.place.done[0][2]-asked-2.6)<.03,'the clock turns when the answer is there')
  const tones=g.ctx.nodes.filter(n=>n.kind==='tone');assert.equal(tones.length,1,'one soft tone, and none for the greeting')
  g.type('bring me home');g.pass(3)
  assert.equal(g.calls.at(-1)[0],'home');assert.equal(g.answer(),'You’re home again. My words don’t have to travel now.')
  assert.equal(g.el('where').textContent,rooms.shadow);assert.equal(g.el('guide-mode').hidden,false);assert.equal(g.floor.active,true)
})

test('whoever walks out with the guide open keeps it, and loses the walk and the prints',async t=>{
  const g=await guideFor(t);g.el('guide-open').onclick();g.pass(.1);await settle()
  g.type('take me to the moon');const stops=g.catalog.stops
  g.go(g.place);await settle()
  assert.equal(g.route.state,'cancelled');assert(g.catalog.stops>stops);assert.equal(g.floor.active,true)
  g.pass(2.7);assert.equal(g.answer(),'I can still hear you. Your words need 1.3 seconds to me, and mine as long back.')
  g.press('KeyX');assert.match(g.answer(),/“Stop” is on its way/);g.pass(2.7);assert.equal(g.answer(),'I’ll be quiet.')
  // Hanging up drops what is still under way.
  g.type('where is the flag?');g.pass(1);g.el('guide-end').onclick();g.pass(4)
  assert.equal(g.floor.active,false);assert.doesNotMatch(g.answer(),/The flag is/)
  g.press('KeyG');g.pass(2.7);assert.equal(g.answer(),'I’m here.')
})

test('a radio that does not load says so, and tries again',async t=>{
  let tries=0
  const g=await guideFor(t,{files:async()=>{if(++tries<3)throw Error('offline');return import('../walk/guide-abroad.js')}})
  g.go(g.place);await settle();g.press('KeyG');await settle()
  assert.match(g.answer(),/^My radio didn’t load/);g.type('where is the flag');assert.match(g.answer(),/^My radio didn’t load/)
  g.el('guide-end').onclick();g.press('KeyG');await settle();assert.equal(g.answer(),'Calling home. 1.3 s each way.');assert.equal(tries,3)
})

test('a radio that stays away is asked for by a person and never by a frame',async t=>{
  let tries=0
  const g=await guideFor(t,{files:async()=>{++tries;throw Error('offline')}})
  g.el('guide-open').onclick();for(let i=0;i<5;i++){g.pass(.2);await settle()}
  assert.equal(tries,1,'the open door asks once, however long somebody stands there')
  g.go(g.place);for(let i=0;i<5;i++){g.pass(.2);await settle()}
  assert.equal(tries,2,'going out is a reason to try again');assert.match(g.answer(),/^My radio didn’t load/)
  g.type('where is the flag?');for(let i=0;i<5;i++){g.pass(.2);await settle()}
  assert.equal(tries,3,'and so is a question')
  g.go(null);assert.equal(g.answer(),'You’re home again.','no word about a radio that nobody needs any more')
})

test('while the radio is still loading nobody hears or reads a voice without its way',async t=>{
  let give
  const g=await guideFor(t,{voice:true,state:'loading',files:()=>new Promise(yes=>{give=yes})})
  const gate=()=>g.ctx.nodes.find(n=>n.kind==='meter').to[0].gain.value
  g.go(g.place);g.pass(.1);assert.equal(g.answer(),'One moment. I’m switching on my radio.')
  g.talk('You’re in the room with the lamp.',1);assert.equal(gate(),0,'not beside a lamp that is far away');assert.equal(g.caption(),'','and nothing to read before its time')
  const view=g.of('observe').at(-1).view;assert.equal(view.room,outside)
  assert.deepEqual(checkLook(view.outside),checkLook(g.place.look()),'the service does not take them for somebody who still sits in Eagle')
  give(await import('../walk/guide-abroad.js'));await settle();g.pass(2.7)
  assert.equal(g.answer(),'I can still hear you. Your words need 1.3 seconds to me, and mine as long back.','they walked out, they did not call')
  g.talk('Now by radio.',1);assert.equal(g.caption(),'');g.pass(3);assert.match(g.caption(),/Now by radio\.$/);assert.equal(gate(),1)
})

test('a radio that fails in the middle of a call ends the call, and says why',async t=>{
  let fail
  const g=await guideFor(t,{voice:true,state:'loading',files:()=>new Promise((_,no)=>{fail=no})})
  g.go(g.place);g.pass(.1);fail(Error('offline'));await settle();g.pass(.1)
  assert.equal(g.ui.live(),false);assert.equal(g.mic.readyState,'ended','nobody listens on');assert.equal(g.of('end').length,1)
  assert.match(g.answer(),/^My radio didn’t load/);assert.equal(g.floor.active,true)
})

test('a live call goes along: the voice is heard 2.6 seconds later, its caption with it, in the voice of a radio',async t=>{
  const g=await guideFor(t,{voice:true})
  g.pass(1);await settle()
  assert.equal(g.mic.enabled,true);const ends=g.of('end').length
  g.go(g.place);await settle();g.pass(3)
  assert.equal(g.of('end').length,ends,'the call stays open');assert(g.ui.live());assert.equal(g.remote.readyState,undefined)
  const view=g.of('observe').at(-1).view
  assert.equal(view.room,outside);assert.deepEqual(view.outside,checkLook(g.place.look()));assert.deepEqual(view.frames,[])
  const gate=g.ctx.nodes.find(n=>n.kind==='meter').to[0]
  assert.deepEqual(gate.to.map(n=>n.kind).sort(),['delay','gain'],'the voice goes into the line');const dry=gate.to.find(n=>n.kind==='gain')
  assert.equal(dry.gain.value,0,'and not to the speakers at home')
  const from=g.clock.now;g.talk('There is no air out there.',1.5)
  assert.equal(g.caption(),'','the words are still on their way')
  g.pass(1);assert.equal(g.caption(),'');g.pass(.2)
  assert.match(g.caption(),/^There/);assert(g.clock.now-from>=2.6);g.pass(1.4);assert.equal(g.caption(),'There is no air out there.')
  g.pass(.3);assert.deepEqual(g.ctx.nodes.filter(n=>n.kind==='tone').map(n=>n.frequency.value),[TONES.open,TONES.close])
})

test('a tape out there has the word: the microphone closes, and the friend goes on after it',async t=>{
  const g=await guideFor(t,{voice:true})
  g.go(g.place);await settle();g.pass(3.2)
  g.talk('The flag stands to your left.',1.2);g.pass(1)
  g.place.tape=true;g.pass(.05)
  assert.equal(g.mic.enabled,false);assert.equal(g.floor.snapshot().owner,'archive');assert.equal(g.el('guide-mic').textContent,'On tape')
  g.pass(3);assert.equal(g.caption(),'','nothing is read over a tape either')
  g.pass(.7);assert.equal(g.of('observe').at(-1).view.tape,true)
  g.place.tape=false;g.pass(.2);assert.equal(g.mic.enabled,true)
  g.pass(2);assert.equal(g.caption(),'The flag stands to your left.')
})

test('home in the middle of a sentence: the lost words are read, and the voice goes on in the room',async t=>{
  const g=await guideFor(t,{voice:true})
  g.go(g.place);await settle();g.pass(4)
  g.talk('One of them ran over to it',1.5)
  assert.equal(g.caption(),'')
  g.ctx.volume=.05;g.go(null)
  assert.equal(g.caption(),'One of them ran over to it','what was in the air stands there at once')
  const gate=g.ctx.nodes.find(n=>n.kind==='meter').to[0];assert.deepEqual(gate.to.map(n=>n.kind),['gain'])
  assert.equal(gate.to[0].gain.value,1);assert.equal(gate.gain.value,1,'the sentence is not cut off')
  g.say(' near the end.');g.pass(.05);assert.equal(g.caption(),'One of them ran over to it near the end.')
  assert.equal(g.of('observe').at(-1).view.room,rooms.shadow)
})

test('an interruption travels too: stop closes the mouth at home, and what is under way still arrives',async t=>{
  const g=await guideFor(t,{voice:true})
  g.go(g.place);await settle();g.pass(4)
  g.talk('It listened to the Moon',1);g.ctx.volume=.05
  g.press('KeyX');assert.equal(g.of('cancel').length,1);g.pass(.05)
  const gate=g.ctx.nodes.find(n=>n.kind==='meter').to[0];assert.equal(gate.gain.value,0)
  g.ctx.volume=0;g.pass(2.8);assert.equal(g.caption(),'It listened to the Moon')
})

test('orders of the voice are carried out where the visitor is, and nowhere else',async t=>{
  const g=await guideFor(t,{voice:true})
  g.go(g.place);await settle();g.pass(3)
  const send=(seq,action,rest)=>g.receive({type:'action',seq,action,expected:0,...rest})
  assert.equal(routeKey('hour_flag',{room:outside}),'outside')
  send(1,'hour_flag',{routeKey:'outside'});assert.deepEqual([g.of('receipt').at(-1).seq,g.of('receipt').at(-1).state],[1,'answer'])
  g.pass(2.7);assert.equal(g.place.done.at(-1)[1],'flag')
  send(2,'go_step');assert.equal(g.of('receipt').at(-1).state,'cancelled');assert.deepEqual(g.route.leads,[])
  for(const [i,odd] of ['constructor','hour_<b>','__proto__','x'.repeat(5000)].entries()){send(3+i,odd,{routeKey:'outside'});assert.equal(g.of('receipt').at(-1).state,'cancelled')}
  const receipts=g.of('receipt').length
  for(const odd of [null,7,{},[]])send(20,odd,{routeKey:'outside'})
  g.receive({type:'action',seq:'9',action:'hour_flag',routeKey:'outside'})
  assert.equal(g.of('receipt').length,receipts,'broken messages are not answered');assert(g.ui.live())
  // On the way home the museum's own list is valid again.
  send(30,'hour_step',{routeKey:'outside'});g.go(null);g.pass(3);assert.equal(g.place.done.length,1,'nobody is out there any more')
  send(31,'hour_step',{routeKey:'outside'});assert.equal(g.of('receipt').at(-1).state,'cancelled')
  send(32,'go_step');assert.deepEqual(g.route.leads,['step'])
})

test('ten trips with a voice, a tape and a typed question leave nothing behind',async t=>{
  const g=await guideFor(t,{voice:true}),helmet=g.place.bus.input
  // Whatever still reaches a loudspeaker would be heard or kept for ever.
  const ends=()=>g.ctx.nodes.filter(n=>n.to.some(o=>o===helmet||o.kind==='speakers')).length
  const fed=()=>g.ctx.nodes.find(n=>n.kind==='meter').to[0].to.map(n=>n.kind).join()
  await settle();g.pass(1);const before=ends()
  for(let i=0;i<10;i++){
    g.go(g.place);await settle();g.pass(.5)
    g.talk('It’s ten metres away.',.8);g.type('why is the sky black?')
    g.pass(1);g.place.tape=true;g.pass(.7);g.place.tape=false;g.pass(1.2)
    // Now and then somebody goes home while the friend is still talking.
    if(i%3===0){g.ctx.volume=.05;g.pass(.4)}
    g.go(null);g.ctx.volume=0;g.pass(1.5)
    assert.equal(ends(),before,'after trip '+(i+1));assert.equal(fed(),'gain')
    assert.equal(g.mic.enabled,true);assert.equal(g.floor.snapshot().owner,'guide')
    assert.equal(g.ui.radio().waiting,0)
  }
  assert.equal(g.of('end').length,0,'and the call has lasted')
})

test('a device without sound has the whole radio in writing, and no tone waits for a loudspeaker',async t=>{
  const g=await guideFor(t),still=g.clock.now
  // Nothing has let the sound start, so its clock stands still.
  g.ctx.state='suspended';Object.defineProperty(g.ctx,'currentTime',{value:still})
  g.go(g.place);await settle();g.press('KeyG');await settle();g.pass(2.7);assert.match(g.answer(),/^I’m here\./)
  for(const n of [1,2,3]){
    g.type('where is the flag?');assert.equal(g.answer(),'On its way, 1.3 s.','question '+n)
    g.pass(2.5);assert.equal(g.answer(),'On its way, 1.3 s.');g.pass(.2);assert.equal(g.answer(),'The flag is 10 metres away, to your left.')
  }
  // Three of them would sound at once as soon as somebody turns the sound on.
  assert.equal(g.ctx.nodes.filter(n=>n.kind==='tone').length,0)
  g.go(null);assert.equal(g.answer(),'You’re home again. My words don’t have to travel now.')
})

test('a call that ends out there leaves the typed radio, and hanging up ends both',async t=>{
  const g=await guideFor(t,{voice:true})
  g.go(g.place);await settle();g.pass(3);g.talk('I have no reading for that',1)
  g.receive({type:'end',reason:'expired'});assert.match(g.answer(),/^My voice has run out/)
  g.pass(2.7);assert.equal(g.caption(),'I have no reading for that','the last words still arrive')
  g.type('where is the flag?');g.pass(2.7);assert.equal(g.answer(),'The flag is 10 metres away, to your left.')
  g.type('hang up');assert.equal(g.floor.active,false);assert.equal(g.el('companion').hidden,true)
})

test('at home the friend still knows what it could have said by radio',async t=>{
  let loads=0
  const g=await guideFor(t,{state:'cold',files:()=>{loads++;return import('../walk/guide-abroad.js')}})
  g.el('guide-open').onclick()
  // Nobody pays for the Moon who asks about the museum.
  for(const text of ['asdf','why are these alike?','find photos of a ladder','take me to the first step'])g.type(text)
  assert.equal(loads,0)
  g.type('why is the sky black?');await settle();g.frame(0);assert.equal(loads,1);assert.match(g.answer(),/^A blue sky is air with sunlight in it\./)
  g.type('is the flag still there?');assert.equal(g.answer(),'Buzz Aldrin saw it fall when Eagle left. No picture shows how it lies, and nobody knows what colour it has today.')
  g.type('how long were they on the Moon?');assert.match(g.answer(),/^Eagle stood there for 21 hours/)
  // No turn of a clock, no metres and no key from out there.
  g.type('is the Moon out there real?');assert.match(g.answer(),/^What stands there .* is the museum’s\.$/)
  g.type('where is the flag?');assert.doesNotMatch(g.answer(),/metres|Shall I/)
  // “Right now” and “left behind” are no directions, and nobody is led to the print on the right.
  const led=g.route.leads.length
  g.type('what did they leave behind?');assert.match(g.answer(),/^The lower half of Eagle, the instruments and the flag\./)
  g.type('is it day on the Moon right now?');assert.match(g.answer(),/^It’s (?:day|night) where Eagle stands/)
  g.type('are there people on the Moon right now?');assert.match(g.answer(),/Nobody has walked there since the crew left\.$/)
  g.type('how old is the Moon?');assert.match(g.answer(),/^I don’t know that one\./)
  g.type('who called from Washington?');assert.match(g.answer(),/^That was President Nixon\./)
  assert.equal(g.route.leads.length,led)
  // It does not take over what the museum knows itself.
  g.type('take me to the first step');assert.equal(g.route.leads.at(-1),'step')
  assert.equal(loads,1)
})

test('without the radio’s files the museum answers a question about the Moon as well as it can, and nobody waits',async t=>{
  let loads=0
  const g=await guideFor(t,{state:'cold',files:()=>{loads++;return Promise.reject(Error('offline'))}})
  g.el('guide-open').onclick()
  g.type('how big is the Moon?');await settle();g.frame(0);const first=g.answer();assert.ok(first.length>10);assert.doesNotMatch(first,/radio|kilometres/)
  g.type('how big is the Moon?');g.frame(0);assert.equal(loads,1,'and it is not asked again');assert.ok(g.answer().length>10)
})

// Everything that the panel ever wrote, also what was replaced in the same moment.
function written(g){
  const list=[],node=g.el('guide-answer');let text=node.textContent
  Object.defineProperty(node,'textContent',{get:()=>text,set(value){text=value;list.push(value)}})
  return list
}
const late=t=>{let ready;return guideFor(t,{state:'cold',files:()=>new Promise(done=>{ready=()=>done(import('../walk/guide-abroad.js'))})})
  .then(g=>{g.el('guide-open').onclick();return {g,all:written(g),async come(){ready();await settle();g.frame(0)}}})}

test('while the radio’s files are on their way, only the last question about the Moon waits for them',async t=>{
  const {g,all,come}=await late(t)
  g.type('how big is the Moon?');g.type('why is the sky black?');await come()
  assert.match(g.answer(),/^A blue sky/);assert(!all.some(text=>/3,475/.test(text)))
})

test('an answer that still waits for the radio is not given after the friend has answered something else',async t=>{
  const {g,all,come}=await late(t)
  g.friend.hear=text=>text==='thank you'?'Any time.':null
  g.type('how big is the Moon?');g.type('thank you');await come()
  assert.equal(g.answer(),'Any time.');assert(!all.some(text=>/3,475/.test(text)))
})

test('a question about the Moon that was asked at home is not answered out there',async t=>{
  const {g,all,come}=await late(t)
  g.type('how big is the Moon?');g.go(g.place);await come();g.pass(4)
  assert(!all.some(text=>/3,475/.test(text)));assert.match(g.answer(),/^I can still hear you\./)
})

test('whoever never goes outside never loads the radio',()=>{
  const found=new Set(),queue=['walk.js'],read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
  while(queue.length){
    const name=queue.pop();if(found.has(name))continue
    found.add(name)
    for(const [,next] of read(name).matchAll(/^(?:import|export)\b[^'\n]*?from\s*'(\.[^']+)'/gm))queue.push(posix.join(posix.dirname(name),next))
  }
  assert(found.has('guide-panel.js'))
  for(const name of ['guide-abroad.js','guide-line.js','guide-outside.js'])assert(!found.has(name),name)
  assert.equal([...found].filter(name=>read(name).includes("import('./guide-abroad.js')")).join(),'guide-panel.js')
})

test('the panel hands over what walk/outside.js knows: the visitor’s own throw, outside and at home',async t=>{
  const story={trips:1,prints:9,pictures:0,done:['stone'],best:{stone:31.2},today:{steps:9,stone:{metres:31.18,home:5.2}}}
  const m=await guideFor(t,{told:{guest:true,story}});m.el('guide-open').onclick()
  m.type('how far did my stone fly');await settle();m.pass(.1)
  assert.match(m.el('guide-answer').textContent,/^Your longest throw so far went 31 metres\./,'at home')
  m.go(m.place);await settle();m.pass(4)
  m.type('whose footprints are these');m.pass(4)
  assert.match(m.el('guide-answer').textContent,/or those of whoever sent you the link/,'outside')
  // The service hears nothing of it: the note about the place has ids and numbers only.
  assert.doesNotMatch(JSON.stringify(m.sent),/31|guest|stone/)
})
