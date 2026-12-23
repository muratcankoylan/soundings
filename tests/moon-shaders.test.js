import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createOutside} from '../walk/moon/world.js'
import {pieces,collect} from '../walk/moon/make.js'

// A renderer that draws nothing. It keeps what was built before the first picture and what only then, and
// how often the page had to wait for a program between two pictures of the room.
const site=collect([...pieces()])
async function first(parallel){
  const built=new Set(),late=[],programs=[];let waits=0,most=0,asked=false
  const build=from=>from.traverse(o=>{if(o.material&&!built.has(o.material)){built.add(o.material);programs.push({getUniforms(){most=Math.max(most,++waits)}})}})
  const o={coordinateSystem:T.WebGLCoordinateSystem,shadowMap:{},getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,capabilities:{maxTextureSize:8192,maxTextures:16,getMaxAnisotropy:()=>8},extensions:{has:()=>parallel},info:{render:{},programs},compile:build,compileAsync:async from=>{asked=true;build(from)},
    render(from){if(!from.overrideMaterial)from.traverseVisible(o=>{if(o.material&&!built.has(o.material)){built.add(o.material);if(asked)late.push(o.material.fragmentShader??o.material.type)}})},
    getRenderTarget:()=>null,getClearColor:c=>c,getClearAlpha:()=>1,getDrawingBufferSize:v=>v.set(1280,720),getContext:()=>new Proxy({},{get:()=>()=>0})}
  const renderer=new Proxy(o,{get:(o,k)=>k in o?o[k]:()=>{}})
  const world=await createOutside({T,renderer,site,quality:'low',only:['field','rocks'],next:async()=>{waits=0},issue:text=>assert.fail(text)})
  const eye=new T.PerspectiveCamera(60,1.6,.06,9000);eye.position.set(-9,2,3)
  await world.prime(eye,new T.WebGLRenderTarget(64,40));world.dispose()
  return {late,most,built:built.size}
}
test('what draws the soil and the film is built before the first picture of the Moon needs it',async()=>{
  // Seventeen programs were waited for in that one picture, while the visitor walked in the museum.
  const {late,built}=await first(true)
  assert.ok(built>18,built+' materials');assert.ok(late.length<=1,late.length+' built too late: '+late.map(t=>t.replace(/\s+/g,' ').slice(0,80)).join('\n'))
})
test('a browser that cannot say when a program is ready waits for one at a time',async()=>{
  const {late,most}=await first(false)
  assert.ok(late.length<=1,late.length+' built too late');assert.equal(most,1)
})
