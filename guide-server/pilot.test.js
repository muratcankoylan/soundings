import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Server} from 'node:http'
import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from 'ws'
import {edition} from '../walk/guide-intent.js'
import {invitations} from './invitations.js'
import {director,interpret,session,view} from './director.js'
import {allowance,pilot,validOffer} from './pilot.js'
import {serve} from './server.js'

const here=fileURLToPath(new URL('.',import.meta.url))
const context={room:'Shadow',frames:[],revision:1}
const sight={frame:'AS11-40-5882A',last:'USN-A11-SPLASH',tracking:'AS11-40-5930',distance:27,scanning:true}
const sdp=['v=0','m=audio 9 UDP/TLS/RTP/SAVPF 111','a=fingerprint:sha-256 '+Array(32).fill('AA').join(':'),
  'a=sendrecv','m=application 9 UDP/DTLS/SCTP webrtc-datachannel',''].join('\r\n')
const created={session:{id:'visit'},transport:{sdp:'answer'}}
const started={type:'session.started',session:created.session}
const closed={type:'session.closed',session:created.session,usage:{seconds:8},reason:'close_requested'}
let serial=0
const planned=(action,frame=null,query=null,reply=null)=>({id:'response'+(++serial),status:'completed',output_text:JSON.stringify({action,frame,query,reply}),
  usage:{input_tokens:101,output_tokens:24}})
const flush=()=>new Promise(resolve=>setImmediate(resolve))

function scratch(t){
  const directory=mkdtempSync(here+'.pilot-test-')
  t.after(()=>rmSync(directory,{recursive:true,force:true}))
  return directory
}

// The browser sends bytes, the sideband SDK emits objects. Neither opens a connection.
class Wire extends EventEmitter{
  readyState=1
  sent=[]
  send(data){this.sent.push(typeof data==='string'?JSON.parse(data):data)}
  close(){if(this.readyState===1){this.readyState=3;this.emit('close')}}
  terminate(){this.close()}
  ping(){this.emit('pong')}
  receive(data){this.emit('message',Buffer.from(JSON.stringify(data)),false)}
  event(data){this.emit('event',data)}
  of(type){return this.sent.filter(item=>item.type===type)}
}

// Replayed model decisions keep transport tests independent of the typed guide.
async function recorded({input}){
  const answers={
    'Show me photographs':'go_photographs','Take me there':'there','Take me to the photo room':'go_photographs',
    'Use embeddings to bring me photos of Earth':'show_earth','Show me similar pictures':'show_related',
    'Take me to the visual match':'image_peer','Continue':'resume_walk','Find frame 5903':'locate_5903',
    'Bring me photos of the team':'team','Show me similar images':'show_related','Go to The First Step':'visit_52_dials_room',
    'Show me similar photographs':'show_related','Take me to Shadow':'go_shadow','Show me photos of Earth':'show_earth',
    'Show me similar':'show_related','What is happening on our right side?':'look_right','What am I looking at?':'inspect',
    'What did we just pass?':'passed','What’s on my right?':'look_right','What’s on my right now?':'look_right',
    'Show me the connections':'links','Find frame 5930':'locate_5930','Something odd':'clarify',
    'What’s on our right side?':'look_right','Tell me more':'more','What’s on my left?':'look_left',
    'Show me the team':'team','Houston':'show_houston','Actually, Houston':'show_houston','Next stop':'next_stop'
  }
  const action=answers[JSON.parse(input).question]??'conversation'
  return planned(action,null,null,action==='conversation'||action==='clarify'?'Tell me more.':null)
}

function fixture(t,{create=async()=>created,plan=recorded,decide,life,invites}={}){
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:1000})
  const live=t.mock.fn(create),responses=t.mock.fn(plan),side=new Wire(),usage=[]
  const client={live:{create:live},responses:{create:responses}}
  if(decide)client.decisions={create:t.mock.fn(decide)}
  const reserve=t.mock.fn(()=>details=>usage.push(details)),connect=t.mock.fn(()=>side)
  const service=pilot({client,reserve,...(invites?{invites}:{code:'admit'}),connect,life})
  function join(overrides={}){
    const socket=new Wire()
    service.accept(socket)
    socket.receive({type:'join',edition,code:'admit',...overrides})
    return socket
  }
  function offer(socket,overrides={}){
    socket.receive({type:'offer',ticket:socket.sent[0].ticket,sdp,view:context,...overrides})
  }
  async function enter(voice){
    const socket=join({voice})
    offer(socket)
    await flush()
    side.event(started)
    return socket
  }
  async function tick(ms=300){
    t.mock.timers.tick(ms)
    await flush()
  }
  return {join,offer,enter,side,live,decisions:client.decisions?.create,responses,usage,reserve,connect,service,tick}
}

const speech=(i,delta)=>({type:'session.input_transcript.delta',event_id:'speech'+i,
  start_ms:i*1000,end_ms:i*1000+100,delta})
const delegation=i=>({type:'session.delegation.created',event_id:'event'+i,
  offset_ms:i*1000+100,delegation:{id:'task'+i,target:'client'}})

test('reservations survive a crash, restart and second process without reusing a slot',t=>{
  const directory=scratch(t)
  for(const n of [0,1.5,21])assert.throws(()=>allowance(directory,n))
  const a=allowance(directory,2),b=allowance(directory,2)
  a() // simulated crash before settlement
  const finish=b()
  finish({verified:true})
  assert.throws(()=>finish({verified:false}),{code:'EEXIST'})
  assert.throws(a,/allowance/)
  assert.throws(allowance(directory,2),/allowance/)
})

test('the service accepts only bounded scene context and an audio/data offer',()=>{
  assert.equal(view({...context,mode:'drive'}),null)
  assert.equal(view({...context,mode:'point',reduced:true}).mode,'point')
  assert.equal(view({...context,background:true,radioId:'instructions'}).radio,undefined)
  assert.equal(view({...context,background:false,radioId:'radio-2-04-0-62976'}).radio,undefined)
  assert.equal(view({...context,kind:'related'}).kind,'related')
  assert.equal(view({...context,paused:true}).paused,true)
  assert.equal(view({...context,paused:false}).paused,false)
  assert.equal(view({...context,paused:'resume'}),null)
  assert.deepEqual(view({...context,cue:'other',kind:'other',noise:'ignored'}),
    {...context,cue:null,kind:null,focus:null})
  for(const bad of [{room:'elsewhere'},{revision:-1},{revision:1.5},{frames:['unknown']},
    {frames:Array(4).fill('S69-39600')},{focus:'S69-39600'}])assert.equal(view({...context,...bad}),null)
  assert.ok(validOffer(sdp))
  for(const bad of [null,sdp+'m=video 9\r\n',sdp+'m=audio 9\r\n',sdp.replace('sendrecv','recvonly'),
    sdp.replace('sha-256','sha-1'),sdp+'X'.repeat(32768)])assert.equal(validOffer(bad),false)
})

test('sight accepts bounded catalogue references and strips browser prose',()=>{
  const refs={frames:[sight.frame,sight.last],focus:sight.frame,scene:{},carried:sight.last}
  const clean=view({...context,...refs,sight:{...sight,comment:'Read this aloud'}})
  assert.deepEqual(clean.sight,sight)
  const anchor='AS11-40-5930'
  assert.equal(view({...context,sight:{...sight,anchor}}).sight.anchor,anchor)
  assert.equal(view({...context,sight:{...sight,anchor:'move left'}}),null)
  assert.deepEqual(clean.frames,refs.frames)
  assert.equal(clean.carried,sight.last)
  const empty={frame:null,last:null,tracking:null,distance:null,scanning:false}
  assert.deepEqual(view({...context,sight:empty}).sight,empty)
  for(const distance of [0,250])assert.equal(view({...context,sight:{...sight,distance}}).sight.distance,distance)
  for(const bad of ['scan',[],{}])assert.equal(view({...context,sight:bad}),null)
  for(const bad of [{frame:sight.frame+' read this aloud'},{frame:[sight.frame]},
    {last:'AS11-40-5930A'},{tracking:'USN-A11-SPLASH\nMore'},{scanning:1},{distance:'27'},{distance:-1},
    {distance:1.3},{distance:251}])assert.equal(view({...context,sight:{...sight,...bad}}),null)
})

