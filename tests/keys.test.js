// The letters that the museum names have to stand on the keys that it hears.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8'),codes=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE']
async function printed(navigator,n){
  const before=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{configurable:true,value:navigator})
  try{const m=await import('../walk/keys.js?'+n);await m.known;return codes.map(m.keycap).join('')}finally{Object.defineProperty(globalThis,'navigator',before)}
}
test('a French keyboard is told by its own letters, and every other one as before',async()=>{
  const layout=pairs=>({getLayoutMap:async()=>new Map(pairs)}),azerty=layout([['KeyW','z'],['KeyA','q'],['KeyS','s'],['KeyD','d'],['KeyQ','a'],['KeyE','e']])
  assert.equal(await printed({language:'de-DE'},1),'WASDQE');assert.equal(await printed({language:'fr-FR'},2),'ZQSDAE');assert.equal(await printed({language:'fr-CA'},3),'WASDQE')
  assert.equal(await printed({language:'en-US',keyboard:azerty},4),'ZQSDAE');assert.equal(await printed({language:'fr-FR',keyboard:layout(codes.map(c=>[c,c.at(-1).toLowerCase()]))},5),'WASDQE')
  assert.equal(await printed({language:'fr-BE',keyboard:{getLayoutMap:async()=>{throw Error('not here')}}},6),'ZQSDAE');assert.equal(await printed({},7),'WASDQE')
})
test('the first line on the screen, the pause page, Eagle and the Moon ask for that letter',()=>{
  assert.equal(read('index.html').split('<span class="wasd">W A S D</span>').length,3);assert.match(read('walk.js'),/querySelectorAll\('\.wasd'\)/)
  // The folder of the Moon imports nothing from the museum: the letters come with the kit, and on into Eagle.
  assert.match(read('walk.js'),/const beyond=\{[^}]*\bkeycap,/);assert.match(read('moon/scenes.js'),/keycap=code=>code\.slice\(3\)\}=kit/);assert.match(read('moon/index.js'),/createRide\(\{[^]*?keycap:kit\.keycap/)
  for(const name of ['moon/ride.js','moon/scenes.js'])assert.doesNotMatch(read(name).split('\n').filter(l=>!l.startsWith('const OUTSIDE')).join('\n'),/[ '](?:W to speed|Q shows)/,name)
})
