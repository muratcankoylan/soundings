// WebKit bugs 212117 and 248265: a finger that was drawn across the glass is no leave to
// make a sound. Whoever only drags walks through a silent museum and has to read why.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('whoever only drags reads once that a tap brings the sound, and nobody reads it who hears something',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),from=code.indexOf('  let drawnAcross=0'),to=code.indexOf('\n  })',from)+5;assert.ok(from>0)
  // A finger may be lifted while the museum still loads: not before these names are there.
  assert.ok(code.indexOf('  let audio,ctx,')>0&&code.indexOf('  let audio,ctx,')<from)
  const visit=(state,touch='touch')=>{const told=[],ctx={state};let lift;const later=[];new Function('window','ctx','running','tell','setTimeout',code.slice(from,to))({addEventListener:(_,f)=>{lift=f}},ctx,true,t=>told.push(t),f=>later.push(f))
    return {ctx,told,drag(n=1){for(let i=0;i<n;i++)lift({pointerType:touch})},wait(){later.splice(0).forEach(f=>f())}}}
  const silent=visit('suspended');silent.drag();silent.wait();assert.deepEqual(silent.told,[],'the first may still start it');silent.drag(9);silent.wait();assert.deepEqual(silent.told,['Tap the picture once to hear the museum.'])
  const slow=visit('suspended');slow.drag(2);slow.ctx.state='running';slow.wait();assert.deepEqual(slow.told,[])
  for(const v of [visit('running'),visit('suspended','mouse')]){v.drag(9);v.wait();assert.deepEqual(v.told,[])}
})
