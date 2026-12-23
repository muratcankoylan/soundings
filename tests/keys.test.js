// The letters that the museum names have to stand on the keys that it hears.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8'),codes=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE']
async function load(navigator,n,touch=false){
  const before=Object.getOwnPropertyDescriptor(globalThis,'navigator'),media=globalThis.matchMedia;Object.defineProperty(globalThis,'navigator',{configurable:true,value:navigator})
  globalThis.matchMedia=()=>({matches:touch})
  try{const m=await import('../walk/keys.js?'+n);await m.known;return m}finally{Object.defineProperty(globalThis,'navigator',before);globalThis.matchMedia=media}
}
async function printed(navigator,n){return codes.map((await load(navigator,n)).keycap).join('')}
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
// The arrow keys of a keyboard turn the head. A sign that shows an arrow for a step names the key that steps.
test('in Investigations a sign names the keys that step, and fingers keep the arrows',async()=>{
  const ours=await load({language:'en-US'},8),french=await load({language:'fr-FR'},9),glass=await load({language:'en-US'},10,true)
  const desks='←  captions      clocks      sound      one voice, maybe  →',back='Look at another tape     ↓  back to all of them'
  assert.equal(ours.steps(desks),'A  captions     clocks     sound     D  one voice, maybe');assert.equal(ours.steps(back),'Look at another tape     S  back to all of them')
  assert.equal(ours.steps('←  →  another way to compare     ↓  put the print back'),'A  D  another way to compare     S  put the print back')
  assert.equal(french.steps(desks),'Q  captions     clocks     sound     D  one voice, maybe');assert.equal(french.steps('↑  walk up'),'Z  walk up')
  for(const sign of [desks,back])assert.equal(glass.steps(sign),sign)
  // No sign there shows an arrow past this. The arrows painted on the walls show a direction, and name no key.
  let signs=0
  for(const name of readdirSync(new URL('../walk/lab/',import.meta.url)))for(const line of read('lab/'+name).split('\n').filter(l=>/status\.hint=/.test(l)&&/[←→↑↓]/.test(l))){signs++;assert.match(line,/status\.hint=steps\(/,name+': '+line.trim())}
  assert.ok(signs>=6,signs)
})
test('where the companion says “step sideways” the screen names the keys, and the voice does not',async()=>{
  const ours=await load({language:'en-US'},11),french=await load({language:'fr-FR'},12),glass=await load({language:'en-US'},13,true)
  const line=read('lines-step.js').match(/'step\.side':\{text:'([^']+)'/)[1]
  assert.equal(line,'Now step sideways. Same three seconds, another tape.');assert.equal(ours.sideways(line),'Now step sideways with A or D. Same three seconds, another tape.')
  assert.equal(french.sideways(line),'Now step sideways with Q or D. Same three seconds, another tape.');assert.equal(glass.sideways(line),line);assert.equal(ours.sideways('Hello.'),'Hello.')
  for(const name of ['walk.js','guide-panel.js'])assert.match(read(name),/sideways\(text\)/,name)
})
