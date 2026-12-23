import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
test('a picture that comes late from the card does not start the recorder again in the pause',async()=>{
  const code=readFileSync(new URL('../walk/moon/broadcast.js',import.meta.url),'utf8'),from=code.indexOf('  function picture(){'),to=code.indexOf('\n  }',from)+4,flag=code.match(/let (reading=false[^;\n]*)/)[1]
  const wait=code.match(/^    (wait\(\)\{.*\}),$/m)[1],pause=code.match(/if\(!cut\|\|!show\)\{(.*?);return false\}/)[1],any=()=>new Proxy(()=>{},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:any(),set:()=>true,apply:()=>[]})
  const calls=[],late=[],souvenir={recording:true,add(){calls.push('add')},wait(){calls.push('wait')},cancel(){calls.push('cancel')}},renderer={getRenderTarget(){},setRenderTarget(){},render(){},readRenderTargetPixelsAsync:()=>new Promise(done=>late.push(done))}
  const {api,picture,look}=new Function('souvenir','renderer','tape','world','scan','glass','quad','raw','tube','eye','here','cut','small','stage','view','RATE','WIDE','HIGH','pixels',
    `let ${flag},turn=0,at=0;${code.slice(from,to)};const api={${wait}};return {api,picture,look(){${pause}}}`)(souvenir,renderer,{read:()=>({}),boots:()=>[]},any(),any(),any(),{},{texture:1},[{texture:1},{texture:2}],{},{},{from:0},null,{},{},10,2,2,null)
  const come=async()=>{late.shift()();await new Promise(setImmediate)}
  picture();await come();assert.deepEqual(calls.splice(0),['add'])
  // The page behind Escape opens, or the eyes leave the print, while a picture is under way.
  for(const stop of [()=>api.wait(),look]){picture();stop();await come();assert.deepEqual(calls.splice(0),['wait']);picture();await come();assert.deepEqual(calls.splice(0),['add'],'and it goes on with the next one')}
})