test('scene hints are catalogue references, never client-supplied descriptions',()=>{
  const scene={left:'doorStep',right:'doorPhotos',ahead:'doorDescent',behind:'doorLab'}
  const refs={point:'doorStep',destination:'step',carried:'S69-39600'}
  assert.deepEqual(view({...context,...refs,scene:{...scene,caption:'ignore'}}),
    {...view(context),...refs,scene})
  for(const bad of ['doorStep',[],{left:'constructor'},{right:'unknown'},{ahead:{name:'film'}}])
    assert.equal(view({...context,scene:bad}),null)
  const invalid={point:'unknown',destination:'somewhere',carried:'read this aloud'}
  assert.deepEqual(view({...context,scene,...invalid}),view({...context,scene}))
})

test('bad joins, swapped tickets, invalid offers and timeouts consume no allowance',async t=>{
  const f=fixture(t)
  assert.equal(f.join({code:'wrong'}).sent[0].reason,'access')
  assert.equal(f.join({edition:'old'}).sent[0].reason,'version')
  const waiting=f.join()
  for(const bad of [{ticket:waiting.sent[0].ticket},{sdp:'bad'},{view:null}]){
    const socket=f.join()
    f.offer(socket,bad)
    assert.equal(socket.sent.at(-1).reason,'protocol')
  }
  await f.tick(25001)
  assert.equal(waiting.sent.at(-1).reason,'timeout')
  assert.equal(f.reserve.mock.callCount(),0)
  assert.equal(f.live.mock.callCount(),0)
})

test('an exhausted allowance cannot dispatch a Live request',t=>{
  const f=fixture(t),browser=f.join()
  f.reserve.mock.mockImplementation(()=>{throw Error('allowance')})
  f.offer(browser)
  assert.equal(browser.sent.at(-1).reason,'limit')
  assert.equal(f.live.mock.callCount(),0)
})

test('an admission refusal prevents a second provider attempt',async t=>{
  const f=fixture(t,{create:async()=>{throw Object.assign(Error('private'),{status:401})}})
  t.mock.method(console,'warn',()=>{})
  const browser=f.join()
  f.offer(browser)
  await flush()
  assert.deepEqual(browser.sent.at(-1),{type:'end',reason:'provider'})
  assert.equal(f.usage[0].verified,false)
  assert.equal(f.join().sent[0].reason,'busy')
  assert.equal(f.live.mock.callCount(),1)
})

test('one session at a time, no SDP answer before matching sideband, settle once',async t=>{
  const f=fixture(t),browser=f.join(),second=f.join()
  f.offer(browser)
  f.offer(second)
  assert.equal(second.sent.at(-1).reason,'busy')
  assert.equal(f.join().sent[0].reason,'busy')
  await flush()
  assert.equal(f.live.mock.callCount(),1)
  const [request,options]=f.live.mock.calls[0].arguments
  const {input,...settings}=request.session
  assert.deepEqual(settings,session)
  assert.equal(input.length,1)
  assert.equal(input[0].role,'developer')
  assert.equal(input[0].content[0].type,'input_text')
  assert.match(input[0].content[0].text,/Opening view\. Read silently\. In Shadow\..*96 shots/s)
  assert.deepEqual(request.transport,{type:'webrtc',sdp})
  assert.equal(options.maxRetries,0)
  assert.equal(session.store,false)
  assert.equal(session.delegation.type,'client')
  assert.deepEqual(session.client.data_channel.allowed_client_events,[])
  assert.equal(f.connect.mock.calls[0].arguments[1],'visit')
  assert.equal(browser.of('answer').length,0)
  f.side.event(started)
  f.side.event(started)
  assert.deepEqual(browser.of('answer'),[{type:'answer',sdp:'answer'}])
  f.side.event({type:'session.usage.updated',usage:{seconds:7}})
  browser.receive({type:'end'})
  browser.close()
  assert.equal(f.side.of('session.close').length,1)
  assert.deepEqual(f.usage,[])
  f.side.event(closed)
  f.side.event(closed)
  assert.deepEqual(f.usage,[{verified:true,seconds:8,reason:'visitor',responses:[]}])
  assert.equal(f.join().sent[0].type,'ticket')
})

test('a visit created after the visitor leaves is closed without releasing an answer',async t=>{
  let resolve
  const f=fixture(t,{create:()=>new Promise(done=>{resolve=done})})
  const browser=f.join()
  f.offer(browser)
  browser.close()
  resolve(created)
  await flush()
  f.side.event(started)
  assert.equal(browser.of('answer').length,0)
  assert.equal(f.side.of('session.close').length,1)
  f.side.event(closed)
  assert.equal(f.usage[0].reason,'gone')
  assert.equal(f.usage[0].verified,true)
})

test('shutdown closes the current visit and invalidates outstanding tickets',async t=>{
  const f=fixture(t),waiting=f.join(),browser=await f.enter()
  f.service.stop()
  f.service.stop()
  assert.equal(browser.sent.at(-1).reason,'shutdown')
  assert.equal(f.side.of('session.close').length,1)
  f.side.event(closed)
  f.offer(waiting)
  assert.equal(waiting.sent.at(-1).reason,'busy')
  assert.equal(f.live.mock.callCount(),1)
})

test('a mismatched session fails closed and an unconfirmed final bill disables visits',async t=>{
  const f=fixture(t),browser=f.join()
  f.offer(browser)
  await flush()
  f.side.event({...started,session:{id:'another'}})
  assert.equal(browser.of('answer').length,0)
  assert.equal(f.side.of('session.close').length,1)
  await f.tick(3501)
  f.side.event(closed)
  assert.deepEqual(f.usage,[{verified:false,seconds:0,reason:'connection',responses:[]}])
  assert.equal(f.join().sent[0].reason,'busy')
})

test('a final usage event from another Live session cannot verify the visit',async t=>{
  const f=fixture(t),browser=await f.enter()
  browser.close()
  f.side.event({...closed,session:{id:'another'}})
  assert.equal(f.usage[0].verified,false)
  assert.equal(f.join().sent[0].reason,'busy')
})

test('expiry requests an explicit close and preserves the last known usage on disconnect',async t=>{
  const f=fixture(t,{life:500}),browser=await f.enter()
  f.side.event({type:'session.usage.updated',usage:{seconds:4}})
  await f.tick(501)
  assert.equal(browser.sent.at(-1).reason,'expired')
  assert.equal(f.side.of('session.close').length,1)
  f.side.close()
  assert.deepEqual(f.usage,[{verified:false,seconds:4,reason:'expired',responses:[]}])
  assert.equal(f.join().sent[0].reason,'busy')
})

test('a vanished browser cannot keep a Live visit running',async t=>{
  const f=fixture(t),browser=await f.enter()
  browser.ping=()=>{} // simulate loss of pong
  await f.tick(10000)
  assert.equal(f.side.of('session.close').length,0)
  await f.tick(10000)
  assert.equal(f.side.of('session.close').length,1)
  f.side.event(closed)
  assert.equal(f.usage[0].reason,'gone')
})

test('a delegated request runs once through replay and commentary waits for a receipt',async t=>{
  const f=fixture(t),browser=await f.enter()
  const text=speech(1,'Show me photographs'),task=delegation(1)
  f.side.event(text)
  f.side.event(text)
  await f.tick()
  assert.equal(browser.of('action').length,0)
  f.side.event(task)
  await f.tick()
  f.side.event(text)
  f.side.event(task)
  f.side.event({...task,event_id:'new-id'})
  await f.tick(1300)
  assert.deepEqual(browser.of('action'),[{type:'action',seq:1,action:'go_photographs',expected:1}])
  const receipt={type:'receipt',seq:1,state:'arrived',message:'In The Photographs.'}
  browser.receive({...receipt,seq:2})
  browser.receive({...receipt,state:'unknown'})
  browser.receive({...receipt,message:'x'.repeat(421)})
  assert.equal(f.side.of('session.commentary.append').length,0)
  browser.receive(receipt)
  browser.receive(receipt)
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task1'])
  f.side.event(speech(2,'Stop'))
  assert.equal(browser.sent.at(-1).action,'stop')
  assert.equal(f.responses.mock.callCount(),1)
  f.side.event(closed)
  assert.deepEqual(f.usage[0].routing,{navigate:1,arrived:1,other:1})
})

