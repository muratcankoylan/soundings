import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {readRecord,readAhead,onArrival} from '../walk/records.js'

const digest=createHash('sha256').update('verified').digest('hex')

for(const [label,first] of [
  ['connection reset',()=>{throw new TypeError('Failed to fetch')}],
  ['temporary outage',()=>new Response(null,{status:503})],
  ['stale file',()=>new Response('wrong')]
]){
  test('reloads only the affected file after a '+label,async t=>{
    const signal=new AbortController().signal
    const calls=[]
    t.mock.method(globalThis,'fetch',async (url,options)=>{
      calls.push([url,options])
      return calls.length===1?first():new Response('verified')
    })
    const options={signal,redirect:'error'}
    const bytes=await readRecord('./plates.json',digest,options)
    assert.equal(new TextDecoder().decode(bytes),'verified')
    assert.deepEqual(calls,[['./plates.json',options],['./plates.json',{...options,cache:'reload'}]])
  })
}

test('never admits unverified bytes even after reloading',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response('wrong'))
  await assert.rejects(readRecord('./room.json',digest),/room.json.*Checksum mismatch/)
  assert.equal(fetch.mock.callCount(),2)
})

test('missing and cancelled requests stop immediately',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:404}))
  await assert.rejects(readRecord('./missing',digest),/missing.*404/)
  await assert.rejects(readRecord('./cancelled',digest,{signal:AbortSignal.abort()}),{name:'AbortError'})
  assert.equal(fetch.mock.callCount(),1)
})

test('rooms that ask for the same record at once share one download and each get the bytes',async t=>{
  let arrive
  const fetch=t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>{arrive=()=>resolve(new Response('verified'))}))
  const asked=['./contact.jpg','./lab/atlas.jpg','./contact.jpg'].map(url=>readRecord(url,digest))
  arrive()
  const got=await Promise.all(asked)
  assert.equal(fetch.mock.callCount(),1)
  // The audio decoder empties the buffer it is given.
  assert.equal(new Set(got).size,3)
  for(const bytes of got)assert.equal(new TextDecoder().decode(bytes),'verified')
  // Nothing is held once it is delivered, so a later visit asks again.
  const again=readRecord('./contact.jpg',digest)
  arrive()
  await again
  assert.equal(fetch.mock.callCount(),2)
})

test('a visitor who walks away never cancels a record that somebody else is waiting for',async t=>{
  let arrive
  const fetch=t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>{arrive=()=>resolve(new Response('verified'))}))
  const staying=readRecord('./contact.jpg',digest),leaving=new AbortController()
  const gone=readRecord('./contact.jpg',digest,{signal:leaving.signal})
  leaving.abort()
  await assert.rejects(gone,{name:'AbortError'})
  arrive()
  assert.equal(new TextDecoder().decode(await staying),'verified')
  assert.equal(fetch.mock.callCount(),1)
})

test('a record fetched ahead waits for one reader and a failed one is asked for again',async t=>{
  let offline=false
  const fetch=t.mock.method(globalThis,'fetch',async()=>{
    if(offline)throw new TypeError('Failed to fetch')
    return new Response('verified')
  })
  readAhead('./plates.json',digest)
  await new Promise(resolve=>setTimeout(resolve,20))
  assert.equal(new TextDecoder().decode(await readRecord('./plates.json',digest)),'verified')
  assert.equal(fetch.mock.callCount(),1)
  offline=true
  readAhead('./plates.json',digest)
  await new Promise(resolve=>setTimeout(resolve,450))
  offline=false
  assert.equal(new TextDecoder().decode(await readRecord('./plates.json',digest)),'verified')
  assert.equal(fetch.mock.callCount(),4)
})

test('the plans read ahead are the ones the rooms check',()=>{
  const source=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
  const plans=[...source('walk.js').matchAll(/\['\.\/([\w./]+\.json)','([0-9a-f]{64})'\]/g)]
  assert.deepEqual(plans.map(p=>p[1]),['plates.json','comparison.json','front.json','firststep.json','lab/data.json'])
  const owners=['photographs.js','photographs.js','descent.js','firststep.js','museum.js'].map(source)
  plans.forEach(([,name,sha],i)=>{
    assert.ok(owners[i].includes(name)&&owners[i].includes(sha),name)
  })
})

test('the opening page counts the bytes as they come in',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(new Blob(['veri','fied']).stream()))
  const seen=[]
  onArrival((bytes,url)=>seen.push([bytes,url]))
  t.after(()=>onArrival(null))
  assert.equal(new TextDecoder().decode(await readRecord('./room.json',digest)),'verified')
  assert.equal(seen.reduce((n,[bytes])=>n+bytes,0),8)
  assert.ok(seen.every(([,url])=>url==='./room.json'))
})
