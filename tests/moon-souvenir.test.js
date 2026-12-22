import test from 'node:test'
import assert from 'node:assert/strict'
import {develop,kindOf,createSouvenir} from '../walk/moon/souvenir.js'

test('the picture stands upright, and black stays dark',()=>{
  // Two rows of two: the tube has its lowest row first.
  const tube=new Uint8Array([0,0,0,255, 10,10,10,255, 255,255,255,255, 128,128,128,255]),out=develop(tube,new Uint8ClampedArray(16),2,2)
  assert.ok(out[0]>225&&out[8]<14,'upside down: '+[...out])
  assert.ok(out[4]>100&&out[4]<135);assert.ok(out[2]>=out[0]);assert.equal(out[3],255)
})
test('it takes the first kind of film that the browser can write, and no browser is no film',()=>{
  assert.equal(kindOf({isTypeSupported:k=>k.startsWith('video/webm')}),'video/webm;codecs=vp9')
  assert.equal(kindOf({isTypeSupported:()=>false}),null);assert.equal(kindOf(undefined),null)
  assert.equal(createSouvenir({wide:4,high:4}),null)
})