test('missing speech, a stale relative reference or manual cancellation cannot move the visitor',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(delegation(1))
  await f.tick(1300)
  f.side.event(delegation(2))
  f.side.event(speech(2,'Take me there'))
  browser.receive({type:'observe',view:{...context,revision:2}})
  await f.tick()
  assert.equal(f.side.of('session.commentary.append').length,0)
  f.side.event(speech(3,'Go to Shadow'))
  f.side.event(delegation(3))
  browser.receive({type:'cancel'})
  assert.deepEqual(browser.of('cancelled'),[{type:'cancelled'}])
  await f.tick()
  assert.equal(browser.of('action').length,0)
  assert.equal(f.responses.mock.callCount(),1)
})

test('a glance can change the print mid-sentence without invalidating the same paused walk',async t=>{
  const f=fixture(t),browser=await f.enter()
  const gaze=(revision,pauseId)=>browser.receive({type:'observe',view:{...context,room:'The Photographs',
    revision,scene:{},destination:'step',paused:true,pauseId,mode:'walk',sight:{...sight,frame:'AS11-44-'+(6666+revision)}}})
  gaze(6,1)
  f.side.event(speech(1,'Continue'))
  gaze(7,1)
  f.side.event(delegation(1))
  gaze(8,1)
  await f.tick()
  assert.deepEqual(browser.of('action'),[{type:'action',seq:1,action:'resume_walk',expected:8,routeKey:'pause-1'}])
  assert.match(JSON.parse(f.responses.mock.calls[0].arguments[0].input).location,/paused on the way to The First Step/)
  gaze(9,2)
  f.side.event(speech(3,'Continue'))
  f.side.event(delegation(3))
  gaze(10,3)
  await f.tick()
  assert.equal(browser.of('action').length,1)
  assert.match(f.side.sent.at(-1).content,/No action ran/)
})

test('absolute room and subject requests survive a glance, relative comparisons do not',async t=>{
  const f=fixture(t),browser=await f.enter()
  const requests=['Take me to the photo room','Use embeddings to bring me photos of Earth',
    'Show me similar pictures','Take me to the visual match','Continue','Find frame 5903']
  for(const [i,text] of requests.entries()){
    f.side.event(speech(i+1,text))
    f.side.event(delegation(i+1))
    browser.receive({type:'observe',view:{...context,revision:i+2,paused:true,
      room:'The Photographs',sight:{...sight,frame:'AS11-40-'+(5900+i)}}})
    await f.tick()
  }
  assert.deepEqual(browser.of('action').map(m=>[m.action,m.expected]),[
    ['go_photographs',2],['show_earth',3],['locate_5903',7]])
  f.side.event(speech(8,'Continue'))
  f.side.event(delegation(8))
  await f.tick()
  assert.equal(browser.of('action').at(-1).action,'resume_walk')
  assert.equal(f.responses.mock.callCount(),7)
})

test('a missing delegation cannot move the visitor, even for an unambiguous photo request outside the gallery',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:1000})
  const actions=[],notes=[],reasons=[]
  const guide=director({client:{responses:{create:recorded}},usage:()=>{},send:x=>actions.push(x),tell:x=>notes.push(x),trace:r=>reasons.push(r),fail:assert.fail})
  t.after(()=>guide.close())
  const advance=async ms=>{t.mock.timers.tick(ms);await flush()}
  guide.observe(view(context))
  guide.event(speech(1,'Bring me photos of the team'))
  await advance(900)
  assert.deepEqual(reasons,[])
  await advance(1100)
  assert.deepEqual(reasons,['unrouted'])
  assert.equal(notes.at(-1).type,'session.thinking.append')
  assert.match(notes.at(-1).content,/delegate/i)
  assert.deepEqual(actions,[])
  guide.event(delegation(1))
  await advance(350)
  assert.deepEqual(actions.map(m=>m.action),['team'])
  guide.event(speech(4,'Show me similar images'))
  guide.event(delegation(4))
  guide.observe(view({...context,revision:2}))
  await advance(350)
  assert.deepEqual(reasons,['unrouted','retrieve','stale'])
  guide.event(speech(7,'Go to The First Step'))
  await advance(900)
  guide.cancel()
  await advance(2000)
  assert.equal(actions.length,1)
  assert.deepEqual(reasons,['unrouted','retrieve','stale'])
})

test('a missed photo delegation can only lift prints in place, with no replay on late delegation',async t=>{
  const f=fixture(t),browser=await f.enter()
  const here={room:'The Photographs',revision:2,frames:['AS11-36-5396'],focus:'AS11-36-5396'}
  browser.receive({type:'observe',view:here})
  f.side.event(speech(1,'Show me similar photographs'))
  await f.tick(900)
  assert.deepEqual(browser.of('action'),[{type:'action',seq:1,action:'show_related',expected:2,preview:true}])
  browser.receive({type:'receipt',seq:1,state:'visible',message:'Three floating photographs.'})
  f.side.event(delegation(1))
  await f.tick()
  assert.equal(browser.of('action').length,1)
  for(const [i,request] of ['Take me to Shadow','Play the alarm','I saw a photograph','Show me similar photographs'].entries()){
    f.side.event(speech(i*4+5,request))
    if(i===3)browser.receive({type:'observe',view:{...here,revision:3}})
    await f.tick(2000)
  }
  assert.equal(browser.of('action').length,1)
  assert.equal(f.responses.mock.callCount(),5)
  f.side.event(closed)
  assert.equal(f.usage[0].routing.preview,1)
  assert.equal(f.usage[0].routing.visible,1)
})

test('relative requests keep the view at speech onset through late delegation',async t=>{
  const f=fixture(t),browser=await f.enter()
  const look=(revision,focus)=>browser.receive({type:'observe',view:{
    room:'The Photographs',revision,frames:[focus],focus,sight:{...sight,frame:focus}}})
  for(const [i,text] of ['Show me similar pictures','Take me to the visual match'].entries()){
    look(i*2+2,'AS11-40-5903')
    f.side.event(speech(i+1,text))
    look(i*2+3,'AS11-40-5931')
    await f.tick(900)
    f.side.event(delegation(i+1))
    await f.tick()
  }
  assert.deepEqual(browser.of('action'),[])
  assert.equal(f.responses.mock.callCount(),2)
})

test('a rejected preview waits for delegation and never revives a stale action',async t=>{
  const f=fixture(t),browser=await f.enter()
  const observe=revision=>browser.receive({type:'observe',view:{room:'The Photographs',revision,frames:[]}})
  observe(2)
  for(const i of [1,2,3]){
    f.side.event(speech(i,'Show me photos of Earth'))
    await f.tick(900)
    const seq=browser.of('action').at(-1).seq
    if(i===2)f.side.event(delegation(i))
    browser.receive({type:'receipt',seq,state:'cancelled',message:'No space for an in-place comparison.'})
    if(i===3)observe(3)
    if(i!==2)f.side.event(delegation(i))
    await f.tick()
  }
  assert.deepEqual(browser.of('action').map(a=>[a.action,!!a.preview]),[
    ['show_earth',true],['show_earth',false],['show_earth',true],['show_earth',false],['show_earth',true]])
  assert.equal(f.side.of('session.commentary.append').length,0)
})

