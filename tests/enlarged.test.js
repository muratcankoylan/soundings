// An iPhone enlarges the whole page for a field with letters under 16 pixels.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('no field and no quick tap leaves the page enlarged on an iPhone',()=>{
  const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8'),css=read('dark.css'),touch=css.slice(css.indexOf('@media(any-pointer:coarse){\n'));assert.ok(touch)
  const block=touch.slice(0,touch.indexOf('\n}')),fields=[...read('index.html').matchAll(/<input id="([\w-]+)"[^>]*>/g)].filter(m=>!/type="(checkbox|range)"/.test(m[0])).map(m=>m[1])
  assert.ok(fields.includes('question'));assert.match(block,/#question\{font-size:16px\}/);assert.match(block,/button,a,label,input,select\{touch-action:manipulation\}/)
  // The others say their size where they are drawn.
  for(const [id,rule] of [['word',/#word\{font:400 clamp\((\d+)px/],['guide-query',/#companion input\{[^}]*font:(\d+)px/]]){assert.ok(fields.includes(id));assert.ok(Number(css.match(rule)?.[1])>=16,id)}
})
