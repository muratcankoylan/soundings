import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {allowance,pilot} from './pilot.js'
import {edition} from '../walk/guide-intent.js'

test('twenty $2 slots are cumulative across restarts and never rewrite earlier reservations',t=>{
  const directory=mkdtempSync(fileURLToPath(new URL('.accounting-',import.meta.url)))
  t.after(()=>rmSync(directory,{recursive:true,force:true}))
  assert.throws(()=>allowance(directory,21))
  const first=allowance(directory,1)
  first()
  const previous=readFileSync(directory+'/1.reserved','utf8')
  const reserve=allowance(directory,20)
  for(let i=2;i<=20;i++)reserve()
  assert.equal(readFileSync(directory+'/1.reserved','utf8'),previous)
  for(let i=1;i<=20;i++){
    const entry=JSON.parse(readFileSync(directory+'/'+i+'.reserved','utf8'))
    assert.equal(entry.usd,2)
    assert.equal(entry.edition,edition)
  }
  assert.throws(allowance(directory,20),/allowance/)
})

class Socket extends EventEmitter{
  readyState=1
  sent=[]
  send(x){this.sent.push(typeof x==='string'?JSON.parse(x):x)}
  receive(x){this.emit('message',Buffer.from(JSON.stringify(x)),false)}
  close(){if(this.readyState===1){this.readyState=3;this.emit('close')}}
}

const flush=()=>new Promise(resolve=>setImmediate(resolve))

// The paid response is deliberately allowed to outlive the Live socket.
async function billing(t){
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:1000})
  const bills=[],pending=[],side=new Socket(),session={id:'mock'}
  const client={live:{create:async()=>({session,transport:{sdp:'answer'}})},
    responses:{create:(_body,{signal})=>new Promise((resolve,reject)=>{
      signal?.addEventListener('abort',()=>reject(new Error('lost usage')),{once:true})
      pending.push(resolve)
    })}}
  const service=pilot({client,code:'demo',connect:()=>side,reserve:()=>record=>bills.push(record)})
  t.after(()=>service.stop())
  function join(){
    const socket=new Socket()
    service.accept(socket)
    socket.receive({type:'join',edition,code:'demo'})
    return socket
  }
  const browser=join()
  browser.receive({type:'offer',ticket:browser.sent[0].ticket,
    sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=fingerprint:sha-256 '+Array(32).fill('AA').join(':')+
      '\r\na=sendrecv\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n',
    view:{room:'Shadow',frames:[],revision:1}})
  await flush()
  side.emit('event',{type:'session.started',session})
  const tick=async ms=>{t.mock.timers.tick(ms);await flush()}
  async function ask(i){
    side.emit('event',{type:'session.input_transcript.delta',event_id:'speech'+i,
      start_ms:i*1000,end_ms:i*1000+100,delta:'Another angle maybe'})
    side.emit('event',{type:'session.delegation.created',event_id:'event'+i,
      offset_ms:i*1000+100,delegation:{id:'task'+i,target:'client'}})
    await tick(300)
    assert.equal(pending.length,i)
    return async (id='response'+i,tokens=100+i)=>{
      pending[i-1]({id,status:'completed',output_text:JSON.stringify({action:'go_descent',frame:null,query:null,reply:null}),
        usage:{input_tokens:tokens,output_tokens:17}})
      await flush()
    }
  }
  const closed=()=>side.emit('event',{type:'session.closed',session,usage:{seconds:9}})
  return {browser,join,tick,ask,bills,closed}
}

test('interruption drops the decision, then Live closes before the final usage arrives',async t=>{
  const f=await billing(t)
  const first=await f.ask(1)
  f.browser.receive({type:'cancel'})
  await first()
  const second=await f.ask(2)
  f.browser.close()
  f.closed()
  assert.equal(f.join().sent[0].reason,'busy')
  await f.tick(4999)
  assert.deepEqual(f.bills,[])
  await second()
  assert.deepEqual(f.browser.sent.filter(e=>e.type==='action'),[])
  assert.equal(f.bills[0].verified,true)
  assert.equal(f.bills[0].seconds,9)
  assert.deepEqual(f.bills[0].responses,[[101,17],[102,17]])
  assert.doesNotMatch(JSON.stringify(f.bills),/Another angle|response1|response2|Shadow/)
  await f.tick(100)
  assert.equal(f.bills.length,1)
  assert.equal(f.join().sent[0].type,'ticket')
})

test('unsettled usage closes once after five seconds and blocks a new visit',async t=>{
  const f=await billing(t)
  const late=await f.ask(1)
  f.browser.close()
  await f.tick(2700)
  f.closed()
  await f.tick(2299)
  assert.deepEqual(f.bills,[])
  await f.tick(1)
  assert.equal(f.bills[0].verified,false)
  assert.equal(f.bills[0].incomplete,1)
  await late()
  assert.deepEqual(f.bills[0].responses,[])
  assert.equal(f.bills.length,1)
  assert.equal(f.join().sent[0].reason,'busy')
})

test('invalid token counts cannot verify billing',async t=>{
  const f=await billing(t)
  const answer=await f.ask(1)
  f.closed()
  await answer('mock',-1)
  await f.tick(5000)
  assert.equal(f.bills[0].verified,false)
  assert.equal(f.bills[0].incomplete,1)
  assert.deepEqual(f.bills[0].responses,[])
})

test('a late model bill cannot override the Live close watchdog',async t=>{
  const f=await billing(t)
  const late=await f.ask(1)
  f.browser.close()
  await f.tick(3501)
  f.closed()
  assert.deepEqual(f.bills,[])
  await late()
  assert.equal(f.bills.length,1)
  assert.equal(f.bills[0].verified,false)
  assert.equal(f.bills[0].seconds,0)
  assert.deepEqual(f.bills[0].responses,[[101,17]])
  assert.equal(f.join().sent[0].reason,'busy')
})

test('the same response cannot settle two requests',async t=>{
  const f=await billing(t)
  const first=await f.ask(1)
  const second=await f.ask(2)
  f.closed()
  await second('duplicate')
  await first('duplicate')
  await f.tick(5000)
  assert.equal(f.bills[0].verified,false)
  assert.equal(f.bills[0].incomplete,1)
  assert.deepEqual(f.bills[0].responses,[[102,17]])
})
