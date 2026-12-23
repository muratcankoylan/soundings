// The page on the left cuff is a drawing in the world. A screen reader gets it in words.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('the mission on the cuff is told when it comes up, and not when it goes, and without one the list',()=>{
  const code=readFileSync(new URL('../walk/moon/scenes.js',import.meta.url),'utf8'),from=code.indexOf('  function look(){'),to=code.indexOf('\n  }',from)+4,told={textContent:''}
  for(const [mission,said] of [['Mission 1 of 13: Jump. Hold it down.','Mission 1 of 13: Jump. Hold it down.'],['','To do outside: jump.']]){
    const look=new Function('views','world','words','at','list','missions','el','record',`let cuff=false;${code.slice(from,to)};return look`)({},{part:()=>({cuff(){}})},{},()=>{},{sentence:()=>'To do outside: jump.'},{sentence:()=>mission},()=>told,()=>{})
    look();assert.equal(told.textContent,said);told.textContent='';look();assert.equal(told.textContent,'')
  }
})
