// The list on the left cuff is a drawing in the world. A screen reader gets it in words.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('the list on the cuff is told when it comes up, and not when it goes',()=>{
  const code=readFileSync(new URL('../walk/moon/scenes.js',import.meta.url),'utf8'),from=code.indexOf('  function look(){'),to=code.indexOf('\n  }',from)+4,told={textContent:''}
  const look=new Function('views','world','words','at','list','el','record',`let cuff=false;${code.slice(from,to)};return look`)({},{part:()=>({cuff(){}})},{},()=>{},{sentence:()=>'To do outside: jump.'},()=>told,()=>{})
  look();assert.equal(told.textContent,'To do outside: jump.');told.textContent='';look();assert.equal(told.textContent,'')
})
