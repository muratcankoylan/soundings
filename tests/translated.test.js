// Chrome, Edge and Safari can translate the page. They put their words where the museum's
// stood, and whoever compares with what stands there writes English again in every picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createWords} from '../walk/moon/words.js'
const node=()=>{let text='',n=0;return {hidden:true,dataset:{},style:{setProperty(){}},get textContent(){return text},set textContent(t){text=t;++n},get written(){return n},translate(t){text=t}}}

test('the slip of a walk is written once, and stays as the browser has translated it',()=>{
  const code=readFileSync(new URL('../walk/moon/stops.js',import.meta.url),'utf8'),from=code.lastIndexOf('\n',code.indexOf('const put=')-9)+1,to=code.indexOf('\n',code.indexOf('const put='))
  const put=new Function(code.slice(from,to)+';return put')(),p=node()
  put(p,'Look at the ground.');p.translate('Schau auf den Boden.');for(let i=0;i<9;i++)put(p,'Look at the ground.')
  assert.equal(p.textContent,'Schau auf den Boden.');assert.equal(p.written,1);assert.equal(p.hidden,false)
  put(p,'Now look up.');assert.equal(p.textContent,'Now look up.');put(p,'');assert.ok(p.hidden);assert.equal(p.textContent,'')
})
test('so does the second line outside',()=>{
  const made={},el=id=>made[id]??=node(),words=createWords({el}),p=el('aside')
  words.aside('Six metres.');p.translate('Sechs Meter.');for(let i=0;i<9;i++)words.aside('Six metres.');assert.equal(p.textContent,'Sechs Meter.')
  words.aside();assert.equal(p.textContent,'');words.aside('Six metres.');assert.equal(p.textContent,'Six metres.')
})
