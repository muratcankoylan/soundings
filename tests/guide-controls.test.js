import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from '../walk/guide.js'
import {panel} from '../walk/guide-panel.js'
import {intent,rooms} from '../walk/guide-intent.js'
import {sharedWalk} from '../walk/friend-walk.js'

const tick=()=>new Promise(resolve=>setImmediate(resolve))

function museum(){
  let area=rooms.shadow,state='idle',kind=null
  const leads=[],receipts=[],searches=[]
  const route={
    snapshot:()=>({state}),
    lead(dest,mode){leads.push([dest,mode]);state=mode==='walk'?'moving':'pointing';return true},
    cancel(){state='cancelled'},
    arrive(){area=rooms.photographs;state='arrived'}
  }
  const catalog={
    update(){},steer(){},stop(){kind=null},
    async present(request){searches.push(request);kind=request;return true},
    snapshot:()=>({kind,ready:!!kind,frames:kind?['AS11-36-5396']:[],failed:[]})
  }
  const floor={
    enter(){this.active=true},leave(){this.active=false},
    connect(){},disconnect(){},stops:0,stop(){this.stops++},
    snapshot(){return {active:this.active,owner:'guide',background:true,state:this.state}},
    async listen(cue){this.state='started';return {cue,state:this.state,channel:'test',duration:3}}
  }
  const room=()=>area
  const tour=visit({room,route,catalog,floor,display(){}})
  tour.link(null,(seq,state)=>receipts.push([seq,state]))
  return {tour,route,catalog,floor,room,leads,receipts,searches}
}

test('a spoken pause preserves the photo request, and a second pause cannot replace it',async()=>{
  const {tour,route,leads,searches,receipts,floor}=museum()
  tour.enter('walk')
  tour.execute('team',1)
  assert.equal(tour.view().moving,true)
  tour.execute('pause_walk',2,true)
  assert.deepEqual(receipts.at(-1),[2,'cancelled'])
  assert.equal(tour.view().moving,true)
  tour.execute(intent('Pause the walk'),3)
  const paused=tour.view()
  assert.equal(paused.destination,'photographs')
  assert.equal(paused.paused,true)
  assert.equal(paused.moving,false)
  tour.execute('pause_walk',4)
  assert.equal(tour.view().pauseId,paused.pauseId)
  tour.execute('resume_walk',5)
  assert.equal(tour.view().moving,true)
  route.arrive();tour.after(.1);await tick();tour.after(.1)
  assert.deepEqual(searches,['team'])
  assert.deepEqual(receipts.at(-1),[5,'visible'])
  assert.equal(tour.view().frames.length,1)
  const stops=floor.stops
  tour.execute(intent('Put the photos away'),6)
  assert.equal(tour.view().frames.length,0)
  assert.equal(tour.view().kind,null)
  assert.deepEqual(receipts.at(-1),[6,'answer'])
  assert.equal(floor.stops,stops)
  assert.deepEqual(leads,[['photographs','walk'],['photographs','walk']])
})

test('putting away a loading print cancels the request and leaves a tape playing',async()=>{
  const {tour,route,catalog,receipts,floor}=museum()
  let finish,signal
  catalog.present=(_,request)=>new Promise(resolve=>{finish=resolve;signal=request})
  tour.enter('walk');tour.execute('show_crew',1)
  route.arrive();tour.after(.1)
  tour.execute('hear_request',2);await tick()
  assert.deepEqual(receipts.at(-1),[2,'started'])
  const stops=floor.stops
  tour.execute('dismiss_prints',3)
  assert.equal(signal.aborted,true)
  finish(true);await tick();tour.after(.1)
  assert.equal(tour.busy,false)
  assert.equal(floor.stops,stops)
  assert.deepEqual(receipts.at(-1),[3,'answer'])
  floor.state='ended';tour.after(.1)
  assert.deepEqual(receipts.at(-1),[2,'ended'])
})

