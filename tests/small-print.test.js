// On a phone two fingers do not enlarge the picture, and so not the words that lie over it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('what is known and what is guessed can be read on a phone',()=>{
  const css=readFileSync(new URL('../walk/dark.css',import.meta.url),'utf8'),small=[...css.matchAll(/([^{}]*)\{[^{}]*?font(?:-size)?:[^;{}]*?(?:clamp\()?(\d+(?:\.\d+)?)px/g)].filter(m=>m[2]<11).map(m=>m[1].trim()+' '+m[2])
  assert.deepEqual(small,[]);for(const id of ['source','chapter','trail','journey'])for(const [,rule] of css.matchAll(new RegExp('@media\\(max-width[^{]*\\{(?:[^{}]*\\{[^{}]*\\})*?[^{}]*#'+id+'\\{([^}]*)\\}','g'))){const px=rule.match(/font-size:(\d+)px/)?.[1];if(px)assert.ok(px>=12,id+' '+px)}
})
