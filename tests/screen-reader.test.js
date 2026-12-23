// What a screen reader says of the picture. NVDA and JAWS keep W, A, S, D, E and Q for
// themselves until the thing that has the focus says that it is an application.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')

test('the picture asks for the keys itself',()=>{
  assert.match(read('index.html'),/<canvas id="room" tabindex="0" role="application" aria-label="[^"]*hold Space to inspect/)
})
test('on the Moon its name tells the keys of the Moon, and at home the old one is back',()=>{
  const code=read('moon/scenes.js'),outside=code.match(/^const OUTSIDE='(.*)'$/m)[1]
  assert.match(outside,/Space jumps/);assert.doesNotMatch(outside,/inspect/)
  const come=code.match(/const picture=renderer\.domElement;.*/)[0],go=code.match(/renderer\.domElement\.ariaLabel=inside;/)[0],dom={ariaLabel:'indoors'}
  const {enter,leave}=new Function('renderer','OUTSIDE',`let inside=null;return {enter(){${come}},leave(){${go}}}`)({domElement:dom},outside)
  for(let i=0;i<2;i++){enter();enter();assert.equal(dom.ariaLabel,outside);leave();assert.equal(dom.ariaLabel,'indoors')}
})
