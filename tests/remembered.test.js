// What somebody needs in order to follow at all, they say once and not at every visit.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('captions, one ear and the walk alone are remembered until the next visit',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),from=code.indexOf("  for(const id of ['alone'"),to=code.indexOf('\n  }',from)+4;assert.ok(from>0)
  const kept={},visit=()=>{const made={},el=id=>made[id]??={checked:false,addEventListener(_,f){this.change=f}};new Function('el','window',code.slice(from,to))(el,{localStorage:{getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v}}});return made}
  const first=visit();for(const id of ['alone','mono','notes']){assert.equal(first[id]?.checked,false,id);first[id].checked=true;first[id].change()}
  const second=visit();for(const id of ['alone','mono','notes'])assert.equal(second[id].checked,true,id)
  second.notes.checked=false;second.notes.change();assert.equal(visit().notes.checked,false)
})
