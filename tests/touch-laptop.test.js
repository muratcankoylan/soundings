// A laptop whose screen can be touched has a finger, a mouse and a keyboard. The names of
// the keys go only where nothing can hover, and that is where there is no keyboard either.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('no key loses its name on a laptop with a touch screen',()=>{
  const css=readFileSync(new URL('../walk/dark.css',import.meta.url),'utf8'),rules=css.split('\n').filter(l=>/^@media\(any-pointer:coarse\)/.test(l)&&/(kbd|\.how|\.desk)[^{}]*\{display:none/.test(l))
  assert.ok(rules.length>=5);for(const rule of rules)assert.match(rule,/^@media\(any-pointer:coarse\) and \(hover:none\)/,rule.slice(0,90))
  for(const id of ['act','settle','stop-on','friend-ask','guide-open'])assert.ok(rules.some(r=>r.includes('#'+id)),id+' has no such rule any more')
})
