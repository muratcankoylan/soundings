import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {contactPrinter} from '../walk/strip.js'

const shots=Array.from({length:6},(_,i)=>({id:'record-ksc-dvc1560-'+(i+1),poster:i+'.jpg',posterSha:'',posterBytes:1}))
const calm=()=>new Promise(resolve=>setImmediate(resolve))
const pass=async(clock,ms)=>{clock.tick(ms);for(let i=0;i<8;i++)await calm()}

test('a film strip that is late is asked for again, and given up only in the end',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const asked=[]
  const strip=contactPrinter(T,new T.Scene(),{shots},{stats:{}},async name=>{asked.push(name);throw Error('slow line')})
  await pass(t.mock.timers,0);assert.equal(asked.length,6);assert.equal(strip.state.failed,false)
  await pass(t.mock.timers,3900);assert.equal(asked.length,6)
  await pass(t.mock.timers,200);assert.equal(asked.length,12);assert.equal(strip.state.failed,false)
  await pass(t.mock.timers,15100);assert.equal(asked.length,18);assert.equal(strip.state.failed,true)
})

test('a museum that closes asks for nothing more',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let asked=0
  const strip=contactPrinter(T,new T.Scene(),{shots},{stats:{}},async()=>{asked++;throw Error('gone')})
  await pass(t.mock.timers,0);strip.close();await pass(t.mock.timers,60000)
  assert.equal(asked,6);assert.equal(strip.state.failed,false)
})
