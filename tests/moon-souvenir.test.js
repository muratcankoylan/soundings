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
test('a browser that names a recorder and then refuses it still shows the walk',()=>{
  const pen=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]??(()=>{}),set:()=>true}),before=[globalThis.document,globalThis.HTMLCanvasElement,globalThis.MediaRecorder]
  let stopped=0;class Canvas{getContext(){return pen}captureStream(){return {getTracks:()=>[{stop(){++stopped}}]}}}
  Object.assign(globalThis,{HTMLCanvasElement:Canvas,document:{createElement:()=>new Canvas()}})
  try{
    for(const how of ['constructor','start']){
      globalThis.MediaRecorder=class{static isTypeSupported=()=>true;constructor(){if(how==='constructor')throw Error('refused')}start(){throw Error('refused')}}
      const s=createSouvenir({wide:4,high:4}),was=stopped
      s.begin('ME','a note');s.add(new Uint8Array(64));s.wait();s.finish()
      assert.equal(s.recording,false,how);assert.equal(s.file,null);assert.equal(stopped,was+1,'the canvas is let go')
    }
  }finally{Object.assign(globalThis,{document:before[0],HTMLCanvasElement:before[1],MediaRecorder:before[2]})}
})