test('switching modes cannot restart a walk cancelled between animation frames',()=>{
  const {tour,route,leads}=museum()
  tour.enter('walk');tour.execute('team',1)
  route.cancel()
  tour.mode('point');tour.after(.1)
  assert.equal(tour.paused,true)
  tour.execute('stop',2);tour.execute('resume_walk',3)
  assert.equal(tour.paused,false)
  assert.equal(leads.length,1)
})

// The panel with a voice, in a page that has no layout, sound or network.
async function voiced(t,friend){
  const {tour,route,floor,room,leads}=museum()
  const nodes={}
  const el=id=>nodes[id]??={hidden:true,querySelectorAll:()=>[],getContext:()=>({}),setAttribute(){},removeAttribute(){},focus(){}}
  const window={isSecureContext:true,addEventListener(){}}
  window.top=window
  const location={protocol:'http:',hostname:'127.0.0.1',host:'127.0.0.1:8079'}
  const document={getElementById:el,body:{classList:{add(){},remove(){}}},
    querySelector:key=>key.includes('voice-pilot')?{content:'loopback'}:null}
  for(const [key,value] of Object.entries({window,document,location})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key]})
  }
  const state={reduced:false,stopped:0},sent=[],on={}
  const socket={readyState:1,send:data=>sent.push(JSON.parse(data)),close(){}}
  const receive=event=>socket.onmessage({data:JSON.stringify(event)})
  const mic={addEventListener(){},stop(){state.stopped++}}
  class Peer{
    peerConnection={addTrack(){},addEventListener(){}}
    on(type,fn){on[type]=fn}
    onConnectionEvent(){}close(){}
    connect({exchangeSdp}){return exchangeSdp('offer')}
  }
  const voiceTransport={socket:()=>socket,sdk:async()=>({OpenAILiveWebRTC:Peer}),
    capture:async()=>({getAudioTracks:()=>[mic],getTracks:()=>[mic]})}
  const ui=panel({tour,route,floor,room,friend,voiceTransport,reduced:()=>state.reduced,running:()=>true,
    scene:{add(){}},camera:{},wish:{pause(){}},annex:{snapshot:()=>({}),guide(){}}})
  el('guide-open').onclick()
  el('access-code').value='demo'
  el('consent').onsubmit({preventDefault(){}})
  socket.onopen();receive({type:'ticket',ticket:'test'});await tick()
  receive({type:'answer',sdp:'answer'});await tick()
  assert.ok(ui.live())
  return {tour,route,floor,room,leads,el,state,sent,receive,ui,on}
}

test('the live panel respects reduced motion, takeover and the final receipt before disconnect',async t=>{
  const {tour,floor,leads,el,state,sent,receive,ui}=await voiced(t)
  const issue=(seq,action,preview=false)=>receive({type:'action',seq,action,preview,expected:tour.view().revision})
  issue(1,'team')
  issue(2,intent('Turn auto-walk off'))
  assert.equal(sent.at(-2).view.moving,false)
  assert.equal(sent.at(-1).state,'answer')
  state.reduced=true
  issue(3,intent('Turn auto-walk on'))
  assert.match(sent.at(-1).message,/Reduced motion/)
  assert.equal(tour.view().mode,'point')
  state.reduced=false
  issue(4,'walk_on')
  assert.equal(sent.at(-2).view.moving,true)
  assert.deepEqual(leads,[['photographs','walk'],['photographs','point'],['photographs','walk']])
  issue(5,'end_visit',true)
  assert.equal(sent.at(-1).state,'cancelled')
  el('interrupt').onclick()
  assert.equal(sent.at(-1).type,'cancel')
  issue(6,'end_visit')
  assert.ok(ui.live())
  receive({type:'cancelled'})
  issue(7,intent('End the visit'))
  assert.equal(ui.live(),false)
  assert.deepEqual(sent.slice(-2).map(m=>[m.type,m.seq,m.state]),[['receipt',7,'answer'],['end',undefined,undefined]])
  assert.equal(state.stopped,1)
  assert.equal(floor.active,false)
  assert.equal(el('companion').hidden,true)
  assert.equal(el('guide-open').hidden,false)
  issue(8,'team')
  assert.equal(leads.length,3)
})