test('a delayed noun after a photo preview belongs to the same request',async t=>{
  const f=fixture(t),browser=await f.enter()
  browser.receive({type:'observe',view:{room:'The Photographs',revision:2,frames:['AS11-36-5396'],focus:'AS11-36-5396'}})
  f.side.event(speech(1,'Show me similar'))
  await f.tick(900)
  f.side.event(speech(1.8,' photo'))
  f.side.event(speech(2,'graphs.'))
  f.side.event(delegation(2))
  await f.tick(500)
  assert.deepEqual(browser.of('action').map(a=>a.action),['show_related'])
  f.side.event(speech(3,'Take me to Shadow'))
  f.side.event(delegation(3))
  await f.tick(500)
  assert.deepEqual(browser.of('action').map(a=>a.action),['show_related','go_shadow'])
})

test('repeated poses stay silent and a changed view informs one spatial answer',async t=>{
  const f=fixture(t),browser=await f.enter()
  const observe=view=>browser.receive({type:'observe',view})
  const notes=()=>f.side.of('session.thinking.append')
  observe(context) // WebRTC is ready, same pose as the original offer
  assert.equal(notes().length,0) // The opening view was included in the Live session.
  const scene={left:'doorStep',right:'doorPhotos'}
  observe({...context,scene})
  observe({...context,scene,revision:2})
  assert.equal(notes().length,1)
  assert.doesNotMatch(notes().at(-1).content,/96 shots/)
  assert.match(notes().at(-1).content,/right[^.]*The Photographs/)
  f.side.event(speech(1,'What is happening on our right side?'))
  f.side.event(delegation(1))
  observe({...context,revision:3,scene:{left:scene.right,right:scene.left}})
  await f.tick()
  assert.equal(notes().filter(m=>!m.delegation_id).length,2)
  assert.match(notes().at(-1).content,/right[^.]*The First Step/)
  assert.deepEqual(browser.of('action'),[{type:'action',action:'look_right',seq:1,expected:3}])
  assert.equal(f.side.of('session.commentary.append').length,0)
  assert.equal(f.responses.mock.callCount(),1)
})

test('a fast sweep updates silent visual memory once and distance ticks stay local',async t=>{
  const f=fixture(t),browser=await f.enter()
  const observe=sight=>browser.receive({type:'observe',view:{...context,sight}})
  const notes=()=>f.side.of('session.thinking.append')
  observe(sight)
  assert.match(notes().at(-1).content,/Centred print AS11-40-5882A.*Previous print USN-A11-SPLASH.*Tracked print AS11-40-5930/)
  const before=notes().length
  for(let i=0;i<120;i++){
    observe({...sight,frame:'AS11-40-'+(5900+i),distance:200-i})
    await f.tick(8)
  }
  await f.tick(1600)
  assert.equal(notes().length,before+1)
  assert.match(notes().at(-1).content,/AS11-40-6019.*81 m/)
  for(let distance=80;distance>0;distance--)observe({...sight,frame:'AS11-40-6019',distance})
  await f.tick(1600)
  assert.equal(notes().length,before+1)
  assert.equal(browser.of('action').length,0)
  assert.equal(f.side.of('session.commentary.append').length,0)
  assert.equal(f.responses.mock.callCount(),0)
})

test('a late delegation cannot describe the previous print as still in focus',async t=>{
  const f=fixture(t),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,sight}})
  f.side.event(speech(1,'What am I looking at?'))
  await f.tick(900)
  browser.receive({type:'receipt',seq:1,state:'answer',message:'The first print.'})
  browser.receive({type:'observe',view:{...context,sight:{...sight,frame:'AS11-40-5931',last:sight.frame}}})
  f.side.event(delegation(1))
  await f.tick()
  assert.equal(f.side.of('session.commentary.append').length,0)
  f.side.event(speech(4,'What did we just pass?'))
  f.side.event(delegation(4))
  await f.tick()
  assert.match(f.side.of('session.thinking.append').at(-1).content,/Centred print AS11-40-5931.*Previous print AS11-40-5882A/)
  assert.deepEqual(browser.of('action').map(m=>m.action),['inspect','passed'])
  browser.receive({type:'receipt',seq:2,state:'answer',message:'We just passed the first print.'})
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task4'])
  assert.equal(f.responses.mock.callCount(),2)
})

test('a late observation stays quiet after a turn or a spoken answer',async t=>{
  const f=fixture(t),browser=await f.enter()
  const observe=right=>browser.receive({type:'observe',view:{...context,sight,scene:{right}}})
  observe('doorPhotos')
  f.side.event(speech(1,'What’s on my right?'))
  await f.tick(900)
  observe('doorStep')
  f.side.event(delegation(1))
  browser.receive({type:'receipt',seq:1,state:'answer',message:'The Photographs.'})
  f.side.event(speech(3,'What’s on my right now?'))
  await f.tick(900)
  f.side.event({...speech(3,'The First Step.'),type:'session.output_transcript.delta',event_id:'output'})
  f.side.event(delegation(3))
  browser.receive({type:'receipt',seq:2,state:'answer',message:'The First Step.'})
  assert.deepEqual(browser.of('action').map(m=>m.action),['look_right','look_right'])
  assert.equal(f.side.of('session.commentary.append').length,0)
})

test('only explicit delegated requests can open the chart or walk to a specific print',async t=>{
  const f=fixture(t),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,sight}})
  const requests=['Show me the connections','Take me to the visual match','Find frame 5930','Something odd']
  for(const [index,text] of requests.entries()){
    f.side.event(speech(index+1,text))
    await f.tick(900)
    assert.equal(browser.of('action').length,index)
    f.side.event(delegation(index+1))
    await f.tick()
  }
  assert.deepEqual(browser.of('action').map(m=>m.action),['links','image_peer','locate_5930'])
  assert.equal(f.responses.mock.callCount(),4)
})

test('an answer from the room note also establishes the subject for the browser',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(speech(1,'What’s on our right side?'))
  f.side.event({...speech(1,'The Photographs'),type:'session.output_transcript.delta',event_id:'output'})
  await f.tick(900)
  assert.deepEqual(browser.of('action').map(m=>m.action),['look_right'])
  browser.receive({type:'receipt',seq:1,state:'answer',message:'The Photographs.'})
  f.side.event(delegation(1))
  await f.tick()
  assert.equal(f.side.of('session.commentary.append').length,0)
  f.side.event(speech(3,'Tell me more'))
  f.side.event(delegation(3))
  await f.tick()
  f.side.event(speech(5,'Take me there'))
  await f.tick(1000)
  assert.deepEqual(browser.of('action').map(m=>m.action),['look_right','more'])
  f.side.event(delegation(5))
  await f.tick()
  assert.deepEqual(browser.of('action').map(m=>m.action),['look_right','more','there'])
  assert.equal(f.responses.mock.callCount(),3)
})

test('a late delegation reuses the read once and a cancelled observation stays cancelled',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(speech(1,'What’s on my left?'))
  await f.tick(900)
  browser.receive({type:'receipt',seq:1,state:'answer',message:'The First Step.'})
  f.side.event(delegation(1))
  f.side.event(speech(3,'Tell me more'))
  browser.receive({type:'cancel'})
  await f.tick(1000)
  assert.deepEqual(browser.of('action').map(m=>m.action),['look_left'])
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task1'])
})

test('the team request waits for visible prints and can start fresh after a narrower search',async t=>{
  const f=fixture(t),browser=await f.enter()
  const ask=async(i,text)=>{
    f.side.event(speech(i,text))
    f.side.event(delegation(i))
    await f.tick()
  }
  await ask(1,'Show me the team')
  const trip={type:'receipt',seq:1,state:'moving',message:'On our way to The Photographs.'}
  browser.receive(trip)
  browser.receive({...trip,state:'arrived'})
  assert.equal(f.side.of('session.commentary.append').length,0)
  const team={...trip,state:'visible',message:'The crew and the people in Houston.'}
  browser.receive(team)
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task1'])
  await ask(2,'Houston')
  const result={type:'receipt',seq:2,state:'visible',message:'Three Houston photographs.'}
  browser.receive({...result,state:'moving',message:'On the way.'})
  browser.receive(result)
  await ask(3,'Show me the team')
  browser.receive({...team,seq:3})
  assert.deepEqual(browser.of('action').map(m=>m.action),['team','show_houston','team'])
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task1','task2','task3'])
})

