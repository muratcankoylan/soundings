import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from '../walk/guide.js'
import {panel} from '../walk/guide-panel.js'
import {intent,rooms} from '../walk/guide-intent.js'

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

test('the live panel respects reduced motion, takeover and the final receipt before disconnect',async t=>{
  const {tour,route,floor,room,leads}=museum()
  const nodes={}
  const el=id=>nodes[id]??={hidden:true,querySelectorAll:()=>[],getContext:()=>({}),setAttribute(){},focus(){}}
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
  let reduced=false,stopped=0
  const sent=[]
  const socket={readyState:1,send:data=>sent.push(JSON.parse(data)),close(){}}
  const receive=event=>socket.onmessage({data:JSON.stringify(event)})
  const mic={addEventListener(){},stop(){stopped++}}
  class Peer{
    peerConnection={addTrack(){},addEventListener(){}}
    on(){}onConnectionEvent(){}close(){}
    connect({exchangeSdp}){return exchangeSdp('offer')}
  }
  const voiceTransport={socket:()=>socket,sdk:async()=>({OpenAILiveWebRTC:Peer}),
    capture:async()=>({getAudioTracks:()=>[mic],getTracks:()=>[mic]})}
  const ui=panel({tour,route,floor,room,voiceTransport,reduced:()=>reduced,running:()=>true,
    scene:{add(){}},camera:{},wish:{pause(){}},annex:{snapshot:()=>({}),guide(){}}})
  el('guide-open').onclick()
  el('access-code').value='demo'
  el('consent').onsubmit({preventDefault(){}})
  socket.onopen();receive({type:'ticket',ticket:'test'});await tick()
  receive({type:'answer',sdp:'answer'});await tick()
  assert.ok(ui.live())
  const issue=(seq,action,preview=false)=>receive({type:'action',seq,action,preview,expected:tour.view().revision})
  issue(1,'team')
  issue(2,intent('Turn auto-walk off'))
  assert.equal(sent.at(-2).view.moving,false)
  assert.equal(sent.at(-1).state,'answer')
  reduced=true
  issue(3,intent('Turn auto-walk on'))
  assert.match(sent.at(-1).message,/Reduced motion/)
  assert.equal(tour.view().mode,'point')
  reduced=false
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
  assert.equal(stopped,1)
  assert.equal(floor.active,false)
  assert.equal(el('companion').hidden,true)
  assert.equal(el('guide-open').hidden,false)
  issue(8,'team')
  assert.equal(leads.length,3)
})
