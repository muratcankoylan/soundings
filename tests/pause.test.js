// The way into the pause and out of it for whoever has one finger, a switch or a screen
// reader: no Escape key, and no corner that has to be held.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8'),page=read('index.html'),code=read('walk.js'),css=read('dark.css')

test('a button pauses, and a button on that page goes on',()=>{
  const dialog=page.slice(page.indexOf('<dialog id="pause"'),page.indexOf('</dialog>'))
  assert.match(dialog,/<\/h2>\s*<button type="button" id="resume" class="touch">Go on<\/button>/,'the first thing after the title')
  assert.match(page.slice(page.indexOf('</dialog>')),/^<\/dialog>\s*<button type="button" id="halt">Pause<\/button>/,'the first thing after the picture')
  const line=code.split('\n').find(l=>l.includes("el('halt')")),made={},el=id=>made[id]??={},did=[];assert.ok(line)
  new Function('el','enter','rest',line)(el,()=>did.push('enter'),()=>did.push('rest'));made.halt.onclick();made.resume.onclick();assert.deepEqual(did,['rest','enter'])
  // Hidden from the eye, and from nobody else.
  const hidden=css.match(/#halt:not\(:focus\)\{([^}]*)\}/)[1];assert.match(hidden,/clip-path/);assert.doesNotMatch(hidden,/display|visibility/)
})