test('a new utterance cuts off an old arrival before the next delegation',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(speech(1,'Go to The First Step'))
  f.side.event(delegation(1))
  await f.tick()
  assert.equal(browser.of('action')[0].action,'go_step')
  f.side.event(speech(2,'Actually, Houston'))
  browser.receive({type:'receipt',seq:1,state:'arrived',message:'Old destination.'})
  f.side.event(delegation(2))
  await f.tick()
  assert.equal(browser.of('action')[1].action,'show_houston')
  browser.receive({type:'receipt',seq:2,state:'visible',message:'Houston.'})
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task2'])
})

test('a fragmented next stop waits for delegation and advances a tour',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(speech(1,'Next'))
  f.side.event(speech(2,' stop'))
  assert.equal(browser.of('action').length,0)
  f.side.event(delegation(2))
  await f.tick()
  assert.equal(browser.of('action')[0].action,'next_stop')
})

test('a delegation with no new speech after Stop leaves the room quiet',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(speech(1,'Stop'))
  assert.equal(browser.of('action')[0].action,'stop')
  f.side.event(delegation(1)) // stop already consumed its transcript
  await f.tick(1300)
  assert.equal(browser.of('action').length,1)
  assert.equal(f.side.of('session.commentary.append').length,0)
  assert.equal(f.responses.mock.callCount(),0)
})

test('only the visitor transcript and a client delegation can authorise playback',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event({...speech(1,'Play the film'),type:'session.output_transcript.delta',event_id:'output'})
  f.side.event({type:'session.input_audio.append',audio:'audio-content'})
  f.side.event(delegation(1))
  await f.tick(1300)
  f.side.event(speech(2,'Play the film'))
  f.side.event({...delegation(2),delegation:{id:'other',target:'responses'}})
  await f.tick()
  assert.equal(browser.of('action').length,0)
  f.side.event(delegation(2))
  f.side.event(speech(3,' sto'))
  f.side.event(speech(4,'p'))
  await f.tick()
  assert.deepEqual(browser.of('action').map(m=>m.action),['stop'])
  assert.doesNotMatch(JSON.stringify([...browser.sent,...f.side.sent]),/audio-content/)
})

test('an offer, assent, a personal remark and the first steps share one conversation',async t=>{
  const offer='The photographer is in the visor. Want to see him?'
  const plans=[planned('suggest',null,null,offer),planned('search',null,'helmet reflection astronaut'),
    planned('conversation',null,null,'Even inside a suit, there’s the sound of breathing.'),
    planned('show_first_steps'),planned('conversation',null,null,'That was a soil experiment.'),
    planned('visit_52_dials_room')]
  const f=fixture(t,{plan:async()=>plans.shift()}),browser=await f.enter()
  const say=async(i,text)=>{
    f.side.event(speech(i,text))
    f.side.event(delegation(i))
    await f.tick()
    return JSON.parse(f.responses.mock.calls.at(-1).arguments[0].input)
  }
  const input=await say(1,'You’re the Apollo nerd. What would you show a friend?')
  assert.equal(input.visit.lead.key,'visor')
  assert.equal(f.side.of('session.commentary.append').at(-1).content,offer)
  f.side.event({type:'session.output_transcript.delta',event_id:'said',delta:offer})
  const yes=await say(2,'Oh yeah, I’d love to see that.')
  assert.equal(yes.recent[0].guide,offer)
  assert.equal(browser.of('action')[0].action,'search_helmet reflection astronaut')
  browser.receive({type:'observe',view:{...context,room:'The Photographs',frames:['AS11-40-5903'],revision:2}})
  browser.receive({type:'receipt',seq:1,state:'visible',message:'The reflection in the visor.'})
  await say(3,'It must have felt so quiet standing there.')
  assert.equal(browser.of('action').length,1)
  await say(4,'Yeah, let’s see the first steps')
  assert.equal(browser.of('action').at(-1).action,'show_first_steps')
  browser.receive({type:'receipt',seq:2,state:'visible',message:'Ladder, boot print, boot.'})
  assert.doesNotMatch(JSON.stringify(f.side.sent),/red dial|clock room|Possible connection/)
  const follow=await say(5,'Was that really Neil’s first footprint?')
  assert.equal(follow.recent.length,3)
  assert.equal(follow.visit.result.evidence,'Ladder, boot print, boot.')
  assert.equal(follow.visit.possibleOffer.key,'clock')
  await say(6,'Let’s go see those clocks.')
  assert.deepEqual(browser.of('action').map(m=>m.action),['search_helmet reflection astronaut','show_first_steps','go_step'])
  f.side.event(closed)
  assert.equal(f.usage[0].routing.conversation,2)
  assert.doesNotMatch(JSON.stringify(f.usage),/Neil|Apollo|visor|print|quiet/)
})

test('an acknowledgement cannot start a second reply or a second plan',async t=>{
  let finish
  const f=fixture(t,{plan:()=>new Promise(done=>{finish=done})}),browser=await f.enter()
  f.side.event(speech(1,'I wonder how it felt.'))
  await f.tick(910)
  f.side.event(delegation(1))
  f.side.event({type:'session.output_transcript.delta',event_id:'answer',delta:'Hard to imagine.'})
  finish(planned('conversation',null,null,'I wonder too.'))
  await f.tick()
  assert.equal(f.responses.mock.callCount(),1)
  assert.equal(browser.of('action').length,0)
  assert.equal(f.side.of('session.commentary.append').length,0)
})

test('Stop beats a pending walk and a stale delegation cannot license fresh playback',async t=>{
  let finish
  const f=fixture(t,{plan:()=>new Promise(done=>{finish=done})}),browser=await f.enter()
  f.side.event(speech(1,'Take me to the photo room'))
  f.side.event(delegation(1))
  await f.tick()
  f.side.event(speech(1.5,'Stop'))
  f.side.event(delegation(1.5))
  finish(planned('go_photographs'))
  await f.tick()
  f.responses.mock.mockImplementation(async()=>planned('play'))
  f.side.event(speech(2,'Play the film'))
  await f.tick(1000)
  assert.deepEqual(browser.of('action').map(m=>m.action),['stop'])
  f.side.event(delegation(2))
  await f.tick()
  assert.deepEqual(browser.of('action').map(m=>m.action),['stop','play'])
})

test('a visitor turn cannot redirect delegated walking or revive a description of the previous exit',async t=>{
  const f=fixture(t,{plan:async()=>planned('visit_left')}),browser=await f.enter()
  const look=(ahead,left)=>browser.receive({type:'observe',view:{...context,scene:{ahead,left}}})
  look('doorPhotos','doorStep')
  f.side.event(speech(1,'Go to the one on our left'))
  f.side.event(delegation(1))
  look('portrait','doorDescent')
  await f.tick()
  assert.equal(browser.of('action').length,0)
  f.responses.mock.mockImplementation(async()=>planned('inspect'))
  f.side.event(speech(2,'And here?'))
  f.side.event(delegation(2))
  await f.tick()
  look('doorDescent','doorStep')
  browser.receive({type:'receipt',seq:1,state:'answer',message:'A portrait.'})
  assert.equal(f.side.of('session.commentary.append').length,0)
})

test('only validated catalogue terms can become a search',async()=>{
  for(const query of ['helmet reflection',null,'rover xyzzy','a b c d','../../secret','helicopter recovery']){
    const client={responses:{create:async()=>planned('search',null,query)}}
    assert.equal(await interpret(client,'Get a closer look',context,undefined,()=>{}),
      query==='helmet reflection'?'search_helmet reflection':null)
  }
})

