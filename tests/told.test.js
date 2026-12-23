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
// Somebody stood with their nose before grey grain, and read of an alarm in the landing.
test('the line about a photograph that is about to open goes before the words of the tapes, and stays',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),cut=name=>{const from=code.indexOf(`  function ${name}(`);assert.ok(from>0,name);return code.slice(from,code.indexOf('\n  }',from)+4)}
  const made={},el=id=>made[id]??={textContent:'',checked:true,hidden:true,append(){}},on=new Set(),document={body:{classList:{toggle:(name,v)=>on[v?'add':'delete'](name)}},createElement:()=>({})}
  const page=new Function('el','record','document','setTimeout','ctx',`let spoken='',caption='“1201 alarm.”\\nHR1.21',standing='',lately=null;${['captions','interrupted','tell','stand'].map(cut).join('\n')};return {captions,tell,stand}`)(el,()=>{},document,()=>{},null)
  page.captions();assert.equal(el('caption').textContent,'“1201 alarm.”')
  page.stand('It opens in a moment.');assert.equal(el('caption').textContent,'It opens in a moment.');assert.ok(on.has('waits'));assert.equal(el('told').textContent,'It opens in a moment.');assert.equal(el('reason').textContent,'It opens in a moment.')
  page.tell('Somebody speaks.');page.captions();assert.equal(el('caption').textContent,'It opens in a moment.','nothing takes its place')
  page.stand('');assert.equal(el('caption').textContent,'Somebody speaks.');assert.ok(!on.has('waits'))
  assert.match(readFileSync(new URL('../walk/dark.css',import.meta.url),'utf8'),/\.waits:not\(\.outside\) #dispatch\{display:none\}/)
})
