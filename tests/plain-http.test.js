// On http, except on the computer that serves the page, a browser has no crypto.subtle.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readRecord} from '../walk/records.js'
test('the museum opens over plain http in a home network, and still checks its files wherever it can',async t=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,'crypto'),fetched=globalThis.fetch;t.after(()=>{Object.defineProperty(globalThis,'crypto',before);globalThis.fetch=fetched});t.mock.method(console,'warn',()=>{})
  globalThis.fetch=async()=>new Response(new Uint8Array([1,2,3]))
  await assert.rejects(readRecord('./a.json','0'.repeat(64)),/Checksum mismatch/)
  Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues(){}}})
  assert.deepEqual([...new Uint8Array(await readRecord('./b.json','1'.repeat(64)))],[1,2,3])
})
