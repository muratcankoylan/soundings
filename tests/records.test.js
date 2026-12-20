import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readRecord} from '../walk/records.js'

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
