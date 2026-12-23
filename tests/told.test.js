// What the museum tells whoever stands there and waits, a screen reader says as well. The
// line on the screen is no live region, and the one on the pause page is hidden.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('a photograph that stays closed is told to whoever cannot see it',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),from=code.indexOf('  function interrupted(message){'),to=code.indexOf('\n  }',code.indexOf('  function tell(message){'))+4,made={},el=id=>made[id]??={textContent:''};assert.ok(from>0)
  const say=(spoken,line)=>new Function('el','record','captions','setTimeout',`let spoken=${JSON.stringify(spoken)};${code.slice(from,to)};return tell`)(el,()=>{},()=>{},()=>{})(line)
  say('','This photograph could not be opened.');assert.equal(el('told').textContent,'This photograph could not be opened.')
  say('Somebody speaks.','The other line.');assert.equal(el('told').textContent,'The other line.','also when the screen is taken')
  assert.match(readFileSync(new URL('../walk/index.html',import.meta.url),'utf8'),/<p id="told" role="status">/)
})