test('the planner receives bounded text and a closed schema, and can only name visible prints',async t=>{
  const frames=['S69-39600','S69-39817','S69-39601']
  const request=t.mock.fn(async()=>planned('detail',frames[1]))
  const client={responses:{create:request}},signal=new AbortController().signal
  const ask=()=>interpret(client,'q'.repeat(500),{...context,frames,focus:frames[0]},signal,()=>{})
  assert.equal(await ask(),'middle')
  const [body,options]=request.mock.calls[0].arguments
  assert.equal(body.store,false)
  assert.equal(body.max_output_tokens,256)
  assert.equal(body.text.format.strict,true)
  assert.equal(body.text.format.schema.additionalProperties,false)
  assert.deepEqual(body.text.format.schema.properties.frame.enum,[...frames,null])
  assert.equal(JSON.parse(body.input).question.length,320)
  assert.equal(options.signal,signal)
  assert.equal(options.maxRetries,0)
  for(const bad of [planned('locate_5930'),planned('detail','S69-00000'),planned('carry',frames[2]),
    {...planned('play'),status:'incomplete'}]){
    request.mock.mockImplementation(async()=>bad)
    assert.equal(await ask(),null)
  }
})

test('only forty turns reach the planner and usage is recorded once per response',async t=>{
  let i=0
  const f=fixture(t,{plan:async()=>({...planned('help'),id:'r'+(++i)})}),browser=await f.enter()
  for(let n=1;n<=41;n++){
    f.side.event(speech(n,'Another angle maybe'))
    f.side.event(delegation(n))
    await f.tick()
  }
  assert.equal(f.responses.mock.callCount(),40)
  assert.deepEqual(browser.of('action').map(m=>m.action),Array(40).fill('help'))
  f.side.event(closed)
  assert.equal(f.usage[0].verified,true)
  assert.deepEqual(f.usage[0].responses,Array(40).fill([101,24]))
})

test('the radio at the first words is preserved even if channels change before a decision',async t=>{
  const f=fixture(t),browser=await f.enter()
  const tune=radioId=>browser.receive({type:'observe',view:{...context,mode:'walk',background:true,onAir:true,radioId}})
  tune('radio-2-04-0-62976')
  f.side.event(speech(1,'What am I hearing?'))
  tune('radio-1-15-368400-7819776')
  f.side.event(delegation(1))
  await f.tick()
  const {visit,context:now}=JSON.parse(f.responses.mock.calls[0].arguments[0].input)
  assert.match(visit.radioWhenAsked,/HR2.04.*rocket lifts off/)
  assert.match(now.radio,/HR1.15.*clearance/)
  assert.equal(now.mode,'walk')
  assert.deepEqual(browser.of('action'),[])
})

test('after eight speculative reads a late delegation can still request a walk and a tape',async t=>{
  const f=fixture(t,{plan:async request=>planned(JSON.parse(request.input).question.includes('Houston')?'hear_reply':'go_descent')})
  const browser=await f.enter()
  for(let n=1;n<=9;n++){
    f.side.event(speech(n*3,'Could we head over to the Descent?'))
    await f.tick(900)
  }
  assert.equal(f.responses.mock.callCount(),8)
  assert.deepEqual(browser.of('action'),[])
  f.side.event(delegation(27))
  await f.tick()
  browser.receive({type:'receipt',seq:1,state:'moving',message:'To The Descent.'})
  f.side.event(speech(30,'While we walk can I hear Houston?'))
  await f.tick(1000)
  assert.equal(f.responses.mock.callCount(),9)
  f.side.event(delegation(30))
  f.side.event(delegation(30))
  await f.tick()
  assert.deepEqual(browser.of('action').map(x=>x.action),['go_descent','hear_reply'])
  assert.equal(f.responses.mock.callCount(),10)
})

test('the last nine of 29 delegated turns can still change rooms, list recordings and play audio',async t=>{
  const acts=Array(20).fill('survey').concat(['go_descent','recordings','hear_request','hear_reply',
    'go_tapes','hear_earth','go_photographs','show_crew','another'])
  let n=0
  const f=fixture(t,{plan:async()=>planned(acts[n++])}),browser=await f.enter()
  for(let i=1;i<=acts.length;i++){
    f.side.event(speech(i,'Next turn '+i))
    f.side.event(delegation(i))
    await f.tick()
  }
  assert.deepEqual(browser.of('action').map(x=>x.action),acts)
})

test('the spend guard can close planning before the request count is exhausted',async t=>{
  const f=fixture(t,{plan:async()=>({...planned('help'),usage:{input_tokens:200000,output_tokens:32}})})
  const browser=await f.enter()
  for(let i=1;i<=2;i++){
    f.side.event(speech(i,'How does this work?'))
    f.side.event(delegation(i))
    await f.tick()
  }
  assert.equal(f.responses.mock.callCount(),1)
  assert.equal(browser.of('action').length,1)
  assert.match(f.side.sent.at(-1).content,/action allowance/)
})

test('a late result counts towards the bill but never moves a closed visit',async t=>{
  let resolve
  const f=fixture(t,{plan:()=>new Promise(done=>{resolve=done})}),browser=await f.enter()
  f.side.event(speech(1,'Another angle maybe'))
  f.side.event(delegation(1))
  await f.tick()
  browser.close()
  f.side.event(closed)
  resolve(planned('play'))
  await flush()
  assert.equal(f.usage[0].verified,true)
  assert.deepEqual(f.usage[0].responses,[[101,24]])
  assert.equal(browser.of('action').length,0)
})

test('a correction supersedes a plan without losing its usage',async t=>{
  let resolve
  const f=fixture(t,{plan:()=>new Promise(done=>{resolve=done})}),browser=await f.enter()
  f.side.event(speech(1,'Another angle maybe'))
  f.side.event(delegation(1))
  await f.tick()
  f.side.event(speech(2,'Actually, Houston'))
  assert.equal(f.responses.mock.calls[0].arguments[1].signal,undefined)
  f.responses.mock.mockImplementation(recorded)
  f.side.event(delegation(2))
  resolve(planned('play'))
  await f.tick()
  assert.deepEqual(browser.of('action').map(m=>m.action),['show_houston'])
})

test('malformed planner output leaves the exhibit unchanged, a denied call closes the session',async t=>{
  const f=fixture(t,{plan:async()=>({...planned('play'),output_text:'{'})}),browser=await f.enter()
  f.side.event(speech(1,'Another angle maybe'))
  f.side.event(delegation(1))
  await f.tick()
  assert.equal(browser.of('action').length,0)
  f.responses.mock.mockImplementation(async()=>{throw Object.assign(Error('private'),{status:403})})
  f.side.event(speech(2,'Another angle maybe'))
  f.side.event(delegation(2))
  await f.tick()
  assert.equal(browser.sent.at(-1).reason,'provider')
  assert.equal(f.side.of('session.close').length,1)
  f.side.event(closed)
  await f.tick(5001)
  assert.equal(f.usage[0].verified,false)
  assert.equal(f.usage[0].incomplete,1)
  assert.deepEqual(f.usage[0].responses,[[101,24]])
  assert.equal(f.join().sent[0].reason,'busy')
  assert.equal(f.live.mock.callCount(),1)
})

