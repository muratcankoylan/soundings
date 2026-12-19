import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {chmodSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmSync,statSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {edition} from '../walk/guide-intent.js'
import {pilot} from './pilot.js'
import {timeline} from './read-trace.js'
import {browserEvent,liveEvent,localTraces} from './trace.js'

function scratch(t){
  const root=mkdtempSync(join(tmpdir(),'soundings-trace-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return join(root,'private')
}
function readVisit(dir){
  const files=readdirSync(dir)
  assert.equal(files.length,1)
  const raw=readFileSync(join(dir,files[0]),'utf8')
  assert.doesNotMatch(raw,/PRIVATE/)
  return raw.trimEnd().split('\n').map(line=>JSON.parse(line))
}

test('traces use private files per visit outside the checkout, including through symlinks',t=>{
  const dir=scratch(t)
  assert.throws(()=>localTraces('relative'),/absolute/)
  const open=localTraces(dir)
  assert.equal(statSync(dir).mode&0o777,0o700)
  open()('one')
  open()('two')
  const files=readdirSync(dir)
  assert.equal(files.length,2)
  for(const file of files){
    assert.match(file,/\.jsonl$/)
    assert.equal(statSync(join(dir,file)).mode&0o777,0o600)
  }
  chmodSync(dir,0o755)
  assert.throws(()=>localTraces(dir),/0700/)
  symlinkSync(fileURLToPath(new URL('../',import.meta.url)),dir+'-alias','dir')
  assert.throws(()=>localTraces(dir+'-alias'),/checkout/)
})

test('the cap counts UTF-8 bytes, emits one terminal marker and never splits a line',t=>{
  const dir=scratch(t),log=localTraces(dir)()
  log('speech.visitor',{delta:'Where is the Moon?'})
  log('speech.guide',{delta:'🌕'.repeat(1024*1024)})
  log('after.limit')
  assert.deepEqual(readVisit(dir).map(row=>row.event),['visit.open','speech.visitor','visit.truncated'])
})

test('an interrupted file disables only that visit and the warning omits private data',t=>{
  const dir=scratch(t),open=localTraces(dir),log=open()
  const warn=t.mock.method(console,'warn',()=>{})
  renameSync(dir,dir+'-moved')
  log('speech.visitor',{delta:'PRIVATE'})
  renameSync(dir+'-moved',dir)
  log('speech.guide',{delta:'PRIVATE'})
  assert.equal(warn.mock.callCount(),1)
  assert.doesNotMatch(JSON.stringify(warn.mock.calls[0].arguments),/PRIVATE|soundings-trace-/)
  assert.deepEqual(readVisit(dir).map(row=>row.event),['visit.open'])
  open()('another.visit')
  assert.equal(readdirSync(dir).length,2)
})

test('transcript deltas retain timing and text while raw audio, provider details and unrelated events stay out',t=>{
  const dir=scratch(t),log=localTraces(dir)()
  const hidden={session:{id:'PRIVATE'},sdp:'PRIVATE',audio:'PRIVATE',headers:{authorization:'PRIVATE'}}
  liveEvent(log,{type:'session.input_audio.delta',delta:'PRIVATE'})
  liveEvent(log,{type:'session.output_transcript.delta',...hidden,event_id:'e1',start_ms:5,end_ms:50,delta:'A\nwindow.'})
  liveEvent(log,{type:'session.usage.updated',...hidden,usage:{seconds:2,...hidden}})
  liveEvent(log,{type:'error',error:{code:'timeout',message:'PRIVATE'}})
  browserEvent(log,{...hidden,code:'PRIVATE',route:hidden,room:'Shadow',paused:false,mic:true,radioLevel:0.2,
    broadcast:{id:'clip',channel:'HR1.15',title:'Earth',url:'PRIVATE'}})
  const rows=readVisit(dir)
  assert.deepEqual(rows.slice(1).map(({event,data})=>[event,data]),[
    ['speech.guide',{event_id:'e1',start_ms:5,end_ms:50,delta:'A\nwindow.'}],
    ['session.usage.updated',{seconds:2}],['error',{error:'timeout'}],
    ['browser.state',{room:'Shadow',paused:false,mic:true,radioLevel:0.2,broadcast:{id:'clip',channel:'HR1.15',title:'Earth'}}]
  ])
})

test('the visit reader joins interleaved speakers and ignores replayed events and terminal control codes',()=>{
  const part=(event,ms,delta)=>({ms,event,data:{event_id:event+ms,delta,start_ms:ms,end_ms:ms+200}})
  const first=part('speech.visitor',0,'The dial')
  const text=timeline([first,part('speech.guide',100,'The '),first,part('speech.visitor',201,'?'),
    part('speech.guide',301,'red one.'),part('speech.visitor',4000,'\u001b[2J Yes.')])
  assert.match(text,/Visitor The dial\?\n.*Guide   The red one\./)
  assert.equal(text.split('\n').length,3)
  assert.ok(!text.includes('\u001b'))
})

class Wire extends EventEmitter{
  readyState=1
  sent=[]
  send(data){this.sent.push(typeof data==='string'?JSON.parse(data):data)}
  receive(data){this.emit('message',Buffer.from(JSON.stringify(data)),false)}
  close(){this.readyState=3;this.emit('close')}
}

test('only admitted local tests trace a delegated recording from speech to settlement, separate from usage',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:1000})
  const dir=scratch(t),traces=localTraces(dir)
  assert.throws(()=>pilot({invites:{},traces}),/Guest/)
  const side=new Wire(),browser=new Wire(),ledger=[]
  const session={id:'PRIVATE-session'},code='PRIVATE-code'
  const client={
    live:{create:async()=>({session,transport:{sdp:'PRIVATE-answer'}})},
    responses:{create:async()=>({id:'PRIVATE-response',status:'completed',usage:{input_tokens:148,output_tokens:23},
      output_text:JSON.stringify({action:'hear_earth',query:null,frame:null,reply:null})})}
  }
  const service=pilot({client,code,traces,connect:()=>side,reserve:()=>usage=>ledger.push(usage)})
  t.after(()=>service.stop())
  const rejected=new Wire()
  service.accept(rejected)
  rejected.receive({type:'join',edition,code:'PRIVATE-wrong'})
  assert.deepEqual(readdirSync(dir),[])
  service.accept(browser)
  browser.receive({type:'join',edition,code})
  const {ticket,debug}=browser.sent[0]
  assert.equal(debug,true)
  const sdp=['v=0','m=audio 9 UDP/TLS/RTP/SAVPF 111','a=fingerprint:sha-256 '+Array(32).fill('AA').join(':'),
    'a=ice-pwd:PRIVATE-offer','a=sendrecv','m=application 9 UDP/DTLS/SCTP webrtc-datachannel',''].join('\r\n')
  browser.receive({type:'offer',ticket,sdp,view:{room:'Shadow',frames:[],revision:1}})
  await new Promise(resolve=>setImmediate(resolve))
  side.emit('event',{type:'session.started',session})
  browser.receive({type:'diagnostic',room:'Shadow',background:true,code})
  const question='Play the Earth call'
  side.emit('event',{type:'session.input_transcript.delta',event_id:'speech',start_ms:1000,end_ms:1300,delta:question})
  side.emit('event',{type:'session.delegation.created',event_id:'delegate',offset_ms:1300,delegation:{id:'task',target:'client'}})
  t.mock.timers.tick(300)
  await new Promise(resolve=>setImmediate(resolve))
  const action=browser.sent.find(item=>item.type==='action')
  assert.equal(action?.action,'hear_earth')
  for(const state of ['started','ended'])browser.receive({type:'receipt',seq:action.seq,state,message:'Earth recording '+state,code})
  browser.receive({type:'end'})
  side.emit('event',{type:'session.closed',session,usage:{seconds:4},reason:'close_requested'})
  const rows=readVisit(dir)
  assert.ok(!JSON.stringify(rows).includes(ticket))
  assert.ok(rows.every((row,i)=>row.ms>=0&&(!i||row.ms>=rows[i-1].ms)))
  const data=name=>rows.find(row=>row.event===name)?.data
  assert.equal(data('live.open').context.room,'Shadow')
  assert.equal(data('browser.state').background,true)
  assert.equal(data('speech.visitor').delta,question)
  assert.equal(data('live.delegate').id,'task')
  assert.equal(data('planner.request').input.question,question)
  assert.equal(data('planner.response').status,'completed')
  assert.equal(data('planner.decision').action,action.action)
  assert.equal(data('tool.dispatch').seq,action.seq)
  assert.deepEqual(rows.filter(row=>row.event==='tool.receipt').map(row=>row.data.state),['started','ended'])
  assert.equal(data('visit.settled').verified,true)
  assert.deepEqual(ledger[0].responses,[[148,23]])
  assert.doesNotMatch(JSON.stringify(ledger),/PRIVATE|Earth|Shadow|hear_earth/)
})

test('an undelegated handover check does not imply an Astra request',()=>{
  const text=timeline([
    {ms:0,event:'live.open',data:{model:'gpt-live-1.2',voice:'delta'}},
    {ms:30,event:'decisions.result',data:{number:1,answers:[],elapsedMs:30,id:null,action:null}},
    {ms:60,event:'decisions.result',data:{number:2,answers:[],elapsedMs:30,id:'d2',action:null}}
  ])
  assert.match(text,/delta/)
  assert.match(text,/handover check/)
  assert.match(text,/needs context/)
  assert.doesNotMatch(text,/Astra/)
})
