// What a visitor's browser fetches from somebody else's server stands on the credits page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('the server that the tapes come from is named, and it gets no cookies',()=>{
  const read=name=>readFileSync(new URL('../site/'+name,import.meta.url),'utf8'),code=read('archive.js')
  if(!code.includes('https://huggingface.co/'))return
  assert.match(code,/credentials:\s*'omit'/);assert.match(read('credits.html').replace(/<[^>]*>/g,''),/fetches most of them from Hugging Face[^.]*\. It sends no cookies\./)
})