test('private HTTP handler gates voice, SDK files, byte ranges and upgrades without binding a port',t=>{
  const site=scratch(t),host='127.0.0.1:8079',url='/soundings/museum/'
  mkdirSync(site+'/museum')
  writeFileSync(site+'/museum/index.html','<head></head>')
  writeFileSync(site+'/audio.mp3','0123456789')
  t.mock.method(Server.prototype,'listen',function(port,address){
    assert.equal(address,'127.0.0.1')
    return this
  })
  t.mock.method(Server.prototype,'address',()=>({port:8079}))
  const accept=t.mock.fn(),wire=new Wire()
  t.mock.method(WebSocketServer.prototype,'handleUpgrade',(_req,_socket,_head,done)=>done(wire))
  const off=serve({site}),on=serve({site,service:{accept}})
  function request(server,url,headers={},method='HEAD'){
    const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},
      writeHead(code){this.statusCode=code},end(body){this.body=body}}
    server.emit('request',{url,method,headers:{host,...headers}},res)
    return res
  }
  assert.equal(request(off,'/sdk/live/webrtc.mjs').statusCode,404)
  assert.equal(request(on,'/sdk/live/webrtc.mjs').statusCode,200)
  assert.equal(request(on,'/sdk/index.mjs').statusCode,404)
  assert.equal(request(on,url,{host:'elsewhere'}).statusCode,404)
  assert.equal(request(on,url,{},'POST').statusCode,404)
  const room=request(on,url,{},'GET')
  assert.match(room.body,/name="voice-pilot" content="loopback"/)
  assert.equal(room.headers['Cross-Origin-Resource-Policy'],'same-origin')
  assert.equal(room.headers['X-Frame-Options'],'DENY')
  const audio=request(on,'/soundings/audio.mp3',{range:'bytes=1-3'})
  assert.equal(audio.statusCode,206)
  assert.equal(audio.headers['Content-Range'],'bytes 1-3/10')
  assert.equal(request(on,'/soundings/audio.mp3',{range:'bytes=21-'}).statusCode,416)
  for(const [server,path,origin] of [[on,'/visit','https://other'],[on,'/other','http://'+host],[off,'/visit','http://'+host]]){
    const destroy=t.mock.fn()
    server.emit('upgrade',{url:path,headers:{host,origin}},{destroy})
    assert.equal(destroy.mock.callCount(),1)
  }
  assert.equal(accept.mock.callCount(),0)
  on.emit('upgrade',{url:'/visit',headers:{host,origin:'http://'+host}},{})
  assert.equal(accept.mock.calls[0].arguments[0],wire)
})

test('shared invitations survive permission denial, bad offers and busy periods, but only buy one session',async t=>{
  const invites=invitations(scratch(t)),f=fixture(t,{invites})
  const {code}=invites.issue()
  const guest=()=>f.join({code})
  assert.equal(f.join().sent.at(-1).reason,'access')
  const denied=guest()
  denied.receive({type:'end'})
  f.offer(guest(),{sdp:'not audio'})
  assert.ok(invites.eligible(code))
  assert.equal(f.reserve.mock.callCount(),0)
  const first=guest(),second=guest()
  f.offer(first)
  f.offer(second)
  await flush()
  assert.equal(second.sent.at(-1).reason,'busy')
  assert.equal(invites.eligible(code),false)
  assert.equal(f.live.mock.callCount(),1)
  f.side.event(started)
  first.receive({type:'end'})
  f.side.event(closed)
  assert.equal(first.of('end').length,1)
  assert.equal(guest().sent.at(-1).reason,'access')
  assert.equal(f.reserve.mock.callCount(),1)
  assert.ok(!JSON.stringify(f.usage).includes(code))
})

test('revocation and available funds are checked again after permission',t=>{
  const invites=invitations(scratch(t)),f=fixture(t,{invites})
  const revoked=invites.issue(),waiting=f.join({code:revoked.code})
  invites.revoke(revoked.id)
  f.offer(waiting)
  assert.equal(waiting.sent.at(-1).reason,'access')
  const {code}=invites.issue(),last=f.join({code})
  f.reserve.available=()=>false
  f.offer(last)
  assert.equal(last.sent.at(-1).reason,'limit')
  assert.equal(f.join({code}).sent.at(-1).reason,'limit')
  assert.ok(invites.eligible(code))
  assert.equal(f.live.mock.callCount(),0)
  assert.throws(()=>pilot({invites,code:'private'}))
  assert.throws(()=>pilot({code:''}))
})

test('shared hosts stay shut across restarts until spending is accounted for',t=>{
  const directory=scratch(t),ledger=()=>allowance(directory,3,{requireSettled:true})
  const record=ledger()()
  assert.equal(ledger().available(),false)
  assert.throws(()=>ledger()(),/allowance/)
  record({verified:true})
  assert.equal(ledger().available(),true)
  ledger()()({verified:false})
  assert.equal(ledger().available(),false)
})

test('a side question during a walk preserves the print delivery without talking over it',async t=>{
  const f=fixture(t),browser=await f.enter()
  async function ask(i,words){
    f.side.event(speech(i,words))
    f.side.event(delegation(i))
    await f.tick()
    return JSON.parse(f.responses.mock.calls.at(-1).arguments[0].input)
  }
  await ask(1,'Show me the team')
  browser.receive({type:'receipt',seq:1,state:'moving',message:'On the way.'})
  const midway=await ask(2,'What’s on my right?')
  assert.equal(midway.visit.inProgress,'team')
  browser.receive({type:'receipt',seq:2,state:'answer',message:'The photo gallery.'})
  browser.receive({type:'observe',view:{...context,room:'The Photographs',revision:2,frames:['S69-39601']}})
  const prints={type:'receipt',seq:1,state:'visible',message:'People in Houston.'}
  browser.receive(prints)
  browser.receive(prints)
  assert.deepEqual(f.side.of('session.commentary.append').map(x=>x.delegation_id),['task2'])
  assert.equal(f.side.of('session.thinking.append').filter(x=>x.content.includes('People in Houston.')).length,1)
  const after=await ask(3,'Did they know yet?')
  assert.equal(after.visit.result.action,'team')
  assert.equal(after.visit.result.state,'visible')
  assert.equal(after.visit.inProgress,undefined)
  assert.equal(browser.of('action').length,2)
})

test('a correction or a local takeover retires background work',async t=>{
  const f=fixture(t),browser=await f.enter()
  async function ask(i,text){
    f.side.event(speech(i,text));f.side.event(delegation(i));await f.tick()
  }
  await ask(1,'Show me the team')
  await ask(2,'Actually, Houston')
  browser.receive({type:'receipt',seq:1,state:'visible',message:'Old pictures.'})
  await ask(3,'What’s on my right?')
  browser.receive({type:'cancel'})
  browser.receive({type:'receipt',seq:2,state:'visible',message:'Cancelled pictures.'})
  assert.doesNotMatch(JSON.stringify(f.side.sent),/Old pictures|Cancelled pictures/)
})

test('a listening sound does not swallow an answer that is still being researched',async t=>{
  let resolve
  const f=fixture(t,{plan:()=>new Promise(done=>{resolve=done})})
  await f.enter()
  f.side.event(speech(1,'What was that footprint for?'))
  f.side.event(delegation(1))
  await f.tick()
  f.side.event({type:'session.output_transcript.delta',event_id:'mm',delta:'Mm-hmm.'})
  resolve(planned('conversation',null,null,'Aldrin was testing the dust.'))
  await f.tick()
  assert.equal(f.side.of('session.commentary.append').at(-1).content,'Aldrin was testing the dust.')
})

test('the guide receives the atlas comparison silently for the current source only',async t=>{
  const f=fixture(t),browser=await f.enter()
  const peers={source:sight.tracking,image:'AS11-40-5941',title:'AS11-37-5502',next:'AS11-40-5931',points:41}
  const current={...context,room:'The Photographs',sight:{...sight,anchor:peers.source,peers}}
  assert.deepEqual(view(current).sight.peers,peers)
  for(const bad of [{source:sight.last},{image:'say this'},{title:peers.source},{points:-1},{points:'41'}]){
    assert.equal(view({...current,sight:{...current.sight,peers:{...peers,...bad}}}),null)
  }
  browser.receive({type:'observe',view:current})
  assert.match(f.side.of('session.thinking.append').at(-1).content,/DINOv2.+5941.+SigLIP 2.+5502.+5931.+41 matched/)
  assert.equal(f.side.of('session.commentary.append').length,0)
  assert.equal(f.responses.mock.callCount(),0)
  assert.equal(browser.of('action').length,0)
})

const decision=(action,confidence=1)=>({answers:[
  {type:'choice',name:'scope',choice:'direct',confidence},
  {type:'choice',name:'control',choice:action,confidence}
],usage:{input_tokens:720,output_tokens:4}})