test('what the companion says at its lamp stands in the panel afterwards, under its question',async t=>{
  const friend={asking:null,at:null,saying:null,walk:sharedWalk(),reveal(){},wave(){},write(){},dismiss(){},wake(){},
    hear(text){return friend.saying=text==='hello'?'Hello. I’m glad there are two of us.':'I walk with you.'}}
  const {el,ui,floor}=await voiced(t,friend),answer=()=>el('guide-answer').textContent
  floor.hush=()=>{}
  const ask=text=>{el('guide-query').value=text;el('guide-ask').onsubmit({preventDefault(){}});ui.update()}
  ask('hello');assert.equal(answer(),'','nobody reads the same sentence twice')
  friend.saying=null;ui.update();assert.match(answer(),/^Hello\./)
  ask('where are you?');assert.equal(answer(),'')
  // The visitor goes on to something else. The old answer does not come after it.
  el('interrupt').onclick();const now=answer()
  friend.saying=null;ui.update();assert.equal(answer(),now);assert.doesNotMatch(now,/I walk with you/)
})

test('when the voice runs out, the walk, the prints and the companion stay',async t=>{
  const revealed=[],written=[]
  const friend={asking:null,at:null,walk:sharedWalk(),hear:()=>null,write:id=>written.push(id),
    reveal:seconds=>revealed.push(seconds),wave(){},dismiss(){},with:true,wake(){}}
  const {tour,route,floor,el,state,sent,receive,ui}=await voiced(t,friend)
  assert.deepEqual(sent.find(m=>m.type==='offer').walk,{rooms:[],heard:[],seen:[],said:[],behind:'screen'})
  receive({type:'action',seq:1,action:'team',expected:tour.view().revision})
  receive({type:'goodbye'})
  assert.equal(revealed.length,1)
  const stops=floor.stops
  receive({type:'end',reason:'expired'})
  assert.equal(ui.live(),false)
  assert.equal(state.stopped,1,'the microphone is released')
  assert.match(el('guide-answer').textContent,/still here/)
  assert.equal(floor.active,true)
  assert.equal(floor.stops,stops)
  assert.equal(el('companion').hidden,false)
  assert.equal(tour.view().moving,true)
  assert.equal(tour.view().destination,'photographs')
  route.arrive();tour.after(.1);await tick();tour.after(.1)
  assert.equal(tour.view().frames.length,1)
  assert.equal(tour.view().room,rooms.photographs)
  assert.equal(ui.speak('host.still'),false)
})

test('a spoken answer reaches the companion only while its own question is open',async t=>{
  const heard=[]
  const friend={asking:null,at:null,walk:sharedWalk(),reveal(){},wave(){},write(){},dismiss(){},wake(){},
    hear(text){heard.push(text);this.asking=null;return 'This way. Follow the light.'}}
  const {sent,receive}=await voiced(t,friend)
  receive({type:'words',seq:1,text:'yes',asking:'shadow.next'})
  assert.equal(sent.at(-1).state,'unheard')
  friend.asking={id:'shadow.next',text:'Shall we go?'}
  receive({type:'words',seq:2,text:'yes',asking:'question'})
  assert.equal(sent.at(-1).state,'unheard')
  receive({type:'words',seq:3,text:'let us',asking:'shadow.next'})
  assert.deepEqual(sent.slice(-2).map(m=>m.type),['observe','receipt'])
  assert.equal(sent.at(-1).state,'heard')
  assert.equal(sent.at(-1).message,'This way. Follow the light.')
  assert.equal(sent.at(-2).view.asking,undefined)
  friend.asking={id:null,text:'My own words, never sent'}
  receive({type:'words',seq:4,text:'no',asking:'question'})
  assert.equal(sent.at(-1).state,'heard')
  assert.deepEqual(heard,['let us','no'])
  assert.doesNotMatch(JSON.stringify(sent),/My own words|let us/)
})

