// WebKit empties what a page has stored after seven days without a visit
// (webkit.org/tracking-prevention). Whoever took pictures there reads it in time.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {told} from '../walk/guide-outside.js'
const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8')
test('in Safari nobody is promised that their pictures stay for ever, and elsewhere nothing changes',t=>{
  t.after(()=>{delete globalThis.GestureEvent})
  const line=code.split('\n').find(l=>l.includes('if(globalThis.GestureEvent)')),page=()=>{const words=[];new Function('el',line)(()=>({querySelector:()=>({append:text=>words.push(text)})}));return words.join('')};assert.ok(line)
  const said=()=>[told('visits',{own:{trips:2}}).text??told('visits',{own:{trips:2}}),page()].map(String)
  delete globalThis.GestureEvent;const [there,none]=said();assert.match(there,/from one visit to the next\.$/);assert.equal(none,'')
  globalThis.GestureEvent=class{};const [here,note]=said();assert.match(here,/unless a week goes by/);assert.match(note,/after a week without a visit.*Save my pictures/)
  assert.match(readFileSync(new URL('../walk/index.html',import.meta.url),'utf8'),/id="film">Save my pictures</)
})
