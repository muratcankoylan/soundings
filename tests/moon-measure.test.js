import test from 'node:test'
import assert from 'node:assert/strict'
import {quickest} from '../walk/moon/index.js'

test('a card that wakes up slowly is not taken for a slow one, and a quick one is asked once',async t=>{
  // What is measured here decides how sharp the Moon is for the whole visit, and the first picture of a card that rests can take far longer than the next.
  let now=0,drawn=0,list=[],busy=0;const own=performance.now
  t.after(()=>{performance.now=own});performance.now=()=>now
  // 'busy' is what the room has asked the card for before. It is waited for first and does not count.
  const run=times=>{drawn=0;list=[...times];return quickest(()=>{busy+=list[drawn++]},()=>{now+=busy;busy=0},async()=>{busy=9})}
  assert.equal(await run([30,18,8]),8);assert.equal(drawn,3)
  assert.equal(await run([7,50,50]),7);assert.equal(drawn,1)
  assert.equal(await run([41,40,42]),40);assert.equal(drawn,3)
})