test('the voice is captioned beside the lamp, and what it heard stays in the panel',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const written=[]
  const friend={asking:null,at:null,playing:false,walk:sharedWalk(),reveal(){},wave(){},dismiss(){},hear:()=>null,
    write(id){written.push(id);return true},wake(){},with:true}
  const {el,on,ui,receive,floor,sent}=await voiced(t,friend)
  const friendLine=el('friend-voice'),yours=el('voice-line')
  on['session.input_transcript.delta']({delta:'where are we',start_ms:0,end_ms:400})
  assert.equal(yours.textContent,'where are we')
  assert.equal(yours.hidden,false)
  on['session.output_transcript.delta']({delta:'In Shadow.',start_ms:900,end_ms:1500})
  assert.equal(friendLine.textContent,'In Shadow.')
  assert.equal(friendLine.hidden,false)
  assert.equal(yours.hidden,true,'one of you at a time')
  t.mock.timers.tick(4900)
  assert.equal(friendLine.hidden,false)
  // The question it has just asked stays readable, with its buttons.
  friend.asking={id:'shadow.next',text:'Shall we go and hear it happen?'}
  t.mock.timers.tick(200)
  assert.equal(friendLine.hidden,true)
  assert.deepEqual(written,['shadow.next'])
  // A tape that starts in the middle of a question puts it back in writing.
  on['session.output_transcript.delta']({delta:'Shall we go?',start_ms:6000,end_ms:6400})
  const state={active:true,owner:'archive',background:true,mic:false,muted:false}
  floor.snapshot=()=>({...state})
  ui.update()
  assert.equal(friendLine.hidden,true)
  assert.deepEqual(written,['shadow.next','shadow.next'])
  assert.equal(el('guide-mic').textContent,'On tape')
  // An exhibit beside the visitor closes the microphone, and the button says so.
  state.owner='guide';floor.sounding=true
  ui.update()
  assert.equal(el('guide-mic').textContent,'Mic paused')
  assert.equal(sent.at(-1).view.sounding,true)
  assert.equal(sent.at(-1).view.tape,undefined)
  state.mic=true;floor.sounding=false
  ui.update()
  assert.equal(el('guide-mic').textContent,'Mic on')
  friend.playing=true
  assert.equal(ui.speak('host.still'),false,'never over a recording of the room')
  on['session.output_transcript.delta']({delta:'There.',start_ms:9000,end_ms:9400})
  receive({type:'end',reason:'expired'})
  assert.equal(friendLine.hidden,true)
  assert.equal(yours.hidden,true)
})

test('a typed subject never leaves the page, whichever way the walk goes on',async t=>{
  const {tour,sent,receive}=await voiced(t)
  tour.ask('Show me loneliness')
  assert.equal(tour.view().kind,'loneliness')
  const issue=(seq,action)=>receive({type:'action',seq,action,expected:tour.view().revision})
  issue(1,intent('Turn auto-walk off'))
  assert.equal(sent.at(-2).view.kind,'search')
  issue(2,intent('Pause the walk'));issue(3,intent('Continue our walk'))
  tour.after(.1)
  assert.ok(sent.length>6)
  assert.doesNotMatch(JSON.stringify(sent),/lonel/)
  // The names of its own sets are not the visitor's words.
  issue(4,'team')
  assert.equal(sent.at(-2).view.kind,'team')
})

test('after leave me alone, come back works aloud as well',async t=>{
  let woken=0
  const friend={asking:null,at:null,quiet:false,walk:sharedWalk(),reveal(){},wave(){},write(){},dismiss(){},hear:()=>null,wake(){woken++;this.quiet=false}}
  const {on}=await voiced(t,friend)
  const before=woken,say=(delta,start_ms)=>on['session.input_transcript.delta']({delta,start_ms,end_ms:start_ms+400})
  friend.quiet=true
  say('Who is that?',0);assert.equal(woken,before)
  say('Come back',5000);assert.equal(woken,before+1)
})
