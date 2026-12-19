import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Server} from 'node:http'
import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from 'ws'
import {edition} from '../walk/guide-intent.js'
import {interpret,session,view} from './director.js'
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
const planned=(action,frame=null)=>({id:'response',status:'completed',output_text:JSON.stringify({action,frame}),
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

function fixture(t,{create=async()=>created,plan=async()=>planned('help'),life}={}){
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:1000})
  const live=t.mock.fn(create),responses=t.mock.fn(plan),side=new Wire(),usage=[]
  const client={live:{create:live},responses:{create:responses}}
  const reserve=t.mock.fn(()=>details=>usage.push(details)),connect=t.mock.fn(()=>side)
  const service=pilot({client,reserve,code:'admit',connect,life})
  function join(overrides={}){
    const socket=new Wire()
    service.accept(socket)
    socket.receive({type:'join',edition,code:'admit',...overrides})
    return socket
  }
  function offer(socket,overrides={}){
    socket.receive({type:'offer',ticket:socket.sent[0].ticket,sdp,view:context,...overrides})
  }
  async function enter(){
    const socket=join()
    offer(socket)
    await flush()
    side.event(started)
    return socket
  }
  async function tick(ms=300){
    t.mock.timers.tick(ms)
    await flush()
  }
  return {join,offer,enter,side,live,responses,usage,reserve,connect,service,tick}
}

const speech=(i,delta)=>({type:'session.input_transcript.delta',event_id:'speech'+i,
  start_ms:i*1000,end_ms:i*1000+100,delta})
const delegation=i=>({type:'session.delegation.created',event_id:'event'+i,
  offset_ms:i*1000+100,delegation:{id:'task'+i,target:'client'}})

test('reservations survive a crash, restart and second process without reusing a slot',t=>{
  const directory=scratch(t)
  for(const n of [0,1.5,11])assert.throws(()=>allowance(directory,n))
  const a=allowance(directory,2),b=allowance(directory,2)
  a() // simulated crash before settlement
  const finish=b()
  finish({verified:true})
  assert.throws(()=>finish({verified:false}),{code:'EEXIST'})
  assert.throws(a,/allowance/)
  assert.throws(allowance(directory,2),/allowance/)
})

test('the service accepts only bounded scene context and an audio/data offer',()=>{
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
  assert.deepEqual(request,{session,transport:{type:'webrtc',sdp}})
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
  assert.equal(f.responses.mock.callCount(),0)
})

test('missing speech, a new revision or manual cancellation cannot move the visitor',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(delegation(1))
  await f.tick(1300)
  f.side.event(delegation(2))
  f.side.event(speech(2,'Take me to the photo room'))
  browser.receive({type:'observe',view:{...context,revision:2}})
  await f.tick()
  assert.equal(f.side.of('session.commentary.append').length,0)
  f.side.event(speech(3,'Go to Shadow'))
  f.side.event(delegation(3))
  browser.receive({type:'cancel'})
  await f.tick()
  assert.equal(browser.of('action').length,0)
  assert.equal(f.responses.mock.callCount(),0)
})

test('repeated poses stay silent and a changed view informs one spatial answer',async t=>{
  const f=fixture(t),browser=await f.enter()
  const observe=view=>browser.receive({type:'observe',view})
  const notes=()=>f.side.of('session.thinking.append')
  observe(context) // WebRTC is ready, same pose as the original offer
  assert.equal(notes().length,1)
  const scene={left:'doorStep',right:'doorPhotos'}
  observe({...context,scene})
  observe({...context,scene,revision:2})
  assert.equal(notes().length,2)
  assert.match(notes().at(-1).content,/right[^.]*The Photographs/)
  f.side.event(speech(1,'What is happening on our right side?'))
  f.side.event(delegation(1))
  observe({...context,revision:3,scene:{left:scene.right,right:scene.left}})
  await f.tick()
  assert.equal(notes().length,3)
  assert.match(notes().at(-1).content,/right[^.]*The First Step/)
  assert.deepEqual(browser.of('action'),[{type:'action',action:'look_right',seq:1,expected:3}])
  assert.equal(f.side.of('session.commentary.append').length,0)
  assert.equal(f.responses.mock.callCount(),0)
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
  assert.equal(f.responses.mock.callCount(),0)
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
  f.side.event({...speech(3,'The First Step.'),type:'session.output_transcript.delta'})
  f.side.event(delegation(3))
  browser.receive({type:'receipt',seq:2,state:'answer',message:'The First Step.'})
  assert.deepEqual(browser.of('action').map(m=>m.action),['look_right','look_right'])
  assert.equal(f.side.of('session.commentary.append').length,0)
})

test('only explicit delegated requests can open the chart or walk to a specific print',async t=>{
  const f=fixture(t,{plan:async()=>planned('locate_5930')}),browser=await f.enter()
  browser.receive({type:'observe',view:{...context,sight}})
  const requests=['Show me the connections','Take me to the visual match','Find frame 5930','Something odd']
  for(const [index,text] of requests.entries()){
    f.side.event(speech(index+1,text))
    await f.tick(900)
    assert.equal(browser.of('action').length,index)
    f.side.event(delegation(index+1))
    await f.tick()
  }
  assert.deepEqual(browser.of('action').map(m=>m.action),['links','image_peer','locate_5930','clarify'])
  assert.equal(f.responses.mock.callCount(),1)
})

