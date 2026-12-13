import {test} from 'node:test'
import assert from 'node:assert/strict'
import {address} from '../walk/address.js'

test('questions require an explicit loopback address before requesting audio or sending text', async t=>{
  const old=globalThis.location
  t.after(()=>{if(old)globalThis.location=old;else delete globalThis.location})
  const events=[]
  const room=address({show:message=>events.push(message),local:()=>({stop(){}}),interrupt(){}})
  const send=t.mock.method(globalThis,'fetch',async()=>({ok:false,status:503}))
  globalThis.location={hostname:'example.invalid'}
  await room.held(true)
  assert.match(events.at(-1),/local archive/)
  await room.type('What can I hear?')
  assert.equal(send.mock.callCount(),0)
  assert.equal(room.busy,false)
  globalThis.location={hostname:'127.0.0.1'}
  await room.type('Where is the print?')
  assert.equal(send.mock.callCount(),1)
  const [path,init]=send.mock.calls[0].arguments
  assert.equal(path,'/query')
  assert.equal(init.redirect,'error')
  assert.equal(init.mode,'same-origin')
  room.stop()
})