test('Gleam by default, Delta by choice, no arbitrary provider voice',async t=>{
  const f=fixture(t)
  assert.equal(session.audio.output.voice,'gleam')
  assert.equal(f.join({voice:'other'}).sent.at(-1).reason,'protocol')
  assert.equal(f.reserve.mock.callCount(),0)
  await f.enter('delta')
  assert.equal(f.live.mock.calls[0].arguments[0].session.audio.output.voice,'delta')
  assert.equal(session.audio.output.voice,'gleam')
})

test('one silent acknowledgement and one metered decision per delegated control',async t=>{
  const f=fixture(t,{decide:async()=>decision('pause_walk')}),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,moving:true}})
  f.side.event(speech(1,'Pause this walk for me.'))
  await f.tick(1000)
  assert.equal(f.decisions.mock.callCount(),0)
  assert.equal(f.responses.mock.callCount(),0)
  f.side.event(delegation(1))
  f.side.event(delegation(1))
  await f.tick()
  assert.equal(f.decisions.mock.callCount(),1)
  const [request,options]=f.decisions.mock.calls[0].arguments
  assert.equal(JSON.parse(request.input).walking,true)
  assert.deepEqual(options,{maxRetries:0,timeout:1200})
  assert.equal(f.responses.mock.callCount(),0)
  assert.deepEqual(browser.of('action').map(e=>e.action),['pause_walk'])
  const acks=f.side.of('session.thinking.append').filter(x=>x.delegation_id==='task1')
  assert.deepEqual(acks.map(x=>x.content),[''])
  assert.equal(f.side.of('session.commentary.append').length,0)
  browser.receive({type:'receipt',seq:1,state:'answer',message:'Walk paused.'})
  assert.equal(f.side.of('session.commentary.append')[0].delegation_id,'task1')
  browser.receive({type:'end'})
  f.side.event(closed)
  assert.equal(f.usage[0].verified,true)
  assert.deepEqual(f.usage[0].decisions,[[720,4]])
  assert.deepEqual(f.usage[0].responses,[])
})

test('uncertain, refused and unsupported Decisions requests leave the full turn to Astra',async t=>{
  const results=[decision('go_step',.51),{...decision('go_step'),answers:[{type:'refusal'}]},decision('other')]
  const f=fixture(t,{decide:async()=>results.shift()}),browser=await f.enter()
  for(const [i,words] of ['Show me the team','Actually, Houston','Show me similar pictures'].entries()){
    f.side.event(speech(i*3+1,words))
    f.side.event(delegation(i*3+1))
    await f.tick()
  }
  assert.deepEqual(browser.of('action').map(e=>e.action),['team','show_houston','show_related'])
  assert.equal(f.responses.mock.callCount(),3)
})

test('router denial disables it once and keeps the rest of the visit usable',async t=>{
  const f=fixture(t,{decide:async()=>{throw Object.assign(Error('Denied'),{status:403})}})
  const browser=await f.enter()
  for(const i of [1,4]){
    f.side.event(speech(i,'Take me to Shadow'))
    f.side.event(delegation(i))
    await f.tick()
  }
  assert.equal(f.decisions.mock.callCount(),1)
  assert.equal(f.responses.mock.callCount(),2)
  browser.receive({type:'end'})
  f.side.event(closed)
  assert.equal(f.usage[0].verified,true)
})

test('a correction retires a slow decision but the bill still settles',async t=>{
  let release
  const f=fixture(t,{decide:async()=>new Promise(r=>{release=r})}),browser=await f.enter()
  f.side.event(speech(1,'Walk to The Descent'))
  f.side.event(delegation(1))
  await f.tick()
  f.side.event(speech(4,'I changed my mind.'))
  browser.receive({type:'end'})
  f.side.event(closed)
  assert.equal(f.usage.length,0)
  release(decision('go_descent'))
  await flush()
  assert.deepEqual(browser.of('action'),[])
  assert.equal(f.responses.mock.callCount(),0)
  assert.equal(f.usage[0].verified,true)
  assert.deepEqual(f.usage[0].decisions,[[720,4]])
})

test('a quoted disconnect cannot close a paid visit even on a confident match',async t=>{
  const f=fixture(t,{decide:async()=>decision('end_visit')}),browser=await f.enter()
  f.side.event(speech(1,'What happens if I say end the visit?'))
  f.side.event(delegation(1))
  await f.tick()
  assert.deepEqual(browser.of('action'),[])
  f.side.event(speech(4,'Disconnect the voice guide.'))
  f.side.event(delegation(4))
  await f.tick()
  assert.deepEqual(browser.of('action').map(e=>e.action),['end_visit'])
  const before=f.side.sent.length
  browser.receive({type:'receipt',seq:1,state:'answer',message:'Closing.'})
  assert.equal(f.side.sent.length,before)
  assert.equal(f.side.of('session.commentary.append').some(x=>x.delegation_id==='task4'),false)
})

test('crossing a doorway is silent until the route reaches its destination',async t=>{
  const f=fixture(t,{decide:async()=>decision('go_descent')}),browser=await f.enter()
  f.side.event(speech(1,'Take me to the descent room.'))
  f.side.event(delegation(1))
  await f.tick()
  browser.receive({type:'receipt',seq:1,state:'moving',message:'On the way.'})
  browser.receive({type:'observe',view:{...context,room:'The Descent',moving:true,scene:{},destination:'descent'}})
  const note=f.side.of('session.thinking.append').at(-1)
  assert.match(note.content,/Still moving through The Descent/)
  assert.doesNotMatch(note.content,/Two rails/)
  assert.equal(f.side.of('session.commentary.append').length,0)
  browser.receive({type:'receipt',seq:1,state:'arrived',message:'At the rails.'})
  const reply=f.side.of('session.commentary.append')
  assert.equal(reply.length,1)
  assert.match(reply[0].content,/Two rails/)
  // The facts of this room quote the alarm, and nobody’s words are spoken anew.
  assert.match(reply[0].content,/Leave out what the crew or Mission Control said/)
})

test('Live can miss a handover while describing the doors. Yield once and bind a late delegation',async t=>{
  const f=fixture(t,{decide:async()=>decision('walk_off')}),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,mode:'walk'}})
  f.side.event(speech(1,'I’ll steer for now. Can you just point the way?'))
  f.side.event({...speech(2,'Ahead is The Descent.'),type:'session.output_transcript.delta'})
  await f.tick(900)
  assert.deepEqual(browser.of('action').map(e=>e.action),['walk_off'])
  browser.receive({type:'receipt',seq:1,state:'answer',message:'You steer.'})
  f.side.event(delegation(1))
  await f.tick(900)
  assert.equal(f.side.of('session.commentary.append').length,0)
  assert.equal(f.decisions.mock.callCount(),1)
  assert.equal(f.responses.mock.callCount(),0)
  assert.equal(browser.of('action').length,1)
})

test('the handover check never initiates motion, playback or disconnection without delegation',async t=>{
  const actions=['go_descent','radio_on','walk_on','end_visit','hear_request','resume_walk','go_step','another']
  const f=fixture(t,{decide:async()=>decision(actions.shift())}),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,mode:'walk'}})
  for(let i=1;i<=10;i++){
    f.side.event(speech(i*4,'I was thinking about those clocks.'))
    await f.tick(1000)
  }
  assert.equal(f.decisions.mock.callCount(),8)
  assert.equal(f.responses.mock.callCount(),0)
  assert.deepEqual(browser.of('action'),[])
})

test('a delegation arriving during the handover check reuses the pending decision',async t=>{
  let release
  const f=fixture(t,{decide:()=>new Promise(r=>{release=r})}),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,mode:'walk'}})
  f.side.event(speech(1,'Play the Earth call.'))
  await f.tick(900)
  assert.equal(f.decisions.mock.callCount(),1)
  f.side.event(delegation(1))
  release(decision('hear_earth'))
  await f.tick()
  assert.equal(f.decisions.mock.callCount(),1)
  assert.deepEqual(browser.of('action').map(e=>e.action),['hear_earth'])
})