test('an answer from the room note also establishes the subject for the browser',async t=>{
  const f=fixture(t),browser=await f.enter()
  f.side.event(speech(1,'What’s on our right side?'))
  f.side.event({...speech(1,'The Photographs'),type:'session.output_transcript.delta'})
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
  assert.equal(f.responses.mock.callCount(),0)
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

test('the team question is asked once, then a visible choice carries forward',async t=>{
  const f=fixture(t),browser=await f.enter()
  const ask=async(i,text)=>{
    f.side.event(speech(i,text))
    f.side.event(delegation(i))
    await f.tick()
  }
  await ask(1,'Show me the team')
  const question={type:'receipt',seq:1,state:'moving',message:'The crew or Houston?'}
  browser.receive(question)
  browser.receive({...question,state:'arrived'})
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task1'])
  await ask(2,'Houston')
  const result={type:'receipt',seq:2,state:'visible',message:'Three Houston photographs.'}
  browser.receive({...result,state:'moving',message:'On the way.'})
  browser.receive(result)
  await ask(3,'Show me the team')
  browser.receive({...result,seq:3})
  assert.deepEqual(browser.of('action').map(m=>m.action),['team','show_houston','show_houston'])
  assert.deepEqual(f.side.of('session.commentary.append').map(m=>m.delegation_id),['task1','task2'])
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
  f.side.event({...speech(1,'Play the film'),type:'session.output_transcript.delta'})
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

test('the planner receives bounded text and a closed schema, and can only name visible prints',async t=>{
  const frames=['S69-39600','S69-39817','S69-39601']
  const request=t.mock.fn(async()=>planned('detail',frames[1]))
  const client={responses:{create:request}},signal=new AbortController().signal
  const ask=()=>interpret(client,'q'.repeat(500),{...context,frames,focus:frames[0]},signal,()=>{})
  assert.equal(await ask(),'middle')
  const [body,options]=request.mock.calls[0].arguments
  assert.equal(body.store,false)
  assert.equal(body.max_output_tokens,384)
  assert.equal(body.text.format.strict,true)
  assert.equal(body.text.format.schema.additionalProperties,false)
  assert.deepEqual(body.text.format.schema.properties.frame.enum,[...frames,null])
  assert.equal(JSON.parse(body.input).question.length,320)
  assert.equal(options.signal,signal)
  assert.equal(options.maxRetries,0)
  for(const bad of [planned('go_step'),planned('detail','S69-00000'),planned('carry',frames[2]),
    {...planned('play'),status:'incomplete'}]){
    request.mock.mockImplementation(async()=>bad)
    assert.equal(await ask(),'clarify')
  }
})

test('only four ambiguous delegations reach the planner and usage is recorded once per response',async t=>{
  let i=0
  const f=fixture(t,{plan:async()=>({...planned('help'),id:'r'+(++i)})}),browser=await f.enter()
  for(let n=1;n<=5;n++){
    f.side.event(speech(n,'Another angle maybe'))
    f.side.event(delegation(n))
    await f.tick()
  }
  assert.equal(f.responses.mock.callCount(),4)
  assert.deepEqual(browser.of('action').map(m=>m.action),['help','help','help','help','clarify'])
  f.side.event(closed)
  assert.equal(f.usage[0].verified,true)
  assert.deepEqual(f.usage[0].responses,Array(4).fill([101,24]))
})

test('a Live close with an outstanding planner request cannot verify the full bill',async t=>{
  let resolve
  const f=fixture(t,{plan:()=>new Promise(done=>{resolve=done})}),browser=await f.enter()
  f.side.event(speech(1,'Another angle maybe'))
  f.side.event(delegation(1))
  await f.tick()
  browser.close()
  f.side.event(closed)
  resolve(planned('play'))
  await flush()
  assert.deepEqual(f.usage,[{verified:false,seconds:8,reason:'gone',responses:[],incomplete:1}])
  assert.equal(f.join().sent[0].reason,'busy')
  assert.equal(browser.of('action').length,0)
})

test('a correction cancels the planner even if the late response ignores abort',async t=>{
  let resolve
  const f=fixture(t,{plan:()=>new Promise(done=>{resolve=done})}),browser=await f.enter()
  f.side.event(speech(1,'Another angle maybe'))
  f.side.event(delegation(1))
  await f.tick()
  f.side.event(speech(2,'Actually, Houston'))
  assert.ok(f.responses.mock.calls[0].arguments[1].signal.aborted)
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
  assert.equal(browser.sent.at(-1).action,'clarify')
  f.responses.mock.mockImplementation(async()=>{throw Object.assign(Error('private'),{status:403})})
  f.side.event(speech(2,'Another angle maybe'))
  f.side.event(delegation(2))
  await f.tick()
  assert.equal(browser.sent.at(-1).reason,'provider')
  assert.equal(f.side.of('session.close').length,1)
  f.side.event(closed)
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
